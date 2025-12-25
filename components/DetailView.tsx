
import React, { useState, useEffect } from 'react';
import { Track, AIDevice, UIMode, WarpMode, Clip } from '../types';
import { 
  Terminal, ShieldCheck, Settings2, Waves, 
  Power, GripVertical, Wand2, Disc3, ArrowRight, Activity,
  Mic2, Cpu, Database, Scissors, MousePointer2, Plus, 
  Sliders, Music, Dices, ChevronRight, Binary, ExternalLink, 
  Layers, Volume2, MoveHorizontal
} from 'lucide-react';

interface DetailViewProps {
  selectedTrack: Track | null;
  selectedClipIdx: number | null;
  onUpdateDevice: (trackId: string, deviceId: string, updates: Partial<AIDevice>) => void;
  onAddDevice: (trackId: string, type: AIDevice['type']) => void;
  onUpdateClip: (trackId: string, clipIdx: number, updates: Partial<Clip>) => void;
  uiMode: UIMode;
}

const MacroKnob: React.FC<{ label: string; value: number; color: string; onChange: (v: number) => void }> = ({ label, value, color, onChange }) => (
  <div className="flex flex-col items-center gap-2 group">
    <div className="relative w-14 h-14 cursor-ns-resize" onMouseDown={(e) => {
      const startY = e.clientY;
      const startVal = value;
      const onMouseMove = (moveE: MouseEvent) => {
        const delta = (startY - moveE.clientY) / 150;
        onChange(Math.max(0, Math.min(1, startVal + delta)));
      };
      const onMouseUp = () => {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
      };
      document.addEventListener('mousemove', onMouseMove);
      document.addEventListener('mouseup', onMouseUp);
    }}>
      <svg viewBox="0 0 40 40" className="w-full h-full -rotate-90">
        <circle cx="20" cy="20" r="18" fill="#0a0a0a" />
        <circle cx="20" cy="20" r="15" fill="none" stroke="#222" strokeWidth="4" />
        <circle 
          cx="20" cy="20" r="15" fill="none" stroke={color} strokeWidth="4" 
          strokeDasharray={`${value * 94.2} 94.2`}
          strokeLinecap="round"
          className="transition-all duration-75"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center text-[10px] font-mono font-black text-white/30 group-hover:text-white/60 transition-colors">
        {Math.round(value * 127)}
      </div>
    </div>
    <span className="text-[8px] font-black uppercase tracking-widest text-white/10 group-hover:text-white/40 transition-colors truncate w-16 text-center">{label}</span>
  </div>
);

