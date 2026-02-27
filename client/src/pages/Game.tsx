import { useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky, OrbitControls, Edges } from '@react-three/drei';
import * as THREE from 'three';
import { Lightbulb, Hammer, Cpu } from 'lucide-react';

// --- GAME LOGIC & TYPES ---
type BlockType = 'grass' | 'dirt' | 'stone' | 'wood' | 'brick';
type Position = [number, number, number];

interface BlockData {
  id: string;
  pos: Position;
  type: BlockType;
}

const BLOCK_COLORS: Record<BlockType, string> = {
  grass: '#4ade80',
  dirt: '#a16207',
  stone: '#9ca3af',
  wood: '#78350f',
  brick: '#b91c1c'
};

const TECH_TREE = [
  { id: 'fire', name: 'Fire Control', cost: 10, unlocked: false, unlocks: 'Wood', icon: '🔥' },
  { id: 'tools', name: 'Stone Tools', cost: 25, unlocked: false, unlocks: 'Stone', icon: '⛏️' },
  { id: 'masonry', name: 'Masonry', cost: 50, unlocked: false, unlocks: 'Brick', icon: '🧱' },
  { id: 'architecture', name: 'Architecture', cost: 100, unlocked: false, unlocks: 'Monuments', icon: '🏛️' },
];

// --- 3D COMPONENTS ---

const Block = ({ pos, type, removeBlock, addBlock }: { pos: Position, type: BlockType, removeBlock: (id: string) => void, addBlock: (pos: Position, normal: THREE.Vector3) => void }) => {
  const [hover, setHover] = useState(false);
  
  return (
    <mesh 
      position={pos} 
      onPointerOver={(e) => { e.stopPropagation(); setHover(true); }}
      onPointerOut={(e) => { e.stopPropagation(); setHover(false); }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.button === 2 || e.shiftKey) {
          // Right click or Shift+Click to remove
          // We can't access block id directly here without passing it, let's just use removeBlock with pos matching or pass id
        } else {
          // Add block on face
          if (e.face) {
            const { x, y, z } = e.face.normal;
            addBlock([pos[0] + x, pos[1] + y, pos[2] + z], e.face.normal);
          }
        }
      }}
      onContextMenu={(e) => {
        // Just block default to allow our custom interaction if needed
      }}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={BLOCK_COLORS[type]} roughness={0.8} />
      {hover && <Edges scale={1.05} color="white" />}
    </mesh>
  );
};

const Ground = ({ addBlock }: { addBlock: (pos: Position, normal: THREE.Vector3) => void }) => {
  return (
    <mesh 
      rotation={[-Math.PI / 2, 0, 0]} 
      position={[0, -0.5, 0]}
      onClick={(e) => {
        e.stopPropagation();
        const [x, y, z] = Object.values(e.point).map(Math.round);
        addBlock([x, 0.5, z], new THREE.Vector3(0, 1, 0));
      }}
    >
      <planeGeometry args={[50, 50]} />
      <meshStandardMaterial color="#22c55e" />
      <gridHelper args={[50, 50, 0x000000, 0x000000]} position={[0, 0.01, 0]} material-opacity={0.2} material-transparent />
    </mesh>
  );
};

