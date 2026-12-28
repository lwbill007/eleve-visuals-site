import { NextResponse } from "next/server";
import { z } from "zod";
import { answerInvitation } from "@/lib/casting-server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const body = z.object({ token: z.string().min(20).max(2000), response: z.enum(["yes", "no"]), note: z.string().trim().max(1000).default("") });

export async function POST(request: Request) {
  const limit = await checkRateLimit(getClientIp(request), "casting:reply");
  if (!limit.ok) return NextResponse.json({ error: "Too many tries. Please wait and try again." }, { status: 429, headers: { "Retry-After": String(limit.retryAfterSec) } });
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Choose yes or no." }, { status: 400 });
  try {
    const result = await answerInvitation(parsed.data.token, parsed.data.response, parsed.data.note);
    if (result === "closed") return NextResponse.json({ error: "This invitation has closed." }, { status: 410 });
    if (result === "answered") return NextResponse.json({ error: "This invitation already has an answer." }, { status: 409 });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[casting] answer failed:", error);
    return NextResponse.json({ error: "Your answer was not saved. Please try again." }, { status: 500 });
  }
}