const DetailView: React.FC<DetailViewProps> = ({ 
  selectedTrack, selectedClipIdx, onUpdateDevice, onAddDevice, onUpdateClip, uiMode 
}) => {
  const [activeTab, setActiveTab] = useState<'chain' | 'warp' | 'clip'>('chain');
  const [warpAlgo, setWarpAlgo] = useState<WarpMode>('Neural Warp');
  const [showDeviceMenu, setShowDeviceMenu] = useState(false);

  const ALGORITHMS: WarpMode[] = ['Beats', 'Tones', 'Texture', 'Complex Pro', 'Neural Warp'];
  const DEVICE_TYPES: AIDevice['type'][] = ['generator', 'transformer', 'vst-bridge', 'sandboxed-ai', 'voice-clone'];

  const selectedClip = selectedTrack && selectedClipIdx !== null ? selectedTrack.clips[selectedClipIdx] : null;

  const handleParamChange = (trackId: string, deviceId: string, paramKey: string, value: number | string) => {
    const device = selectedTrack?.deviceChain.find(d => d.id === deviceId);
    if (!device) return;
    const newParams = { ...device.params, [paramKey]: value };
    onUpdateDevice(trackId, deviceId, { params: newParams });
  };

  return (
    <div className="h-72 bg-[#0d0d0d] border-t border-black flex overflow-hidden z-40 relative shadow-[0_-15px_40px_rgba(0,0,0,0.6)]">
      
      {/* SYSTEM HOST STATUS */}
      <div className="w-72 border-r border-black flex flex-col bg-[#141414] p-4 relative">
        <div className="flex items-center gap-2 mb-4">
          <Terminal size={14} className="text-[#00F0FF]" />
          <span className="text-[10px] font-black text-white/60 uppercase tracking-widest">Neural Kernel v2.5</span>
        </div>
        
        <div className="flex-grow flex flex-col gap-3">
          <div className="bg-black/60 rounded-lg p-3 border border-white/5 space-y-3 shadow-inner">
            <div className="flex justify-between items-center">
              <span className="text-[9px] font-black text-white/20 uppercase flex items-center gap-1">
                <Database size={10} /> Latent Memory
              </span>
              <span className="text-[9px] font-mono text-[#00FF41]">OPTIMIZED</span>
            </div>
            <div className="grid grid-cols-4 gap-1 h-3">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`h-full rounded-sm ${i <= 3 ? 'bg-[#00FF41]/40' : 'bg-white/5'}`} />
              ))}
            </div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-[9px] font-black text-white/20 uppercase">Warp Inference</span>
              <span className="text-[9px] font-mono text-[#FF9500]">8.2ms</span>
            </div>
          </div>
          <div className="mt-auto flex items-center gap-2 text-[10px] text-[#00FF41] font-black uppercase tracking-tighter">
             <ShieldCheck size={12} />
             <span>Core IPC Verified</span>
          </div>
        </div>
      </div>

      <div className="flex-grow flex flex-col bg-[#080808]">
        {/* VIEW SELECTOR */}
        <div className="h-10 bg-[#121212] border-b border-black flex items-center px-6 gap-8 relative">
          <button 
            onClick={() => setActiveTab('chain')}
            className={`flex items-center gap-2 h-full px-2 transition-all ${activeTab === 'chain' ? 'text-white border-b-2 border-[#00F0FF]' : 'text-white/20 hover:text-white/40'}`}
          >
            <Settings2 size={16} />
            <span className="text-[10px] font-black uppercase tracking-widest">Neural Chain</span>
          </button>
          <button 
            onClick={() => setActiveTab('warp')}
            className={`flex items-center gap-2 h-full px-2 transition-all ${activeTab === 'warp' ? 'text-white border-b-2 border-[#FF9500]' : 'text-white/20 hover:text-white/40'}`}
          >
            <Waves size={16} />
            <span className="text-[10px] font-black uppercase tracking-widest">Neural Warp Engine</span>
          </button>
          {selectedClip && (
            <button 
              onClick={() => setActiveTab('clip')}
              className={`flex items-center gap-2 h-full px-2 transition-all ${activeTab === 'clip' ? 'text-white border-b-2 border-[#A05EFF]' : 'text-white/20 hover:text-white/40'}`}
            >
              <Music size={16} />
              <span className="text-[10px] font-black uppercase tracking-widest">Clip Editor</span>
            </button>
          )}
        </div>

        {/* WORKSPACE CONTENT */}
        <div className="flex-grow p-6 flex gap-8 items-center overflow-x-auto custom-scrollbar">
          {!selectedTrack ? (
            <div className="w-full flex flex-col items-center justify-center opacity-10">
               <Disc3 size={64} className="animate-spin-slow mb-4" />
               <span className="text-sm font-black uppercase tracking-[0.5em]">Select Track For Device Chain</span>
            </div>
          ) : activeTab === 'chain' ? (
            <>
              {selectedTrack.deviceChain.map((dev, idx) => (
                <div key={dev.id} className="flex items-center gap-8 h-full">
                  <div className="min-w-[320px] h-full max-h-[220px] bg-[#141414] rounded-xl border border-white/5 flex flex-col shadow-2xl relative overflow-hidden group/dev">
                    <div className="h-9 bg-[#1c1c1c] flex items-center px-3 justify-between border-b border-black">
                      <div className="flex items-center gap-2">
                        <GripVertical size={12} className="text-white/10" />
                        <button 
                          onClick={() => onUpdateDevice(selectedTrack.id, dev.id, { isActive: !dev.isActive })}
                          className={`hover:scale-110 transition-transform ${dev.isActive ? 'text-[#00FF41]' : 'text-white/10'}`}
                        >
                          <Power size={12} />
                        </button>
                        <span className="text-[9px] font-black text-white/60 uppercase tracking-widest truncate max-w-[120px]">{dev.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        {dev.type === 'voice-clone' && <Mic2 size={10} className="text-[#A05EFF]" />}
                        {dev.type === 'vst-bridge' && <ExternalLink size={10} className="text-[#00F0FF]" />}
                        {dev.type === 'transformer' && <Binary size={10} className="text-orange-500" />}
                        <Cpu size={10} className="text-[#00F0FF] opacity-40" />
                      </div>
                    </div>
                    
                    <div className="flex-grow p-4 grid grid-cols-4 gap-4">
                      {Object.entries(dev.params).map(([key, val]) => (
                        typeof val === 'number' && (
                          <MacroKnob 
                            key={key} 
                            label={key} 
                            value={val} 
                            color={selectedTrack.color} 
                            onChange={(v) => handleParamChange(selectedTrack.id, dev.id, key, v)} 
                          />
                        )
                      ))}
                      {dev.type === 'vst-bridge' && (
                        <div className="col-span-2 flex flex-col justify-center">
                           <span className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">Active Plugin</span>
                           <input 
                             type="text" 
                             value={dev.params.PLUGIN as string || ''} 
                             onChange={(e) => handleParamChange(selectedTrack.id, dev.id, 'PLUGIN', e.target.value)}
                             className="bg-black/60 border border-white/5 rounded px-2 py-1 text-[10px] text-[#00F0FF] font-mono outline-none focus:border-[#00F0FF]/40"
                           />
                        </div>
                      )}
                      {dev.formantPreservation !== undefined && (
                        <MacroKnob 
                          label="FORMANT" 
                          value={dev.formantPreservation} 
                          color="#A05EFF" 
                          onChange={(v) => onUpdateDevice(selectedTrack.id, dev.id, { formantPreservation: v })} 
                        />
                      )}
                    </div>
                  </div>
                  {idx < selectedTrack.deviceChain.length - 1 && <ArrowRight size={20} className="text-white/5" />}
                </div>
              ))}
              
              <div className="relative">
                <button 
                  onClick={() => setShowDeviceMenu(!showDeviceMenu)}
                  className="min-w-[140px] h-full max-h-[220px] border-2 border-dashed border-white/5 rounded-xl flex flex-col items-center justify-center gap-3 text-white/10 hover:border-[#00F0FF]/20 hover:text-[#00F0FF]/40 transition-all group shadow-inner"
                >
                  <Plus size={28} className="group-hover:rotate-90 transition-transform" />
                  <span className="text-[9px] font-black uppercase tracking-widest text-center leading-tight">Insert Device</span>
                </button>
                
                {showDeviceMenu && (
                  <div className="absolute bottom-full mb-2 left-0 w-48 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-2xl p-2 z-[100] animate-in slide-in-from-bottom-2">
                    {DEVICE_TYPES.map(type => (
                      <button 
                        key={type}
                        onClick={() => { onAddDevice(selectedTrack.id, type); setShowDeviceMenu(false); }}
                        className="w-full text-left px-3 py-2 rounded-lg text-[10px] font-black uppercase text-white/60 hover:bg-[#00F0FF]/10 hover:text-[#00F0FF] transition-all flex items-center justify-between"
                      >
                        {type.replace('-', ' ')}
                        <ChevronRight size={10} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : activeTab === 'warp' ? (
            /* NEURAL WARP ENGINE UI */
            <div className="flex-grow h-full flex gap-6 overflow-hidden">
              <div className="w-52 flex flex-col gap-2 bg-black/20 p-2 rounded-xl border border-white/5">
                <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.2em] mb-2 px-1">Algorithm</span>
                {ALGORITHMS.map(algo => (
                  <button 
                    key={algo}
                    onClick={() => setWarpAlgo(algo)}
                    className={`text-left px-3 py-2 rounded-lg text-[10px] font-bold uppercase tracking-tight transition-all border ${warpAlgo === algo ? 'bg-[#FF9500] text-black border-transparent shadow-lg shadow-[#FF9500]/20' : 'bg-black/40 text-white/40 border-white/5 hover:border-white/20 hover:text-white/60'}`}
                  >
                    {algo}
                  </button>
                ))}
              </div>

              <div className="flex-grow bg-black/60 rounded-xl border border-white/5 p-4 relative flex flex-col shadow-inner">
                <div className="flex items-center justify-between mb-4">
                   <div className="flex items-center gap-2">
                      <Scissors size={14} className="text-[#FF9500]" />
                      <span className="text-[10px] font-black text-white/80 uppercase tracking-widest">Transient Vector Map</span>
                   </div>
                   <div className="flex gap-4">
                      <div className="flex items-center gap-1.5 bg-black/40 px-2 py-1 rounded border border-white/5">
                         <Volume2 size={10} className="text-[#FF9500]" />
                         <span className="text-[8px] font-mono text-white/40">SENS: 45%</span>
                      </div>
                   </div>
                </div>
                
                {/* Waveform Visualization with Neural Warp logic */}
                <div className="flex-grow flex items-center gap-0.5 relative px-2 bg-black/20 rounded-lg overflow-hidden border border-white/5 group">
                  {Array.from({ length: 120 }).map((_, i) => (
                    <div 
                      key={i} 
                      className="flex-grow bg-white/5 rounded-full relative group cursor-pointer hover:bg-[#FF9500]/40 transition-colors"
                      style={{ height: `${15 + Math.sin(i * 0.15) * 45 + Math.random() * 40}%` }}
                    >
                       {/* Neural Transient Marker Representation */}
                       {i % 15 === 0 && (
                         <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-[1px] h-[calc(100%+8px)] bg-[#FF9500]/40 group-hover:bg-[#FF9500]">
                            <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-[#FF9500] rounded-sm rotate-45" />
                         </div>
                       )}
                    </div>
                  ))}
                  
                  {/* Warp Playhead / Selection Region */}
                  <div className="absolute left-[20%] right-[60%] h-full bg-[#00F0FF]/10 border-x border-[#00F0FF]/30 backdrop-blur-[1px] flex items-center justify-center cursor-move group/drag">
                     <MoveHorizontal size={16} className="text-[#00F0FF] opacity-20 group-hover/drag:opacity-100 transition-opacity" />
                  </div>
                  
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                     <span className="text-[10px] font-black text-white/5 uppercase tracking-[1.5em] select-none">Smart Warp Canvas</span>
                  </div>
                </div>
              </div>

              <div className="w-64 bg-[#141414] rounded-xl border border-white/5 p-4 flex flex-col gap-4 shadow-2xl">
                 <span className="text-[9px] font-black text-white/20 uppercase tracking-[0.2em]">Morph Controls</span>
                 <div className="grid grid-cols-2 gap-4">
                    <MacroKnob label="GRAIN" value={0.7} color="#FF9500" onChange={() => {}} />
                    <MacroKnob label="FLUX" value={0.4} color="#FF9500" onChange={() => {}} />
                    <MacroKnob label="RE-SYNTH" value={0.85} color="#FF9500" onChange={() => {}} />
                    <MacroKnob label="LATENT" value={0.25} color="#FF9500" onChange={() => {}} />
                 </div>
              </div>
            </div>
          ) : (
            /* CLIP EDITOR TAB */
            <div className="flex-grow h-full flex gap-8 overflow-hidden">
               {/* CLIP MIDI GRID VIEW */}
               <div className="flex-grow bg-black/40 rounded-xl border border-white/5 p-4 flex flex-col overflow-hidden relative shadow-inner">
                  <div className="flex items-center justify-between mb-3 px-1">
                     <span className="text-[10px] font-black text-white/40 uppercase tracking-widest flex items-center gap-2">
                        <Music size={12} className="text-[#A05EFF]" /> Neural Pattern Visualizer
                     </span>
                     <span className="text-[8px] font-mono text-white/20 uppercase">Latent Space: 0x{selectedClip?.seed.toString(16)}</span>
                  </div>
                  
                  {/* Simplified MIDI Visualization Grid */}
                  <div className="flex-grow grid grid-cols-16 grid-rows-12 gap-px bg-white/5 rounded overflow-hidden p-px">
                     {Array.from({ length: 192 }).map((_, i) => {
                        const col = i % 16;
                        const row = Math.floor(i / 16);
                        // Mock mapping pattern events to visual grid
                        const isHit = selectedClip?.pattern.some(p => Math.floor(p[0] * 16) === col && (84 - Math.floor(p[1]/6) === row));
                        
                        return (
                           <div 
                             key={i} 
                             className={`rounded-sm transition-all duration-300 ${isHit ? 'bg-[#A05EFF] shadow-[0_0_12px_#A05EFF]' : 'bg-[#111] opacity-40 hover:opacity-60'}`} 
                           />
                        );
                     })}
                  </div>
                  
                  <div className="absolute bottom-6 left-6 flex items-center gap-3">
                     <div className="px-2 py-1 bg-[#A05EFF]/10 rounded border border-[#A05EFF]/20 text-[8px] font-black text-[#A05EFF] uppercase">Probabilistic Sync</div>
                  </div>
               </div>

               {/* CLIP PROPERTIES PANEL */}
               <div className="w-80 bg-[#141414] rounded-xl border border-white/5 p-5 flex flex-col gap-6 shadow-2xl overflow-y-auto custom-scrollbar">
                  <div className="flex items-center gap-2">
                     <Sliders size={16} className="text-[#A05EFF]" />
                     <span className="text-[10px] font-black text-white uppercase tracking-widest">Clip Parameters</span>
                  </div>

                  <div className="space-y-6">
                     <div className="space-y-3">
                        <div className="flex justify-between items-center text-[8px] font-black uppercase text-white/30">
                           <span>Temperature (Creativity)</span>
                           <span className="text-[#A05EFF]">{selectedClip?.temperature.toFixed(2)}</span>
                        </div>
                        <input 
                           type="range" min="0" max="1.5" step="0.01" 
                           value={selectedClip?.temperature || 0.7} 
                           onChange={(e) => onUpdateClip(selectedTrack!.id, selectedClipIdx!, { temperature: parseFloat(e.target.value) })}
                           className="w-full h-1 bg-white/5 rounded-full accent-[#A05EFF] appearance-none cursor-pointer"
                        />
                     </div>

                     <div className="space-y-3">
                        <div className="flex justify-between items-center text-[8px] font-black uppercase text-white/30">
                           <span>Neural Chaos (Entropy)</span>
                           <span className="text-[#A05EFF]">{selectedClip?.chaos.toFixed(2)}</span>
                        </div>
                        <input 
                           type="range" min="0" max="1" step="0.01" 
                           value={selectedClip?.chaos || 0.5} 
                           onChange={(e) => onUpdateClip(selectedTrack!.id, selectedClipIdx!, { chaos: parseFloat(e.target.value) })}
                           className="w-full h-1 bg-white/5 rounded-full accent-[#A05EFF] appearance-none cursor-pointer"
                        />
                     </div>

                     <div className="space-y-3">
                        <div className="flex justify-between items-center text-[8px] font-black uppercase text-white/30">
                           <span>Inference Seed</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <input 
                              type="number" 
                              value={selectedClip?.seed || 0} 
                              onChange={(e) => onUpdateClip(selectedTrack!.id, selectedClipIdx!, { seed: parseInt(e.target.value) })}
                              className="flex-grow bg-black/60 border border-white/5 rounded py-2 px-3 text-[10px] font-mono text-[#A05EFF] focus:outline-none focus:border-[#A05EFF]/40"
                           />
                           <button 
                              onClick={() => onUpdateClip(selectedTrack!.id, selectedClipIdx!, { seed: Math.floor(Math.random() * 999999) })}
                              className="p-2 bg-white/5 hover:bg-[#A05EFF]/20 rounded text-[#A05EFF] transition-colors"
                              title="Randomize Seed"
                           >
                              <Dices size={16} />
                           </button>
                        </div>
                     </div>
                  </div>
                  
                  <div className="mt-auto pt-6 border-t border-white/5 opacity-50 flex items-center justify-between">
                     <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Active Inference Mode</span>
                     <span className="text-[8px] font-mono text-[#00FF41]">OPTIMIZED_V3</span>
                  </div>
               </div>
            </div>
          )}
        </div>
      </div>

      {/* GLOBAL MASTER CONSOLE */}
      <div className="w-64 border-l border-black flex flex-col bg-[#141414] p-4 shadow-[-15px_0_40px_rgba(0,0,0,0.5)]">
         <div className="flex items-center justify-between mb-4">
            <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Master Strip</span>
            <Activity size={14} className="text-[#00F0FF] opacity-40" />
         </div>
         <div className="flex-grow bg-black/60 rounded-lg p-2 flex gap-1.5 justify-center relative shadow-inner border border-white/5 overflow-hidden group">
            {[1, 2].map(i => (
              <div key={i} className="w-10 h-full bg-black/40 relative overflow-hidden rounded-[2px] border border-white/5">
                 <div className="absolute inset-0 flex flex-col-reverse gap-0.5 p-0.5 opacity-20">
                    {Array.from({ length: 20 }).map((_, j) => (
                       <div key={j} className={`w-full h-2 rounded-sm ${j > 16 ? 'bg-red-500' : j > 12 ? 'bg-yellow-400' : 'bg-[#00FF41]'}`} />
                    ))}
                 </div>
                 <div className="absolute bottom-0 w-full bg-[#00FF41] shadow-[0_0_20px_rgba(0,255,65,0.6)] transition-all duration-75" style={{ height: `${55 + Math.random() * 25}%` }} />
              </div>
            ))}
            <div className="absolute bottom-4 right-4 text-[18px] text-[#00FF41] font-mono font-black tracking-tighter drop-shadow-[0_0_10px_rgba(0,255,65,0.5)]">
               -1.2
            </div>
         </div>
      </div>
    </div>
  );
};

export default DetailView;
