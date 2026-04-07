import { db } from "./db";
import { 
  customers, materials, products, productMaterials, productionSteps, 
  orders, orderItems, tasks, workers, payments, inventoryLogs,
  type Customer, type Material, type Product, type Order, type Task, type Worker, type Payment
} from "@shared/schema";
import { eq, sql, desc, and, lt, sum, count } from "drizzle-orm";

export interface IStorage {
  getDashboardStats(): Promise<any>;
  getCustomers(): Promise<Customer[]>;
  createCustomer(c: any): Promise<Customer>;
  updateCustomer(id: number, c: any): Promise<Customer>;
  deleteCustomer(id: number): Promise<void>;
  getMaterials(): Promise<Material[]>;
  createMaterial(m: any): Promise<Material>;
  updateMaterial(id: number, m: any): Promise<Material>;
  deleteMaterial(id: number): Promise<void>;
  updateMaterialStock(id: number, quantity: number, type: string, refId?: string, notes?: string): Promise<void>;
  getInventoryLogs(): Promise<any[]>;
  getProducts(): Promise<any[]>;
  createProduct(p: any): Promise<any>;
  updateProduct(id: number, p: any): Promise<any>;
  deleteProduct(id: number): Promise<void>;
  getOrders(): Promise<any[]>;
  getOrderById(id: number): Promise<any>;
  createOrder(o: any): Promise<any>;
  updateOrderStatus(id: number, status: string): Promise<any>;
  getTasks(): Promise<any[]>;
  createTask(t: any): Promise<any>;
  updateTaskProgress(id: number, updates: any): Promise<any>;
  getWorkers(): Promise<Worker[]>;
  createWorker(w: any): Promise<Worker>;
  updateWorker(id: number, w: any): Promise<Worker>;
  deleteWorker(id: number): Promise<void>;
  getPayments(): Promise<any[]>;
  createPayment(p: any): Promise<Payment>;
  getPayrollSummary(): Promise<any[]>;
  getAnalytics(): Promise<any>;
}

