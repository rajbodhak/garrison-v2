import { NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { requireAdmin } from "@/lib/guards";

// Admin gets a signed payload, then the browser uploads straight to Cloudinary
// (POST https://api.cloudinary.com/v1_1/<cloudName>/image/upload with file, api_key, timestamp, folder, signature)
export async function POST() {
  const g = await requireAdmin();
  if ("error" in g) return g.error;

  const timestamp = Math.round(Date.now() / 1000);
  const folder = "products";
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    process.env.CLOUDINARY_API_SECRET!
  );

  return NextResponse.json({
    timestamp,
    folder,
    signature,
    apiKey: process.env.CLOUDINARY_API_KEY,
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  });
}