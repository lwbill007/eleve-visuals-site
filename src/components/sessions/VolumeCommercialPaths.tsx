import Link from "next/link";
import { Row, TextLink } from "@/components/talent/PageParts";
import { VOLUME_INQUIRY_PATHS, volumeInquiryHref } from "@/lib/volume-inquiries";

/**
 * Commercial routes for a volume, set apart from the free creative
 * application. Each opens the contact form, tagged with the volume and the
 * interest so it arrives labelled in the admin Inbox.
 */
export function VolumeCommercialPaths({
  slug,
  tiersEnabled = false,
}: {
  slug: string;
  /** Link to Portrait Experiences when this volume offers VOL. tiers. */
  tiersEnabled?: boolean;
}) {
  return (
    <Row title="Not applying as a creative?">
      <p className="max-w-xl text-lg leading-relaxed text-fog">
        Applying as a creative is always free. Partnerships, advertising and paid sessions are handled separately.
      </p>
      {tiersEnabled ? (
        <p className="mt-4 max-w-xl text-lg leading-relaxed text-fog">
          If you are chosen, you can decide how much of the production you take home, from free to the complete editorial
          experience. You only pay after you are chosen.{" "}
          <Link href="/sessions/experience" className="text-cream underline underline-offset-4">
            See Portrait Experiences and prices
          </Link>
        </p>
      ) : null}
      <ul className="mt-10 border-t border-stone">
        {VOLUME_INQUIRY_PATHS.map((path) => (
          <li key={path.interest} className="border-b border-stone py-6">
            <h3 className="font-display text-3xl">{path.title}</h3>
            <p className="mt-2 max-w-xl leading-relaxed text-fog">{path.description}</p>
            <TextLink href={volumeInquiryHref(slug, path.interest)}>{path.cta}</TextLink>
          </li>
        ))}
      </ul>
    </Row>
  );
}
