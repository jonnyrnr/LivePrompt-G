
import React, { useState, useEffect } from 'react';
import Transport from './components/Transport';
import Browser from './components/Browser';
import SessionView from './components/SessionView';
import DetailView from './components/DetailView';
import Onboarding from './components/Onboarding';
import WelcomeScreen from './components/WelcomeScreen';
import { Track, BufferSize, UIMode, VRAMStats, Clip, AIDevice, Quantization } from './types';
import { INITIAL_BPM, TRACK_COUNT, TRACK_COLORS, SCENE_COUNT } from './constants';
import { audioEngine } from './services/audioService';
import { generateMusicalPattern } from './services/geminiService';

declare global {
  interface AIStudio {
    hasSelectedApiKey: () => Promise<boolean>;
    openSelectKey: () => Promise<void>;
  }
  interface Window {
    aistudio?: AIStudio;
  }
}

const App: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(INITIAL_BPM);
  const [bufferSize, setBufferSize] = useState<BufferSize>(128);
  const [quantization, setQuantization] = useState<Quantization>('1/4');
  const [currentBeat, setCurrentBeat] = useState(1);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [selectedClipIdx, setSelectedClipIdx] = useState<number | null>(null);
  const [uiMode, setUiMode] = useState<UIMode>('laptop');
  const [vram, setVram] = useState<VRAMStats>({ used: 0, total: 8192, loadPercentage: 0, status: 'optimal', ceiling: 85 });
  const [globalPrompt, setGlobalPrompt] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showWelcome, setShowWelcome] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        setHasApiKey(await window.aistudio.hasSelectedApiKey());
      } else {
        setHasApiKey(!!process.env.API_KEY);
      }
    };
    checkKey();
    const interval = setInterval(checkKey, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenKeyPicker = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    } else {
      // Public demo: bring-your-own Gemini key, stored only in this browser (public/byok.js)
      (window as any).__setGeminiKey__?.();
    }
  };

  useEffect(() => {
    const monitor = setInterval(() => {
      const stats = audioEngine.getVRAMStatus();
      setVram(prev => ({
        ...prev,
        used: stats.used,
        loadPercentage: stats.load,
        status: stats.load > prev.ceiling ? 'warning' : 'optimal'
      }));
    }, 1000);
    return () => clearInterval(monitor);
  }, []);

  useEffect(() => {
    const initialTracks: Track[] = Array.from({ length: TRACK_COUNT }).map((_, i) => createDefaultTrack(i));
    setTracks(initialTracks);
    initialTracks.forEach(t => audioEngine.createTrack(t.id));
  }, []);

  const createDefaultTrack = (index: number): Track => {
    const isAutoFiller = index === TRACK_COUNT - 1;
    const isVoxTrack = index === 1; 
    const trackNames = ['AI KICK', 'VOX CLONE', 'NEURAL BASS', 'TRANSFORM LEAD', 'SUB SYNTH', 'TEXTURE AI', 'RHYTHM', 'NEURAL FILL'];
    
    const devices: AIDevice[] = [];
    
    if (isVoxTrack) {
      devices.push({
        id: `vox-${Date.now()}-${index}`,
        type: 'voice-clone',
        name: 'VOX CLONE',
        isActive: true,
        isOutOfProcess: true,
        ipcLatency: 18,
        vramFootprint: 1400,
        ipcSequence: 0,
        params: { DRIVE: 0.2, AIR: 0.5, SPACE: 0.6 },
        formantPreservation: 0.95
      });
    } else {
      devices.push({ 
        id: `gen-${Date.now()}-${index}`, 
        type: 'generator', 
        name: 'NEURAL GENERATOR', 
        isActive: true, 
        isOutOfProcess: true,
        ipcLatency: 12,
        vramFootprint: 1024,
        ipcSequence: 0,
        params: { MORPH: 0.3, DRIVE: 0.2, SPACE: 0.4, TENSION: 0.5 }
      });
      // Pre-populate with a transformer for every new track for immediate functionality
      devices.push({
        id: `trans-${Date.now()}-${index}`,
        type: 'transformer',
        name: 'NEURAL TRANSFORMER',
        isActive: false,
        isOutOfProcess: true,
        ipcLatency: 15,
        vramFootprint: 512,
        ipcSequence: 0,
        params: { WET: 0.5, FEEDBACK: 0.3, DEPTH: 0.4 }
      });
    }

    return {
      id: `track-${Date.now()}-${index}`,
      name: trackNames[index] || `TRACK ${index + 1}`,
      clips: Array(SCENE_COUNT).fill(null),
      volume: isAutoFiller ? 0 : 80,
      muted: false,
      soloed: false,
      color: TRACK_COLORS[index % TRACK_COLORS.length],
      lookaheadOffset: 0,
      isAutoFiller,
      deviceChain: devices
    };
  };

  const handleAddTrack = () => {
    const nextIdx = tracks.length;
    const newTrack = createDefaultTrack(nextIdx);
    setTracks(prev => [...prev, newTrack]);
    audioEngine.createTrack(newTrack.id);
    setSelectedTrackId(newTrack.id);
  };

  const handleTogglePlay = async () => {
    await audioEngine.init();
    if (isPlaying) {
      audioEngine.stopTransport();
      setIsPlaying(false);
      setCurrentBeat(1);
      if ((window as any)._beatInterval) clearInterval((window as any)._beatInterval);
    } else {
      setIsPlaying(true);
      audioEngine.startTransport();
      const interval = setInterval(() => {
        setCurrentBeat(prev => (prev % 4) + 1);
      }, (60000 / bpm));
      (window as any)._beatInterval = interval;
    }
  };

  const handleGenerate = async (targetTrackId?: string, sceneIdx: number = 0) => {
    if (!globalPrompt || isGenerating || !hasApiKey) return;
    setIsGenerating(true);
    
    const fillerTrack = tracks.find(t => t.isAutoFiller);
    if (fillerTrack) audioEngine.triggerPhaseLockedAutoFill(fillerTrack.id, true);

    try {
      const pattern = await generateMusicalPattern('AI Generative', globalPrompt);
      const targetId = targetTrackId || selectedTrackId || tracks[0].id;
      
      setTracks(prev => prev.map(t => {
        if (t.id === targetId) {
          const newClips = [...t.clips];
          newClips[sceneIdx] = {
            id: `clip-${Date.now()}`,
            name: globalPrompt.substring(0, 10).toUpperCase() || 'NEURAL',
            pattern,
            isPlaying: false,
            isQueued: false,
            seed: Math.floor(Math.random() * 999999),
            temperature: 0.7,
            chaos: 0.5,
            prompt: globalPrompt,
            isWarped: true,
            warpMode: 'Neural Warp'
          };
          return { ...t, clips: newClips };
        }
        return t;
      }));
    } catch (err) {
      console.error("Neural Inference Failed", err);
    } finally {
      setIsGenerating(false);
      if (fillerTrack) audioEngine.triggerPhaseLockedAutoFill(fillerTrack.id, false);
    }
  };

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await audioEngine.exportWithMastering(tracks.map(t => t.id));
      alert("AI Neural Mastering Export Complete. The final mix has been processed and normalized.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleUpdateDevice = (trackId: string, deviceId: string, updates: Partial<AIDevice>) => {
    setTracks(prev => prev.map(t => {
      if (t.id === trackId) {
        return {
          ...t,
          deviceChain: t.deviceChain.map(d => {
            if (d.id === deviceId) return { ...d, ...updates };
            return d;
          })
        };
      }
      return t;
    }));
  };

  const handleAddDevice = (trackId: string, type: AIDevice['type']) => {
    const devNames: Record<string, string> = {
      'generator': 'NEURAL GEN',
      'transformer': 'AI TRANSFORMER',
      'vst-bridge': 'VST BRIDGE HOST',
      'sandboxed-ai': 'NEURAL KERNEL',
      'voice-clone': 'ACE STUDIO BRIDGE',
      'mastering': 'AI MASTER CHAIN'
    };

    const newDevice: AIDevice = {
      id: `dev-${Date.now()}`,
      type,
      name: devNames[type] || 'NEW DEVICE',
      isActive: true,
      isOutOfProcess: true,
      ipcLatency: 12,
      vramFootprint: 512,
      ipcSequence: 0,
      params: type === 'vst-bridge' ? { MIX: 1.0, WET: 0.5, PLUGIN: 'NeuralCompressor' } : { MIX: 0.5, DRIVE: 0.2, SPACE: 0.4 }
    };

    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, deviceChain: [...t.deviceChain, newDevice] } : t));
  };

  const handleUpdateClip = (trackId: string, clipIdx: number, updates: Partial<Clip>) => {
    setTracks(prev => prev.map(t => {
      if (t.id === trackId) {
        const newClips = [...t.clips];
        if (newClips[clipIdx]) {
          newClips[clipIdx] = { ...newClips[clipIdx]!, ...updates };
        }
        return { ...t, clips: newClips };
      }
      return t;
    }));
  };

  const handleVolumeChange = (trackId: string, value: number) => {
    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, volume: value } : t));
    audioEngine.setVolume(trackId, value);
  };

  if (showWelcome) return <WelcomeScreen onSelectMode={(m) => { setUiMode(m); setShowWelcome(false); setShowOnboarding(true); }} />;

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-[#050505] select-none text-[#d1d1d1] font-sans">
      <Transport 
        isPlaying={isPlaying} onTogglePlay={handleTogglePlay}
        bpm={bpm} onBpmChange={(v) => { setBpm(v); audioEngine.setBPM(v); }}
        bufferSize={bufferSize} onBufferChange={(v) => { setBufferSize(v); audioEngine.setBufferSize(v); }}
        quantization={quantization} onQuantizationChange={setQuantization}
        vramLoad={vram.loadPercentage} uiMode={uiMode} currentBeat={currentBeat}
        globalPrompt={globalPrompt} onPromptChange={setGlobalPrompt} onGenerate={() => handleGenerate()}
        onExport={handleExport}
        hasApiKey={hasApiKey} onOpenKeyPicker={handleOpenKeyPicker}
      />

      <div className="flex flex-grow overflow-hidden relative">
        <Browser onClose={() => {}} />
        
        <main className="flex-grow flex flex-col relative bg-[#080808] overflow-hidden">
          <div className="flex-grow overflow-auto relative custom-scrollbar" id="session-grid">
            <SessionView 
              tracks={tracks} 
              selectedTrackId={selectedTrackId}
              onSelectTrack={setSelectedTrackId}
              selectedClipIdx={selectedClipIdx}
              onSelectClip={setSelectedClipIdx}
              onAddTrack={handleAddTrack}
              onVolumeChange={handleVolumeChange}
              onLaunchClip={(tid, idx) => {
                const track = tracks.find(t => t.id === tid);
                const clip = track?.clips[idx];
                if (clip) {
                  audioEngine.playPattern(tid, clip.pattern);
                  setTracks(prev => prev.map(tr => tr.id === tid ? { 
                    ...tr, 
                    clips: tr.clips.map((c, i) => i === idx ? (c ? {...c, isPlaying: true} : null) : (c ? {...c, isPlaying: false} : null)) 
                  } : tr));
                }
              }}
              onGenerateClip={(tid, idx) => handleGenerate(tid, idx)}
            />
          </div>

          <DetailView 
            selectedTrack={tracks.find(t => t.id === selectedTrackId) || null} 
            selectedClipIdx={selectedClipIdx}
            onUpdateDevice={handleUpdateDevice}
            onAddDevice={handleAddDevice}
            onUpdateClip={handleUpdateClip}
            uiMode={uiMode}
          />
        </main>
      </div>

      {(isGenerating || isExporting) && (
        <div className="absolute bottom-32 right-6 z-[60] bg-black/95 border border-[#00F0FF]/30 px-6 py-4 rounded-2xl backdrop-blur-2xl flex items-center gap-5 shadow-2xl border-l-4 border-l-[#00F0FF] animate-in slide-in-from-right-4 duration-500">
          <div className="w-6 h-6 border-3 border-[#00F0FF] border-t-transparent rounded-full animate-spin" />
          <div className="flex flex-col">
            <span className="text-[11px] font-black text-[#00F0FF] uppercase tracking-[0.2em]">{isExporting ? 'AI Mastering Engine' : 'Neural Inference'}</span>
            <span className="text-[9px] text-white/40 uppercase font-bold">{isExporting ? 'Optimizing Final Mix...' : 'Synthesizing Patterns...'}</span>
          </div>
        </div>
      )}

      {showOnboarding && <Onboarding onComplete={() => setShowOnboarding(false)} />}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #444; }
      `}</style>
    </div>
  );
};

export default App;