export class DatabaseStorage implements IStorage {
  async getDashboardStats(): Promise<any> {
    const [ordersCount] = await db.select({ count: sql<number>`count(*)` }).from(orders);
    const [activeTasksCount] = await db.select({ count: sql<number>`count(*)` }).from(tasks).where(eq(tasks.status, 'in_progress'));
    const [lowStock] = await db.select({ count: sql<number>`count(*)` }).from(materials).where(sql`CAST(${materials.stock} AS NUMERIC) <= CAST(${materials.minStock} AS NUMERIC)`);
    const [totalWorkers] = await db.select({ count: sql<number>`count(*)` }).from(workers).where(eq(workers.active, true));
    const [pendingOrders] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'pending'));
    const [completedOrders] = await db.select({ count: sql<number>`count(*)` }).from(orders).where(eq(orders.status, 'completed'));

    // Total revenue from orders
    const [revenue] = await db.select({ total: sql<number>`COALESCE(SUM(total_price), 0)` }).from(orders).where(eq(orders.status, 'completed'));
    // Total wages paid
    const [wages] = await db.select({ total: sql<number>`COALESCE(SUM(amount), 0)` }).from(payments).where(eq(payments.type, 'salary'));
    
    // Recent orders
    const recentOrders = await db.select({
      order: orders,
      customer: customers,
    }).from(orders).innerJoin(customers, eq(orders.customerId, customers.id)).orderBy(desc(orders.createdAt)).limit(5);

    // Low stock materials
    const lowStockItems = await db.select().from(materials).where(sql`CAST(${materials.stock} AS NUMERIC) <= CAST(${materials.minStock} AS NUMERIC)`).limit(5);

    return {
      totalOrders: Number(ordersCount.count),
      activeTasks: Number(activeTasksCount.count),
      lowStockMaterials: Number(lowStock.count),
      totalWorkers: Number(totalWorkers.count),
      pendingOrders: Number(pendingOrders.count),
      completedOrders: Number(completedOrders.count),
      totalRevenue: Number(revenue.total),
      totalWages: Number(wages.total),
      recentOrders,
      lowStockItems,
    };
  }

  async getCustomers(): Promise<Customer[]> {
    return await db.select().from(customers).orderBy(desc(customers.createdAt));
  }

  async createCustomer(c: any): Promise<Customer> {
    const [res] = await db.insert(customers).values(c).returning();
    return res;
  }

  async updateCustomer(id: number, c: any): Promise<Customer> {
    const [res] = await db.update(customers).set(c).where(eq(customers.id, id)).returning();
    return res;
  }

  async deleteCustomer(id: number): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  }

  async getMaterials(): Promise<Material[]> {
    return await db.select().from(materials).orderBy(materials.name);
  }

  async createMaterial(m: any): Promise<Material> {
    const [res] = await db.insert(materials).values(m).returning();
    return res;
  }

  async updateMaterial(id: number, m: any): Promise<Material> {
    const [res] = await db.update(materials).set(m).where(eq(materials.id, id)).returning();
    return res;
  }

  async deleteMaterial(id: number): Promise<void> {
    await db.delete(materials).where(eq(materials.id, id));
  }

  async updateMaterialStock(id: number, quantity: number, type: string, refId?: string, notes?: string): Promise<void> {
    await db.transaction(async (tx) => {
      const [mat] = await tx.select().from(materials).where(eq(materials.id, id));
      const currentStock = Number(mat.stock);
      const newStock = type === 'in' ? currentStock + quantity : 
                       type === 'out' ? currentStock - quantity : quantity;
      
      await tx.update(materials).set({ stock: newStock.toString() }).where(eq(materials.id, id));
      await tx.insert(inventoryLogs).values({
        materialId: id,
        type,
        quantity: quantity.toString(),
        referenceId: refId,
        notes,
      });
    });
  }

  async getInventoryLogs(): Promise<any[]> {
    return await db.select({
      log: inventoryLogs,
      material: materials,
    }).from(inventoryLogs)
      .innerJoin(materials, eq(inventoryLogs.materialId, materials.id))
      .orderBy(desc(inventoryLogs.createdAt))
      .limit(100);
  }

  async getProducts(): Promise<any[]> {
    const prods = await db.select().from(products).orderBy(products.name);
    const results = [];
    for (const p of prods) {
      const steps = await db.select().from(productionSteps).where(eq(productionSteps.productId, p.id)).orderBy(productionSteps.sequence);
      const mats = await db.select({
        id: productMaterials.id,
        materialId: productMaterials.materialId,
        quantityNeeded: productMaterials.quantityNeeded,
        materialName: materials.name,
        unit: materials.unit,
      }).from(productMaterials)
        .innerJoin(materials, eq(productMaterials.materialId, materials.id))
        .where(eq(productMaterials.productId, p.id));
      results.push({ ...p, steps, materials: mats });
    }
    return results;
  }

  async createProduct(p: any): Promise<any> {
    return await db.transaction(async (tx) => {
      const [newProd] = await tx.insert(products).values({ name: p.name, description: p.description }).returning();
      if (p.steps && p.steps.length > 0) {
        for (const s of p.steps) {
          await tx.insert(productionSteps).values({ 
            name: s.name, 
            sequence: Number(s.sequence), 
            pieceRate: Number(s.pieceRate), 
            productId: newProd.id 
          });
        }
      }
      if (p.materials && p.materials.length > 0) {
        for (const m of p.materials) {
          await tx.insert(productMaterials).values({ 
            materialId: Number(m.materialId), 
            quantityNeeded: String(m.quantityNeeded), 
            productId: newProd.id 
          });
        }
      }
      return newProd;
    });
  }

  async updateProduct(id: number, p: any): Promise<any> {
    const [res] = await db.update(products).set({ name: p.name, description: p.description, active: p.active }).where(eq(products.id, id)).returning();
    return res;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(productMaterials).where(eq(productMaterials.productId, id));
    await db.delete(productionSteps).where(eq(productionSteps.productId, id));
    await db.delete(products).where(eq(products.id, id));
  }

  async getOrders(): Promise<any[]> {
    const rows = await db.select({
      order: orders,
      customer: customers,
    }).from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .orderBy(desc(orders.createdAt));

    const results = [];
    for (const row of rows) {
      const items = await db.select({
        item: orderItems,
        product: products,
      }).from(orderItems)
        .innerJoin(products, eq(orderItems.productId, products.id))
        .where(eq(orderItems.orderId, row.order.id));
      results.push({ ...row.order, customer: row.customer, items });
    }
    return results;
  }

  async getOrderById(id: number): Promise<any> {
    const [row] = await db.select({ order: orders, customer: customers })
      .from(orders).innerJoin(customers, eq(orders.customerId, customers.id))
      .where(eq(orders.id, id));
    if (!row) return null;

    const items = await db.select({
      item: orderItems,
      product: products,
    }).from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, id));
    
    return { ...row.order, customer: row.customer, items };
  }

  async createOrder(o: any): Promise<any> {
    return await db.transaction(async (tx) => {
      const [newOrder] = await tx.insert(orders).values({
        customerId: Number(o.customerId),
        orderNumber: o.orderNumber,
        totalPrice: 0,
        status: 'pending',
        deadline: o.deadline ? new Date(o.deadline) : null,
      }).returning();

      let total = 0;
      for (const item of o.items) {
        await tx.insert(orderItems).values({
          orderId: newOrder.id,
          productId: Number(item.productId),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
        });
        total += Number(item.quantity) * Number(item.unitPrice);
      }
      
      const [updated] = await tx.update(orders).set({ totalPrice: total }).where(eq(orders.id, newOrder.id)).returning();
      return updated;
    });
  }

  async updateOrderStatus(id: number, status: string): Promise<any> {
    const [updated] = await db.update(orders).set({ status }).where(eq(orders.id, id)).returning();
    return updated;
  }

  async getTasks(): Promise<any[]> {
    const result = await db.select({
      task: tasks,
      worker: workers,
      step: productionSteps,
      product: products,
    }).from(tasks)
      .innerJoin(workers, eq(tasks.workerId, workers.id))
      .innerJoin(productionSteps, eq(tasks.stepId, productionSteps.id))
      .innerJoin(products, eq(productionSteps.productId, products.id))
      .orderBy(desc(tasks.id));
    
    return result.map(r => ({
      ...r.task,
      worker: r.worker,
      step: r.step,
      product: r.product,
    }));
  }

  async createTask(t: any): Promise<any> {
    const [res] = await db.insert(tasks).values({
      orderItemId: Number(t.orderItemId),
      stepId: Number(t.stepId),
      workerId: Number(t.workerId),
      targetQuantity: Number(t.targetQuantity),
      status: 'pending',
    }).returning();
    return res;
  }

  async updateTaskProgress(id: number, updates: any): Promise<any> {
    const task = await db.select().from(tasks).where(eq(tasks.id, id));
    const completed = Number(updates.completedQuantity);
    const reject = Number(updates.rejectQuantity ?? task[0]?.rejectQuantity ?? 0);
    const target = task[0]?.targetQuantity ?? 0;
    const status = completed >= target ? 'completed' : completed > 0 ? 'in_progress' : updates.status ?? task[0]?.status;

    const [updated] = await db.update(tasks).set({
      completedQuantity: completed,
      rejectQuantity: reject,
      status,
      startDate: completed > 0 && !task[0]?.startDate ? new Date() : task[0]?.startDate,
      endDate: status === 'completed' ? new Date() : null,
    }).where(eq(tasks.id, id)).returning();
    return updated;
  }

  async getWorkers(): Promise<Worker[]> {
    return await db.select().from(workers).orderBy(workers.name);
  }

  async createWorker(w: any): Promise<Worker> {
    const [res] = await db.insert(workers).values(w).returning();
    return res;
  }

  async updateWorker(id: number, w: any): Promise<Worker> {
    const [res] = await db.update(workers).set(w).where(eq(workers.id, id)).returning();
    return res;
  }

  async deleteWorker(id: number): Promise<void> {
    await db.update(workers).set({ active: false }).where(eq(workers.id, id));
  }

  async getPayments(): Promise<any[]> {
    return await db.select({
      payment: payments,
      worker: workers,
    }).from(payments)
      .innerJoin(workers, eq(payments.workerId, workers.id))
      .orderBy(desc(payments.paymentDate));
  }

  async createPayment(p: any): Promise<Payment> {
    const [res] = await db.insert(payments).values({
      workerId: Number(p.workerId),
      amount: Number(p.amount),
      type: p.type ?? 'salary',
      notes: p.notes,
    }).returning();
    return res;
  }

  async getPayrollSummary(): Promise<any[]> {
    const allWorkers = await db.select().from(workers).where(eq(workers.active, true));
    const results = [];

    for (const w of allWorkers) {
      // Calculate earned from tasks
      const workerTasks = await db.select({
        task: tasks,
        step: productionSteps,
      }).from(tasks)
        .innerJoin(productionSteps, eq(tasks.stepId, productionSteps.id))
        .where(eq(tasks.workerId, w.id));
      
      const totalEarned = workerTasks.reduce((sum, t) => {
        return sum + (t.task.completedQuantity * t.step.pieceRate);
      }, 0);

      // Calculate total paid
      const workerPayments = await db.select().from(payments).where(eq(payments.workerId, w.id));
      const totalPaid = workerPayments.reduce((sum, p) => sum + p.amount, 0);
      const salaryPaid = workerPayments.filter(p => p.type === 'salary').reduce((sum, p) => sum + p.amount, 0);
      const advancePaid = workerPayments.filter(p => p.type === 'advance').reduce((sum, p) => sum + p.amount, 0);

      results.push({
        worker: w,
        totalEarned,
        totalPaid,
        salaryPaid,
        advancePaid,
        balance: totalEarned - totalPaid,
        taskCount: workerTasks.length,
      });
    }

    return results;
  }

  async getAnalytics(): Promise<any> {
    // Production by step
    const tasksByStep = await db.select({
      stepName: productionSteps.name,
      totalCompleted: sql<number>`SUM(${tasks.completedQuantity})`,
      totalReject: sql<number>`SUM(${tasks.rejectQuantity})`,
    }).from(tasks)
      .innerJoin(productionSteps, eq(tasks.stepId, productionSteps.id))
      .groupBy(productionSteps.name);

    // Orders by status
    const ordersByStatus = await db.select({
      status: orders.status,
      count: sql<number>`count(*)`,
      total: sql<number>`SUM(${orders.totalPrice})`,
    }).from(orders).groupBy(orders.status);

    // Worker performance
    const workerPerformance = await db.select({
      workerName: workers.name,
      totalCompleted: sql<number>`SUM(${tasks.completedQuantity})`,
      totalReject: sql<number>`SUM(${tasks.rejectQuantity})`,
    }).from(tasks)
      .innerJoin(workers, eq(tasks.workerId, workers.id))
      .groupBy(workers.name);

    // Top products
    const productOrders = await db.select({
      productName: products.name,
      totalQty: sql<number>`SUM(${orderItems.quantity})`,
      totalRevenue: sql<number>`SUM(${orderItems.quantity} * ${orderItems.unitPrice})`,
    }).from(orderItems)
      .innerJoin(products, eq(orderItems.productId, products.id))
      .groupBy(products.name)
      .orderBy(sql`SUM(${orderItems.quantity}) DESC`);

    return {
      tasksByStep,
      ordersByStatus,
      workerPerformance,
      productOrders,
    };
  }
}

export const storage = new DatabaseStorage();
