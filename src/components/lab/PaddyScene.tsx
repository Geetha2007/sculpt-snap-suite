import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

import paddyAsset from "@/assets/paddy.jpg.asset.json";
import wheatAsset from "@/assets/wheat.jpg.asset.json";
import maizeAsset from "@/assets/maize.png.asset.json";
import soybeanAsset from "@/assets/soybean.png.asset.json";
import sugarcaneAsset from "@/assets/sugarcan.png.asset.json";
import { RICE, type Hotspot } from "@/lib/crops";
import { makeRng } from "./paddy-model";
import CompleteRicePlant, { RiceSoilCutaway } from "./CompleteRicePlant";
import WheatPlant from "./WheatPlant";
import MaizePlant from "./MaizePlant";
import SoybeanPlant from "./SoybeanPlant";
import SugarcanePlant from "./SugarcanePlant";

export type Species = "rice" | "wheat" | "maize" | "soybean" | "sugarcane";

const BACKDROPS: Record<Species, string> = {
  rice: paddyAsset.url,
  wheat: wheatAsset.url,
  maize: maizeAsset.url,
  soybean: soybeanAsset.url,
  sugarcane: sugarcaneAsset.url,
};

const RICE_POSITION: [number, number, number] = [-0.4, -0.3, 0];
const FIELD_POSITION: [number, number, number] = [-0.5, -1.05, 0];
const RICE_CAMERA: [number, number, number] = [0, -0.08, 5.55];
const FIELD_CAMERA: [number, number, number] = [0, 1.3, 3.9];
const RICE_TARGET: [number, number, number] = [0, -0.3, 0];
const FIELD_TARGET: [number, number, number] = [0, 0.15, 0];

type SceneProps = {
  growth: number;
  immersive: boolean;
  activeHotspot: string | null;
  onHotspot: (id: string | null) => void;
  species?: Species;
  hotspots?: Hotspot[];
};

