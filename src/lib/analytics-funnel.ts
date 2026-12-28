/** How far people get through the booking form. */

import type { Prisma } from "@prisma/client";
import { prisma } from "./db";

function meta(metadata: Prisma.JsonValue | null): Record<string, unknown> {
  return metadata && typeof metadata === "object" && !Array.isArray(metadata) ? metadata : {};
}

export async function getBookingSteps(days = 30): Promise<{ label: string; value: number }[]> {
  const events = await prisma.analyticsEvent.findMany({
    where: {
      createdAt: { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) },
      OR: [{ type: "engagement" }, { type: "pageview", path: "/book" }, { type: "conversion", conversionType: "booking" }],
    },
    select: { type: true, path: true, metadata: true },
  });
  const funnel = (label: string) =>
    events.filter((e) => meta(e.metadata).event === "funnel" && meta(e.metadata).label === label).length;
  const step = (n: number) =>
    Math.max(
      funnel(`booking_step_${n}`),
      events.filter((e) => e.path === "/book" && meta(e.metadata).event === "form_step" && meta(e.metadata).step === n).length
    );

  return [
    { label: "Opened the form", value: funnel("booking_started") || events.filter((e) => e.type === "pageview").length },
    ...[1, 2, 3, 4].map((n) => ({ label: `Reached step ${n}`, value: step(n) })),
    { label: "Sent it", value: events.filter((e) => e.type === "conversion").length },
  ];
}
