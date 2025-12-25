
import React from 'react';
import { Monitor, Laptop, Tablet, Check } from 'lucide-react';
import { UIMode } from '../types';

interface WelcomeScreenProps {
  onSelectMode: (mode: UIMode) => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onSelectMode }) => {
  const modes = [
    {
      id: 'studio' as UIMode,
      title: 'Studio Desktop',
      desc: 'Optimized for 4K/Ultra-wide. Multi-pane layout.',
      icon: <Monitor size={48} />,
      features: ['Dual View Arrangement', 'Full Device Chain', 'Expanded Mixer']
    },
    {
      id: 'laptop' as UIMode,
      title: 'Laptop Mobile',
      desc: 'Optimized for 13"-16". Collapsible panels.',
      icon: <Laptop size={48} />,
      features: ['Tabbed Views', 'Smart Panel Hiding', 'Contextual Detail']
    },
    {
      id: 'tablet' as UIMode,
      title: 'Tablet / Touch',
      desc: 'Optimized for iPads & touch screens.',
      icon: <Tablet size={48} />,
      features: ['Large Touch Targets', 'Gesture Navigation', 'Floating Browser']
    }
  ];

  return (
    <div className="fixed inset-0 z-[300] bg-[#121212] flex flex-col items-center justify-center p-6 overflow-y-auto">
      <div className="max-w-5xl w-full text-center mb-12">
        <h1 className="text-4xl font-black text-white uppercase tracking-[0.2em] mb-4">Neural Flow AI</h1>
        <p className="text-white/40 uppercase tracking-widest text-sm font-bold">Select your workspace configuration</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl w-full">
        {modes.map((mode) => (
          <div 
            key={mode.id}
            onClick={() => onSelectMode(mode.id)}
            className="group relative bg-[#1a1a1a] border border-white/5 rounded-2xl p-8 cursor-pointer hover:border-[#00F0FF]/50 transition-all hover:bg-[#222] flex flex-col items-center text-center"
          >
            <div className="w-24 h-24 rounded-full bg-white/5 flex items-center justify-center text-white/20 group-hover:text-[#00F0FF] group-hover:bg-[#00F0FF]/10 transition-all mb-6">
              {mode.icon}
            </div>
            <h2 className="text-xl font-black text-white uppercase mb-3">{mode.title}</h2>
            <p className="text-sm text-white/40 leading-relaxed mb-6">{mode.desc}</p>
            
            <ul className="space-y-2 mb-8 text-left w-full border-t border-white/5 pt-6">
              {mode.features.map(f => (
                <li key={f} className="flex items-center gap-2 text-[11px] font-bold text-white/60 uppercase tracking-tighter">
                  <Check size={12} className="text-[#00FF41]" />
                  {f}
                </li>
              ))}
            </ul>

            <button className="mt-auto w-full py-3 bg-white/5 rounded-xl text-[11px] font-black uppercase text-white/40 group-hover:bg-[#00F0FF] group-hover:text-black transition-all">
              Initialize Workspace
            </button>
          </div>
        ))}
      </div>

      <div className="mt-12 text-white/10 text-[10px] uppercase font-black tracking-widest">
        Automatic detection: {window.innerWidth}px viewport
      </div>
    </div>
  );
};

export default WelcomeScreen;
