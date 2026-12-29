// src/lib/crop-images.ts

const CROP_IMAGES: Record<string, string> = {
  // Specific / multi-word names first so they match before shorter keywords
  "yard long bean": "/images/crops/Yard Long Bean.jpg",
  "bitter gourd": "/images/crops/Bitter gourd.jpg",
  "cluster onion": "/images/crops/Cluster Onion.jpg",
  "sweet potato": "/images/crops/Sweet Potato.jpg",
  "ground nut": "/images/crops/Ground nut.webp",

  // Single-word crops
  paddy: "/images/crops/paddy.jpg",
  rice: "/images/crops/paddy.jpg",
  "oryza sativa": "/images/crops/paddy.jpg",
  beans: "/images/crops/beans.jpg",
  bean: "/images/crops/beans.jpg",
  cabbage: "/images/crops/Cabbage.jpg",
  capsicum: "/images/crops/Capsicum.jpg",
  chilli: "/images/crops/Chilli.jpg",
  chili: "/images/crops/Chilli.jpg",
  cowpea: "/images/crops/Cowpea.webp",
  cucumber: "/images/crops/Cucumber.jpg",
  dioscorea: "/images/crops/Dioscorea.webp",
  maize: "/images/crops/Maize.jpg",
  manioc: "/images/crops/Manioc.jpg",
  okra: "/images/crops/Okra.jpg",
};

export function getCropImageUrl(
  description?: string | null,
  scientificName?: string | null,
): string | null {
  const desc = (description ?? "").toLowerCase().trim();
  const sci = (scientificName ?? "").toLowerCase().trim();

  // Exact match first
  if (CROP_IMAGES[desc]) return CROP_IMAGES[desc];
  if (CROP_IMAGES[sci]) return CROP_IMAGES[sci];

  // Partial keyword match fallback
  for (const [key, url] of Object.entries(CROP_IMAGES)) {
    if (key === "bean" || key === "beans") continue;
    if (desc.includes(key) || (sci && sci.includes(key))) {
      return url;
    }
  }

  return null;
}
