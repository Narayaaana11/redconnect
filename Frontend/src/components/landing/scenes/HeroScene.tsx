
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, PerspectiveCamera, Environment, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";

export const HeroScene = () => {
    const sphereRef = useRef<THREE.Mesh>(null);
    const groupRef = useRef<THREE.Group>(null);

    useFrame((state) => {
        if (sphereRef.current) {
            sphereRef.current.rotation.x = state.clock.getElapsedTime() * 0.2;
            sphereRef.current.rotation.y = state.clock.getElapsedTime() * 0.3;
        }

        if (groupRef.current) {
            const { x, y } = state.pointer; // Use pointer instead of mouse for View compatibility
            groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, y * 0.1, 0.1);
            groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, x * 0.1, 0.1);
        }
    });

    return (
        <group ref={groupRef}>
            <PerspectiveCamera makeDefault position={[0, 0, 5]} />

            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={1.5} color="#ef4444" />
            <pointLight position={[-10, -10, -10]} intensity={1} color="#3b82f6" />

            <Float speed={2} rotationIntensity={1} floatIntensity={2}>
                <mesh ref={sphereRef} scale={1.8}>
                    <sphereGeometry args={[1, 64, 64]} />
                    <MeshDistortMaterial
                        color="#dc2626"
                        emissive="#7f1d1d"
                        emissiveIntensity={0.2}
                        roughness={0.1}
                        metalness={0.8}
                        distort={0.4}
                        speed={2}
                    />
                </mesh>
            </Float>

            <group position={[0, 0, -2]}>
                {Array.from({ length: 20 }).map((_, i) => (
                    <Float key={i} speed={1 + Math.random()} rotationIntensity={2} floatIntensity={4}>
                        <mesh position={[
                            (Math.random() - 0.5) * 10,
                            (Math.random() - 0.5) * 10,
                            (Math.random() - 0.5) * 10
                        ]}>
                            <sphereGeometry args={[0.1, 16, 16]} />
                            <meshStandardMaterial color="#ef4444" transparent opacity={0.6} />
                        </mesh>
                    </Float>
                ))}
            </group>

            <Environment preset="city" />
        </group>
    );
};
