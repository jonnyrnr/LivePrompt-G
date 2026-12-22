export type Role = 'drums' | 'bass' | 'chords' | 'lead' | 'pad' | 'arp';

/** One note in a clip. step = 16th-note index from the clip start. */
export interface Note { step: number; note: number; len: number; vel: number }

export interface Clip {
  id: string;
  name: string;
  bars: 1 | 2;
  notes: Note[];
  source: 'preset' | 'local' | 'gemini' | 'edited';
  prompt?: string;
}

export interface FX { cutoff: number; drive: number; delay: number; reverb: number } // all 0..1

export interface Track {
  id: string;
  name: string;
  role: Role;
  color: string;
  clips: (Clip | null)[];
  volume: number;   // 0..100
  muted: boolean;
  soloed: boolean;
  fx: FX;
}

export type Quantization = '1/16' | '1/8' | '1/4' | '1 Bar';
