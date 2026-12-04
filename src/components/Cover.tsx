"use client";

import { useState } from "react";
import type { Art } from "@/lib/types";
import { FactoryArt } from "./FactoryArt";

// Real photographs (Unsplash License: free to use, no attribution required — credited anyway).
export const PHOTOS: Record<Art | "hero", { id: string; credit: string; label: string }> = {
  line: { id: "photo-1567789884554-0b844b597180", credit: "Lenny Kuhne", label: "Production line" },
  warehouse: { id: "photo-1761195696590-3490ea770aa1", credit: "Trans Russia", label: "Warehouse" },
  cobot: { id: "photo-1606206873764-fd15e242df52", credit: "Testalize.me", label: "Robot cell" },
  mezzanine: { id: "photo-1593313637552-29c2c0dacd35", credit: "Jeriden Villegas", label: "Work at height" },
  lab: { id: "photo-1587845323226-bad89242c735", credit: "Laura Ockel", label: "Quality lab" },
  packing: { id: "photo-1716191300038-28ba994616a1", credit: "Homa Appliances", label: "Packing" },
  hero: { id: "photo-1700726783633-23c0c6383b00", credit: "Hyundai Motor Group", label: "Smart factory" },
};

export const photoUrl = (key: Art | "hero", w = 1200) =>
  `https://images.unsplash.com/${PHOTOS[key].id}?w=${w}&q=75&auto=format&fit=crop`;

/** Scenario cover: the educator's own photo if set, otherwise the stock photo for its setting. */
export function Cover({ art, image, className, w = 1200 }: { art: Art | "hero"; image?: string; className?: string; w?: number }) {
  const [failed, setFailed] = useState(false);
  const src = image || photoUrl(art, w);
  if (failed && art !== "hero") return <FactoryArt art={art} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`${className ?? ""} object-cover`} />;
}

/** Downscale an uploaded photo to a JPEG data URL so it can be stored with the scenario. */
export async function fileToCover(file: File, max = 1280): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.8);
}
