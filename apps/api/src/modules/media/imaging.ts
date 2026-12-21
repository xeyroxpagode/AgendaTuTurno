import sharp, { type Metadata } from "sharp";
import { DomainError, MEDIA_MAX_BYTES, MEDIA_MAX_PIXELS, MEDIA_MAX_SIDE } from "@youngkingz/contracts";

/**
 * TP23 · PRO-21 / PRO-53 · Validación y derivada de imágenes.
 *
 * Sólo formatos raster admitidos (JPEG/PNG/WebP). SVG u otro contenido activo
 * se rechaza por formato REAL de decoder, nunca por extensión o MIME declarado.
 * La derivada se re-codifica (rotate aplica orientación EXIF y luego la quita),
 * se limita en dimensiones y se comprime; el original queda privado.
 */

const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp"]);
const DECLARED_MIME: Record<string, string> = { jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

export type ProcessedImage = {
  format: string;
  originalWidth: number;
  originalHeight: number;
  derived: Buffer;
  derivedWidth: number;
  derivedHeight: number;
};

export async function validateAndDerive(input: {
  bytes: Buffer;
  declaredMime: string;
  declaredWidth: number;
  declaredHeight: number;
  maxDerivedSide?: number;
}): Promise<ProcessedImage> {
  if (input.bytes.length === 0 || input.bytes.length > MEDIA_MAX_BYTES) {
    throw new DomainError("MEDIA_ASSET_INVALID", "El archivo supera el tamaño permitido", 400);
  }
  let metadata: Metadata;
  try {
    metadata = await sharp(input.bytes, { limitInputPixels: MEDIA_MAX_PIXELS, failOn: "error" }).metadata();
  } catch {
    throw new DomainError("MEDIA_ASSET_INVALID", "El archivo no es una imagen válida", 400);
  }
  const format = metadata.format ?? "";
  if (!ALLOWED_FORMATS.has(format)) {
    throw new DomainError("MEDIA_ASSET_INVALID", "Formato de imagen no permitido", 400);
  }
  if (DECLARED_MIME[format] !== input.declaredMime) {
    throw new DomainError("MEDIA_ASSET_INVALID", "El contenido real no coincide con el tipo declarado", 400);
  }
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  if (!width || !height || width > MEDIA_MAX_SIDE || height > MEDIA_MAX_SIDE || width * height > MEDIA_MAX_PIXELS) {
    throw new DomainError("MEDIA_ASSET_INVALID", "Dimensiones fuera de los límites", 400);
  }
  // El declarado debe coincidir con lo real: no se acepta metadata inventada.
  if (width !== input.declaredWidth || height !== input.declaredHeight) {
    throw new DomainError("MEDIA_ASSET_INVALID", "El tamaño real no coincide con el declarado", 400);
  }

  const maxSide = input.maxDerivedSide ?? 1600;
  const derived = await sharp(input.bytes, { limitInputPixels: MEDIA_MAX_PIXELS, failOn: "error" })
    .rotate() // orientation EXIF aplicada y luego eliminada
    .resize({ width: maxSide, height: maxSide, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  // Sin withMetadata: la salida no conserva EXIF/ICC/comment del original.
  return {
    format,
    originalWidth: width,
    originalHeight: height,
    derived: derived.data,
    derivedWidth: derived.info.width,
    derivedHeight: derived.info.height,
  };
}
