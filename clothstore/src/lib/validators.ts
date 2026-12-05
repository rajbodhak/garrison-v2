import { z } from "zod";

export const productInput = z.object({
  name: z.string().min(2).max(150),
  description: z.string().max(3000).optional().nullable(),
  price: z.number().int().positive(),
  mrp: z.number().int().positive().optional().nullable(),
  categoryId: z.string().min(1),
  images: z.array(z.string().url()).max(8).default([]),
  sizes: z.array(z.string().min(1).max(10)).max(12).default([]),
  inStock: z.boolean().default(true),
  isActive: z.boolean().default(true),
});
export const productPatch = productInput.partial();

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

export const orderUpdateInput = z
  .object({
    status: z.enum(["CONFIRMED", "DELIVERED", "CANCELLED"]).optional(),
    paymentStatus: z.enum(["UNPAID", "COD", "PAID"]).optional(),
  })
  .refine((d) => d.status || d.paymentStatus, { message: "Nothing to update" });