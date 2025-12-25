
export type WarpMode = 'Beats' | 'Tones' | 'Texture' | 'Complex Pro' | 'Neural Warp';
export type UIMode = 'studio' | 'laptop' | 'tablet';
export type BufferSize = 32 | 64 | 128 | 256 | 512 | 1024 | 2048;
export type Quantization = '1/32' | '1/16' | '1/8' | '1/4' | '1 Bar';

export interface VRAMStats {
  used: number; // MB
  total: number; // MB
  loadPercentage: number;
  status: 'optimal' | 'warning' | 'critical';
  ceiling: number; // Enforced 85% limit
}

export interface DrumPad {
  id: string;
  note: number;
  name: string;
  isTriggered: boolean;
  prompt: string;
  type: 'prompt' | 'sample' | 'voice';
}

export interface AIDevice {
  id: string;
  type: 'generator' | 'transformer' | 'vst-bridge' | 'sandboxed-ai' | 'voice-clone' | 'mastering';
  name: string;
  params: Record<string, number | string>;
  isActive: boolean;
  isOutOfProcess: boolean;
  ipcLatency: number;
  vramFootprint: number;
  ipcSequence: number; // Atomic sequence for sync
  formantPreservation?: number; // 0.0 to 1.0 for Voice Clone
}

export interface Clip {
  id: string;
  name: string;
  pattern: number[][];
  isPlaying: boolean;
  isQueued: boolean;
  seed: number;
  temperature: number;
  chaos: number;
  prompt: string;
  isWarped: boolean;
  warpMode: WarpMode;
  stems?: boolean;
}

export interface Track {
  id: string;
  name: string;
  clips: (Clip | null)[];
  volume: number;
  muted: boolean;
  soloed: boolean;
  color: string;
  deviceChain: AIDevice[];
  isArmed?: boolean;
  isAutoFiller?: boolean;
  lookaheadOffset: number;
  isDrumRack?: boolean;
  drumPads?: DrumPad[];
}

export interface DAWState {
  bpm: number;
  isPlaying: boolean;
  bufferSize: BufferSize;
  uiMode: UIMode;
  vram: VRAMStats;
  isLinkEnabled: boolean;
  linkPhase: number; // Ableton Link phase sync
  quantization: Quantization;
}
