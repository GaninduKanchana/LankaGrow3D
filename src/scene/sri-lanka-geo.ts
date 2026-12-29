import * as THREE from "three";
import { MAP_DATA, type Ring } from "./map-data";

export interface ProvinceRegionDef {
  name: string;
  baseColor: string;
  elevation: number;
  centroid: [number, number];
  /** [x, y] points in shape space; rotated -PI/2 around X so +y maps to -z (north). */
  rings: Ring[];
}

export const SRI_LANKA_PROVINCES: ProvinceRegionDef[] = [
  {
    name: "Northern",
    baseColor: "#638c56",
    elevation: 0.22,
    centroid: [-0.439, 2.148],
    rings: MAP_DATA.provinces["Northern"] ?? [],
  },
  {
    name: "North-Central",
    baseColor: "#789f52",
    elevation: 0.26,
    centroid: [-0.431, 0.668],
    rings: MAP_DATA.provinces["North-Central"] ?? [],
  },
  {
    name: "North-Western",
    baseColor: "#5b8e5a",
    elevation: 0.24,
    centroid: [-1.058, 0.05],
    rings: MAP_DATA.provinces["North-Western"] ?? [],
  },
  {
    name: "Eastern",
    baseColor: "#4f8d68",
    elevation: 0.23,
    centroid: [1.105, -0.216],
    rings: MAP_DATA.provinces["Eastern"] ?? [],
  },
  {
    name: "Central",
    baseColor: "#35784d",
    elevation: 0.52,
    centroid: [-0.038, -0.828],
    rings: MAP_DATA.provinces["Central"] ?? [],
  },
  {
    name: "Western",
    baseColor: "#46896b",
    elevation: 0.22,
    centroid: [-1.191, -1.756],
    rings: MAP_DATA.provinces["Western"] ?? [],
  },
  {
    name: "Sabaragamuwa",
    baseColor: "#3d8255",
    elevation: 0.36,
    centroid: [-0.676, -1.77],
    rings: MAP_DATA.provinces["Sabaragamuwa"] ?? [],
  },
  {
    name: "Uva",
    baseColor: "#589150",
    elevation: 0.42,
    centroid: [0.795, -1.535],
    rings: MAP_DATA.provinces["Uva"] ?? [],
  },
  {
    name: "Southern",
    baseColor: "#428b63",
    elevation: 0.25,
    centroid: [-0.481, -2.697],
    rings: MAP_DATA.provinces["Southern"] ?? [],
  },
];

export function toShapes(rings: Ring[]): THREE.Shape[] {
  return rings.map((ring) => new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y))));
}

export function createProvinceGeometry(def: ProvinceRegionDef): THREE.ExtrudeGeometry {
  const geom = new THREE.ExtrudeGeometry(toShapes(def.rings), {
    depth: def.elevation,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 8,
  });
  geom.rotateX(-Math.PI / 2);
  return geom;
}

export function createIslandShelfGeometry(): THREE.ExtrudeGeometry {
  const geom = new THREE.ExtrudeGeometry(toShapes(MAP_DATA.coast), {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.075,
    bevelSegments: 4,
  });
  geom.rotateX(-Math.PI / 2);
  return geom;
}

export function createTerrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#d9e4cc";
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(255, 252, 232, 0.28)";
    ctx.lineWidth = 2;
    for (let y = 10; y < 256; y += 16) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 16) {
        const wave = Math.sin((x / 256) * Math.PI * 4 + y * 0.12) * 4;
        if (x === 0) ctx.moveTo(x, y + wave);
        else ctx.lineTo(x, y + wave);
      }
      ctx.stroke();
    }

    for (let i = 0; i < 600; i += 1) {
      const x = (i * 73) % 256;
      const y = (i * 137) % 256;
      ctx.fillStyle = i % 2 === 0 ? "rgba(25, 64, 38, 0.08)" : "rgba(255, 240, 185, 0.1)";
      ctx.fillRect(x, y, 3, 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.45, 0.45);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createOceanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 256);
    grad.addColorStop(0, "#124e63");
    grad.addColorStop(0.5, "#17637a");
    grad.addColorStop(1, "#0f4256");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = "rgba(186, 238, 245, 0.14)";
    ctx.lineWidth = 1.6;
    for (let y = 8; y < 256; y += 14) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 12) {
        const dy = Math.sin((x / 256) * Math.PI * 6 + y * 0.25) * 3.5;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
