import Image from "next/image";
import Link from "next/link";

export interface CastPerson {
  key: string;
  name: string;
  role: string;
  image: string | null;
  href?: string;
  bio?: string;
  links?: { label: string; href: string }[];
}

const PLACES = ["md:mt-0", "md:mt-28", "md:mt-12"];

/** Portraits at their own proportions with names underneath. For light sections. */
export function CastWall({ people }: { people: CastPerson[] }) {
  return (
    <ul className="grid items-start gap-x-8 gap-y-14 sm:grid-cols-2 md:grid-cols-3">
      {people.map((p, i) => {
        const face = (
          <>
            {p.image ? (
              <Image src={p.image} alt={p.name} width={900} height={1200} loading="lazy" sizes="(max-width: 640px) 100vw, 33vw" className="h-auto w-full" />
            ) : null}
            <span className="mt-4 flex items-baseline justify-between gap-4">
              <span className="font-display text-3xl leading-tight break-words group-hover:underline group-hover:decoration-1 group-hover:underline-offset-8 md:text-4xl">{p.name}</span>
              <span className="shrink-0">{p.role}</span>
            </span>
          </>
        );
        return (
          <li key={p.key} className={PLACES[i % 3]}>
            {p.href ? <Link href={p.href} className="group block">{face}</Link> : face}
            {p.bio ? <p className="mt-3 leading-relaxed">{p.bio}</p> : null}
            {p.links?.length ? (
              <p className="mt-2 flex flex-wrap gap-x-5">
                {p.links.map((l) => (
                  <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-4">{l.label}</a>
                ))}
              </p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
