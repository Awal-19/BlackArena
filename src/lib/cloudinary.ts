import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageExtension(buf: Buffer): "jpg" | "png" | "webp" | "avif" | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "png";
  }
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  // AVIF: ....ftypavif / ftypavis
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    const brand = buf.subarray(8, 12).toString("ascii");
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "avif";
    }
  }
  return null;
}

export async function uploadProductImage(file: File): Promise<{
  url: string;
  publicId: string;
}> {
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image must be between 1 byte and 5 MB.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = detectImageExtension(buffer);
  if (!ext) {
    throw new Error("Unsupported image file. Please upload JPEG, PNG, WebP, or AVIF.");
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = "blackarena/products";
    const toSign = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash("sha1").update(toSign).digest("hex");

    const form = new FormData();
    form.append(
      "file",
      new Blob([buffer], { type: file.type || `image/${ext}` }),
      `upload.${ext}`
    );
    form.append("api_key", apiKey);
    form.append("timestamp", timestamp);
    form.append("folder", folder);
    form.append("signature", signature);

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(25000),
      }
    );

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.secure_url) {
      throw new Error(
        data?.error?.message ?? "Cloudinary image upload failed."
      );
    }

    return {
      url: String(data.secure_url),
      publicId: String(data.public_id),
    };
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Cloudinary credentials are required in production for image uploads."
    );
  }

  // Local development fallback when Cloudinary keys are not yet filled in
  const fileName = `ba-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, fileName), buffer);

  return {
    url: `/uploads/${fileName}`,
    publicId: `local/${fileName}`,
  };
}

