import assert from "node:assert/strict";
import { CREATIVE_STATUSES, CREATIVE_TYPES, castingSchema, museSchema, talentSchema } from "../src/lib/creative-applications";
import { DEFAULT_NAVIGATION } from "../src/lib/defaults";
import { linesToNav, navHas, navToLines } from "../src/lib/navigation";
import { blankProduction, isCastingOpen, parseStoredProductions, productionListSchema, volumeToItem } from "../src/lib/productions";
import type { SessionVolumeDTO } from "../src/lib/types";

const person = { fullName: "Test Person", email: "test@example.com", phone: "555 123 4567", location: "Sacramento, CA", portfolioLink: "https://example.com", adultConfirmed: true, noGuarantee: true };
const talent = { ...person, primaryRole: "Dancer", secondaryRoles: ["Dancer", "Editor"], experienceLevel: "Experienced", travel: "Local only", availability: ["Weekends"], compensation: "Paid work only", contactConsent: true };

const ok = talentSchema.parse(talent);
assert.equal(ok.department, "Performance", "department follows the main role");
assert.deepEqual(ok.secondaryRoles, ["Editor"], "main role is not repeated as another role");
const rejects: [string, object][] = [
  ["under 18", { adultConfirmed: false }], ["no consent", { contactConsent: false }], ["unknown role", { primaryRole: "Astronaut" }],
  ["no work to look at", { portfolioLink: "" }], ["script link", { portfolioLink: "javascript:alert(1)" }], ["six other roles", { secondaryRoles: ["Editor", "Writer", "Producer", "Stylist", "Composer", "Musician"] }],
];
for (const [why, change] of rejects) assert.equal(talentSchema.safeParse({ ...talent, ...change }).success, false, why);
assert.equal(talentSchema.safeParse({ ...talent, portfolioLink: "", instagram: "@name" }).success, true, "a handle alone is enough");
assert.equal(castingSchema.safeParse({ ...person, productionSlug: "x", roleId: "r", availabilityNote: "Any time", whyRole: "Because I fit it" }).success, true);
assert.equal(museSchema.safeParse({ ...person, path: "Artist", discipline: "Painter", availability: ["Flexible"], objective: "A series of portraits" }).success, true);

for (const type of CREATIVE_TYPES) assert.equal(CREATIVE_STATUSES[type][0].id, "new", `${type} starts as new`);
assert.ok(!CREATIVE_STATUSES.muse.some((s) => s.id === "confirmed"), "a Muse is never marked as cast");

const production = { ...blankProduction("abc123"), slug: "a", published: true, casting: { open: true, deadline: "2027-01-10", notes: "", roles: [{ id: "r", title: "Lead", description: "", compensation: "" }] } };
assert.equal(isCastingOpen(production, new Date("2027-01-11T07:30:00Z")), true, "open until the end of the day in California");
assert.equal(isCastingOpen(production, new Date("2027-01-11T08:30:00Z")), false, "closed the next day");
assert.equal(isCastingOpen({ ...production, published: false }), false, "hidden productions never cast");
assert.equal(isCastingOpen({ ...production, casting: { ...production.casting, roles: [] } }, new Date("2027-01-01")), false, "no roles, no casting");
assert.equal(productionListSchema.safeParse([production, { ...production, id: "2" }]).success, false, "addresses are unique");
assert.equal(productionListSchema.safeParse([{ ...production, slug: "sessions" }]).success, false, "sessions is reserved");
assert.equal(blankProduction("x").published, false, "new productions start hidden");
assert.equal(parseStoredProductions([production, { broken: true }]).length, 1, "one bad record does not hide the rest");
assert.deepEqual(parseStoredProductions("nonsense"), []);

const volume = { slug: "v", title: "V", subtitle: "", synopsis: "", status: "completed", volumeNumber: 1, year: "2026", posterImage: "/p.jpg", posterImageAlt: "", bannerImage: null, moodBoard: [], featured: false } as unknown as SessionVolumeDTO;
assert.equal(volumeToItem(volume).status, "Released");
assert.equal(volumeToItem(volume).category, "ÉLEVÉ Sessions");

assert.deepEqual(linesToNav(navToLines(DEFAULT_NAVIGATION.navLinks)), DEFAULT_NAVIGATION.navLinks, "editing the menu as text keeps its submenus");
assert.ok(navHas(DEFAULT_NAVIGATION.navLinks, "/pricing"), "pricing stays reachable from the menu");
assert.ok(!navHas(DEFAULT_NAVIGATION.navLinks, "/account"), "no account link before accounts exist");

console.log("ÉLEVÉ foundation checks passed.");
