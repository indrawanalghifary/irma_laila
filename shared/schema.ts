import { pgTable, text, serial, integer, boolean, timestamp, decimal } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const materials = pgTable("materials", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  unit: text("unit").notNull(), // e.g., 'meter', 'kg', 'pcs'
  stock: decimal("stock", { precision: 10, scale: 2 }).default("0").notNull(),
  minStock: decimal("min_stock", { precision: 10, scale: 2 }).default("0").notNull(),
  pricePerUnit: integer("price_per_unit").notNull(),
});

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Bill of Materials: Materials needed for 1 unit of product
export const productMaterials = pgTable("product_materials", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  materialId: integer("material_id").references(() => materials.id).notNull(),
  quantityNeeded: decimal("quantity_needed", { precision: 10, scale: 3 }).notNull(),
});

// Production Steps for a product (e.g., Potong, Jahit, Finishing)
export const productionSteps = pgTable("production_steps", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  name: text("name").notNull(),
  sequence: integer("sequence").notNull(),
  pieceRate: integer("piece_rate").notNull(), // Price per piece for this specific step
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => customers.id).notNull(),
  orderNumber: text("order_number").notNull().unique(),
  status: text("status").notNull().default('pending'), // 'pending', 'processing', 'completed', 'cancelled'
  totalPrice: integer("total_price").notNull(),
  deadline: timestamp("deadline"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id).notNull(),
  productId: integer("product_id").references(() => products.id).notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: integer("unit_price").notNull(),
});

export const workers = pgTable("workers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  specialty: text("specialty"), // e.g., 'Tukang Potong', 'Penjahit'
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Production Tasks (Jobs) assigned for a specific order item and step
export const tasks = pgTable("tasks", {
  id: serial("id").primaryKey(),
  orderItemId: integer("order_item_id").references(() => orderItems.id).notNull(),
  stepId: integer("step_id").references(() => productionSteps.id).notNull(),
  workerId: integer("worker_id").references(() => workers.id).notNull(),
  targetQuantity: integer("target_quantity").notNull(),
  completedQuantity: integer("completed_quantity").default(0).notNull(),
  rejectQuantity: integer("reject_quantity").default(0).notNull(),
  status: text("status").notNull().default('pending'), // 'pending', 'in_progress', 'completed'
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
});

export const inventoryLogs = pgTable("inventory_logs", {
  id: serial("id").primaryKey(),
  materialId: integer("material_id").references(() => materials.id).notNull(),
  type: text("type").notNull(), // 'in' (purchase), 'out' (production), 'adjustment'
  quantity: decimal("quantity", { precision: 10, scale: 3 }).notNull(),
  referenceId: text("reference_id"), // e.g., taskId or purchaseId
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  workerId: integer("worker_id").references(() => workers.id).notNull(),
  amount: integer("amount").notNull(),
  type: text("type").notNull().default('salary'), // 'salary', 'bonus', 'advance'
  paymentDate: timestamp("payment_date").defaultNow().notNull(),
  notes: text("notes"),
});

// === RELATIONS ===

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, { fields: [orderItems.productId], references: [products.id] }),
  tasks: many(tasks),
}));

export const productsRelations = relations(products, ({ many }) => ({
  steps: many(productionSteps),
  materials: many(productMaterials),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  worker: one(workers, { fields: [tasks.workerId], references: [workers.id] }),
  step: one(productionSteps, { fields: [tasks.stepId], references: [productionSteps.id] }),
  orderItem: one(orderItems, { fields: [tasks.orderItemId], references: [orderItems.id] }),
}));

// === SCHEMAS & TYPES ===

export const insertCustomerSchema = createInsertSchema(customers).omit({ id: true, createdAt: true });
export const insertMaterialSchema = createInsertSchema(materials).omit({ id: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });
export const insertTaskSchema = createInsertSchema(tasks).omit({ id: true, startDate: true, endDate: true, completedQuantity: true, rejectQuantity: true, status: true });
export const insertWorkerSchema = createInsertSchema(workers).omit({ id: true, createdAt: true });
export const insertPaymentSchema = createInsertSchema(payments).omit({ id: true, paymentDate: true });

export type Customer = typeof customers.$inferSelect;
export type Material = typeof materials.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type Task = typeof tasks.$inferSelect;
export type Worker = typeof workers.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type ProductionStep = typeof productionSteps.$inferSelect;
