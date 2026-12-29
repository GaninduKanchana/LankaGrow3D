const CROP_MODEL_MAP: Record<string, string> = {
  // Avocado
  avocado: "/models/avocado.glb",
  "persea americana": "/models/avocado.glb",

  // Banana (capital B matches public/models/Banana.glb)
  banana: "/models/Banana.glb",
  plantain: "/models/Banana.glb",
  musa: "/models/Banana.glb",

  // Brinjal / Eggplant (filename is brinjol.glb)
  brinjal: "/models/brinjol.glb",
  brinjol: "/models/brinjol.glb",
  eggplant: "/models/brinjol.glb",
  "solanum melongena": "/models/brinjol.glb",

  // Carrot
  carrot: "/models/carrot.glb",
  "daucus carota": "/models/carrot.glb",

  // Grape
  grape: "/models/grape.glb",
  grapes: "/models/grape.glb",
  "vitis vinifera": "/models/grape.glb",

  // Mango
  mango: "/models/mango.glb",
  "mangifera indica": "/models/mango.glb",

  // Naran / Mandarin
  naran: "/models/naran.glb",
  mandarin: "/models/naran.glb",
  "citrus reticulata": "/models/naran.glb",

  // Onion (matches Big Onion, Red Onion, Onion)
  onion: "/models/onion.glb",
  "allium cepa": "/models/onion.glb",

  // Potato (matches Potato, Sweet Potato if not separated)
  potato: "/models/potato.glb",
  "solanum tuberosum": "/models/potato.glb",

  // Pumpkin
  pumpkin: "/models/pumpkin.glb",
  "cucurbita maxima": "/models/pumpkin.glb",
  "cucurbita moschata": "/models/pumpkin.glb",

  // Tomato
  tomato: "/models/tomato.glb",
  "solanum lycopersicum": "/models/tomato.glb",
  "solanum lycopersicon": "/models/tomato.glb",
};

export function getCropModelUrl(
  description: string,
  scientificName?: string | null,
): string | null {
  const descKey = description.trim().toLowerCase();
  if (CROP_MODEL_MAP[descKey]) {
    return CROP_MODEL_MAP[descKey];
  }

  for (const [keyword, path] of Object.entries(CROP_MODEL_MAP)) {
    if (descKey.includes(keyword)) {
      return path;
    }
  }

  if (scientificName) {
    const sciKey = scientificName.trim().toLowerCase();
    for (const [keyword, path] of Object.entries(CROP_MODEL_MAP)) {
      if (sciKey.includes(keyword)) {
        return path;
      }
    }
  }

  return null;
}
