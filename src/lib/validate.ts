import { z } from "zod";

export const dateStr = z
  .string({ required_error: "សូមជ្រើសរើសថ្ងៃ" })
  .regex(/^\d{4}-\d{2}-\d{2}$/, "ថ្ងៃមិនត្រឹមត្រូវ")
  .refine((s) => {
    const d = new Date(s + "T00:00:00Z");
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && d.getUTCFullYear() >= 2000 && d.getUTCFullYear() <= 2100;
  }, "ថ្ងៃមិនត្រឹមត្រូវ");

export const optDate = z
  .union([dateStr, z.literal(""), z.null()])
  .optional()
  .transform((v) => (v ? v : null));

export const optText = (max = 500) =>
  z
    .union([z.string().max(max, `អត្ថបទវែងពេក (អតិបរមា ${max} តួអក្សរ)`), z.null()])
    .optional()
    .transform((v) => (v && v.trim() ? v.trim() : null));

export const reqText = (label: string, max = 150) =>
  z
    .string({ required_error: `សូមបញ្ចូល${label}` })
    .trim()
    .min(1, `សូមបញ្ចូល${label}`)
    .max(max, `${label}វែងពេក`);

export const money = (label = "ចំនួនទឹកប្រាក់") =>
  z.number({ invalid_type_error: `${label}មិនត្រឹមត្រូវ`, required_error: `សូមបញ្ចូល${label}` }).finite().min(0, `${label}មិនអាចអវិជ្ជមានទេ`).max(1e12, `${label}ធំពេក`);

export const id = z.number().int().positive();
export const optId = z
  .union([z.number().int().positive(), z.null()])
  .optional()
  .transform((v) => v ?? null);
