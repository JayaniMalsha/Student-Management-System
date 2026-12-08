import { NextResponse } from "next/server";
import { getOpenApiSpec } from "@/lib/openapi";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const spec = getOpenApiSpec(origin);
  return NextResponse.json(spec, { status: 200 });
}
