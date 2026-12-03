import { NextResponse } from "next/server";
import { getActiveShippingMethods } from "@/lib/shipping";

export const dynamic = "force-dynamic";

export async function GET() {
  const methods = await getActiveShippingMethods();
  return NextResponse.json({ data: methods });
}