function Dust() {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const rng = makeRng(404);
    const arr = new Float32Array(320 * 3);
    for (let i = 0; i < 320; i++) {
      arr[i * 3] = (rng() - 0.5) * 9;
      arr[i * 3 + 1] = rng() * 5;
      arr[i * 3 + 2] = (rng() - 0.5) * 9;
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.014;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.018} color="#9fe870" transparent opacity={0.45} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function Backdrop({ url }: { url: string }) {
  const texture = useTexture(url);
  return (
    <mesh position={[0, 2.1, -5.6]}>
      <planeGeometry args={[8.5, 4.78]} />
      <meshBasicMaterial map={texture} transparent opacity={0.035} depthWrite={false} />
    </mesh>
  );
}

function Hotspots({
  hotspots,
  active,
  onHotspot,
  hidden,
}: {
  hotspots: Hotspot[];
  active: string | null;
  onHotspot: (id: string | null) => void;
  hidden: boolean;
}) {
  if (hidden) return null;
  return (
    <>
      {hotspots.map((h) => (
        <Html key={h.id} position={h.position} center distanceFactor={6} zIndexRange={[20, 0]}>
          <button
            onClick={() => onHotspot(active === h.id ? null : h.id)}
            className={`readout flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-[10px] uppercase tracking-[0.18em] transition-colors ${
              active === h.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-primary/40 bg-background/70 text-primary hover:border-primary hover:bg-background/90"
            }`}
          >
            <span className="inline-block size-1.5 rounded-full bg-current" />
            {h.label}
          </button>
        </Html>
      ))}
    </>
  );
}

function Rig({
  immersive,
  focus,
  species,
}: {
  immersive: boolean;
  focus: [number, number, number] | null;
  species: Species;
}) {
  const { camera } = useThree();
  const isRice = species === "rice";
  const homePosition = isRice ? RICE_CAMERA : FIELD_CAMERA;
  const lookTarget = isRice ? RICE_TARGET : FIELD_TARGET;
  const target = useRef(new THREE.Vector3(...homePosition));
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => {
    camera.position.set(...homePosition);
    camera.lookAt(...lookTarget);
    target.current.set(...homePosition);
  }, [camera, homePosition, lookTarget]);

  useEffect(() => {
    if (immersive) {
      const onMove = (e: PointerEvent) => {
        pointer.current.x = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.current.y = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", onMove);
      return () => window.removeEventListener("pointermove", onMove);
    }
    pointer.current = { x: 0, y: 0 };
    return undefined;
  }, [immersive]);

  useEffect(() => {
    if (immersive) target.current.set(0, isRice ? -0.12 : 1.0, isRice ? 3.1 : 2.1);
    else if (focus) target.current.set(focus[0] * 2.2, focus[1] + 0.3, focus[2] + 2.4);
    else {
      camera.position.set(...homePosition);
      camera.lookAt(...lookTarget);
      target.current.set(...homePosition);
    }
  }, [camera, immersive, focus, homePosition, isRice, lookTarget]);

  useFrame(() => {
    if (!immersive && !focus) return;
    camera.position.lerp(target.current, 0.045);
    if (immersive) {
      camera.lookAt(
        pointer.current.x * 1.4,
        (isRice ? -0.3 : 1.25) - pointer.current.y * 0.9,
        0,
      );
    }
  });

  return null;
}

function Stage({
  growth,
  immersive,
  activeHotspot,
  onHotspot,
  species = "rice",
  hotspots = RICE.hotspots,
}: SceneProps) {
  const scenePosition = species === "rice" ? RICE_POSITION : FIELD_POSITION;
  const focus = useMemo(() => {
    const h = hotspots.find((x) => x.id === activeHotspot);
    return h
      ? [
          h.position[0] + scenePosition[0],
          h.position[1] + scenePosition[1],
          h.position[2] + scenePosition[2],
        ] as [number, number, number]
      : null;
  }, [activeHotspot, hotspots, scenePosition]);


  return (
    <>
      <color attach="background" args={["#050a07"]} />
      <fog attach="fog" args={["#050a07", 6, 16]} />
      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 7, 4]} intensity={1.5} color="#dbffc4" />
      <directionalLight position={[-5, 3, -4]} intensity={1.1} color="#4fe08a" />
      <pointLight position={[0, 1.4, 2.4]} intensity={6} distance={9} color="#a6f04f" />

      <Backdrop url={BACKDROPS[species] ?? paddyAsset.url} />
      <Dust />

      <group position={scenePosition}>
        {species === "rice" ? (
          <>
            <RiceSoilCutaway />
            <CompleteRicePlant growth={growth} />
          </>
        ) : species === "wheat" ? (
          <WheatPlant growth={growth} />
        ) : species === "maize" ? (
          <MaizePlant growth={growth} />
        ) : species === "soybean" ? (
          <SoybeanPlant growth={growth} />
        ) : species === "sugarcane" ? (
          <SugarcanePlant growth={growth} />
        ) : null}
        <Hotspots
          hotspots={hotspots}
          active={activeHotspot}
          onHotspot={onHotspot}
          hidden={immersive}
        />
        {species !== "rice" && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
            <circleGeometry args={[3.2, 64]} />
            <meshStandardMaterial color="#07130b" roughness={0.25} metalness={0.5} />
          </mesh>
        )}
      </group>

      <Rig immersive={immersive} focus={focus} species={species} />
      {!immersive && (
        <OrbitControls
          enablePan
          enableZoom
          autoRotate={!activeHotspot}
          autoRotateSpeed={0.5}
          minDistance={2.2}
          maxDistance={9}
          maxPolarAngle={Math.PI * 0.52}
          target={[0, 0.15, 0]}
          makeDefault
        />
      )}
    </>
  );
}

export default function PaddyScene(props: SceneProps) {
  const glRef = useRef<THREE.WebGLRenderer | null>(null);
  const [xrSupported, setXrSupported] = useState(false);
  const species = props.species ?? "rice";

  useEffect(() => {
    const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
    if (!xr?.isSessionSupported) return;
    xr.isSessionSupported("immersive-vr")
      .then(setXrSupported)
      .catch(() => setXrSupported(false));
  }, []);

  const enterVR = async () => {
    const xr = (navigator as Navigator & { xr?: XRSystem }).xr;
    const gl = glRef.current;
    if (!xr || !gl) return;
    try {
      const session = await xr.requestSession("immersive-vr", {
        optionalFeatures: ["local-floor", "bounded-floor"],
      });
      gl.xr.enabled = true;
      await gl.xr.setSession(session as unknown as XRSession);
    } catch {
      setXrSupported(false);
    }
  };

  return (
    <div className="absolute inset-0">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: species === "rice" ? RICE_CAMERA : FIELD_CAMERA, fov: species === "rice" ? 44 : 42 }}
        onCreated={({ gl }) => {
          glRef.current = gl;
        }}
      >
        <Stage {...props} />
        <OrbitControls />
      </Canvas>
      {xrSupported && (
        <button
          onClick={enterVR}
          className="readout absolute bottom-6 right-6 rounded-full border border-primary/50 bg-background/70 px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-primary backdrop-blur transition-colors hover:bg-primary hover:text-primary-foreground"
        >
          Enter VR
        </button>
      )}
    </div>
  );
}