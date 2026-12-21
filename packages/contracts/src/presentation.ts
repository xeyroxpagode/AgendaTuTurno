import { z } from "zod";

/**
 * H10 · Presentación comercial del negocio (TP25).
 * Campos ya existentes en `business.businesses`; la mutación es explícita,
 * revisada y auditada. La portada es un asset COVER READY del mismo negocio.
 */
export const businessPresentationSchema = z.object({
  expectedVersion: z.number().int().positive(),
  tagline: z.string().trim().max(160).nullable().optional(),
  locationLabel: z.string().trim().max(200).nullable().optional(),
  publicPhone: z.string().trim().max(40).nullable().optional(),
  publicWhatsapp: z.string().trim().max(40).nullable().optional(),
  publicInstagram: z.string().trim().max(80).nullable().optional(),
  coverAssetId: z.string().uuid().nullable().optional(),
}).strict().refine((value) => Object.keys(value).some((key) => key !== "expectedVersion"), { message: "Indicá al menos un cambio" });
export type BusinessPresentationInput = z.infer<typeof businessPresentationSchema>;
