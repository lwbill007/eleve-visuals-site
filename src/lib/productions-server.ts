import "server-only";
import { cache } from "react";
import { getProductions } from "@/lib/content";
import { getAllSessionVolumes } from "@/lib/session-volumes";
import { isApplicationsOpen } from "@/lib/session-volume";
import { isCastingOpen, productionToItem, volumeToItem, type LibraryItem, type Production } from "@/lib/productions";
import type { SessionVolumeDTO } from "@/lib/types";

export const getPublishedProductions = cache(async (): Promise<Production[]> => (await getProductions()).filter((p) => p.published));

/** Originals first, in the order set in admin, then the Sessions series, newest volume first. */
export async function getLibrary(): Promise<LibraryItem[]> {
  const [productions, volumes] = await Promise.all([getPublishedProductions(), getAllSessionVolumes()]);
  const taken = new Set(productions.map((p) => p.slug));
  return [
    ...productions.map(productionToItem),
    ...[...volumes].sort((a, b) => b.volumeNumber - a.volumeNumber).filter((v) => !taken.has(v.slug)).map(volumeToItem),
  ];
}

export async function getPublishedProduction(slug: string): Promise<Production | null> {
  return (await getPublishedProductions()).find((p) => p.slug === slug) ?? null;
}

export interface OpenCall {
  key: string;
  title: string;
  kind: string;
  line: string;
  roles: string[];
  deadline: string;
  poster: string | null;
  href: string;
}

const volumeCall = (v: SessionVolumeDTO): OpenCall => ({
  key: `volume-${v.id}`, title: v.title, kind: `ÉLEVÉ Sessions, Vol. ${v.volumeNumber}`, line: v.subtitle, roles: [],
  deadline: v.applicationDeadline ? v.applicationDeadline.slice(0, 10) : "", poster: volumeToItem(v).poster, href: `/sessions/${v.slug}/apply`,
});

export async function getOpenCalls(): Promise<OpenCall[]> {
  const [productions, volumes] = await Promise.all([getPublishedProductions(), getAllSessionVolumes()]);
  return [
    ...productions.filter((p) => isCastingOpen(p)).map((p) => ({
      key: `production-${p.id}`, title: p.title, kind: p.category, line: p.logline, roles: p.casting.roles.map((r) => r.title),
      deadline: p.casting.deadline, poster: p.poster || p.banner, href: `/casting/${p.slug}`,
    })),
    ...volumes.filter((v) => isApplicationsOpen(v) && (!v.applicationDeadline || new Date(v.applicationDeadline) > new Date())).map(volumeCall),
  ];
}
