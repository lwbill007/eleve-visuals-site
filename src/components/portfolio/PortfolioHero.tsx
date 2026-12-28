import Image from "next/image";
import type { PortfolioPageContent } from "@/lib/types";

export function PortfolioHero({ content }: { content: PortfolioPageContent["hero"] }) {
  const { headline, subheadline, description, image, imageAlt, videoUrl } = content;

  return (
    <div className="pb-14 pt-36 md:pb-20 md:pt-44">
      <div className="gutter">
        <div className="container-wide">
          <h1 className="display-xl">{headline}</h1>
          <div className="mt-8 grid gap-4 md:grid-cols-12">
            <p className="text-lg leading-relaxed md:col-span-5 md:text-xl">{subheadline}</p>
            {description ? <p className="leading-relaxed text-ink/70 md:col-span-5 md:col-start-8">{description}</p> : null}
          </div>
        </div>
      </div>
      {videoUrl ? (
        <video src={videoUrl} autoPlay muted loop playsInline preload="metadata" poster={image || undefined} className="mt-14 max-h-[90svh] w-full object-cover" />
      ) : image ? (
        <Image src={image} alt={imageAlt || headline} width={2000} height={1200} priority sizes="100vw" className="mt-14 h-auto w-full" />
      ) : null}
    </div>
  );
}
