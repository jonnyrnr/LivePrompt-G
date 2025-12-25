
import React from 'react';
import { Track } from '../types';

interface MixerProps {
  tracks: Track[];
  onVolumeChange: (trackId: string, value: number) => void;
}

const Mixer: React.FC<MixerProps> = ({ tracks, onVolumeChange }) => {
  return (
    <div className="h-64 bg-[#2B2B2B] border-t border-[#121212] flex overflow-x-auto p-2 gap-1">
      {tracks.map((track) => (
        <div key={track.id} className="min-w-[140px] flex flex-col bg-[#333] rounded-sm p-2 border border-[#444]">
          <div className="flex-grow flex flex-col items-center justify-center py-4 gap-2">
            {/* Fader */}
            <div className="relative w-8 flex-grow bg-[#1a1a1a] rounded-sm flex flex-col-reverse p-1">
               <div 
                 className="w-full bg-[#A0A0A0] rounded-sm cursor-pointer hover:bg-white transition-colors"
                 style={{ height: `${track.volume}%`, backgroundColor: track.color }}
               />
               <input 
                 type="range"
                 min="0"
                 max="100"
                 value={track.volume}
                 onChange={(e) => onVolumeChange(track.id, Number(e.target.value))}
                 className="absolute inset-0 opacity-0 cursor-pointer orientation-vertical"
                 style={{ appearance: 'none', width: '100%', height: '100%', WebkitAppearance: 'slider-vertical' }}
               />
            </div>
            
            <div className="text-[10px] font-mono text-white mt-1">
              {(track.volume / 100 * 6 - 6).toFixed(1)} dB
            </div>
          </div>

          <div className="flex gap-1 justify-center mb-2">
            <button className={`w-6 h-6 rounded-sm text-[10px] flex items-center justify-center transition-colors ${track.muted ? 'bg-orange-500 text-black' : 'bg-[#444] text-[#A0A0A0]'}`}>M</button>
            <button className={`w-6 h-6 rounded-sm text-[10px] flex items-center justify-center transition-colors ${track.soloed ? 'bg-blue-400 text-black' : 'bg-[#444] text-[#A0A0A0]'}`}>S</button>
          </div>

          <div 
            className="h-1 rounded-full"
            style={{ backgroundColor: track.color }}
          />
        </div>
      ))}
    </div>
  );
};

export default Mixer;
