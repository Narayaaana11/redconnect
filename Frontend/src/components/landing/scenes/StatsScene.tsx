
import { Float, PerspectiveCamera, Environment } from "@react-three/drei";

export const StatsScene = () => {
    return (
        <>
            <PerspectiveCamera makeDefault position={[0, 0, 10]} />
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={1} color="#ef4444" />

            {/* Abstract Data Nodes */}
            <Float speed={2} rotationIntensity={1} floatIntensity={1}>
                <mesh position={[-4, 2, -2]}>
                    <icosahedronGeometry args={[1, 0]} />
                    <meshStandardMaterial color="#ef4444" wireframe />
                </mesh>
            </Float>

            <Float speed={3} rotationIntensity={2} floatIntensity={1.5}>
                <mesh position={[4, -1, -3]}>
                    <octahedronGeometry args={[1.2, 0]} />
                    <meshStandardMaterial color="#3b82f6" wireframe />
                </mesh>
            </Float>

            <Float speed={1.5} rotationIntensity={0.5} floatIntensity={1}>
                <mesh position={[0, 3, -5]}>
                    <torusGeometry args={[1, 0.4, 16, 32]} />
                    <meshStandardMaterial color="#10b981" wireframe transparent opacity={0.3} />
                </mesh>
            </Float>

            <Environment preset="studio" />
        </>
    );
};
