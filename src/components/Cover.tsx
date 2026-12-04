"use client";

import { useState } from "react";
import type { Art } from "@/lib/types";
import { FactoryArt } from "./FactoryArt";

// Real photographs (Unsplash License: free to use, no attribution required — credited anyway).
export const PHOTOS: Record<Art | "hero", { id: string; credit: string; label: string }> = {
  line: { id: "photo-1777464375799-768774f30542", credit: "Aditi Toys", label: "Production line" },
  warehouse: { id: "photo-1740914994657-f1cdffdc418e", credit: "Kseniia Ilinykh", label: "Warehouse" },
  cobot: { id: "photo-1716191299980-a6e8827ba10b", credit: "Homa Appliances", label: "Robot cell" },
  mezzanine: { id: "photo-1593313637552-29c2c0dacd35", credit: "Jeriden Villegas", label: "Work at height" },
  lab: { id: "photo-1764835711461-117d67799a7d", credit: "xing bowen", label: "Quality lab" },
  packing: { id: "photo-1786026632781-5d580ee117c6", credit: "GB The Green Brand", label: "Packing" },
  hero: { id: "photo-1764185800646-f75f7e16e465", credit: "MGR P", label: "Factory floor" },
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
