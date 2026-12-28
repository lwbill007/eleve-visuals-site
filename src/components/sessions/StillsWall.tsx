"use client";

import { useState } from "react";
import { GalleryImage } from "@/components/gallery/GalleryImage";
import { GalleryMasonry } from "@/components/gallery/GalleryMasonry";
import { MediaLightbox } from "@/components/gallery/MediaLightbox";
import type { GalleryItem } from "@/components/gallery/types";

const PLACES = ["md:col-span-7", "md:col-span-5 md:mt-36", "md:col-span-5", "md:col-span-7 md:mt-36"];

/** A few photographs hung large at their own proportions; a big set falls back to columns. Each opens full screen. */
export function StillsWall({ items }: { items: GalleryItem[] }) {
  const [index, setIndex] = useState<number | null>(null);
  if (items.length > 8) return <GalleryMasonry items={items} variant="embedded" columns="standard" showCount={false} />;
  return (
    <>
      <div className="grid items-start gap-6 md:grid-cols-12 md:gap-y-16">
        {items.map((item, i) => (
          <div key={item.src} className={i === items.length - 1 && i % 2 === 0 ? "md:col-span-8 md:col-start-3" : PLACES[i % 4]}>
            <GalleryImage src={item.src} alt={item.alt || ""} sizes="(max-width: 768px) 100vw, 55vw" onClick={() => setIndex(i)} />
          </div>
        ))}
      </div>
      <MediaLightbox items={items} index={index} onClose={() => setIndex(null)} onNavigate={setIndex} />
    </>
  );
}
