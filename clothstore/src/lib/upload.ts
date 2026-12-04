import imageCompression from "browser-image-compression";

/**
 * Converts any image (JPG, PNG, etc.) to a compressed WebP in the browser,
 * then uploads it straight to Cloudinary using the signed payload from
 * POST /api/upload/sign (admin only). Returns the final image URL.
 */
export async function uploadImage(file: File): Promise<string> {
  // 1. Convert to WebP + shrink (also makes uploads fast on slow village internet)
  const webp = await imageCompression(file, {
    fileType: "image/webp",
    maxSizeMB: 0.3, // ~300 KB max
    maxWidthOrHeight: 1200, // plenty for product pages
    initialQuality: 0.8,
    useWebWorker: true,
  });

  // 2. Ask our server for a signature (only admins get one)
  const signRes = await fetch("/api/upload/sign", { method: "POST" });
  if (!signRes.ok) throw new Error("You are not allowed to upload images");
  const { timestamp, folder, signature, apiKey, cloudName } = await signRes.json();

  // 3. Upload directly to Cloudinary
  const form = new FormData();
  form.append("file", webp);
  form.append("api_key", apiKey);
  form.append("timestamp", String(timestamp));
  form.append("folder", folder);
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  if (!res.ok) throw new Error("Image upload failed");

  const data = await res.json();
  return data.secure_url as string;
}