import { useState, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sky, OrbitControls, Edges } from '@react-three/drei';
import { Physics, RigidBody, CuboidCollider, InstancedRigidBodies } from '@react-three/rapier';
import * as THREE from 'three';
import { Lightbulb, Hammer, Cpu, Play, Square, RotateCcw } from 'lucide-react';

// --- GAME LOGIC & TYPES ---
type BlockType = 'grass' | 'dirt' | 'stone' | 'wood' | 'brick' | 'ramp' | 'ball' | 'domino';
type Position = [number, number, number];

interface BlockData {
  id: string;
  pos: Position;
  type: BlockType;
  rotation?: [number, number, number];
}

const BLOCK_COLORS: Record<BlockType, string> = {
  grass: '#4ade80',
  dirt: '#a16207',
  stone: '#9ca3af',
  wood: '#78350f',
  brick: '#b91c1c',
  ramp: '#fb923c',
  ball: '#ef4444',
  domino: '#e2e8f0'
};

const TECH_TREE = [
  { id: 'fire', name: 'Fire Control', cost: 10, unlocked: false, unlocks: 'Wood', icon: '🔥' },
  { id: 'tools', name: 'Stone Tools', cost: 25, unlocked: false, unlocks: 'Stone', icon: '⛏️' },
  { id: 'physics', name: 'Basic Physics', cost: 40, unlocked: false, unlocks: 'Ramps & Balls', icon: '⚛️' },
  { id: 'masonry', name: 'Masonry', cost: 60, unlocked: false, unlocks: 'Brick', icon: '🧱' },
  { id: 'mechanics', name: 'Mechanics', cost: 100, unlocked: false, unlocks: 'Dominoes', icon: '⚙️' },
];

// --- 3D COMPONENTS ---

const Block = ({ data, removeBlock, addBlock, isSimulating }: { data: BlockData, removeBlock: (id: string) => void, addBlock: (pos: Position, normal: THREE.Vector3) => void, isSimulating: boolean }) => {
  const [hover, setHover] = useState(false);
  const isDynamic = data.type === 'ball' || data.type === 'domino';
  
  const mesh = (
    <mesh 
      onPointerOver={(e) => { e.stopPropagation(); if(!isSimulating) setHover(true); }}
      onPointerOut={(e) => { e.stopPropagation(); setHover(false); }}
      onClick={(e) => {
        if(isSimulating) return;
        e.stopPropagation();
        if (e.button === 2 || e.shiftKey) {
          removeBlock(data.id);
        } else {
          if (e.face && !isDynamic) {
            const { x, y, z } = e.face.normal;
            addBlock([data.pos[0] + x, data.pos[1] + y, data.pos[2] + z], e.face.normal);
          }
        }
      }}
    >
      {data.type === 'ball' ? (
        <sphereGeometry args={[0.4, 32, 32]} />
      ) : data.type === 'ramp' ? (
        <coneGeometry args={[0.7, 1, 4]} />
      ) : data.type === 'domino' ? (
        <boxGeometry args={[0.2, 1, 0.6]} />
      ) : (
        <boxGeometry args={[1, 1, 1]} />
      )}
      <meshStandardMaterial color={BLOCK_COLORS[data.type]} roughness={0.7} />
      {hover && !isSimulating && <Edges scale={1.05} color="white" />}
    </mesh>
  );

  if (data.type === 'ball') {
    return (
      <RigidBody type={isSimulating ? "dynamic" : "fixed"} position={data.pos} colliders="ball" restitution={0.8} friction={0.5}>
        {mesh}
      </RigidBody>
    );
  }

  if (data.type === 'domino') {
    return (
      <RigidBody type={isSimulating ? "dynamic" : "fixed"} position={data.pos} rotation={data.rotation || [0,0,0]} colliders="cuboid" mass={0.5}>
        {mesh}
      </RigidBody>
    );
  }

  if (data.type === 'ramp') {
     return (
       <RigidBody type="fixed" position={data.pos} rotation={data.rotation || [Math.PI/2, Math.PI/4, 0]} colliders="hull">
         {mesh}
       </RigidBody>
     );
  }

  // Standard blocks
  return (
    <RigidBody type="fixed" position={data.pos}>
      {mesh}
    </RigidBody>
  );
};

