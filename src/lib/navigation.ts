import type { NavLink } from "@/lib/types";

/** Admin edits the menu as text lines: "Label|/link", with "- " in front of items that sit under the one above. */
export function navToLines(links: NavLink[]): string[] {
  return links.flatMap((l) => [`${l.label}|${l.href}`, ...(l.children ?? []).map((c) => `- ${c.label}|${c.href}`)]);
}

export function linesToNav(lines: string[]): NavLink[] {
  const out: NavLink[] = [];
  for (const raw of lines) {
    const child = /^\s*-\s*/.test(raw);
    const [label, href] = raw.replace(/^\s*-\s*/, "").split("|");
    if (!label?.trim()) continue;
    const link = { label: label.trim(), href: href?.trim() || "/" };
    const parent = out[out.length - 1];
    if (child && parent) parent.children = [...(parent.children ?? []), link];
    else out.push(link);
  }
  return out;
}

export function navHas(links: NavLink[], href: string): boolean {
  return links.some((l) => l.href === href || navHas(l.children ?? [], href));
}
