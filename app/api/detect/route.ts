import { NextResponse } from "next/server";
import { detectSignal } from "@/lib/detection";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body.text !== "string") {
      return NextResponse.json(
        { message: "Provide a text field in the request body." },
        { status: 400 }
      );
    }

    const payload = detectSignal(body.text);
    return NextResponse.json(payload);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Unexpected detection error.",
      },
      { status: 500 }
    );
  }
}
