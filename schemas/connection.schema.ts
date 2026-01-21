import { z } from "zod";
import { SHARE_CODE_LENGTH, SHARE_CODE_CHARS } from "@/config/constants";

export const addConnectionByCodeSchema = z.object({
  shareCode: z
    .string()
    .length(SHARE_CODE_LENGTH, `Share code must be ${SHARE_CODE_LENGTH} characters`)
    .regex(
      new RegExp(`^[${SHARE_CODE_CHARS}]+$`),
      "Invalid share code format"
    )
    .transform((val) => val.toUpperCase()),
});

export const addConnectionByEmailSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

export type AddConnectionByCodeInput = z.infer<typeof addConnectionByCodeSchema>;
export type AddConnectionByEmailInput = z.infer<typeof addConnectionByEmailSchema>;
