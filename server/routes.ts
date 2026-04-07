import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // === DASHBOARD ===
  app.get('/api/dashboard/stats', async (req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // === ANALYTICS ===
  app.get('/api/analytics', async (req, res) => {
    try {
      res.json(await storage.getAnalytics());
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  // === CUSTOMERS ===
  app.get('/api/customers', async (req, res) => {
    res.json(await storage.getCustomers());
  });

  app.post('/api/customers', async (req, res) => {
    try {
      const input = z.object({ name: z.string(), email: z.string().optional(), phone: z.string().optional(), address: z.string().optional() }).parse(req.body);
      res.status(201).json(await storage.createCustomer(input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put('/api/customers/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = z.object({ name: z.string(), email: z.string().optional(), phone: z.string().optional(), address: z.string().optional() }).parse(req.body);
      res.json(await storage.updateCustomer(id, input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.delete('/api/customers/:id', async (req, res) => {
    try {
      await storage.deleteCustomer(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // === MATERIALS ===
  app.get('/api/materials', async (req, res) => {
    res.json(await storage.getMaterials());
  });

  app.post('/api/materials', async (req, res) => {
    try {
      const input = z.object({
        name: z.string(),
        unit: z.string(),
        stock: z.coerce.number().optional().default(0),
        minStock: z.coerce.number().optional().default(0),
        pricePerUnit: z.coerce.number(),
      }).parse(req.body);
      res.status(201).json(await storage.createMaterial({ ...input, stock: String(input.stock), minStock: String(input.minStock) }));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put('/api/materials/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = z.object({
        name: z.string(),
        unit: z.string(),
        minStock: z.coerce.number().optional(),
        pricePerUnit: z.coerce.number(),
      }).parse(req.body);
      res.json(await storage.updateMaterial(id, { ...input, minStock: String(input.minStock ?? 0) }));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.delete('/api/materials/:id', async (req, res) => {
    try {
      await storage.deleteMaterial(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.post('/api/materials/:id/logs', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = z.object({ type: z.enum(['in', 'out', 'adjustment']), quantity: z.coerce.number(), notes: z.string().optional() }).parse(req.body);
      await storage.updateMaterialStock(id, input.quantity, input.type, undefined, input.notes);
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.get('/api/inventory-logs', async (req, res) => {
    res.json(await storage.getInventoryLogs());
  });

  // === PRODUCTS ===
  app.get('/api/products', async (req, res) => {
    res.json(await storage.getProducts());
  });

  app.post('/api/products', async (req, res) => {
    try {
      const input = z.object({
        name: z.string(),
        description: z.string().optional(),
        steps: z.array(z.object({ name: z.string(), sequence: z.coerce.number(), pieceRate: z.coerce.number() })),
        materials: z.array(z.object({ materialId: z.coerce.number(), quantityNeeded: z.coerce.number() })).optional(),
      }).parse(req.body);
      res.status(201).json(await storage.createProduct(input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put('/api/products/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = z.object({ name: z.string(), description: z.string().optional(), active: z.boolean().optional() }).parse(req.body);
      res.json(await storage.updateProduct(id, input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.delete('/api/products/:id', async (req, res) => {
    try {
      await storage.deleteProduct(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // === ORDERS ===
  app.get('/api/orders', async (req, res) => {
    res.json(await storage.getOrders());
  });

  app.get('/api/orders/:id', async (req, res) => {
    const data = await storage.getOrderById(Number(req.params.id));
    if (!data) return res.status(404).json({ message: 'Not found' });
    res.json(data);
  });

  app.post('/api/orders', async (req, res) => {
    try {
      const input = z.object({
        customerId: z.coerce.number(),
        orderNumber: z.string(),
        deadline: z.string().optional(),
        items: z.array(z.object({ productId: z.coerce.number(), quantity: z.coerce.number(), unitPrice: z.coerce.number() })),
      }).parse(req.body);
      res.status(201).json(await storage.createOrder(input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.patch('/api/orders/:id/status', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { status } = z.object({ status: z.string() }).parse(req.body);
      res.json(await storage.updateOrderStatus(id, status));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // === TASKS (PRODUCTION) ===
  app.get('/api/tasks', async (req, res) => {
    res.json(await storage.getTasks());
  });

  app.post('/api/tasks', async (req, res) => {
    try {
      const input = z.object({
        orderItemId: z.coerce.number(),
        stepId: z.coerce.number(),
        workerId: z.coerce.number(),
        targetQuantity: z.coerce.number(),
      }).parse(req.body);
      res.status(201).json(await storage.createTask(input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.patch('/api/tasks/:id/progress', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = z.object({
        completedQuantity: z.coerce.number(),
        rejectQuantity: z.coerce.number().optional(),
        status: z.string().optional(),
      }).parse(req.body);
      res.json(await storage.updateTaskProgress(id, input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // === WORKERS ===
  app.get('/api/workers', async (req, res) => {
    res.json(await storage.getWorkers());
  });

  app.post('/api/workers', async (req, res) => {
    try {
      const input = z.object({ name: z.string(), phone: z.string().optional(), specialty: z.string().optional(), active: z.boolean().optional() }).parse(req.body);
      res.status(201).json(await storage.createWorker(input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.put('/api/workers/:id', async (req, res) => {
    try {
      const id = Number(req.params.id);
      const input = z.object({ name: z.string(), phone: z.string().optional(), specialty: z.string().optional(), active: z.boolean().optional() }).parse(req.body);
      res.json(await storage.updateWorker(id, input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.delete('/api/workers/:id', async (req, res) => {
    try {
      await storage.deleteWorker(Number(req.params.id));
      res.json({ success: true });
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  // === PAYMENTS / PAYROLL ===
  app.get('/api/payments', async (req, res) => {
    res.json(await storage.getPayments());
  });

  app.post('/api/payments', async (req, res) => {
    try {
      const input = z.object({ workerId: z.coerce.number(), amount: z.coerce.number(), type: z.enum(['salary', 'bonus', 'advance']).default('salary'), notes: z.string().optional() }).parse(req.body);
      res.status(201).json(await storage.createPayment(input));
    } catch (e: any) {
      res.status(400).json({ message: e.message });
    }
  });

  app.get('/api/payroll/summary', async (req, res) => {
    try {
      res.json(await storage.getPayrollSummary());
    } catch (e: any) {
      res.status(500).json({ message: e.message });
    }
  });

  return httpServer;
}
