import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonError(
  code: string,
  message: string,
  status: number,
  extra?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(extra ?? {}),
      },
    },
    { status }
  );
}

export function zodValidationError(err: ZodError, fallbackMessage?: string) {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = [];
    }
    fieldErrors[key].push(issue.message);
  }
  const firstMessage =
    err.issues[0]?.message ??
    fallbackMessage ??
    "Please check the highlighted fields and try again.";

  return jsonError("VALIDATION_ERROR", firstMessage, 400, { fieldErrors });
}

