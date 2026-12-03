import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { uploadProductImage } from "@/lib/cloudinary";
import { jsonError } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError("VALIDATION_ERROR", "Please select an image file.", 400);
    }

    const uploaded = await uploadProductImage(file);
    return NextResponse.json({ data: uploaded }, { status: 201 });
  } catch (err) {
    return jsonError(
      "UPLOAD_ERROR",
      err instanceof Error ? err.message : "Image upload failed.",
      400
    );
  }
}

