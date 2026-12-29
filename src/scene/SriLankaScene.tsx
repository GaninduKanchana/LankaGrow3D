import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, Html, Lightformer, OrbitControls } from "@react-three/drei";
import * as THREE from "three";

import { formatHectares } from "@/lib/doa-logic";
import type { ProvinceSummary } from "@/lib/doa-types";
import { type Language, translateProvince } from "@/lib/i18n";
import {
  createIslandShelfGeometry,
  createOceanTexture,
  createProvinceGeometry,
  createTerrainTexture,
  SRI_LANKA_PROVINCES,
  type ProvinceRegionDef,
  toShapes,
} from "./sri-lanka-geo";
import { MAP_DATA } from "./map-data";

export type SeasonMood = "yala" | "maha";

interface SriLankaSceneProps {
  provinceSummary: ProvinceSummary[];
  selectedProvince: string | null;
  onSelectProvince: (province: string | null) => void;
  mood: SeasonMood;
  autoRotate: boolean;
  lang: Language;
  cropName: string;
  hectaresLabel: string;
}

const DAMP_SPEED = 7.5;
const CLOUD_POSITIONS: Array<[number, number, number, number]> = [
  [-3.8, 2.7, -1.6, 0.9],
  [3.4, 2.9, -2.2, 1.05],
  [3.9, 2.5, 1.7, 0.85],
  [-3.4, 2.6, 2.4, 0.95],
];

// Southern India at the same scale and position as Sri Lanka
const STATE_STYLE: Record<string, { color: string; label: [number, number] }> = {
  "Tamil Nadu": { color: "#5a9a62", label: [78.4, 11.0] },
  Kerala: { color: "#2f7d55", label: [76.4, 10.3] },
  Karnataka: { color: "#8a9a55", label: [76.2, 14.2] },
  "Andhra Pradesh": { color: "#a3a062", label: [78.9, 14.6] },
  Telangana: { color: "#b09a66", label: [79.0, 17.6] },
  Goa: { color: "#4f8f7a", label: [74.0, 15.4] },
  Puducherry: { color: "#c9a24f", label: [79.8, 11.9] },
};

const toScene = (lon: number, lat: number): [number, number] => [
  (lon - 80.75) * 1.644,
  (lat - 7.88) * 1.66,
];

// Western Ghats and Nilgiri high points [lon, lat, height]
const GHATS: Array<[number, number, number]> = [
  [77.45, 8.6, 0.4],
  [77.25, 9.3, 0.45],
  [77.06, 10.17, 0.7],
  [76.7, 11.4, 0.65],
  [76.1, 11.55, 0.45],
  [75.7, 12.4, 0.4],
  [75.4, 13.2, 0.45],
  [75.0, 14.0, 0.35],
];

function makeLabel(text: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.font = "600 44px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "rgba(6,30,40,0.85)";
    ctx.strokeText(text, 256, 48);
    ctx.fillStyle = "#fff8e1";
    ctx.fillText(text, 256, 48);
  }
  return new THREE.CanvasTexture(canvas);
}

