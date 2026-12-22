import { Track } from '../types';

const vlq = (v: number) => { const b = [v & 0x7f]; while ((v >>= 7)) b.unshift((v & 0x7f) | 0x80); return b; };
const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];

/**
 * Standard MIDI File (format 1) of the session: scenes play in order (1, 2, 3…),
 * each scene lasts as long as its longest clip. One MIDI track per DAW track; drums on channel 10.
 */
export function exportMidi(tracks: Track[], bpm: number): Uint8Array {
  const PPQ = 480, STEP = PPQ / 4;
  const scenes = Math.max(...tracks.map(t => t.clips.length));
  const sceneStart: number[] = []; let t0 = 0;
  for (let s = 0; s < scenes; s++) {
    const bars = Math.max(0, ...tracks.map(t => t.clips[s]?.bars || 0));
    sceneStart.push(t0); t0 += bars * 16 * STEP;
  }
  const chunks: number[][] = [];
  const tempo = Math.round(60000000 / bpm);
  chunks.push([0, 0xff, 0x51, 0x03, (tempo >> 16) & 255, (tempo >> 8) & 255, tempo & 255, 0, 0xff, 0x2f, 0]);
  tracks.forEach((t, ti) => {
    const ch = t.role === 'drums' ? 9 : ti % 9;
    const ev: { tick: number; data: number[] }[] = [];
    const name = Array.from(new TextEncoder().encode(t.name));
    t.clips.forEach((c, s) => c && c.notes.forEach(n => {
      const on = sceneStart[s] + n.step * STEP, off = on + n.len * STEP - 1;
      ev.push({ tick: on, data: [0x90 | ch, n.note, Math.round(n.vel * 127)] }, { tick: off, data: [0x80 | ch, n.note, 0] });
    }));
    ev.sort((a, b) => a.tick - b.tick || (a.data[0] & 0xf0) - (b.data[0] & 0xf0));
    const body: number[] = [0, 0xff, 0x03, ...vlq(name.length), ...name];
    let last = 0;
    ev.forEach(e => { body.push(...vlq(e.tick - last), ...e.data); last = e.tick; });
    body.push(0, 0xff, 0x2f, 0);
    chunks.push(body);
  });
  const out: number[] = [0x4d, 0x54, 0x68, 0x64, ...u32(6), 0, 1, 0, chunks.length, (PPQ >> 8) & 255, PPQ & 255];
  chunks.forEach(c => out.push(0x4d, 0x54, 0x72, 0x6b, ...u32(c.length), ...c));
  return new Uint8Array(out);
}

export function download(name: string, data: Uint8Array | string, type: string) {
  const url = typeof data === 'string' ? data : URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
