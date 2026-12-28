import type { Metadata } from "next";
import Link from "next/link";
import { InvitationReply } from "@/components/talent/InvitationReply";
import { readInvitation } from "@/lib/casting-server";
import { getSiteConfig } from "@/lib/content";
import { formatDay } from "@/lib/productions";

export const dynamic = "force-dynamic";
/** Lives outside the public site layout so the private address never reaches analytics. */
export const metadata: Metadata = { title: "Your invitation, ÉLEVÉ", robots: { index: false, follow: false }, referrer: "no-referrer" };

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="min-h-screen px-5 py-8 md:px-12 md:py-12">
      <Link href="/" className="font-display text-3xl">ÉLEVÉ</Link>
      <h1 className="mt-16 max-w-5xl font-display text-[clamp(3rem,9vw,8rem)] leading-[0.92] tracking-[-0.035em] break-words md:mt-24">{title}</h1>
      <div className="mt-8 max-w-2xl space-y-6 text-lg leading-relaxed">{children}</div>
    </main>
  );
}

export default async function InvitationPage({ params }: { params: Promise<{ token: string }> }) {
  const [invitation, site] = await Promise.all([readInvitation((await params).token), getSiteConfig()]);
  const contact = site.email ? <>write to <a href={`mailto:${site.email}`} className="underline underline-offset-4">{site.email}</a></> : <>reply to the message that brought you here</>;

  if (!invitation || invitation.state === "closed" || !invitation.production || !invitation.role) {
    return <Shell title="This invitation has closed."><p>If you think that is a mistake, {contact}.</p></Shell>;
  }
  const { candidate, production, role, name } = invitation;
  if (invitation.state === "answered") {
    return (
      <Shell title={candidate.response === "yes" ? "You said yes." : "You said no."}>
        <p>{candidate.response === "yes" ? `Thank you. We will be in touch about ${role.title} in ${production.title}. The role is not confirmed yet.` : "Thank you for letting us know."}</p>
        <p>To change your answer, {contact}.</p>
      </Shell>
    );
  }
  return (
    <Shell title={`${role.title} in ${production.title}`}>
      <p>{name ? `${name.split(" ")[0]}, we` : "We"} would like to consider you for this role.</p>
      {candidate.inviteMessage && <p className="border-l border-accent pl-5 whitespace-pre-line">{candidate.inviteMessage}</p>}
      <dl className="border-t border-stone">
        {[["Production", [production.category, production.logline].filter(Boolean).join(". ")], ["The role", role.description], ["Pay", role.compensation], ["Answer by", candidate.replyBy && formatDay(candidate.replyBy)]]
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="grid gap-1 border-b border-stone py-4 sm:grid-cols-[9rem_1fr]">
              <dt className="text-fog">{label}</dt><dd className="whitespace-pre-line">{value}</dd>
            </div>
          ))}
      </dl>
      <InvitationReply token={(await params).token} />
      <p className="text-base text-fog">Saying yes tells us you are interested. It does not confirm the role. Please keep this page to yourself; the production may not be announced yet.</p>
    </Shell>
  );
}
