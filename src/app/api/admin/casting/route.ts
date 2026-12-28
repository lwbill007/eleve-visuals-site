import { NextResponse } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity-log";
import { requireMinimumRole } from "@/lib/auth";
import { pacificToday } from "@/lib/casting";
import {
  CastingError, cancelInvitation, getInvitationLink, invite, markReplySeen, moveCandidate, publishCredit, removeCandidate, saveCandidateNotes, shortlist,
} from "@/lib/casting-server";
import { revalidateOriginalsPages } from "@/lib/revalidate-public";

const id = z.string().min(1).max(100);
const key = z.object({ submissionId: id, productionId: id, roleId: id });
const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("shortlist"), key }),
  z.object({ action: z.literal("move"), key, stage: z.string().max(40) }),
  z.object({ action: z.literal("notes"), key, notes: z.string().max(5000) }),
  z.object({ action: z.literal("seen"), key }),
  z.object({ action: z.literal("remove"), key }),
  z.object({
    action: z.literal("invite"), key, email: z.boolean(), message: z.string().trim().max(2000),
    replyBy: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date to answer by").refine((d) => d >= pacificToday(), "The answer date has passed"),
  }),
  z.object({ action: z.literal("link"), key }),
  z.object({ action: z.literal("cancel"), key }),
  z.object({
    action: z.literal("credit"), key, kind: z.enum(["cast", "crew"]), profileSlug: z.string().trim().max(100),
    name: z.string().trim().min(1, "Enter the name to credit").max(120), role: z.string().trim().min(1, "Enter the credit").max(120),
  }),
]);

/** Local builds run on whatever port is free, so links there follow the request. */
function siteOrigin(request: Request) {
  const here = new URL(request.url);
  if (["localhost", "127.0.0.1"].includes(here.hostname)) return `http://${request.headers.get("host") ?? here.host}`;
  return (process.env.CANONICAL_SITE_URL || "https://www.eleve-visuals.com").replace(/\/$/, "");
}

export async function POST(request: Request) {
  try {
    await requireMinimumRole("editor");
  } catch {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Not valid" }, { status: 400 });
  const input = parsed.data;
  try {
    switch (input.action) {
      case "shortlist": await shortlist(input.key); break;
      case "move": await moveCandidate(input.key, input.stage); break;
      case "notes": await saveCandidateNotes(input.key, input.notes); break;
      case "seen": await markReplySeen(input.key); break;
      case "remove": await removeCandidate(input.key); break;
      case "cancel": await cancelInvitation(input.key); break;
      case "link": return NextResponse.json({ url: await getInvitationLink(input.key, siteOrigin(request)) });
      case "invite": {
        const result = await invite(input.key, input, siteOrigin(request));
        void logActivity({ action: "casting.invite", target: input.key.submissionId, details: result.emailed ? "Emailed" : "Link only", request });
        return NextResponse.json(result);
      }
      case "credit": {
        const result = await publishCredit(input.key, input);
        revalidateOriginalsPages();
        void logActivity({ action: "casting.credit", target: input.name, details: input.role, request });
        return NextResponse.json(result);
      }
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof CastingError) return NextResponse.json({ error: error.message }, { status: 409 });
    console.error("[casting] action failed:", error);
    return NextResponse.json({ error: "That did not work. Try again." }, { status: 500 });
  }
}
