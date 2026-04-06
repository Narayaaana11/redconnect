
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, PerspectiveCamera, Environment, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";

export const HeartScene = () => {
    const meshRef = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (meshRef.current) {
            // Heartbeat pulsing effect
            const scale = 1 + Math.sin(state.clock.getElapsedTime() * 3) * 0.05;
            meshRef.current.scale.set(scale, scale, scale);
        }
    });

    return (
        <>
            <PerspectiveCamera makeDefault position={[0, 0, 5]} />
            <ambientLight intensity={0.6} />
            <spotLight position={[5, 5, 5]} intensity={1} color="#ef4444" />

            <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
                <mesh ref={meshRef} rotation={[0, 0, Math.PI]}>
                    {/* Simple heart shape approximation using distorted sphere or we could use ShapeGeometry but let's stick to abstract for now */}
                    <sphereGeometry args={[1.2, 64, 64]} />
                    <MeshDistortMaterial
                        color="#ef4444"
                        emissive="#991b1b"
                        emissiveIntensity={0.4}
                        roughness={0.1}
                        metalness={0.6}
                        distort={0.3}
                        speed={3}
                    />
                </mesh>
            </Float>

            <Environment preset="warehouse" />
        </>
    );
};
