
import React, { useState } from 'react';
import { 
  Search, BrainCircuit, Waves, Layers, ChevronLeft, Bot, 
  Disc3, Zap, SearchCode, Database, Tag, Activity
} from 'lucide-react';

interface BrowserProps {
  onClose: () => void;
}

const CATEGORIES = [
  { id: 'apps', name: 'Neural VSTs', icon: Bot, color: '#00F0FF' },
  { id: 'styles', name: 'Style Pool', icon: Disc3, color: '#FF5EC7' },
  { id: 'stems', name: 'Vector Stems', icon: Database, color: '#FF9500' },
  { id: 'relational', name: 'Relational', icon: SearchCode, color: '#00FF41' },
];

const Browser: React.FC<BrowserProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState('apps');
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <aside className="w-80 bg-[#1a1a1a] border-r border-black flex flex-col z-40 relative shadow-[10px_0_30px_rgba(0,0,0,0.5)]">
      <div className="p-4 border-b border-black flex items-center justify-between bg-black/20">
        <div className="flex items-center space-x-2.5">
          <BrainCircuit size={18} className="text-[#00F0FF]" />
          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-white/80">Semantic Browser</span>
        </div>
        <button onClick={onClose} className="text-[#666] hover:text-white transition-colors bg-[#2b2b2b] p-1 rounded">
          <ChevronLeft size={18} />
        </button>
      </div>

      <div className="p-4 border-b border-black bg-black/10">
        <div className="relative group">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#444] group-focus-within:text-[#00F0FF] transition-colors" />
          <input 
            type="text" 
            placeholder="Search mood, vibe, or key..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#111] text-xs py-3 pl-10 pr-4 rounded-lg focus:outline-none border border-white/5 focus:border-[#00F0FF]/40 transition-all placeholder-white/10 font-medium shadow-inner"
          />
        </div>
        <div className="flex gap-2 mt-3 overflow-x-auto no-scrollbar pb-1">
           {['#C_MAJ', '#DARK', '#PHASEY', '#808'].map(tag => (
             <span key={tag} className="px-2 py-1 bg-white/5 rounded text-[8px] font-black text-white/30 hover:bg-[#00F0FF]/10 hover:text-[#00F0FF] cursor-pointer transition-colors whitespace-nowrap border border-white/5 uppercase">{tag}</span>
           ))}
        </div>
      </div>

      <div className="flex flex-grow overflow-hidden">
        {/* CATEGORY NAV */}
        <div className="w-24 bg-[#1a1a1a] border-r border-black overflow-y-auto no-scrollbar flex flex-col">
          {CATEGORIES.map((cat) => (
            <div 
              key={cat.id} 
              onClick={() => setActiveTab(cat.id)}
              className={`p-4 flex flex-col items-center gap-2 cursor-pointer transition-all border-l-4 ${activeTab === cat.id ? 'border-[#00F0FF] bg-[#222] shadow-inner' : 'border-transparent opacity-40 hover:opacity-60'}`}
            >
              <div className="p-2 rounded-xl" style={{ backgroundColor: `${cat.color}15`, color: cat.color }}>
                <cat.icon size={20} />
              </div>
              <span className={`text-[8px] font-black text-center leading-tight uppercase tracking-tighter ${activeTab === cat.id ? 'text-white' : 'text-white/40'}`}>
                {cat.name.split(' ')[0]}
              </span>
            </div>
          ))}
          <div className="mt-auto p-4 border-t border-white/5 opacity-20">
             <Activity size={16} className="text-white mx-auto" />
          </div>
        </div>

        {/* CONTENT AREA */}
        <div className="flex-grow bg-[#141414] overflow-y-auto p-5 custom-scrollbar">
          <div className="flex items-center justify-between mb-5">
             <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Relational Index</span>
             <Tag size={12} className="text-white/10" />
          </div>

          <div className="space-y-4">
             {activeTab === 'apps' && (
               ['Suno Neural Bridge', 'Udio Ultra Host', 'ACE Vox Studio', 'Gemini Composer'].map((name, i) => (
                 <div key={i} draggable className="p-3 bg-[#1e1e1e] border border-white/5 rounded-xl hover:border-[#00F0FF]/40 transition-all cursor-grab active:cursor-grabbing group shadow-xl">
                    <div className="flex items-center justify-between mb-2">
                       <span className="text-[12px] font-bold text-white/90 group-hover:text-[#00F0FF] transition-colors">{name}</span>
                       <Zap size={12} className="text-white/10 group-hover:text-[#FF9500]" />
                    </div>
                    <div className="flex gap-2 items-center">
                       <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-black/40 text-[#00FF41]">VST3</span>
                       <span className="text-[8px] font-black px-1.5 py-0.5 rounded bg-black/40 text-white/20 uppercase tracking-widest">Stable</span>
                    </div>
                 </div>
               ))
             )}

             {activeTab === 'styles' && (
               ['Cyber-Glitch', 'Neo-Soul Vibe', 'Hardcore Techno', 'Cinematic Wash'].map((name, i) => (
                 <div key={i} draggable className="p-3 bg-[#FF5EC7]/5 border border-[#FF5EC7]/10 rounded-xl hover:bg-[#FF5EC7]/10 transition-all cursor-grab group shadow-lg">
                    <div className="flex items-center gap-3">
                       <div className="p-1.5 bg-[#FF5EC7]/20 rounded-lg"><Disc3 size={14} className="text-[#FF5EC7] group-hover:rotate-45 transition-transform" /></div>
                       <span className="text-[11px] font-bold text-white/80">{name}</span>
                    </div>
                    <p className="text-[8px] text-white/20 mt-2 italic font-medium">Latent micro-timing & groove injection.</p>
                 </div>
               ))
             )}

             {activeTab === 'stems' && (
                <div className="space-y-2">
                   {['Project_Alpha_Kick', 'Synth_Lead_X', 'Bass_Neural_01'].map((stem, i) => (
                     <div key={i} className="flex items-center gap-3 p-2 hover:bg-white/5 rounded transition-colors group cursor-pointer">
                        <Waves size={14} className="text-[#FF9500] opacity-40 group-hover:opacity-100" />
                        <span className="text-[11px] text-white/60 group-hover:text-white truncate uppercase tracking-tighter">{stem}</span>
                        <span className="ml-auto text-[8px] text-white/10 group-hover:text-white/20 font-mono">2.4 MB</span>
                     </div>
                   ))}
                </div>
             )}

             {activeTab === 'relational' && (
                <div className="flex flex-col items-center justify-center h-64 text-center px-6">
                   <div className="p-4 bg-[#00FF41]/10 rounded-full mb-4 border border-[#00FF41]/20"><SearchCode size={36} className="text-[#00FF41] animate-pulse" /></div>
                   <p className="text-[12px] font-black text-white/80 mb-3 uppercase tracking-widest leading-tight">Semantic Engine Active</p>
                   <p className="text-[10px] text-white/30 italic leading-relaxed font-medium">Type a description to fetch relational AI patches, VSTs, and previous project stems by mood similarity.</p>
                </div>
             )}
          </div>
          
          <div className="mt-12 pt-6 border-t border-white/5">
             <div className="flex items-center justify-between text-[9px] font-black text-white/20 uppercase tracking-[0.2em] mb-3">
                <span>Recent History</span>
                <span className="cursor-pointer hover:text-white transition-colors">Clear All</span>
             </div>
             <div className="space-y-2">
                {['#Dark_Cyber', '#Vox_Clean', '#Gemini_Pad'].map(h => (
                   <div key={h} className="text-[10px] font-bold text-white/40 hover:text-white/80 cursor-pointer transition-colors flex items-center gap-2 group">
                      <div className="w-1 h-1 bg-white/10 rounded-full group-hover:bg-[#00F0FF]" />
                      {h}
                   </div>
                ))}
             </div>
          </div>
        </div>
      </div>
      
      {/* HOT-SWAP OVERLAY */}
      <div className="absolute inset-0 bg-[#00F0FF05] pointer-events-none opacity-0 group-focus-within:opacity-100 transition-opacity" />
    </aside>
  );
};

export default Browser;
