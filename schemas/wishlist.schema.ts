import { z } from "zod";

export const wishlistSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(50, "Name must be less than 50 characters"),
  description: z
    .string()
    .max(200, "Description must be less than 200 characters")
    .nullable()
    .optional(),
  isDefault: z.boolean().optional(),
});

export const createWishlistSchema = wishlistSchema;

export const updateWishlistSchema = wishlistSchema.partial();

export type WishlistInput = z.infer<typeof wishlistSchema>;
export type CreateWishlistSchemaInput = z.infer<typeof createWishlistSchema>;
export type UpdateWishlistSchemaInput = z.infer<typeof updateWishlistSchema>;
