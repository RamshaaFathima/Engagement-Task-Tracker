import { z } from "zod";

export const savePhoneSchema = z.object({
  phone_number: z
    .string()
    .regex(
      /^\+[1-9]\d{7,14}$/,
      "Phone number must be in E.164 format (e.g. +919876543210)"
    ),
});

export const verifyPhoneSchema = z.object({
  code: z
    .string()
    .length(6, "Code must be exactly 6 digits")
    .regex(/^\d{6}$/, "Code must be digits only"),
});

export type SavePhoneInput = z.infer<typeof savePhoneSchema>;
export type VerifyPhoneInput = z.infer<typeof verifyPhoneSchema>;
