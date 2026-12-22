import * as Tone from 'tone';
import { Clip, FX, Quantization, Role, Track } from '../types';
import { DRUM } from './patterns';

/**
 * Real audio engine: one instrument + effect chain per track, clips loop as Tone.Parts
 * on the shared Transport, launches are quantized. The AudioContext is resumed on the
 * first tap/key anywhere (browser autoplay rules) and again on every play action.
 */
type Voice = {
  role: Role;
  play: (note: number, time: number, dur: number, vel: number) => void;
  filter: Tone.Filter; drive: Tone.Distortion; delay: Tone.FeedbackDelay; reverb: Tone.Freeverb; vol: Tone.Volume;
  part: Tone.Part | null; playing: string | null;
  dispose: () => void;
};

const QUANT: Record<Quantization, string> = { '1/16': '16n', '1/8': '8n', '1/4': '4n', '1 Bar': '1m' };

class Engine {
  voices = new Map<string, Voice>();
  master = new Tone.Volume(-4);
  limiter = new Tone.Limiter(-1);
  recorder: Tone.Recorder | null = null;
  quant: Quantization = '1 Bar';
  private wired = false;

  constructor() {
    this.master.chain(this.limiter, Tone.getDestination());
    if (typeof document !== 'undefined') {
      const unlock = () => { void this.start(); };
      ['pointerdown', 'keydown', 'touchstart'].forEach(e => document.addEventListener(e, unlock, { capture: true, passive: true }));
    }
  }

  /** Resume audio (must be inside a user gesture the first time). */
  async start() {
    if (Tone.getContext().state !== 'running') { try { await Tone.start(); } catch { /* retried on next gesture */ } }
    return Tone.getContext().state;
  }
  get state() { return Tone.getContext().state; }

