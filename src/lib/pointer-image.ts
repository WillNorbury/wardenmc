import { supabase } from "@/integrations/supabase/client";

export function normalizePointerImage(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  try {
    const url = new URL(value);
    const storageOrigin = new URL(import.meta.env.VITE_SUPABASE_URL).origin;
    return url.origin === storageOrigin && /^\/storage\/v1\/object\/public\/plugin-screenshots\/[\w-]+\/pointer-[\w-]+\.png$/.test(url.pathname) && !url.search && !url.hash ? url.href : "";
  } catch { return ""; }
}

export async function preparePointerImage(file: File): Promise<File> {
  if (file.type !== "image/png") throw new Error("Choose a PNG image.");
  if (file.size > 2 * 1024 * 1024) throw new Error("Pointer images must be under 2 MB.");
  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (![137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)) throw new Error("This file is not a valid PNG image.");
  const image = await createImageBitmap(file).catch(() => { throw new Error("This PNG image could not be read."); });
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d");
    if (!context || !image.width || !image.height) throw new Error("This PNG image could not be read.");
    const scale = Math.min(64 / image.width, 64 / image.height);
    const width = image.width * scale, height = image.height * scale;
    context.drawImage(image, (64 - width) / 2, (64 - height) / 2, width, height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error("Could not prepare this pointer.")), "image/png"));
    return new File([blob], "pointer.png", { type: "image/png" });
  } finally { image.close(); }
}

export async function uploadPointerImage(userId: string, file: File): Promise<string> {
  const path = `${userId}/pointer-${crypto.randomUUID()}.png`;
  const { error } = await supabase.storage.from("plugin-screenshots").upload(path, file, { contentType: "image/png", upsert: false });
  if (error) throw error;
  return supabase.storage.from("plugin-screenshots").getPublicUrl(path).data.publicUrl;
}