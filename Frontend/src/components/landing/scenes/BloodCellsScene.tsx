import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Float,
  PerspectiveCamera,
  Environment,
  Instance,
  Instances,
} from "@react-three/drei";
import * as THREE from "three";

type BloodCellProps = JSX.IntrinsicElements["group"] & {
  random: number;
};

const BloodCell = ({ random, ...props }: BloodCellProps) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.x = state.clock.getElapsedTime() * 0.1 + random;
      ref.current.rotation.y = state.clock.getElapsedTime() * 0.15 + random;
    }
  });
  return (
    <group {...props}>
      <Instance ref={ref} />
    </group>
  );
};

export const BloodCellsScene = () => {
  const data = useMemo(
    () =>
      Array.from({ length: 40 }, () => ({
        position: [
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 20,
          (Math.random() - 0.5) * 10,
        ] as [number, number, number],
        scale: 0.5 + Math.random() * 0.5,
        random: Math.random() * Math.PI,
      })),
    [],
  );

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 10]} />
      <ambientLight intensity={0.4} />
      <pointLight position={[10, 10, 10]} intensity={1} color="#ffffff" />
      <spotLight position={[-10, 0, -10]} intensity={1} color="#ef4444" />

      <Instances range={40}>
        <torusGeometry args={[0.5, 0.2, 16, 32]} />
        <meshPhysicalMaterial
          color="#ef4444"
          roughness={0.2}
          metalness={0.1}
          transmission={0.2}
          thickness={1}
        />
        {data.map((props, i) => (
          <Float key={i} speed={1} rotationIntensity={1} floatIntensity={1}>
            <BloodCell
              position={props.position}
              scale={props.scale}
              random={props.random}
            />
          </Float>
        ))}
      </Instances>

      <Environment preset="sunset" />
    </>
  );
};
