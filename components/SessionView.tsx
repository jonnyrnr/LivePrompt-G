
import React from 'react';
import { Play, Sparkles, ChevronRight, Infinity as InfinityIcon, Activity, Layers, Plus } from 'lucide-react';
import { Track, Clip } from '../types';
import { SCENE_COUNT } from '../constants';

interface SessionViewProps {
  tracks: Track[];
  onLaunchClip: (trackId: string, sceneIndex: number) => void;
  onGenerateClip: (trackId: string, sceneIndex: number) => void;
  onVolumeChange: (trackId: string, value: number) => void;
  selectedTrackId: string | null;
  onSelectTrack: (id: string) => void;
  selectedClipIdx: number | null;
  onSelectClip: (idx: number | null) => void;
  onAddTrack: () => void;
}

const SCENE_NAMES = ['INTRO', 'VERSE 1', 'BUILD', 'DROP', 'CHORUS', 'VERSE 2', 'BRIDGE', 'OUTRO'];

const SessionView: React.FC<SessionViewProps> = ({ 
  tracks, onLaunchClip, onGenerateClip, onVolumeChange, selectedTrackId, onSelectTrack, 
  selectedClipIdx, onSelectClip, onAddTrack
}) => {
  return (
    <div className="flex h-full bg-[#1a1a1a] p-2 gap-2 overflow-x-auto custom-scrollbar">
      {/* SCENE LABELS */}
      <div className="min-w-[80px] flex flex-col gap-1.5 pt-10">
        {SCENE_NAMES.map((name, i) => (
          <div key={i} className="h-8 flex items-center justify-end pr-3 text-[9px] font-black text-white/10 tracking-[0.2em] border-r border-white/5">
            {name}
          </div>
        ))}
      </div>

      {tracks.map((track) => (
        <div 
          key={track.id} 
          className={`min-w-[160px] flex flex-col gap-1.5 rounded-lg transition-all border-2 ${selectedTrackId === track.id ? 'bg-[#252525] border-white/10 shadow-2xl scale-[1.01]' : 'border-transparent opacity-80 hover:opacity-100'}`}
          onClick={(e) => { e.stopPropagation(); onSelectTrack(track.id); onSelectClip(null); }}
        >
          {/* Track Header */}
          <div 
            className="h-10 flex flex-col items-center justify-center rounded-t-lg shadow-xl relative overflow-hidden group/header cursor-pointer"
            style={{ backgroundColor: track.color }}
          >
            <div className="absolute inset-0 bg-black/10 group-hover/header:bg-black/0 transition-colors" />
            <span className="text-[11px] font-black uppercase tracking-widest text-black/90 z-10 truncate px-2 w-full text-center">{track.name}</span>
            {track.isAutoFiller && (
              <div className="absolute top-1 right-1 p-1 text-black/40">
                <InfinityIcon size={10} />
              </div>
            )}
          </div>

          {/* Clip Slots */}
          <div className="flex flex-col gap-1.5 px-1.5">
            {Array.from({ length: SCENE_COUNT }).map((_, sceneIdx) => {
              const clip = track.clips[sceneIdx];
              const isClipSelected = selectedTrackId === track.id && selectedClipIdx === sceneIdx;
              
              return (
                <div 
                  key={sceneIdx}
                  className={`group relative h-8 bg-[#2B2B2B] rounded-md border transition-all cursor-pointer flex items-center px-2.5 overflow-hidden ${isClipSelected ? 'border-[#00F0FF] bg-[#333]' : 'border-black/80 hover:border-white/20'} ${clip?.isPlaying ? 'bg-[#3d3d3d] shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]' : ''}`}
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    onSelectTrack(track.id);
                    onSelectClip(sceneIdx);
                    if (clip) onLaunchClip(track.id, sceneIdx); 
                  }}
                >
                  {clip ? (
                    <div className="flex items-center justify-between w-full overflow-hidden">
                      <div className={`w-1 h-full absolute left-0 ${clip.isPlaying ? 'bg-[#00FF41]' : 'bg-transparent'}`} />
                      <div className="flex items-center gap-2 truncate">
                        <Play 
                          size={12} 
                          fill={clip.isPlaying ? '#00FF41' : 'white'} 
                          className={clip.isPlaying ? 'text-[#00FF41]' : 'text-white/60'}
                        />
                        <span className="text-[10px] text-white/90 truncate font-black uppercase tracking-tight">{clip.name}</span>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                         {clip.stems && <Layers size={10} className="text-[#00F0FF]" />}
                         <Activity size={10} className="text-white/20" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center w-full opacity-0 group-hover:opacity-100 transition-all">
                      <button 
                        onClick={(e) => { e.stopPropagation(); onGenerateClip(track.id, sceneIdx); }}
                        className="text-[#555] hover:text-[#00F0FF] transition-colors p-1"
                        title="Neural Generate Here"
                      >
                        <Sparkles size={12} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Mixer Console */}
          <div className="mt-auto flex flex-col p-3 bg-black/40 rounded-b-lg border-t border-black/60 gap-3">
            <div className="relative h-24 w-full bg-black/80 rounded-md flex flex-col-reverse p-1 border border-white/5 shadow-inner group/fader">
               <div 
                 className="w-full rounded-sm cursor-pointer transition-all border-t-4 border-white/90 shadow-[0_-2px_10px_rgba(255,255,255,0.1)]"
                 style={{ height: `${track.volume}%`, backgroundColor: track.color }}
               />
               <input 
                 type="range"
                 min="0"
                 max="100"
                 value={track.volume}
                 onChange={(e) => onVolumeChange(track.id, Number(e.target.value))}
                 className="absolute inset-0 opacity-0 cursor-pointer"
               />
               <div className="absolute top-1 right-2 text-[8px] font-mono text-white/20 pointer-events-none uppercase">{(track.volume / 100 * 6 - 6).toFixed(1)} dB</div>
            </div>
          </div>
        </div>
      ))}

      {/* ADD TRACK BUTTON */}
      <div className="min-w-[160px] flex flex-col gap-1.5 h-full opacity-40 hover:opacity-100 transition-opacity">
        <button 
          onClick={onAddTrack}
          className="h-10 bg-[#333] border border-dashed border-white/20 rounded-lg flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest text-white/40 hover:text-white hover:border-white/40 transition-all"
        >
          <Plus size={16} />
          Add Track
        </button>
      </div>

      {/* MASTER SCENE LAUNCHERS */}
      <div className="w-16 flex flex-col gap-1.5 ml-4">
        <div className="h-10 bg-black/60 border border-white/10 flex items-center justify-center rounded-lg shadow-2xl">
           <span className="text-[10px] font-black text-white/20 uppercase tracking-widest">Master</span>
        </div>
        {Array.from({ length: SCENE_COUNT }).map((_, sceneIdx) => (
          <div 
            key={sceneIdx}
            className="h-8 bg-[#2b2b2b] border border-black hover:bg-[#3d3d3d] hover:border-[#00FF41]/40 cursor-pointer flex items-center justify-center rounded-md group relative shadow-lg"
          >
            <ChevronRight size={14} className="text-white/20 group-hover:text-[#00FF41] transition-all" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default SessionView;
