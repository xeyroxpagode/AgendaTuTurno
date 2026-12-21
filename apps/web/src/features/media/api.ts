import { api } from "@/lib/api/client";

/** Cliente de media H10 (TP25): metadata por la API; bytes por URL firmada. */

export type MediaAsset = { id: string; kind: "COVER" | "PORTRAIT" | "WORK" | "SKU"; status: string; objectKey: string; revision: number; bytes: number };
export type PortfolioItem = {
  id: string; staffMemberId: string; assetId: string; serviceId: string | null;
  title: string; altText: string; sortOrder: number; published: boolean; revision: number;
  mimeType: string; width: number; height: number; bytes: number; assetStatus: string;
};
export type Presentation = {
  id: string; displayName: string; tagline: string | null; locationLabel: string | null;
  publicPhone: string | null; publicWhatsapp: string | null; publicInstagram: string | null;
  coverAssetId: string | null; coverUrl: string | null; version: number;
};
export type PublicWork = { workId: string; staffMemberId: string; professionalName: string; title: string; altText: string; width: number; height: number; url: string };

export const mediaApi = {
  presentation: () => api<Presentation>("/v1/media/presentation"),
  updatePresentation: (input: Partial<Omit<Presentation, "id" | "displayName" | "coverUrl">> & { expectedVersion: number }) =>
    api<Presentation>("/v1/media/presentation", { method: "PATCH", operationId: crypto.randomUUID(), body: JSON.stringify(input) }),
  portfolio: (staffMemberId?: string) => api<{ items: PortfolioItem[] }>(`/v1/media/portfolio${staffMemberId ? `?staffMemberId=${staffMemberId}` : ""}`),
  reserve: (input: { kind: "COVER" | "PORTRAIT" | "WORK" | "SKU"; staffMemberId?: string; mimeType: string; bytes: number; width: number; height: number; checksumSha256: string; altText?: string }) =>
    api<MediaAsset>("/v1/media/assets", { method: "POST", operationId: crypto.randomUUID(), body: JSON.stringify(input) }),
  uploadIntent: (assetId: string) => api<{ assetId: string; path: string; token: string }>(`/v1/media/assets/${assetId}/upload-intent`, { method: "POST", operationId: crypto.randomUUID(), body: "{}" }),
  finalize: (assetId: string) => api<{ assetId: string; status: string; derivedKey: string; replayed: boolean }>(`/v1/media/assets/${assetId}/finalize`, { method: "POST", operationId: crypto.randomUUID(), body: "{}" }),
  createWork: (input: { assetId: string; title: string; altText: string; serviceId?: string }) =>
    api<{ id: string; revision: number }>("/v1/media/portfolio", { method: "POST", operationId: crypto.randomUUID(), body: JSON.stringify(input) }),
  updateWork: (id: string, input: { expectedRevision: number; published?: boolean; sortOrder?: number; title?: string; altText?: string }) =>
    api<{ id: string; revision: number }>(`/v1/media/portfolio/${id}`, { method: "PATCH", operationId: crypto.randomUUID(), body: JSON.stringify(input) }),
  moveWork: (id: string, input: { expectedRevision: number; direction: "UP" | "DOWN" }) =>
    api<{ moved: boolean }>(`/v1/media/portfolio/${id}/move`, { method: "POST", operationId: crypto.randomUUID(), body: JSON.stringify(input) }),
  retire: (assetId: string, expectedRevision: number) =>
    api<{ assetId: string; status: string }>(`/v1/media/assets/${assetId}/retire`, { method: "POST", operationId: crypto.randomUUID(), body: JSON.stringify({ expectedRevision }) }),
  publicPortfolio: (businessId: string) => api<{ items: PublicWork[]; ttlSeconds: number }>(`/v1/public/businesses/${businessId}/portfolio`),
};

/** SHA-256 hex del archivo, exigido por el contrato del asset. */
export async function fileChecksum(file: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Dimensiones reales del archivo (createImageBitmap), sin confiar en el nombre. */
export async function imageDimensions(file: Blob): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

/**
 * TP25/TP41 · Recorte real en el navegador (centro, por proporción) antes de
 * subir. Devuelve un JPEG optimizado con las dimensiones ya recortadas: nunca
 * se sube el original sin procesar cuando el usuario eligió un encuadre.
 */
export async function cropImage(file: File, aspect: number | null): Promise<File> {
  if (!aspect) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = bitmap;
    let cropWidth = width, cropHeight = Math.round(width / aspect);
    if (cropHeight > height) { cropHeight = height; cropWidth = Math.round(height * aspect); }
    const left = Math.round((width - cropWidth) / 2);
    const top = Math.round((height - cropHeight) / 2);
    const canvas = document.createElement("canvas");
    canvas.width = cropWidth;
    canvas.height = cropHeight;
    const context = canvas.getContext("2d");
    if (!context) return file;
    context.drawImage(bitmap, left, top, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    if (!blob) return file;
    const name = file.name.replace(/\.[^.]+$/, "") + "-recortado.jpg";
    return new File([blob], name, { type: "image/jpeg" });
  } finally { bitmap.close(); }
}
