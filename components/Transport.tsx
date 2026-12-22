
import React from 'react';
import { 
  Play, Sparkles, Cpu, Zap, Key, ExternalLink, HelpCircle, Download, Clock
} from 'lucide-react';
import { BufferSize, UIMode, Quantization } from '../types';

interface TransportProps {
  isPlaying: boolean;
  onTogglePlay: () => void;
  bpm: number;
  onBpmChange: (val: number) => void;
  bufferSize: BufferSize;
  onBufferChange: (val: BufferSize) => void;
  quantization: Quantization;
  onQuantizationChange: (val: Quantization) => void;
  vramLoad: number;
  uiMode: UIMode;
  currentBeat: number;
  globalPrompt: string;
  onPromptChange: (val: string) => void;
  onGenerate: () => void;
  onExport: () => void;
  hasApiKey: boolean;
  onOpenKeyPicker: () => void;
}

const Transport: React.FC<TransportProps> = ({ 
  isPlaying, onTogglePlay, bpm, onBpmChange, bufferSize, onBufferChange, 
  quantization, onQuantizationChange,
  vramLoad, uiMode, currentBeat, globalPrompt, onPromptChange, onGenerate,
  onExport, hasApiKey, onOpenKeyPicker
}) => {
  const quantOptions: Quantization[] = ['1/32', '1/16', '1/8', '1/4', '1 Bar'];

  return (
    <div className="h-16 bg-[#181818] border-b border-black flex items-center justify-between px-4 z-50 shadow-2xl" id="prompt-bar">
      
      {/* ENGINE & SYNC */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center bg-black/40 rounded-lg border border-white/5 h-10 px-2 gap-3">
          <div className="flex flex-col items-center">
            <span className="text-[7px] font-black text-[#FF9500] leading-none mb-1">LINK</span>
            <div className="flex gap-0.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full ${i === currentBeat ? 'bg-[#FF9500] shadow-[0_0_8px_#FF9500]' : 'bg-white/5'}`} />
              ))}
            </div>
          </div>
          <input 
            type="number" value={bpm} onChange={(e) => onBpmChange(Number(e.target.value))}
            className="bg-transparent text-white font-mono text-sm w-10 text-center outline-none"
          />
        </div>

        {/* Quantization Selector */}
        <div className="flex items-center bg-black/40 rounded-lg border border-white/5 h-10 px-3 gap-2">
          <Clock size={12} className="text-white/40" />
          <select 
            value={quantization}
            onChange={(e) => onQuantizationChange(e.target.value as Quantization)}
            className="bg-transparent text-[10px] font-black text-white/80 uppercase outline-none cursor-pointer"
          >
            {quantOptions.map(q => <option key={q} value={q} className="bg-[#181818]">{q}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-1 group relative">
          <div 
            onClick={onOpenKeyPicker}
            className={`flex items-center h-10 px-3 gap-2 rounded-lg border cursor-pointer transition-all ${hasApiKey ? 'bg-[#00F0FF]/5 border-[#00F0FF]/20 hover:bg-[#00F0FF]/10' : 'bg-orange-500/10 border-orange-500/40 animate-pulse'}`}
          >
            <Key size={12} className={hasApiKey ? 'text-[#00F0FF]' : 'text-orange-500'} />
            <span className={`text-[8px] font-black uppercase tracking-widest ${hasApiKey ? 'text-[#00F0FF]/60' : 'text-orange-500'}`}>
              {hasApiKey ? 'Core Active' : 'Add Gemini Key'}
            </span>
          </div>
          
          {!hasApiKey && (
            <div className="absolute top-12 left-0 w-72 bg-[#1a1a1a] border border-white/10 p-4 rounded-xl shadow-2xl backdrop-blur-md z-[100] group-hover:block hidden animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-2 mb-2">
                <HelpCircle size={14} className="text-orange-500" />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">Billing Instructions</span>
              </div>
              <p className="text-[10px] text-white/60 leading-relaxed mb-4">
                To use the <strong>Gemini 3 Pro</strong> engine for Neural Warp and advanced pattern generation, you must link an API key from a <strong>Paid Google Cloud Project</strong>.
              </p>
              <a 
                href="https://ai.google.dev/gemini-api/docs/billing" 
                target="_blank" 
                rel="noopener noreferrer"
                className="flex items-center justify-between bg-white/5 hover:bg-[#00F0FF]/10 p-2.5 rounded text-[9px] text-[#00F0FF] font-black uppercase transition-colors border border-white/5"
              >
                Setup Billing Doc
                <ExternalLink size={10} />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* GLOBAL NEURAL PROMPT */}
      <div className="flex-grow max-w-2xl flex items-center space-x-3 mx-8">
        <button onClick={onTogglePlay} className={`h-11 w-11 flex items-center justify-center rounded-xl transition-all ${isPlaying ? 'bg-[#00FF41] text-black shadow-lg scale-105' : 'bg-[#333] text-white/40 hover:text-white'}`}>
          <Play size={20} fill={isPlaying ? 'black' : 'none'} strokeWidth={3} />
        </button>

        <div className="relative flex-grow group">
          <Zap size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#00F0FF] opacity-40 group-focus-within:opacity-100" />
          <input 
            type="text" value={globalPrompt} onChange={(e) => onPromptChange(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && onGenerate()}
            placeholder={hasApiKey ? "Describe vibe: 'Dark Cyberpunk 140bpm with syncopated sub' or 'Ethereal Lo-fi chord swell'..." : "Add a free Gemini API key (top left) to unlock the Neural Engine..."}
            disabled={!hasApiKey}
            className="w-full bg-black/60 border border-white/5 rounded-full py-2.5 pl-11 pr-12 text-sm text-white focus:outline-none focus:border-[#00F0FF]/40 transition-all placeholder-white/10 disabled:cursor-not-allowed shadow-inner"
          />
          <button 
            onClick={onGenerate} 
            disabled={!hasApiKey || !globalPrompt}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#00F0FF] text-black p-2 rounded-full hover:scale-110 active:scale-95 transition-all disabled:bg-[#333] disabled:text-white/10"
            title="Generate via Global Engine"
          >
            <Sparkles size={16} fill="currentColor" />
          </button>
        </div>
      </div>

      {/* MASTERING & VRAM */}
      <div className="flex items-center space-x-6">
        <button 
          onClick={onExport}
          className="flex items-center gap-2 bg-white/5 hover:bg-white/10 border border-white/5 px-4 py-2 rounded-lg text-[9px] font-black text-white/60 uppercase tracking-widest transition-all group active:scale-95"
        >
          <Download size={12} className="group-hover:text-[#00F0FF]" />
          Master & Export
        </button>

        <div className="flex flex-col items-end">
          <div className="flex items-center gap-1.5 mb-1">
             <Cpu size={10} className={vramLoad > 80 ? 'text-red-500 animate-pulse' : 'text-[#00F0FF]'} />
             <span className="text-[8px] font-black text-white/20 uppercase">VRAM GOVERNOR</span>
          </div>
          <div className="w-24 h-1.5 bg-black/60 rounded-full overflow-hidden border border-white/5 shadow-inner">
            <div className={`h-full transition-all duration-500 ${vramLoad > 85 ? 'bg-red-500' : 'bg-[#00F0FF]'}`} style={{ width: `${vramLoad}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Transport;
