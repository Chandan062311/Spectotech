import { NextResponse } from "next/server";

export const runtime = "edge";

export async function POST() {
  return NextResponse.json(
    {
      message:
        "The PDF classification endpoint has been retired. Use /api/detect for signal simulation.",
    },
    { status: 410 }
  );
}
