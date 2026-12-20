import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./config";
import { getMember } from "./member";

const SIDE = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];
export const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024;

export const sizeLabel = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/**
 * Scales big phone photos down to the size the website shows before they are
 * sent, so uploads are quick and the server has little work to do. The server
 * then makes the final, compressed WebP.
 */
export async function prepare(file: File): Promise<Blob> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Use JPG, PNG or WebP photos.");
  if (file.size > MAX_ORIGINAL_BYTES) throw new Error("That photo is larger than 25 MB.");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!bitmap) throw new Error("That photo could not be read.");
  const scale = Math.min(1, SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= 1.5 * 1024 * 1024) {
    bitmap.close();
    return file;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d")!;
  const keepsTransparency = file.type === "image/png";
  if (!keepsTransparency) {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("That photo could not be prepared."))),
      keepsTransparency ? "image/png" : "image/jpeg",
      0.95,
    ),
  );
}

export interface Uploaded {
  stored_bytes: number;
  original_bytes: number;
  width: number;
  height: number;
}

/** Sends one photo to the images function, which compresses and saves it. */
export async function uploadPhoto(productId: string, alt: string, photo: Blob): Promise<Uploaded> {
  const member = await getMember();
  if (!member) throw new Error("Please sign in again.");
  const form = new FormData();
  form.set("product_id", productId);
  form.set("alt", alt);
  form.set("file", photo, photo.type === "image/png" ? "photo.png" : "photo.jpg");
  const response = await fetch(`${SUPABASE_URL}/functions/v1/images`, {
    method: "POST",
    headers: { apikey: SUPABASE_PUBLISHABLE_KEY, Authorization: `Bearer ${member.token}` },
    body: form,
  }).catch(() => null);
  if (!response) throw new Error("We couldn’t reach the photo service. Check your connection.");
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(String(result.error ?? "The photo could not be saved."));
  return result as Uploaded;
}