// Surrounding real-world geography: Multi-region colored India & Indian Ocean Basin
function SurroundingWorldContext({
  isYala,
  terrainTex,
}: {
  isYala: boolean;
  terrainTex: THREE.Texture;
}) {
  const compassRingRef = useRef<THREE.Mesh>(null);
  const states = useMemo(
    () =>
      Object.entries(STATE_STYLE).map(([name, style]) => {
        const geo = new THREE.ExtrudeGeometry(toShapes(MAP_DATA.india[name] ?? []), {
          depth: 0.18,
          bevelEnabled: false,
        });
        geo.rotateX(-Math.PI / 2);
        return {
          name,
          ...style,
          geo,
          edges: new THREE.EdgesGeometry(geo, 40),
          text: makeLabel(name),
        };
      }),
    [],
  );

  useEffect(
    () => () =>
      states.forEach((s) => {
        s.geo.dispose();
        s.edges.dispose();
        s.text.dispose();
      }),
    [states],
  );

  useFrame((_, delta) => {
    if (compassRingRef.current) compassRingRef.current.rotation.z += delta * 0.015;
  });

  return (
    <group>
      {/* Full-basin Cartographic Latitude / Longitude Grid */}
      <gridHelper
        args={[70, 35, isYala ? "#287e94" : "#1c5e73", isYala ? "#144757" : "#0e3240"]}
        position={[0, -0.155, 0]}
      />

      {/* Outer rotating compass ring */}
      <mesh ref={compassRingRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.125, 0]}>
        <ringGeometry args={[3.65, 3.69, 96]} />
        <meshBasicMaterial color={isYala ? "#7dd3fc" : "#60a5fa"} transparent opacity={0.18} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.125, 0]}>
        <ringGeometry args={[2.95, 2.97, 96]} />
        <meshBasicMaterial color="#fde68a" transparent opacity={0.14} />
      </mesh>

      <group position={[0, -0.16, 0]}>
        {states.map((state) => {
          const [x, y] = toScene(...state.label);
          return (
            <group key={state.name}>
              <mesh geometry={state.geo} receiveShadow>
                <meshStandardMaterial map={terrainTex} color={state.color} roughness={0.8} />
              </mesh>
              <lineSegments geometry={state.edges}>
                <lineBasicMaterial color="#f5e6b8" transparent opacity={0.6} />
              </lineSegments>
              <sprite position={[x, 0.5, -y]} scale={[1.8, 0.34, 1]}>
                <spriteMaterial map={state.text} transparent depthWrite={false} />
              </sprite>
            </group>
          );
        })}
        {GHATS.map(([lon, lat, h]) => {
          const [x, y] = toScene(lon, lat);
          return (
            <mesh key={`${lon}-${lat}`} position={[x, 0.18 + h / 2, -y]} castShadow>
              <coneGeometry args={[h * 0.6, h, 7]} />
              <meshStandardMaterial color={isYala ? "#2a633d" : "#1f4a30"} flatShading />
            </mesh>
          );
        })}
      </group>

      {/* Adam's Bridge: shoals between Mannar and Dhanushkodi */}
      {Array.from({ length: 9 }, (_, i) => {
        const [x, y] = toScene(79.82 - i * 0.045, 9.07 + i * 0.015);
        return (
          <mesh key={i} position={[x, -0.1, -y]}>
            <cylinderGeometry args={[0.03, 0.045, 0.06, 7]} />
            <meshStandardMaterial color="#e3cf98" />
          </mesh>
        );
      })}
    </group>
  );
}

class SceneErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }
  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[3D Atlas]", error, info);
  }
  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-ocean text-ocean-foreground">
          <p className="text-sm opacity-80">3D WebGL view unavailable on this device.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

interface WorldProps extends SriLankaSceneProps {
  onReady: () => void;
}

