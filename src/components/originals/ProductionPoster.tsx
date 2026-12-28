import Image from "next/image";

/** Posters can be added by link, so images from other hosts skip the optimizer instead of failing. */
export function OriginalsImage({ src, alt, sizes, priority, className }: { src: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const optimizable = src.startsWith("/") || /^https:\/\/[^/]+\.public\.blob\.vercel-storage\.com\//.test(src);
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} unoptimized={!optimizable} className={className ?? "object-cover"} />;
}

export function ProductionPoster({ src, alt, title, sizes, priority }: { src: string | null; alt: string; title: string; sizes: string; priority?: boolean }) {
  return (
    <div className="relative aspect-[3/4] overflow-hidden bg-charcoal">
      {src ? (
        <OriginalsImage src={src} alt={alt} sizes={sizes} priority={priority} />
      ) : (
        <div className="flex h-full items-end p-6" aria-hidden>
          <span className="font-display text-4xl leading-none text-cream/70">{title}</span>
        </div>
      )}
    </div>
  );
}
