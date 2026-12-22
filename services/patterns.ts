import { Clip, Note, Role } from '../types';

export const DRUM = { kick: 36, snare: 38, clap: 39, hatC: 42, hatO: 46, tom: 45 } as const;

export const SCALES: Record<string, number[]> = {
  minor: [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  pentatonic: [0, 3, 5, 7, 10],
};

let uid = 0;
export const newId = (p = 'clip') => `${p}-${Date.now().toString(36)}-${(uid++).toString(36)}`;

/** Deterministic random so the same prompt + seed gives the same clip. */
export function rng(seed: number) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function hash(str: string) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

/** Read musical intent from plain words: mood → scale, genre → groove density. */
export function readPrompt(prompt: string) {
  const p = prompt.toLowerCase();
  const scale = /happy|bright|uplift|pop|major|sunny/.test(p) ? 'major' : /jazz|soul|funk|dorian|neo/.test(p) ? 'dorian'
    : /dark|evil|tension|phryg|metal/.test(p) ? 'phrygian' : /blues|pentatonic|rock/.test(p) ? 'pentatonic' : 'minor';
  const style = /trap|drill/.test(p) ? 'trap' : /house|techno|disco|four on/.test(p) ? 'house' : /dnb|drum and bass|jungle|breakbeat/.test(p) ? 'dnb'
    : /lo-?fi|chill|hip ?hop|boom ?bap/.test(p) ? 'lofi' : /ambient|drone|pad|ethereal/.test(p) ? 'ambient' : 'pop';
  const busy = /busy|fast|energetic|hype|syncop|glitch/.test(p) ? 0.75 : /sparse|minimal|calm|slow|chill/.test(p) ? 0.3 : 0.5;
  const bpm = Number((p.match(/(\d{2,3})\s*bpm/) || [])[1]) || null;
  return { scale, style, busy, bpm };
}

/** Rule-based clip generator: works with no API key. */
export function generateLocal(role: Role, prompt: string, seed = Date.now()): Clip {
  const { scale, style, busy } = readPrompt(prompt);
  const sc = SCALES[scale], r = rng(seed ^ hash(prompt + role));
  const root = 48; // C3
  const deg = (i: number, oct = 0) => root + sc[((i % sc.length) + sc.length) % sc.length] + 12 * (oct + Math.floor(i / sc.length));
  const notes: Note[] = [];
  const add = (step: number, note: number, len = 1, vel = 0.8) => notes.push({ step, note, len, vel });

  if (role === 'drums') {
    for (let s = 0; s < 16; s++) {
      if (style === 'house') { if (s % 4 === 0) add(s, DRUM.kick, 1, 1); if (s % 4 === 2) add(s, DRUM.hatO, 1, 0.6); if (s === 4 || s === 12) add(s, DRUM.clap, 1, 0.9); if (r() < busy * 0.4) add(s, DRUM.hatC, 1, 0.4); }
      else if (style === 'trap') { if (s === 0 || s === 7 || (s === 10 && r() < 0.7)) add(s, DRUM.kick, 1, 1); if (s === 8) add(s, DRUM.clap, 1, 1); add(s, DRUM.hatC, 1, s % 2 ? 0.45 : 0.7); if (r() < busy * 0.3) add(s, DRUM.hatC, 1, 0.35); }
      else if (style === 'dnb') { if (s === 0 || s === 10) add(s, DRUM.kick, 1, 1); if (s === 4 || s === 12) add(s, DRUM.snare, 1, 1); if (s % 2 === 0) add(s, DRUM.hatC, 1, 0.5); }
      else if (style === 'ambient') { if (s === 0) add(s, DRUM.kick, 1, 0.7); if (s === 8 && r() < 0.5) add(s, DRUM.tom, 1, 0.5); if (s % 4 === 2 && r() < busy) add(s, DRUM.hatC, 1, 0.3); }
      else { if (s === 0 || s === 8 || (s === 10 && r() < busy)) add(s, DRUM.kick, 1, 1); if (s === 4 || s === 12) add(s, DRUM.snare, 1, 0.95); if (s % 2 === 0 || r() < busy * 0.3) add(s, DRUM.hatC, 1, s % 4 === 0 ? 0.7 : 0.45); }
    }
  } else if (role === 'bass') {
    const prog = [0, 0, 5, 3];
    for (let s = 0; s < 16; s++) {
      const chord = prog[Math.floor(s / 4)];
      if (s % 4 === 0) add(s, deg(chord) - 12, 2, 0.95);
      else if (r() < busy * 0.45) add(s, deg(chord + (r() < 0.3 ? 4 : 0)) - 12, 1, 0.7);
    }
  } else if (role === 'chords' || role === 'pad') {
    const prog = style === 'pop' ? [0, 4, 5, 3] : [0, 5, 3, 4];
    const bars = role === 'pad' ? 1 : 1;
    prog.forEach((c, i) => [0, 2, 4].concat(role === 'pad' ? [6] : []).forEach(iv => add(i * 4, deg(c + iv) + 12, role === 'pad' ? 4 : 3, role === 'pad' ? 0.5 : 0.65)));
    void bars;
  } else if (role === 'arp') {
    const pat = [0, 2, 4, 7, 4, 2];
    for (let s = 0; s < 16; s++) if (r() < 0.55 + busy * 0.4) add(s, deg(pat[s % pat.length] + (s >= 8 ? 5 : 0)) + 12, 1, 0.6);
  } else { // lead
    let d = Math.floor(r() * 5);
    for (let s = 0; s < 16; s++) {
      if (r() < 0.25 + busy * 0.45) { d += Math.floor(r() * 5) - 2; const len = r() < 0.3 ? 2 : 1; add(s, deg(d) + 24, len, 0.75); s += len - 1; }
    }
    if (!notes.length) add(0, deg(0) + 24, 4, 0.7);
  }
  return { id: newId(), name: `${style} ${role}`.toUpperCase(), bars: 1, notes, source: 'local', prompt };
}

/** Starter set so Play makes sound immediately. Scene 1 = groove, scene 2 = variation. */
export function starterClips(role: Role): (Clip | null)[] {
  const a = generateLocal(role, 'lofi chill minor', 7);
  const b = generateLocal(role, 'house energetic minor', 11);
  a.source = 'preset'; b.source = 'preset';
  a.name = 'GROOVE A'; b.name = 'GROOVE B';
  return [a, b, null, null, null, null];
}

export const PRESET_PROMPTS = ['lofi chill minor', 'house energetic', 'trap dark 140 bpm', 'dnb fast', 'ambient ethereal', 'happy pop', 'jazz dorian', 'blues rock'];

export function validateNotes(raw: unknown, role: Role): Note[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((n: any) => ({
    step: Math.max(0, Math.min(31, Math.round(Number(n.step ?? n[0] * 16)))),
    note: Math.max(24, Math.min(96, Math.round(Number(n.note ?? n[1])))),
    len: Math.max(1, Math.min(16, Math.round(Number(n.len ?? 1)))),
    vel: Math.max(0.1, Math.min(1, Number(n.vel ?? 0.8))),
  })).filter(n => Number.isFinite(n.step) && Number.isFinite(n.note) && (role !== 'drums' || [36, 38, 39, 42, 45, 46].includes(n.note)));
}