  private makeVoice(role: Role): Voice {
    const filter = new Tone.Filter(18000, 'lowpass');
    const drive = new Tone.Distortion(0);
    const delay = new Tone.FeedbackDelay('8n.', 0.3); delay.wet.value = 0;
    const reverb = new Tone.Freeverb(0.8, 2500); reverb.wet.value = 0;
    const vol = new Tone.Volume(0);
    filter.chain(drive, delay, reverb, vol, this.master);
    let play: Voice['play'];
    const disposables: { dispose: () => void }[] = [];
    if (role === 'drums') {
      const kick = new Tone.MembraneSynth({ pitchDecay: 0.04, octaves: 6, envelope: { attack: 0.001, decay: 0.4, sustain: 0, release: 0.1 } }).connect(filter);
      const snare = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.16, sustain: 0 } });
      const snareHp = new Tone.Filter(1500, 'highpass').connect(filter); snare.connect(snareHp);
      const hat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0 } });
      const hatHp = new Tone.Filter(8000, 'highpass').connect(filter); hat.connect(hatHp);
      const ohat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.22, sustain: 0 } }); ohat.connect(hatHp);
      const tom = new Tone.MembraneSynth({ octaves: 2, envelope: { decay: 0.3, sustain: 0 } }).connect(filter);
      disposables.push(kick, snare, snareHp, hat, hatHp, ohat, tom);
      play = (note, time, _dur, vel) => {
        if (note === DRUM.kick) kick.triggerAttackRelease('C1', '8n', time, vel);
        else if (note === DRUM.snare || note === DRUM.clap) snare.triggerAttackRelease(note === DRUM.clap ? 0.08 : 0.16, time, vel);
        else if (note === DRUM.hatO) ohat.triggerAttackRelease(0.2, time, vel * 0.7);
        else if (note === DRUM.tom) tom.triggerAttackRelease('G2', '8n', time, vel);
        else hat.triggerAttackRelease(0.04, time, vel * 0.7);
      };
    } else {
      const synth: Tone.PolySynth | Tone.MonoSynth =
        role === 'bass' ? new Tone.MonoSynth({ oscillator: { type: 'sawtooth' }, filter: { Q: 2, type: 'lowpass' }, filterEnvelope: { attack: 0.01, decay: 0.2, sustain: 0.3, baseFrequency: 120, octaves: 2.5 }, envelope: { attack: 0.005, decay: 0.2, sustain: 0.6, release: 0.2 } })
        : role === 'pad' ? new Tone.PolySynth(Tone.AMSynth, { envelope: { attack: 0.4, decay: 0.3, sustain: 0.8, release: 1.2 } })
        : role === 'chords' ? new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle8' }, envelope: { attack: 0.01, decay: 0.3, sustain: 0.4, release: 0.6 } })
        : role === 'arp' ? new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'square8' }, envelope: { attack: 0.002, decay: 0.15, sustain: 0.1, release: 0.2 } })
        : new Tone.PolySynth(Tone.FMSynth, { modulationIndex: 6, envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.4 } });
      synth.connect(filter);
      (synth as any).volume.value = role === 'pad' ? -10 : role === 'chords' ? -8 : -6;
      disposables.push(synth);
      play = (note, time, dur, vel) => synth.triggerAttackRelease(Tone.Frequency(note, 'midi').toFrequency(), dur, time, vel);
    }
    return { role, play, filter, drive, delay, reverb, vol, part: null, playing: null,
      dispose: () => { disposables.forEach(d => d.dispose()); [filter, drive, delay, reverb, vol].forEach(n => n.dispose()); } };
  }

  /** Create/remove voices to match the track list, and apply mix + FX. */
  sync(tracks: Track[]) {
    const ids = new Set(tracks.map(t => t.id));
    for (const [id, v] of this.voices) if (!ids.has(id)) { v.part?.dispose(); v.dispose(); this.voices.delete(id); }
    const anySolo = tracks.some(t => t.soloed);
    for (const t of tracks) {
      let v = this.voices.get(t.id);
      if (!v) { v = this.makeVoice(t.role); this.voices.set(t.id, v); }
      const audible = !t.muted && (!anySolo || t.soloed);
      v.vol.volume.rampTo(audible && t.volume > 0 ? (t.volume / 100) * 30 - 30 : -Infinity, 0.05);
      this.applyFX(v, t.fx);
    }
    this.wired = true;
  }
  private applyFX(v: Voice, fx: FX) {
    v.filter.frequency.rampTo(200 * Math.pow(90, fx.cutoff), 0.05);    // 200 Hz .. 18 kHz
    v.drive.distortion = fx.drive * 0.8; v.drive.wet.value = fx.drive > 0.01 ? 1 : 0;
    v.delay.wet.rampTo(fx.delay * 0.6, 0.05);
    v.reverb.wet.rampTo(fx.reverb * 0.7, 0.05);
  }

  setBpm(bpm: number) { Tone.getTransport().bpm.rampTo(Math.max(40, Math.min(220, bpm)), 0.05); }

  private buildPart(v: Voice, clip: Clip) {
    const events = clip.notes.map(n => ({ time: `0:0:${n.step}`, n }));
    const part = new Tone.Part((time, ev: any) => {
      const n = ev.n; v.play(n.note, time, Tone.Time('16n').toSeconds() * n.len, n.vel);
    }, events);
    part.loop = true; part.loopEnd = `${clip.bars}m`;
    return part;
  }

  /** Launch (loop) a clip on a track, quantized to the launch setting. Starts the transport if needed. */
  async launch(trackId: string, clip: Clip) {
    await this.start();
    const v = this.voices.get(trackId); if (!v) return;
    const tr = Tone.getTransport();
    const running = tr.state === 'started';
    const at = running ? tr.nextSubdivision(QUANT[this.quant]) : 0;
    if (v.part) { const old = v.part; old.stop(running ? at : undefined); setTimeout(() => old.dispose(), 4000); }
    const part = this.buildPart(v, clip);
    part.start(running ? at : 0);
    v.part = part; v.playing = clip.id;
    if (!running) tr.start('+0.05');
  }
  stopTrack(trackId: string) {
    const v = this.voices.get(trackId); if (!v || !v.part) return;
    const tr = Tone.getTransport();
    const old = v.part; old.stop(tr.state === 'started' ? tr.nextSubdivision(QUANT[this.quant]) : undefined);
    setTimeout(() => old.dispose(), 4000);
    v.part = null; v.playing = null;
  }
  /** Re-schedule a playing clip after its notes were edited. */
  refresh(trackId: string, clip: Clip) {
    const v = this.voices.get(trackId); if (!v || v.playing !== clip.id || !v.part) return;
    const tr = Tone.getTransport();
    const old = v.part; const part = this.buildPart(v, clip);
    const at = tr.nextSubdivision('16n'); old.stop(at); part.start(at); v.part = part;
    setTimeout(() => old.dispose(), 2000);
  }
  async play() { await this.start(); const tr = Tone.getTransport(); if (tr.state !== 'started') tr.start('+0.05'); }
  stopAll() {
    const tr = Tone.getTransport(); tr.stop(); tr.position = 0;
    for (const v of this.voices.values()) { v.part?.dispose(); v.part = null; v.playing = null; }
  }
  /** Audition one note now (clip editor / pads). */
  async preview(trackId: string, note: number, vel = 0.8) {
    await this.start();
    const v = this.voices.get(trackId); if (v) v.play(note, Tone.now() + 0.01, 0.25, vel);
  }
  position() { const tr = Tone.getTransport(); return { running: tr.state === 'started', step: Math.floor((tr.ticks / (tr.PPQ / 4))) } }

  /** Record the master output for N bars and download it (real audio export). */
  async recordBars(bars: number, onDone: (url: string, ext: string) => void) {
    await this.start();
    const rec = new Tone.Recorder(); this.limiter.connect(rec); rec.start();
    const tr = Tone.getTransport();
    if (tr.state !== 'started') tr.start('+0.05');
    const secs = Tone.Time(`${bars}m`).toSeconds() + 0.5;
    setTimeout(async () => {
      const blob = await rec.stop(); this.limiter.disconnect(rec); rec.dispose();
      onDone(URL.createObjectURL(blob), blob.type.includes('ogg') ? 'ogg' : 'webm');
    }, secs * 1000);
    return secs;
  }
  get ready() { return this.wired; }
}

export const engine = new Engine();
export { Tone };