// --- MAIN COMPONENT ---
export default function Game() {
  const [blocks, setBlocks] = useState<BlockData[]>([]);
  const [activeBlock, setActiveBlock] = useState<BlockType>('dirt');
  const [inventionPoints, setInventionPoints] = useState(0);
  const [techs, setTechs] = useState(TECH_TREE);
  const [era, setEra] = useState('Nomadic');
  
  // Point generation over time
  useEffect(() => {
    const timer = setInterval(() => {
      setInventionPoints(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const addBlock = (pos: Position, normal: THREE.Vector3) => {
    // Snap to grid
    const x = Math.round(pos[0]);
    const y = Math.round(pos[1] - 0.5) + 0.5; // voxels are centered at 0.5, 1.5, etc.
    const z = Math.round(pos[2]);
    
    setBlocks(prev => [...prev, { id: Math.random().toString(), pos: [x, y, z], type: activeBlock }]);
    // Gain an invention point for building
    setInventionPoints(prev => prev + 2);
  };
  
  const removeBlock = (id: string) => {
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
      
      // Update era based on tech
      if (id === 'tools') setEra('Stone Age');
      if (id === 'masonry') setEra('Bronze Age');
      if (id === 'architecture') setEra('Classical Era');
    }
  };

  return (
    <div className="w-full h-screen relative bg-zinc-950 text-slate-100 selection:bg-orange-500/30 font-sans">
      
      {/* 3D CANVAS */}
      <div className="absolute inset-0">
        <Canvas camera={{ position: [8, 8, 8], fov: 45 }}>
          <Sky distance={45000} sunPosition={[10, 10, 10]} inclination={0.2} azimuth={0.25} turbidity={0.5} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 20, 10]} intensity={1.5} castShadow />
          
          <Ground addBlock={addBlock} />
          
          {blocks.map(block => (
            <Block 
              key={block.id} 
              pos={block.pos} 
              type={block.type} 
              removeBlock={() => removeBlock(block.id)} 
              addBlock={addBlock}
            />
          ))}
          
          <OrbitControls 
            makeDefault 
            maxPolarAngle={Math.PI / 2 - 0.05} // don't go below ground
            minDistance={3}
            maxDistance={30}
          />
        </Canvas>
      </div>
      
      {/* HUD: TOP BAR */}
      <header className="absolute top-0 left-0 right-0 p-4 flex justify-between items-start pointer-events-none z-20">
        <div className="game-panel p-4 rounded-xl pointer-events-auto flex items-center gap-4">
          <div>
            <h1 className="game-title text-2xl font-bold text-orange-500 tracking-wider">CIVILIZATION<span className="text-white">CRAFT</span></h1>
            <p className="text-sm text-slate-400 font-medium">Era: <span className="text-orange-400 font-bold">{era}</span></p>
          </div>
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
            <span className="text-xs text-slate-400 uppercase font-bold tracking-widest">Structures</span>
            <div className="flex items-center gap-2">
              <Hammer className="w-5 h-5 text-slate-300" />
              <span className="text-2xl font-bold game-title">{blocks.length}</span>
            </div>
          </div>
        </div>
      </header>
      
      {/* HUD: LEFT SIDEBAR (TECH TREE) */}
      <aside className="absolute left-4 top-28 bottom-24 w-72 pointer-events-none z-20 flex flex-col gap-4">
        <div className="game-panel rounded-xl p-5 flex-1 overflow-hidden flex flex-col pointer-events-auto">
          <div className="flex items-center gap-2 mb-4 border-b border-white/10 pb-4">
            <Cpu className="w-5 h-5 text-blue-400" />
            <h2 className="game-title text-lg font-bold">TECH TREE</h2>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
            {techs.map((tech, i) => (
              <div key={tech.id} className="relative">
                {/* Tech connection line to previous tech */}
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
                      {tech.unlocked ? <span className="text-blue-400">Research Complete</span> : `Unlocks ${tech.unlocks} Building`}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
      
      {/* HUD: BOTTOM BAR (INVENTORY) */}
      <footer className="absolute bottom-6 left-1/2 -translate-x-1/2 pointer-events-none z-20">
        <div className="game-panel p-3 rounded-2xl pointer-events-auto flex items-center gap-3 shadow-2xl">
          <div className="text-xs text-slate-400 font-bold uppercase tracking-widest mr-2 game-title" style={{ writingMode: 'vertical-rl', textOrientation: 'mixed' }}>Materials</div>
          
          <div className="flex gap-2">
            {['dirt', 'grass'].map((type) => (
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
            
            {techs.find(t => t.id === 'fire')?.unlocked && (
              <button
                onClick={() => setActiveBlock('wood')}
                className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all animate-in zoom-in ${
                  activeBlock === 'wood' ? 'bg-white/20 border-2 border-orange-500 scale-110 shadow-[0_0_20px_rgba(249,115,22,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                }`}
              >
                <div className="w-6 h-6 rounded shadow-inner mb-1" style={{ backgroundColor: BLOCK_COLORS['wood'] }} />
                <span className="text-[10px] uppercase font-bold tracking-wider">Wood</span>
              </button>
            )}
            
            {techs.find(t => t.id === 'tools')?.unlocked && (
              <button
                onClick={() => setActiveBlock('stone')}
                className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all animate-in zoom-in ${
                  activeBlock === 'stone' ? 'bg-white/20 border-2 border-orange-500 scale-110 shadow-[0_0_20px_rgba(249,115,22,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                }`}
              >
                <div className="w-6 h-6 rounded shadow-inner mb-1" style={{ backgroundColor: BLOCK_COLORS['stone'] }} />
                <span className="text-[10px] uppercase font-bold tracking-wider">Stone</span>
              </button>
            )}
            
            {techs.find(t => t.id === 'masonry')?.unlocked && (
              <button
                onClick={() => setActiveBlock('brick')}
                className={`w-16 h-16 rounded-xl flex flex-col items-center justify-center transition-all animate-in zoom-in ${
                  activeBlock === 'brick' ? 'bg-white/20 border-2 border-orange-500 scale-110 shadow-[0_0_20px_rgba(249,115,22,0.3)] z-10' : 'bg-white/5 hover:bg-white/10 border-2 border-transparent'
                }`}
              >
                <div className="w-6 h-6 rounded shadow-inner mb-1" style={{ backgroundColor: BLOCK_COLORS['brick'] }} />
                <span className="text-[10px] uppercase font-bold tracking-wider">Brick</span>
              </button>
            )}
          </div>
        </div>
      </footer>
      
      {/* INSTRUCTIONS */}
      <div className="absolute bottom-6 right-6 game-panel p-5 rounded-xl pointer-events-none z-20 max-w-xs text-sm border-t-2 border-t-orange-500/50">
        <h3 className="font-bold text-orange-400 mb-3 game-title tracking-wider">CONTROLS</h3>
        <ul className="space-y-2 text-slate-300">
          <li className="flex items-start gap-2">
            <kbd className="bg-white/10 px-2 py-0.5 rounded border border-white/20 font-sans text-xs min-w-16 text-center">Left Drag</kbd>
            <span>Rotate Camera</span>
          </li>
          <li className="flex items-start gap-2">
            <kbd className="bg-white/10 px-2 py-0.5 rounded border border-white/20 font-sans text-xs min-w-16 text-center">Right Drag</kbd>
            <span>Pan Camera</span>
          </li>
          <li className="flex items-start gap-2">
            <kbd className="bg-white/10 px-2 py-0.5 rounded border border-white/20 font-sans text-xs min-w-16 text-center">Scroll</kbd>
            <span>Zoom</span>
          </li>
          <li className="flex items-start gap-2 mt-4 pt-2 border-t border-white/10">
            <kbd className="bg-orange-500/20 px-2 py-0.5 rounded border border-orange-500/50 text-orange-400 font-sans text-xs min-w-16 text-center">Left Click</kbd>
            <span>Place Block</span>
          </li>
        </ul>
      </div>

    </div>
  );
}