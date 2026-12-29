import { Component, Suspense, useMemo, useRef, type ErrorInfo, type ReactNode } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Center,
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";

interface GlbModelProps {
  url: string;
}

function GlbModel({ url }: GlbModelProps) {
  const gltf = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const normalizedScene = useMemo(() => {
    const clone = gltf.scene.clone(true);
    clone.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0) {
      clone.scale.setScalar(1.6 / maxDim);
    }

    return clone;
  }, [gltf.scene]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += Math.min(delta, 0.05) * 0.55;
    }
  });

  return (
    <group ref={groupRef}>
      <Center>
        <primitive object={normalizedScene} />
      </Center>
    </group>
  );
}

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  constructor(props: BoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Crop3DViewer] Failed to load GLB:", error, info);
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

interface Crop3DViewerProps {
  modelUrl: string;
  fallback: ReactNode;
}

export function Crop3DViewer({ modelUrl, fallback }: Crop3DViewerProps) {
  return (
    <ModelErrorBoundary fallback={fallback}>
      <div
        className="relative w-full overflow-hidden rounded-3xl border border-ocean-foreground/15 bg-gradient-to-b from-[#17556b] via-[#103b4d] to-[#0a2735] shadow-xl"
        style={{ height: "390px" }}
      >
        <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2">
          <span className="rounded-full bg-harvest px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-harvest-foreground shadow-sm">
            3D Specimen
          </span>
        </div>

        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [0, 0.5, 3.6], fov: 36, near: 0.1, far: 40 }}
          gl={{ antialias: true, powerPreference: "high-performance" }}
          style={{ width: "100%", height: "100%" }}
        >
          <Environment resolution={128}>
            <Lightformer intensity={2.4} color="#fff4db" position={[4, 6, 4]} scale={[10, 8, 1]} />
            <Lightformer
              intensity={1.4}
              color="#9be0e8"
              position={[-5, 3, -3]}
              rotation-y={Math.PI / 2}
              scale={[12, 5, 1]}
            />
            <Lightformer
              intensity={1.0}
              color="#f3c56b"
              position={[0, -4, 4]}
              rotation-x={-Math.PI / 2}
              scale={[10, 10, 1]}
            />
          </Environment>

          <ambientLight intensity={0.75} color="#fff8eb" />
          <directionalLight position={[4, 7, 5]} intensity={1.9} castShadow />
          <directionalLight position={[-4, 3, -3]} intensity={0.85} color="#bfe8ff" />

          <Suspense fallback={null}>
            <GlbModel url={modelUrl} />
          </Suspense>

          <ContactShadows
            position={[0, -0.9, 0]}
            opacity={0.5}
            scale={5.5}
            blur={2.2}
            color="#04151f"
          />
          <OrbitControls
            makeDefault
            enablePan={false}
            enableDamping
            dampingFactor={0.06}
            minDistance={1.5}
            maxDistance={4.8}
          />
        </Canvas>

        <span className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-ocean-foreground/15 px-3.5 py-1 text-[11px] font-medium text-ocean-foreground/90 backdrop-blur-md">
          Drag to rotate · Scroll to zoom
        </span>
      </div>
    </ModelErrorBoundary>
  );
}
