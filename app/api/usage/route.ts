import { NextResponse } from "next/server";

// Credit logic disabled
export async function GET() {
  return NextResponse.json({ remaining: null });
}