function SriLankaWorld({
  provinceSummary,
  selectedProvince,
  onSelectProvince,
  mood,
  autoRotate,
  lang,
  cropName,
  hectaresLabel,
  onReady,
}: WorldProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const readySentRef = useRef(false);

  const oceanRef = useRef<THREE.Mesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const provinceGroupRefs = useRef<Record<string, THREE.Group | null>>({});
  const pillarRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const ringRefs = useRef<Record<string, THREE.Mesh | null>>({});
  const animStateRef = useRef<Record<string, { lift: number; pillarScale: number }>>({});

  const terrainTex = useMemo(() => createTerrainTexture(), []);
  const oceanTex = useMemo(() => createOceanTexture(), []);
  const shelfGeo = useMemo(() => createIslandShelfGeometry(), []);
  const provinceGeos = useMemo(
    () =>
      SRI_LANKA_PROVINCES.map((def) => ({
        def,
        geometry: createProvinceGeometry(def),
      })),
    [],
  );

  const particleGeo = useMemo(() => {
    const count = 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const angle = i * 2.39996;
      const radius = 0.4 + ((i * 37) % 100) * 0.028;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 0.5 + ((i * 53) % 100) * 0.025;
      positions[i * 3 + 2] = Math.sin(angle) * radius * 1.35;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      terrainTex.dispose();
      oceanTex.dispose();
      shelfGeo.dispose();
      particleGeo.dispose();
      for (const item of provinceGeos) {
        item.geometry.dispose();
      }
    };
  }, [terrainTex, oceanTex, shelfGeo, particleGeo, provinceGeos]);

  const totalsByProvince = useMemo(() => {
    const map: Record<string, number> = {};
    for (const row of provinceSummary) {
      map[row.province] = (map[row.province] ?? 0) + row.total;
    }
    return map;
  }, [provinceSummary]);

  const maxTotal = useMemo(() => {
    const values = Object.values(totalsByProvince);
    return Math.max(1, ...values);
  }, [totalsByProvince]);

  // Single unified per-frame stepper
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const damp = 1 - Math.exp(-DAMP_SPEED * dt);

    if (!readySentRef.current) {
      readySentRef.current = true;
      onReady();
    }

    // Animate ocean texture drift + gentle swell
    oceanTex.offset.x = (t * 0.015) % 1;
    oceanTex.offset.y = (t * 0.011) % 1;
    if (oceanRef.current) {
      oceanRef.current.position.y = -0.14 + Math.sin(t * 0.85) * 0.02;
    }

    // Drift low-poly clouds smoothly
    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((child, idx) => {
        const cfg = CLOUD_POSITIONS[idx];
        if (!cfg) return;
        child.position.x = cfg[0] + Math.sin(t * 0.16 + idx * 1.7) * 0.65;
        child.position.y = cfg[1] + Math.cos(t * 0.4 + idx) * 0.08;
      });
    }

    // Slowly rotate golden harvest particles
    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.08;
      particlesRef.current.position.y = Math.sin(t * 0.7) * 0.12;
    }

    // Animate province lift + cultivation pillar height + floating halo rings
    for (const def of SRI_LANKA_PROVINCES) {
      const name = def.name;
      const cur = (animStateRef.current[name] ??= { lift: 0, pillarScale: 0.15 });
      const isFocused = selectedProvince === name || hovered === name;
      const targetLift = isFocused ? 0.18 : 0;
      const rawTotal = totalsByProvince[name] ?? 0;
      const normalized = rawTotal > 0 ? 0.22 + (rawTotal / maxTotal) * 1.85 : 0.14;

      cur.lift += (targetLift - cur.lift) * damp;
      cur.pillarScale += (normalized - cur.pillarScale) * damp;

      const pGroup = provinceGroupRefs.current[name];
      if (pGroup) {
        pGroup.position.y = cur.lift;
      }

      const pillar = pillarRefs.current[name];
      if (pillar) {
        pillar.scale.y = cur.pillarScale;
        pillar.position.y = def.elevation + 0.07 + cur.pillarScale * 0.5;
      }

      const ring = ringRefs.current[name];
      if (ring) {
        ring.position.y =
          def.elevation + 0.18 + cur.pillarScale + Math.sin(t * 2.1 + def.centroid[0]) * 0.04;
        ring.rotation.z = t * 0.9;
        const pulse = isFocused ? 1.28 : 1;
        ring.scale.setScalar(pulse);
      }
    }
  });

  const activeProvince = hovered ?? selectedProvince;
  const activeDef: ProvinceRegionDef | undefined = activeProvince
    ? SRI_LANKA_PROVINCES.find((p) => p.name === activeProvince)
    : undefined;

  const isYala = mood === "yala";

  return (
    <>
      <color attach="background" args={[isYala ? "#15495c" : "#0e3142"]} />
      <fog attach="fog" args={[isYala ? "#1a576c" : "#113a4d", 18, 68]} />

      {/* Local image-based lighting (no external CDN) */}
      <Environment resolution={128}>
        <Lightformer
          intensity={isYala ? 2.4 : 1.7}
          color={isYala ? "#fff0cf" : "#c6e9ff"}
          position={[4, 7, 4]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          intensity={1.3}
          color={isYala ? "#8cd6d4" : "#6ea8c9"}
          position={[-6, 3, -4]}
          rotation-y={Math.PI / 2}
          scale={[14, 4, 1]}
        />
        <Lightformer
          intensity={0.9}
          color="#e4b660"
          position={[0, -4, 6]}
          rotation-x={-Math.PI / 2}
          scale={[10, 10, 1]}
        />
      </Environment>

      <ambientLight intensity={isYala ? 0.55 : 0.48} color={isYala ? "#fff6e5" : "#d4eeff"} />
      <hemisphereLight args={[isYala ? "#ffefc9" : "#9bd4f5", "#1c5560", isYala ? 0.85 : 0.72]} />
      <directionalLight
        position={isYala ? [6, 9, 5] : [-5, 8, 4]}
        intensity={isYala ? 2.1 : 1.55}
        color={isYala ? "#ffe7b5" : "#cde8ff"}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-6}
        shadow-camera-right={6}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
      />

      {/* Animated Indian Ocean Surface */}
      <mesh ref={oceanRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, 0]} receiveShadow>
        <circleGeometry args={[65, 64]} />
        <meshStandardMaterial
          map={oceanTex}
          color={isYala ? "#218099" : "#165c78"}
          roughness={0.28}
          metalness={0.18}
        />
      </mesh>

      {/* World Context: Multi-region colored India & Indian Ocean Basin */}
      <SurroundingWorldContext isYala={isYala} terrainTex={terrainTex} />

      {/* Coastal Coral Shelf Base */}
      <mesh geometry={shelfGeo} position={[0, -0.13, 0]} receiveShadow>
        <meshStandardMaterial color="#d8c89c" roughness={0.82} metalness={0.05} />
      </mesh>

      {/* 9 Interactive Extruded Provinces + Rising Live Cultivation Pillars */}
      <group position={[0, 0.02, 0]}>
        {provinceGeos.map(({ def, geometry }) => {
          const total = totalsByProvince[def.name] ?? 0;
          const ratio = Math.min(1, total / maxTotal);
          const isSelected = selectedProvince === def.name;
          const isHovered = hovered === def.name;
          const pillarColor = isSelected
            ? "#f5b841"
            : ratio > 0.6
              ? "#e8a838"
              : ratio > 0.25
                ? "#88c96b"
                : "#56a88a";

          return (
            <group
              key={def.name}
              ref={(el) => {
                provinceGroupRefs.current[def.name] = el;
              }}
            >
              <mesh
                geometry={geometry}
                castShadow
                receiveShadow
                onPointerOver={(e) => {
                  e.stopPropagation();
                  setHovered(def.name);
                  document.body.style.cursor = "pointer";
                }}
                onPointerOut={() => {
                  setHovered((prev) => (prev === def.name ? null : prev));
                  document.body.style.cursor = "auto";
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectProvince(selectedProvince === def.name ? null : def.name);
                }}
              >
                <meshStandardMaterial
                  map={terrainTex}
                  color={isSelected ? "#4cb572" : isHovered ? "#61bd7a" : def.baseColor}
                  emissive={isSelected ? "#2e7a48" : isHovered ? "#1f5434" : "#000000"}
                  emissiveIntensity={isSelected ? 0.35 : isHovered ? 0.22 : 0}
                  roughness={0.72}
                  metalness={0.05}
                />
              </mesh>

              {/* Live DOA Cultivation Pillar */}
              <mesh
                ref={(el) => {
                  pillarRefs.current[def.name] = el;
                }}
                position={[def.centroid[0], def.elevation + 0.3, -def.centroid[1]]}
                castShadow
              >
                <cylinderGeometry args={[0.11, 0.145, 1, 6]} />
                <meshStandardMaterial
                  color={pillarColor}
                  emissive={pillarColor}
                  emissiveIntensity={isSelected || isHovered ? 0.42 : 0.18}
                  roughness={0.32}
                  metalness={0.22}
                />
              </mesh>

              {/* Orbiting Yield Halo Ring */}
              <mesh
                ref={(el) => {
                  ringRefs.current[def.name] = el;
                }}
                position={[def.centroid[0], def.elevation + 0.9, -def.centroid[1]]}
                rotation={[Math.PI / 2, 0, 0]}
              >
                <torusGeometry args={[0.17, 0.022, 10, 24]} />
                <meshStandardMaterial
                  color="#ffe49e"
                  emissive="#f4b740"
                  emissiveIntensity={isSelected || isHovered ? 0.65 : 0.28}
                  roughness={0.25}
                  metalness={0.4}
                />
              </mesh>
            </group>
          );
        })}

        {/* Stylized Central Highland Peaks (Pidurutalagala, Knuckles, Adam's Peak, Ella ridge) */}
        <mesh position={[-0.02, 0.72, 0.38]} castShadow>
          <coneGeometry args={[0.26, 0.44, 6]} />
          <meshStandardMaterial color="#2f6e49" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[0.16, 0.64, 0.22]} castShadow>
          <coneGeometry args={[0.18, 0.34, 6]} />
          <meshStandardMaterial color="#3c7d52" roughness={0.85} flatShading />
        </mesh>
        <mesh position={[-0.22, 0.6, 0.62]} castShadow>
          <coneGeometry args={[0.2, 0.3, 6]} />
          <meshStandardMaterial color="#275c3e" roughness={0.88} flatShading />
        </mesh>
        <mesh position={[0.26, 0.58, 0.56]} castShadow>
          <coneGeometry args={[0.21, 0.28, 6]} />
          <meshStandardMaterial color="#346f4a" roughness={0.86} flatShading />
        </mesh>
      </group>

      {/* Floating Interactive Callout on Hovered / Selected Province */}
      {activeDef && (
        <Html
          position={[activeDef.centroid[0], activeDef.elevation + 1.85, -activeDef.centroid[1]]}
          center
          distanceFactor={9}
          style={{ pointerEvents: "none" }}
        >
          <div className="hud-panel whitespace-nowrap rounded-xl px-3.5 py-2 text-center text-foreground shadow-lg">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              {cropName}
            </div>
            <div className="font-display text-sm font-bold">
              {translateProvince(activeDef.name, lang)}
            </div>
            <div className="text-xs font-semibold text-muted-foreground">
              {formatHectares(totalsByProvince[activeDef.name] ?? 0)} {hectaresLabel}
            </div>
          </div>
        </Html>
      )}

      {/* Drifting Low-Poly Monsoon Clouds */}
      <group ref={cloudGroupRef}>
        {CLOUD_POSITIONS.map((cfg, idx) => (
          <group key={idx} position={[cfg[0], cfg[1], cfg[2]]} scale={cfg[3]}>
            <mesh position={[0, 0, 0]}>
              <icosahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial
                color={isYala ? "#fffdf5" : "#d8ebf5"}
                roughness={0.95}
                transparent
                opacity={isYala ? 0.82 : 0.9}
                flatShading
              />
            </mesh>
            <mesh position={[0.32, -0.05, 0.08]}>
              <icosahedronGeometry args={[0.28, 1]} />
              <meshStandardMaterial
                color={isYala ? "#fffdf5" : "#d8ebf5"}
                roughness={0.95}
                transparent
                opacity={isYala ? 0.8 : 0.88}
                flatShading
              />
            </mesh>
            <mesh position={[-0.3, -0.06, -0.04]}>
              <icosahedronGeometry args={[0.26, 1]} />
              <meshStandardMaterial
                color={isYala ? "#fffdf5" : "#d8ebf5"}
                roughness={0.95}
                transparent
                opacity={isYala ? 0.8 : 0.88}
                flatShading
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* Floating Golden Harvest Pollen Particles */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          color={isYala ? "#ffe082" : "#9fe3ff"}
          size={0.075}
          transparent
          opacity={0.72}
          sizeAttenuation
        />
      </points>

      <OrbitControls
        makeDefault
        enablePan={false}
        enableDamping
        dampingFactor={0.06}
        autoRotate={autoRotate}
        autoRotateSpeed={0.55}
        minDistance={4.4}
        maxDistance={28}
        minPolarAngle={0.35}
        maxPolarAngle={Math.PI / 2.25}
        target={[0, 0.35, -0.1]}
      />
    </>
  );
}

export function SriLankaScene(props: SriLankaSceneProps) {
  const [ready, setReady] = useState(false);

  return (
    <div
      className="atlas-stage relative h-full w-full"
      data-scene-ready={ready ? "true" : undefined}
    >
      <SceneErrorBoundary>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [4.2, 4.7, 5.2], fov: 39, near: 0.1, far: 120 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
        >
          <SriLankaWorld {...props} onReady={() => setReady(true)} />
        </Canvas>
      </SceneErrorBoundary>
    </div>
  );
}
