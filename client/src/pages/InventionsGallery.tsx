import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky, OrbitControls, Environment } from '@react-three/drei';
import { Physics, RigidBody } from '@react-three/rapier';
import { Play, Square, RotateCcw, Shapes, Activity } from 'lucide-react';
import * as THREE from 'three';

// --- INVENTIONS DATA ---
const INVENTIONS = [
  {
    id: 'inclined_plane',
    name: 'Inclined Plane',
    category: 'Simple Machine',
    description: 'A flat supporting surface tilted at an angle, used to help raise or lower a load.',
    icon: <div className="w-4 h-4 border-b-2 border-l-2 border-emerald-400 rotate-45 transform origin-center" />
  },
  {
    id: 'lever',
    name: 'Class 1 Lever',
    category: 'Simple Machine',
    description: 'A rigid beam and a fulcrum. Effort applied to one end moves a load on the other.',
    icon: <Activity className="w-4 h-4 text-emerald-400" />
  },
  {
    id: 'wedge',
    name: 'The Wedge',
    category: 'Simple Machine',
    description: 'A triangular tool used to separate two objects, lift an object, or hold an object in place.',
    icon: <div className="w-0 h-0 border-l-[8px] border-l-transparent border-t-[16px] border-t-emerald-400 border-r-[8px] border-r-transparent" />
  },
  {
    id: 'domino_transfer',
    name: 'Kinetic Transfer',
    category: 'Compound Machine',
    description: 'A chain reaction demonstrating the transfer of kinetic energy through sequential impacts.',
    icon: <Shapes className="w-4 h-4 text-emerald-400" />
  }
];

// --- 3D SCENES FOR EACH INVENTION ---

const InclinedPlaneScene = () => {
  return (
    <>
      {/* The Ramp */}
      <RigidBody type="fixed" colliders="hull" position={[0, 1, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[8, 0.2, 2]} />
          <meshStandardMaterial color="#fb923c" roughness={0.8} />
        </mesh>
      </RigidBody>
      
      {/* Supporting Block */}
      <RigidBody type="fixed" position={[3.5, 0.5, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 1, 2]} />
          <meshStandardMaterial color="#9ca3af" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* The Load (Ball) */}
      <RigidBody type="dynamic" colliders="ball" position={[-3.5, 3.5, 0]} restitution={0.5} mass={2}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.6, 32, 32]} />
          <meshStandardMaterial color="#ef4444" roughness={0.2} metalness={0.5} />
        </mesh>
      </RigidBody>
      
      {/* Target Block */}
      <RigidBody type="dynamic" position={[5, 0.5, 0]} mass={0.5}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.8} />
        </mesh>
      </RigidBody>
    </>
  );
};

const LeverScene = () => {
  return (
    <>
      {/* The Fulcrum */}
      <RigidBody type="fixed" colliders="hull" position={[0, 0.5, 0]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[0.5, 1, 4]} />
          <meshStandardMaterial color="#fb923c" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* The Beam */}
      <RigidBody type="dynamic" colliders="cuboid" position={[0, 1.1, 0]} mass={1}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[8, 0.2, 1.5]} />
          <meshStandardMaterial color="#78350f" roughness={0.9} />
        </mesh>
      </RigidBody>

      {/* The Load */}
      <RigidBody type="dynamic" colliders="cuboid" position={[3, 1.6, 0]} mass={0.5}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* The Effort (Dropped Weight) */}
      <RigidBody type="dynamic" colliders="cuboid" position={[-3, 6, 0]} mass={2}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.5, 1.5, 1.5]} />
          <meshStandardMaterial color="#ef4444" roughness={0.5} />
        </mesh>
      </RigidBody>
    </>
  );
};

const WedgeScene = () => {
  return (
    <>
      {/* Left Block */}
      <RigidBody type="dynamic" colliders="cuboid" position={[-0.5, 1, 0]} mass={1} friction={0.1}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 2, 2]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* Right Block */}
      <RigidBody type="dynamic" colliders="cuboid" position={[0.5, 1, 0]} mass={1} friction={0.1}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 2, 2]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* The Wedge */}
      <RigidBody type="dynamic" colliders="hull" position={[0, 5, 0]} mass={5} rotation={[0, 0, Math.PI]}>
        <mesh castShadow receiveShadow>
          <coneGeometry args={[0.8, 2, 4]} />
          <meshStandardMaterial color="#ef4444" roughness={0.5} metalness={0.2} />
        </mesh>
      </RigidBody>
    </>
  );
};

const DominoScene = () => {
  return (
    <>
      {/* Ramps to start the chain */}
      <RigidBody type="fixed" colliders="hull" position={[-5, 2, 0]} rotation={[0, 0, -Math.PI / 4]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[4, 0.2, 1.5]} />
          <meshStandardMaterial color="#fb923c" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* The Starter Ball */}
      <RigidBody type="dynamic" colliders="ball" position={[-6.5, 4, 0]} mass={1} restitution={0.2}>
        <mesh castShadow receiveShadow>
          <sphereGeometry args={[0.5, 32, 32]} />
          <meshStandardMaterial color="#ef4444" roughness={0.2} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* The Dominoes */}
      {Array.from({ length: 8 }).map((_, i) => (
        <RigidBody key={i} type="dynamic" colliders="cuboid" position={[-2 + i * 1.2, 0.75, 0]} mass={0.5}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.2, 1.5, 0.8]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.9} />
          </mesh>
        </RigidBody>
      ))}
      
      {/* Final Target */}
      <RigidBody type="dynamic" colliders="cuboid" position={[7.5, 1, 0]} mass={0.2}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1, 2, 1]} />
          <meshStandardMaterial color="#3b82f6" roughness={0.5} />
        </mesh>
      </RigidBody>
    </>
  );
};

