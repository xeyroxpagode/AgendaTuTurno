import { z } from "zod";

/**
 * H10 · Media privada (TP22).
 *
 * Límites ratificados como iniciales y revisables por cuota:
 *  · original <= 5 MB, <= 4096 px por lado y <= 16 MP, JPEG/PNG/WebP;
 *  · 1 portada del negocio, 1 retrato por profesional, 1 foto por SKU;
 *  · hasta 6 trabajos PUBLICADOS por profesional.
 * Los bytes viven en Storage privado; aquí sólo viaja metadata.
 */
export const MEDIA_MAX_BYTES = 5 * 1024 * 1024;
export const MEDIA_MAX_SIDE = 4096;
export const MEDIA_MAX_PIXELS = 16_000_000;
export const MEDIA_MAX_PUBLISHED_WORKS = 6;

export const mediaMimeTypes = ["image/jpeg", "image/png", "image/webp"] as const;
export const mediaAssetKinds = ["COVER", "PORTRAIT", "WORK", "SKU"] as const;

export const mediaAssetIntentSchema = z.object({
  kind: z.enum(mediaAssetKinds),
  /** Sólo para WORK/PORTRAIT: el profesional dueño del asset. */
  staffMemberId: z.string().uuid().optional(),
  mimeType: z.enum(mediaMimeTypes),
  bytes: z.number().int().min(1).max(MEDIA_MAX_BYTES),
  width: z.number().int().min(1).max(MEDIA_MAX_SIDE),
  height: z.number().int().min(1).max(MEDIA_MAX_SIDE),
  checksumSha256: z.string().regex(/^[0-9a-f]{64}$/),
  altText: z.string().trim().max(200).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.width * value.height > MEDIA_MAX_PIXELS) {
    ctx.addIssue({ code: "custom", path: ["width"], message: "La imagen supera los 16 megapíxeles" });
  }
  if ((value.kind === "WORK" || value.kind === "PORTRAIT") && !value.staffMemberId) {
    ctx.addIssue({ code: "custom", path: ["staffMemberId"], message: "Indicá el profesional del contenido" });
  }
  if ((value.kind === "COVER" || value.kind === "SKU") && value.staffMemberId) {
    ctx.addIssue({ code: "custom", path: ["staffMemberId"], message: "Ese contenido pertenece al negocio" });
  }
});
export type MediaAssetIntent = z.infer<typeof mediaAssetIntentSchema>;

export const workItemCreateSchema = z.object({
  assetId: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
  altText: z.string().trim().min(1).max(200),
  serviceId: z.string().uuid().optional(),
}).strict();
export type WorkItemCreateInput = z.infer<typeof workItemCreateSchema>;

export const workItemUpdateSchema = z.object({
  expectedRevision: z.number().int().positive(),
  title: z.string().trim().min(1).max(120).optional(),
  altText: z.string().trim().min(1).max(200).optional(),
  published: z.boolean().optional(),
  sortOrder: z.number().int().min(0).max(1000).optional(),
  serviceId: z.string().uuid().nullable().optional(),
}).strict();
export type WorkItemUpdateInput = z.infer<typeof workItemUpdateSchema>;
