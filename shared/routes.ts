import { z } from 'zod';
import { 
  insertCustomerSchema,
  insertMaterialSchema,
  insertProductSchema,
  insertOrderSchema,
  insertTaskSchema,
  insertWorkerSchema,
  insertPaymentSchema,
  customers,
  materials,
  products,
  orders,
  orderItems,
  tasks,
  workers,
  payments,
  productionSteps,
  productMaterials,
  inventoryLogs
} from './schema';

export * from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

export const api = {
  dashboard: {
    stats: {
      method: 'GET' as const,
      path: '/api/dashboard/stats' as const,
      responses: {
        200: z.object({
          totalOrders: z.number(),
          activeTasks: z.number(),
          lowStockMaterials: z.number(),
          monthlyRevenue: z.number(),
          monthlyExpense: z.number(),
        }),
      }
    }
  },
  customers: {
    list: {
      method: 'GET' as const,
      path: '/api/customers' as const,
      responses: { 200: z.array(z.custom<typeof customers.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/customers' as const,
      input: insertCustomerSchema,
      responses: { 201: z.custom<typeof customers.$inferSelect>(), 400: errorSchemas.validation },
    }
  },
  materials: {
    list: {
      method: 'GET' as const,
      path: '/api/materials' as const,
      responses: { 200: z.array(z.custom<typeof materials.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/materials' as const,
      input: insertMaterialSchema,
      responses: { 201: z.custom<typeof materials.$inferSelect>(), 400: errorSchemas.validation },
    },
    addLog: {
      method: 'POST' as const,
      path: '/api/materials/:id/logs' as const,
      input: z.object({
        type: z.enum(['in', 'out', 'adjustment']),
        quantity: z.coerce.number(),
        notes: z.string().optional(),
      }),
      responses: { 200: z.any() }
    }
  },
  products: {
    list: {
      method: 'GET' as const,
      path: '/api/products' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/products' as const,
      input: z.object({
        name: z.string(),
        description: z.string().optional(),
        steps: z.array(z.object({
          name: z.string(),
          sequence: z.number(),
          pieceRate: z.number(),
        })),
        materials: z.array(z.object({
          materialId: z.number(),
          quantityNeeded: z.number(),
        })).optional(),
      }),
      responses: { 201: z.any(), 400: errorSchemas.validation },
    }
  },
  orders: {
    list: {
      method: 'GET' as const,
      path: '/api/orders' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/orders' as const,
      input: z.object({
        customerId: z.number(),
        orderNumber: z.string(),
        deadline: z.string().optional(),
        items: z.array(z.object({
          productId: z.number(),
          quantity: z.number(),
          unitPrice: z.number(),
        })),
      }),
      responses: { 201: z.any(), 400: errorSchemas.validation },
    }
  },
  tasks: {
    list: {
      method: 'GET' as const,
      path: '/api/tasks' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tasks' as const,
      input: insertTaskSchema,
      responses: { 201: z.any() },
    },
    updateProgress: {
      method: 'PATCH' as const,
      path: '/api/tasks/:id/progress' as const,
      input: z.object({
        completedQuantity: z.number(),
        rejectQuantity: z.number().optional(),
        status: z.string().optional(),
      }),
      responses: { 200: z.any() }
    }
  },
  workers: {
    list: {
      method: 'GET' as const,
      path: '/api/workers' as const,
      responses: { 200: z.array(z.custom<typeof workers.$inferSelect>()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/workers' as const,
      input: insertWorkerSchema,
      responses: { 201: z.custom<typeof workers.$inferSelect>() },
    }
  },
  payments: {
    list: {
      method: 'GET' as const,
      path: '/api/payments' as const,
      responses: { 200: z.array(z.any()) },
    },
    create: {
      method: 'POST' as const,
      path: '/api/payments' as const,
      input: insertPaymentSchema,
      responses: { 201: z.any() },
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