const Ground = ({ addBlock, isSimulating }: { addBlock: (pos: Position, normal: THREE.Vector3) => void, isSimulating: boolean }) => {
  return (
    <RigidBody type="fixed" position={[0, -0.5, 0]}>
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        onClick={(e) => {
          if(isSimulating) return;
          e.stopPropagation();
          const [x, y, z] = Object.values(e.point).map(Math.round);
          addBlock([x, 0.5, z], new THREE.Vector3(0, 1, 0));
        }}
        receiveShadow
      >
        <planeGeometry args={[100, 100]} />
        <meshStandardMaterial color="#22c55e" />
        {!isSimulating && <gridHelper args={[100, 100, 0x000000, 0x000000]} position={[0, 0.01, 0]} material-opacity={0.2} material-transparent />}
      </mesh>
    </RigidBody>
  );
};

// --- MAIN COMPONENT ---
export default function Game() {
  const [blocks, setBlocks] = useState<BlockData[]>([]);
  const [activeBlock, setActiveBlock] = useState<BlockType>('dirt');
  const [inventionPoints, setInventionPoints] = useState(150); // Start with some IP for testing
  const [techs, setTechs] = useState(TECH_TREE);
  const [era, setEra] = useState('Nomadic');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationKey, setSimulationKey] = useState(0); // Used to reset the physics world
  
  // Point generation over time
  useEffect(() => {
    if (isSimulating) return; // Don't generate points during simulation to prevent abuse
    const timer = setInterval(() => {
      setInventionPoints(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isSimulating]);

  const addBlock = (pos: Position, normal: THREE.Vector3) => {
    if (isSimulating) return;
    
    // Calculate rotation for directional blocks
    let rotation: [number, number, number] = [0, 0, 0];
    
    if (activeBlock === 'ramp') {
       // Just a default ramp angle for now, we could add rotation controls later
       rotation = [Math.PI/2, Math.PI/4, 0];
    } else if (activeBlock === 'domino') {
       rotation = [0, 0, 0];
    }

    // Offset based on block type
    let yOffset = 0.5;
    if (activeBlock === 'domino') yOffset = 0.5; // dominoes are 1 unit tall, center is 0.5
    if (activeBlock === 'ball') yOffset = 0.4;
    
    const x = pos[0];
    const y = Math.round(pos[1] - yOffset) + yOffset;
    const z = pos[2];
    
    setBlocks(prev => [...prev, { 
      id: Math.random().toString(), 
      pos: [x, y, z], 
      type: activeBlock,
      rotation 
    }]);
    
    setInventionPoints(prev => prev + 2);
  };
  
  const removeBlock = (id: string) => {
    if (isSimulating) return;
    setBlocks(prev => prev.filter(b => b.id !== id));
  };

  const unlockTech = (id: string) => {
    const techIndex = techs.findIndex(t => t.id === id);
    if (techIndex === -1) return;
    const tech = techs[techIndex];
    
    if (inventionPoints >= tech.cost && !tech.unlocked) {
      setInventionPoints(prev => prev - tech.cost);
      setTechs(prev => {
        const next = [...prev];
        next[techIndex] = { ...tech, unlocked: true };
        return next;
      });
      
      if (id === 'tools') setEra('Stone Age');
      if (id === 'masonry') setEra('Bronze Age');
      if (id === 'physics') setEra('Age of Reason');
      if (id === 'mechanics') setEra('Industrial Era');
    }
  };

  const toggleSimulation = () => {
    if (isSimulating) {
      // Stop and reset simulation by remounting the Physics context
      setIsSimulating(false);
      setSimulationKey(prev => prev + 1);
    } else {
      setIsSimulating(true);
    }
  };

  return (
    <div className="w-full h-screen relative bg-zinc-950 text-slate-100 selection:bg-orange-500/30 font-sans">
      
      {/* 3D CANVAS */}
      <div className="absolute inset-0">
        <Canvas camera={{ position: [15, 10, 15], fov: 45 }} shadows>
          <Sky distance={45000} sunPosition={[10, 10, 10]} inclination={0.2} azimuth={0.25} turbidity={0.5} />
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} />
          
          <Physics key={simulationKey} gravity={[0, -9.81, 0]} paused={!isSimulating}>
            <Ground addBlock={addBlock} isSimulating={isSimulating} />
            
            {blocks.map(block => (
              <Block 
                key={block.id} 
                data={block}
                removeBlock={removeBlock} 
                addBlock={addBlock}
                isSimulating={isSimulating}
              />
            ))}
          </Physics>
          
          <OrbitControls 
            makeDefault 
            maxPolarAngle={Math.PI / 2 - 0.05} // don't go below ground
            minDistance={3}
            maxDistance={50}
          />
        </Canvas>
      </div>
      
      {/* HUD: TOP BAR */}
      <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start pointer-events-none z-20">
        <div className="game-panel p-4 rounded-xl pointer-events-auto flex items-center gap-4 border-l-4 border-l-orange-500">
          <div>
            <h1 className="game-title text-2xl font-bold text-orange-500 tracking-wider">INVENTION<span className="text-white">CRAFT</span></h1>
            <p className="text-sm text-slate-400 font-medium">Era: <span className="text-orange-400 font-bold">{era}</span></p>
          </div>
        </div>
        
        {/* SIMULATION CONTROLS */}
        <div className="pointer-events-auto flex items-center gap-4 bg-zinc-900/80 backdrop-blur p-2 rounded-full border border-white/10 shadow-2xl">
           <button 
             onClick={toggleSimulation}
             className={`flex items-center gap-2 px-6 py-3 rounded-full font-bold transition-all ${
               isSimulating 
                 ? 'bg-red-500 hover:bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.5)]' 
                 : 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-[0_0_20px_rgba(16,185,129,0.5)]'
             }`}
           >
             {isSimulating ? (
               <><Square className="w-5 h-5 fill-current" /> Stop & Reset</>
             ) : (
               <><Play className="w-5 h-5 fill-current" /> Start Machine</>
             )}
           </button>
           
           {!isSimulating && blocks.length > 0 && (
             <button 
               onClick={() => setBlocks([])}
               className="p-3 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-red-400"
               title="Clear All Blocks"
             >
               <RotateCcw className="w-5 h-5" />
             </button>
           )}
        </div>

        <div className="game-panel p-4 rounded-xl pointer-events-auto flex items-center gap-6">
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate-400 uppercase font-bold tracking-widest">Invention Points</span>
            <div className="flex items-center gap-2 animate-pulse-slow">
              <Lightbulb className="w-5 h-5 text-yellow-400" />
              <span className="text-2xl font-bold game-title text-yellow-400">{inventionPoints}</span>
            </div>
          </div>
          <div className="w-px h-10 bg-white/10" />
          <div className="flex flex-col items-end">
            <span className="text-xs text-slate-400 uppercase font-bold tracking-widest">Objects</span>
            <div className="flex items-center gap-2">
              <Hammer className="w-5 h-5 text-slate-300" />
              <span className="text-2xl font-bold game-title">{blocks.length}</span>
            </div>
          </div>
        </div>
      </header>
      
      {/* HUD: LEFT SIDEBAR (TECH TREE) */}
      <aside className="absolute left-4 top-28 bottom-24 w-72 pointer-events-none z-20 flex flex-col gap-4">
        <div className="game-panel rounded-xl p-5 flex-1 overflow-hidden flex flex-col pointer-events-auto shadow-2xl">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-4">
            <Cpu className="w-5 h-5 text-blue-400" />
            <h2 className="game-title text-lg font-bold">RESEARCH</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {techs.map((tech, i) => (
              <div key={tech.id} className="relative">
                {i > 0 && (
                  <div className="absolute -top-3 left-6 w-0.5 h-3 bg-white/10 z-0"></div>
                )}
                
                <div 
                  className={`p-3 rounded-lg border transition-all duration-300 relative z-10 flex gap-3 ${
                    tech.unlocked 
                      ? 'bg-blue-500/10 border-blue-500/30 text-slate-200 shadow-[0_0_15px_rgba(59,130,246,0.15)]' 
                      : inventionPoints >= tech.cost
                        ? 'bg-orange-500/20 border-orange-500/50 cursor-pointer hover:bg-orange-500/30 hover:-translate-y-0.5 shadow-[0_0_15px_rgba(249,115,22,0.15)]'
                        : 'bg-white/5 border-white/5 opacity-50 cursor-not-allowed'
                  }`}
                  onClick={() => unlockTech(tech.id)}
                >
                  <div className="text-2xl mt-1">{tech.icon}</div>
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <span className="font-bold game-title text-sm">{tech.name}</span>
                      {!tech.unlocked && <span className="text-xs font-bold text-yellow-400 bg-yellow-400/10 px-1.5 py-0.5 rounded">{tech.cost} IP</span>}
                    </div>
                    <div className="text-xs opacity-70">
                      {tech.unlocked ? <span className="text-blue-400">Researched</span> : `Unlocks ${tech.unlocks}`}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
      
      {/* HUD: BOTTOM BAR (INVENTORY) */}
      <footer className={`absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-none z-20 transition-transform duration-500 ${isSimulating ? 'translate-y-32' : 'translate-y-0'}`}>
        <div className="game-panel p-3 rounded-2xl pointer-events-auto flex items-center gap-3 shadow-2xl">
          <div className="text-xs text-slate-400 font-bold uppercase tracking-widest mr-2 game-title" style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}>Build</div>
          
          <div className="flex gap-2">
            {['dirt', 'stone'].map((type) => (
              <button
                key={type}
                onClick={() => setActiveBlock(type as BlockType)}
                className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all ${
                  activeBlock === type ? 'bg-white/20 border-2 border-orange-500 scale-110 shadow-[0_0_20px_rgba(249,115,22,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                }`}
              >
                <div className="w-6 h-6 rounded shadow-inner mb-1" style={{ backgroundColor: BLOCK_COLORS[type as BlockType] }} />
                <span className="text-[10px] uppercase font-bold tracking-wider">{type}</span>
              </button>
            ))}
            
            {techs.find(t => t.id === 'physics')?.unlocked && (
              <>
                <button
                  onClick={() => setActiveBlock('ramp')}
                  className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all animate-in zoom-in ${
                    activeBlock === 'ramp' ? 'bg-white/20 border-2 border-emerald-500 scale-110 shadow-[0_0_20px_rgba(16,185,129,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                  }`}
                >
                  <div className="w-0 h-0 border-l-[12px] border-l-transparent border-b-[20px] border-b-orange-400 border-r-[12px] border-r-transparent mb-1" />
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Ramp</span>
                </button>
                <button
                  onClick={() => setActiveBlock('ball')}
                  className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all animate-in zoom-in ${
                    activeBlock === 'ball' ? 'bg-white/20 border-2 border-emerald-500 scale-110 shadow-[0_0_20px_rgba(16,185,129,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                  }`}
                >
                  <div className="w-6 h-6 rounded-full shadow-inner mb-1 bg-red-500" />
                  <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Ball</span>
                </button>
              </>
            )}

            {techs.find(t => t.id === 'mechanics')?.unlocked && (
              <button
                onClick={() => setActiveBlock('domino')}
                className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all animate-in zoom-in ${
                  activeBlock === 'domino' ? 'bg-white/20 border-2 border-emerald-500 scale-110 shadow-[0_0_20px_rgba(16,185,129,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                }`}
              >
                <div className="w-3 h-8 bg-slate-200 rounded-sm shadow-inner mb-1" />
                <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-400">Domino</span>
              </button>
            )}
          </div>
        </div>
      </footer>
      
      {/* INSTRUCTIONS */}
      <div className={`absolute bottom-6 right-6 game-panel p-5 rounded-xl pointer-events-none z-20 max-w-xs text-sm border-t-2 ${isSimulating ? 'border-t-emerald-500/50' : 'border-t-orange-500/50'} transition-colors`}>
        {isSimulating ? (
          <div>
            <h3 className="font-bold text-emerald-400 mb-2 game-title tracking-wider animate-pulse">SIMULATION RUNNING</h3>
            <p className="text-slate-300">Physics are active! Watch your machine go. Stop the simulation to reset objects and continue building.</p>
          </div>
        ) : (
          <>
            <h3 className="font-bold text-orange-400 mb-3 game-title tracking-wider">BUILD MODE</h3>
            <ul className="space-y-2 text-slate-300">
              <li className="flex items-center gap-2">
                <kbd className="bg-white/10 px-2 py-0.5 rounded border border-white/20 font-sans text-xs">L-Click</kbd>
                <span>Place</span>
              </li>
              <li className="flex items-center gap-2">
                <kbd className="bg-white/10 px-2 py-0.5 rounded border border-white/20 font-sans text-xs">R-Click</kbd>
                <span>Delete</span>
              </li>
            </ul>
          </>
        )}
      </div>

    </div>
  );
}