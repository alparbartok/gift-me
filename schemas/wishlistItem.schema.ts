import { z } from "zod";
import { ITEM_CATEGORIES, DEFAULT_CURRENCY } from "@/config/constants";

export const priceHintSchema = z
  .object({
    min: z.number().positive().nullable(),
    max: z.number().positive().nullable(),
    exactPrice: z.number().positive().nullable(),
    currency: z.string(),
  })
  .refine(
    (data) => {
      if (data.min !== null && data.max !== null) {
        return data.max >= data.min;
      }
      return true;
    },
    { message: "Maximum price must be greater than minimum price" }
  );

export const wishlistItemSchema = z.object({
  title: z
    .string()
    .min(1, "Title is required")
    .max(100, "Title must be less than 100 characters"),
  description: z
    .string()
    .max(1000, "Description must be less than 1000 characters")
    .nullable()
    .optional(),
  shortNote: z
    .string()
    .max(200, "Note must be less than 200 characters")
    .nullable()
    .optional(),
  imageUrls: z.array(z.string().url()).max(5, "Maximum 5 images allowed").optional(),
  externalLinks: z
    .array(
      z
        .string()
        .transform((val) => val.trim())
        .refine(
          (val) => val === "" || /^https?:\/\/.+/.test(val),
          "Please enter a valid URL starting with http:// or https://"
        )
    )
    .transform((arr) => arr.filter((url) => url !== ""))
    .refine((arr) => arr.length <= 3, "Maximum 3 links allowed")
    .optional(),
  priceHint: priceHintSchema.nullable().optional(),
  priority: z.number().min(1).max(10).optional(),
  category: z.string().nullable().optional(),
  isMoneyGift: z.boolean().optional(),
  targetAmount: z.number().positive().nullable().optional(),
});

export const createWishlistItemSchema = wishlistItemSchema;

export const updateWishlistItemSchema = wishlistItemSchema.partial();

export type WishlistItemInput = z.infer<typeof wishlistItemSchema>;
export type CreateWishlistItemInput = z.infer<typeof createWishlistItemSchema>;
export type UpdateWishlistItemInput = z.infer<typeof updateWishlistItemSchema>;
