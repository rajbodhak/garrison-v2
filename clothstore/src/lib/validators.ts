import { z } from "zod";

export const productInput = z.object({
  name: z.string().min(2).max(150),
  description: z.string().max(3000).optional().nullable(),
  price: z.number().int().positive(),
  mrp: z.number().int().positive().optional().nullable(),
  categoryId: z.string().min(1),
  images: z.array(z.string().url()).max(8).default([]),
  sizes: z.array(z.string().min(1).max(10)).max(12).default([]),
  stock: z.number().int().min(0).max(100000).default(1),
  isActive: z.boolean().default(true),
});
// For edits: only the fields that were sent are changed. No defaults here, otherwise a small
// edit like "mark out of stock" could reset the photos, sizes or hidden state.
export const productPatch = z.object({
  name: z.string().min(2).max(150).optional(),
  description: z.string().max(3000).nullable().optional(),
  price: z.number().int().positive().optional(),
  mrp: z.number().int().positive().nullable().optional(),
  categoryId: z.string().min(1).optional(),
  images: z.array(z.string().url()).max(8).optional(),
  sizes: z.array(z.string().min(1).max(10)).max(12).optional(),
  stock: z.number().int().min(0).max(100000).optional(),
  isActive: z.boolean().optional(),
});

export const categoryInput = z.object({
  name: z.string().min(2).max(60),
  parentId: z.string().optional().nullable(),
  sortOrder: z.number().int().optional(),
});

export const orderInput = z.object({
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  note: z.string().max(500).optional(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        size: z.string().min(1).max(10),
        qty: z.number().int().min(1).max(20),
      })
    )
    .min(1)
    .max(50),
});

// Order progress and payment are separate. Send either one, or both.
export const orderUpdateInput = z
  .object({
    status: z.enum(["CONFIRMED", "DELIVERED", "CANCELLED"]).optional(),
    paymentStatus: z.enum(["UNPAID", "COD", "PAID"]).optional(),
  })
  .refine((d) => d.status || d.paymentStatus, { message: "Nothing to update" });