const Ground = () => (
  <RigidBody type="fixed" position={[0, -0.1, 0]} restitution={0.2} friction={1}>
    <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[100, 100]} />
      <meshStandardMaterial color="#1e293b" roughness={1} />
      <gridHelper args={[100, 100, 0x475569, 0x334155]} position={[0, 0.01, 0]} material-opacity={0.5} material-transparent />
    </mesh>
  </RigidBody>
);

// --- MAIN COMPONENT ---
export default function InventionsGallery() {
  const [activeInvention, setActiveInvention] = useState(INVENTIONS[0].id);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationKey, setSimulationKey] = useState(0);

  const toggleSimulation = () => {
    if (isSimulating) {
      setIsSimulating(false);
      setSimulationKey(prev => prev + 1);
    } else {
      setIsSimulating(true);
    }
  };

  const resetSimulation = () => {
    setIsSimulating(false);
    // Give a tiny tick before restarting to ensure unmount/remount
    setTimeout(() => {
      setSimulationKey(prev => prev + 1);
    }, 10);
  };

  return (
    <div className="w-full h-screen relative bg-slate-950 text-slate-100 font-sans overflow-hidden">
      
      {/* 3D CANVAS */}
      <div className="absolute inset-0">
        <Canvas camera={{ position: [0, 8, 12], fov: 45 }} shadows>
          <color attach="background" args={['#0f172a']} />
          <fog attach="fog" args={['#0f172a', 15, 40]} />
          
          <ambientLight intensity={0.5} />
          <directionalLight 
            position={[10, 20, 10]} 
            intensity={1.5} 
            castShadow 
            shadow-mapSize={[2048, 2048]} 
            shadow-camera-left={-10}
            shadow-camera-right={10}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />
          <Environment preset="city" opacity={0.2} />
          
          <Physics key={simulationKey} gravity={[0, -9.81, 0]} paused={!isSimulating}>
            <Ground />
            
            {activeInvention === 'inclined_plane' && <InclinedPlaneScene />}
            {activeInvention === 'lever' && <LeverScene />}
            {activeInvention === 'wedge' && <WedgeScene />}
            {activeInvention === 'domino_transfer' && <DominoScene />}
          </Physics>
          
          <OrbitControls 
            makeDefault 
            maxPolarAngle={Math.PI / 2 - 0.1}
            minDistance={5}
            maxDistance={30}
            target={[0, 2, 0]}
          />
        </Canvas>
      </div>
      
      {/* HUD: TOP HEADER */}
      <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start pointer-events-none z-20">
        <div className="game-panel p-5 rounded-2xl pointer-events-auto flex items-center gap-4 border-l-4 border-l-emerald-500 max-w-md backdrop-blur-md bg-slate-900/80 shadow-2xl">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-widest text-emerald-400">CLASSICAL<span className="text-white">MECHANICS</span></h1>
            <p className="text-sm text-slate-400 font-medium mt-1 leading-relaxed">
              Explore the fundamental simple machines that form the basis of all modern inventions.
            </p>
          </div>
        </div>
        
        {/* SIMULATION CONTROLS */}
        <div className="pointer-events-auto flex items-center gap-3 bg-slate-900/90 backdrop-blur-md p-3 rounded-2xl border border-white/10 shadow-2xl">
           <button 
             onClick={toggleSimulation}
             className={`flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all ${
               isSimulating 
                 ? 'bg-amber-500 hover:bg-amber-600 text-amber-950 shadow-[0_0_20px_rgba(245,158,11,0.3)]' 
                 : 'bg-emerald-500 hover:bg-emerald-600 text-emerald-950 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
             }`}
           >
             {isSimulating ? (
               <><Square className="w-5 h-5 fill-current" /> Pause</>
             ) : (
               <><Play className="w-5 h-5 fill-current" /> Simulate</>
             )}
           </button>
           
           <button 
             onClick={resetSimulation}
             className="p-3 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors text-slate-300 hover:text-white border border-slate-700 shadow-inner"
             title="Reset Scene"
           >
             <RotateCcw className="w-5 h-5" />
           </button>
        </div>
      </header>
      
      {/* HUD: BOTTOM SIDEBAR (INVENTIONS MENU) */}
      <footer className="absolute bottom-6 left-6 right-6 pointer-events-none z-20 flex gap-6">
        {INVENTIONS.map((inv) => {
          const isActive = activeInvention === inv.id;
          return (
            <button
              key={inv.id}
              onClick={() => {
                setActiveInvention(inv.id);
                setIsSimulating(false);
                setSimulationKey(prev => prev + 1);
              }}
              className={`flex-1 game-panel p-5 rounded-2xl pointer-events-auto text-left transition-all duration-300 group ${
                isActive 
                  ? 'bg-emerald-500/10 border-emerald-500/50 shadow-[0_0_30px_rgba(16,185,129,0.15)] translate-y-0' 
                  : 'bg-slate-900/60 hover:bg-slate-800/80 border-white/5 hover:-translate-y-2'
              }`}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg ${isActive ? 'bg-emerald-500/20' : 'bg-slate-800'}`}>
                  {inv.icon}
                </div>
                <div>
                  <div className={`text-xs font-bold uppercase tracking-wider ${isActive ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {inv.category}
                  </div>
                  <h3 className="font-display font-bold text-lg text-white">{inv.name}</h3>
                </div>
              </div>
              <p className={`text-sm leading-relaxed ${isActive ? 'text-emerald-100' : 'text-slate-400 group-hover:text-slate-300'}`}>
                {inv.description}
              </p>
            </button>
          )
        })}
      </footer>

    </div>
  );
}