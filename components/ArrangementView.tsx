
import React from 'react';
import { Track } from '../types';

interface ArrangementViewProps {
  tracks: Track[];
}

const ArrangementView: React.FC<ArrangementViewProps> = ({ tracks }) => {
  return (
    <div className="flex h-full bg-[#1a1a1a] overflow-hidden">
      {/* Timeline Labels */}
      <div className="w-full flex flex-col overflow-auto">
        <div className="h-8 bg-[#2b2b2b] border-b border-black flex sticky top-0 z-10">
          <div className="w-48 bg-[#333] border-r border-black" />
          <div className="flex flex-grow bg-[#222]">
            {Array.from({ length: 16 }).map((_, i) => (
              <div key={i} className="min-w-[120px] text-[10px] text-[#666] p-1 border-r border-black/30 font-mono">
                {i + 1}
              </div>
            ))}
          </div>
        </div>

        {tracks.map((track) => (
          <div key={track.id} className="h-10 flex border-b border-black/20 group hover:bg-white/5">
            <div className="w-48 flex items-center px-2 gap-2 border-r border-black bg-black/10">
              <div className="w-1 h-full" style={{ backgroundColor: track.color }} />
              <span className="text-[10px] font-bold text-[#A0A0A0] uppercase truncate">{track.name}</span>
            </div>
            <div className="flex-grow flex bg-[#1a1a1a] relative">
              {/* Grid Lines */}
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="min-w-[120px] h-full border-r border-black/20" />
              ))}
              <div className="absolute inset-0 flex items-center pointer-events-none opacity-20">
                <p className="w-full text-center text-[8px] uppercase tracking-[1em] text-[#333]">Timeline Empty</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ArrangementView;
