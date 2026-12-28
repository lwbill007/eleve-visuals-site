import assert from "node:assert/strict";
import { BOARD_COLUMNS, CLOSED_STAGES, NO_FILTERS, canBeInvited, filterPeople, invitationState, movableStages, type Person } from "../src/lib/casting";
import { CREATIVE_STATUSES } from "../src/lib/creative-applications";

const stages = [...BOARD_COLUMNS.flatMap((c) => c.stages), ...CLOSED_STAGES].sort();
assert.deepEqual(stages, CREATIVE_STATUSES.casting.map((s) => s.id).sort(), "every stage has exactly one place on the board");
for (const type of ["talent", "muse", "casting"]) assert.ok(!movableStages(type).some((s) => ["invited", "credited"].includes(s.id)), "invited and credited are never set by hand");

assert.equal(canBeInvited("talent", "new"), true);
assert.equal(canBeInvited("talent", "withdrawn"), false, "someone who withdrew is left alone");
assert.equal(canBeInvited("talent", "declined"), false);
assert.equal(canBeInvited("casting", "new"), false, "a casting applicant agreed to one production only");
assert.equal(canBeInvited("muse", "new"), false, "a Muse applicant is not a Muse yet");
assert.equal(canBeInvited("muse", "active"), true);

const now = new Date("2027-01-11T07:30:00Z"); // still January 10 in California
const row = { inviteKey: "k", response: "", replyBy: "2027-01-10" };
assert.equal(invitationState(row, "k", now), "open", "open through the last day in California");
assert.equal(invitationState(row, "k", new Date("2027-01-11T08:30:00Z")), "closed");
assert.equal(invitationState(row, "old", now), "closed", "a replaced link stops working");
assert.equal(invitationState({ ...row, inviteKey: "" }, "", now), "closed", "a cancelled invitation has no working link");
assert.equal(invitationState({ ...row, response: "yes" }, "k", now), "answered");

const person = (part: Partial<Person>): Person => ({
  id: "1", type: "talent", status: "new", unread: false, inviteId: "1", isMuse: false, name: "Sample One", email: "one@example.com", phone: "", city: "Sacramento, CA",
  instagram: "", department: "Performance", primaryRole: "Dancer", secondaryRoles: ["Editor"], experience: "Experienced", travel: "Local only", availability: ["Weekends"],
  compensation: "Paid work only", interests: [], skills: "Tap and ballet", about: "", links: [], appliedAt: "", placements: [], ...part,
});
const roles = { Performance: ["Dancer"], "Post-production": ["Editor"] };
const find = (part: object, p = person({})) => filterPeople([p], { ...NO_FILTERS, ...part }, roles).length === 1;
assert.ok(find({ role: "Editor" }), "secondary roles count");
assert.ok(find({ department: "Post-production" }), "so do their departments");
assert.ok(!find({ role: "Writer" }));
assert.ok(find({ q: "BALLET sacramento" }), "every word may match a different field");
assert.ok(!find({ q: "ballet oakland" }));
assert.ok(find({ availability: "Weekdays" }, person({ availability: ["Flexible"] })), "flexible fits any time");
assert.ok(!find({}, person({ status: "withdrawn" })), "closed people are hidden unless asked for");
assert.ok(find({ standing: "closed" }, person({ status: "withdrawn" })));
console.log("casting tests passed");
