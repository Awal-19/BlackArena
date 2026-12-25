import { NextRequest, NextResponse } from "next/server";
import { getAdminSessionFromRequest } from "@/lib/auth";
import { jsonError } from "@/lib/api-response";
import { getSalesOverviewStats } from "@/lib/sales";

export async function GET(request: NextRequest) {
  const session = await getAdminSessionFromRequest(request);
  if (!session) {
    return jsonError("UNAUTHORIZED", "Admin authentication required.", 401);
  }

  const stats = await getSalesOverviewStats();
  return NextResponse.json(
    { data: stats },
    { headers: { "Cache-Control": "no-store" } }
  );
}
