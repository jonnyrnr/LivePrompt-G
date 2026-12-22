import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, Sparkles, Download, FileMusic, Plus, Trash2, Copy, Shuffle, Key, Volume2, Headphones, RotateCcw } from 'lucide-react';
import { Clip, FX, Quantization, Role, Track } from './types';
import { engine } from './services/audio';
import { DRUM, PRESET_PROMPTS, generateLocal, newId, readPrompt, starterClips, validateNotes } from './services/patterns';
import { exportMidi, download } from './services/midi';
import { geminiJSON, hasGeminiKey, openKeyPanel, errorText } from './lib/gemini';

const SCENES = 6;
const COLORS = ['#FF5E5E', '#FFB35E', '#5EFF6C', '#5EE9FF', '#A05EFF', '#FF5EC7', '#FFFB5E', '#5E7BFF'];
const DEFAULT_FX: FX = { cutoff: 1, drive: 0, delay: 0, reverb: 0.15 };
const ROLES: [Role, string][] = [['drums', 'DRUMS'], ['bass', 'BASS'], ['chords', 'CHORDS'], ['lead', 'LEAD'], ['pad', 'PAD'], ['arp', 'ARP']];
const DRUM_ROWS: [number, string][] = [[DRUM.hatO, 'Open hat'], [DRUM.hatC, 'Hat'], [DRUM.tom, 'Tom'], [DRUM.clap, 'Clap'], [DRUM.snare, 'Snare'], [DRUM.kick, 'Kick']];
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = (n: number) => NOTE_NAMES[n % 12] + (Math.floor(n / 12) - 1);

const makeTrack = (role: Role, i: number, withClips = true): Track => ({
  id: newId('trk'), name: ROLES.find(r => r[0] === role)![1], role, color: COLORS[i % COLORS.length],
  clips: withClips ? starterClips(role).slice(0, SCENES) : Array(SCENES).fill(null),
  volume: role === 'pad' ? 60 : 80, muted: false, soloed: false, fx: { ...DEFAULT_FX, reverb: role === 'pad' ? 0.5 : DEFAULT_FX.reverb },
});
const defaultSession = () => ROLES.slice(0, 5).map(([r], i) => makeTrack(r, i));

function load<T>(k: string, f: () => T): T { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : f(); } catch { return f(); } }

const App: React.FC = () => {
  const [tracks, setTracks] = useState<Track[]>(() => load('lf.tracks', defaultSession));
  const [bpm, setBpm] = useState<number>(() => load('lf.bpm', () => 96));
  const [quant, setQuant] = useState<Quantization>('1 Bar');
  const [playing, setPlaying] = useState<Record<string, string | null>>({});
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const [sel, setSel] = useState<{ t: string; s: number } | null>(null);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: 'ok' | 'err' | 'info' } | null>(null);
  const [audioState, setAudioState] = useState(engine.state);
  const [keyOn, setKeyOn] = useState(hasGeminiKey());
  const [recording, setRecording] = useState(false);
  const timer = useRef<number>();

  const say = useCallback((text: string, kind: 'ok' | 'err' | 'info' = 'info') => { setMsg({ text, kind }); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(null), kind === 'err' ? 9000 : 3500); }, []);

  useEffect(() => { engine.sync(tracks); try { localStorage.setItem('lf.tracks', JSON.stringify(tracks)); } catch { /* */ } }, [tracks]);
  useEffect(() => { engine.setBpm(bpm); localStorage.setItem('lf.bpm', JSON.stringify(bpm)); }, [bpm]);
  useEffect(() => { engine.quant = quant; }, [quant]);
  useEffect(() => { const f = () => setKeyOn(hasGeminiKey()); window.addEventListener('gemini-key-changed', f); return () => window.removeEventListener('gemini-key-changed', f); }, []);
  useEffect(() => {
    let raf = 0;
    const loop = () => { const p = engine.position(); setRunning(p.running); setStep(p.running ? p.step : -1); setAudioState(engine.state); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop); return () => cancelAnimationFrame(raf);
  }, []);

  const track = (id: string) => tracks.find(t => t.id === id)!;
  const updateTrack = (id: string, f: (t: Track) => Track) => setTracks(ts => ts.map(t => t.id === id ? f(t) : t));
  const setClip = (tid: string, s: number, clip: Clip | null) => {
    updateTrack(tid, t => { const clips = [...t.clips]; clips[s] = clip; return { ...t, clips }; });
    if (clip && playing[tid] === clip.id) engine.refresh(tid, clip);
  };

  const launch = async (tid: string, s: number) => {
    const clip = track(tid).clips[s];
    if (!clip) return;
    if (playing[tid] === clip.id) { engine.stopTrack(tid); setPlaying(p => ({ ...p, [tid]: null })); return; }
    await engine.launch(tid, clip); setPlaying(p => ({ ...p, [tid]: clip.id }));
  };
  const launchScene = async (s: number) => {
    const next: Record<string, string | null> = {};
    for (const t of tracks) { const c = t.clips[s]; if (c) { await engine.launch(t.id, c); next[t.id] = c.id; } else { engine.stopTrack(t.id); next[t.id] = null; } }
    setPlaying(next);
    if (!Object.values(next).some(Boolean)) say(`Scene ${s + 1} is empty. Generate a clip into it first.`, 'info');
  };
  const togglePlay = async () => {
    if (running) { engine.stopAll(); setPlaying({}); return; }
    // Nothing launched yet? Start scene 1 so Play always makes sound.
    const first = [...Array(SCENES).keys()].find(s => tracks.some(t => t.clips[s]));
    if (first === undefined) { say('No clips yet. Type a vibe and press Generate.', 'info'); await engine.play(); return; }
    await launchScene(first);
  };

  const generate = async (tid: string, s: number, useAI: boolean) => {
    const t = track(tid), p = prompt.trim() || 'lofi chill minor';
    const bp = readPrompt(p).bpm; if (bp) setBpm(bp);
    if (!useAI) { setClip(tid, s, generateLocal(t.role, p, Date.now())); setSel({ t: tid, s }); say(`Generated ${t.name} clip locally from "${p}"`, 'ok'); return; }
    if (!hasGeminiKey()) { say('AI generation needs a Gemini key (🔑 bottom-right). Used the built-in generator instead.', 'info'); openKeyPanel(); return generate(tid, s, false); }
    setBusy(true);
    try {
      const drumHelp = t.role === 'drums' ? 'Use only these drum notes: 36 kick, 38 snare, 39 clap, 42 closed hat, 46 open hat, 45 tom.' : 'Use MIDI notes 36-84 in one key.';
      const out = await geminiJSON<{ name: string; notes: unknown }>(
        `Write a 1-bar, 16-step ${t.role} part for: "${p}" at ${bpm} BPM. ${drumHelp} Return {"name": short clip name, "notes": [{"step":0-15,"note":midi,"len":1-16 steps,"vel":0.1-1}]}.`,
        { system: 'You are a music producer writing loopable MIDI clips for a session-view DAW.', temperature: 0.9,
          schema: { type: 'OBJECT', properties: { name: { type: 'STRING' }, notes: { type: 'ARRAY', items: { type: 'OBJECT', properties: { step: { type: 'INTEGER' }, note: { type: 'INTEGER' }, len: { type: 'INTEGER' }, vel: { type: 'NUMBER' } }, required: ['step', 'note', 'len', 'vel'] } } }, required: ['name', 'notes'] } });
      const notes = validateNotes(out.notes, t.role).filter(n => n.step < 16);
      if (!notes.length) throw new Error('Gemini returned no usable notes.');
      setClip(tid, s, { id: newId(), name: String(out.name || 'AI CLIP').slice(0, 16).toUpperCase(), bars: 1, notes, source: 'gemini', prompt: p });
      setSel({ t: tid, s }); say(`Gemini wrote a ${t.name} clip (${notes.length} notes).`, 'ok');
    } catch (e) {
      setClip(tid, s, generateLocal(t.role, p, Date.now())); setSel({ t: tid, s });
      say(`Gemini failed: ${errorText(e)} Used the built-in generator instead.`, 'err');
    } finally { setBusy(false); }
  };
  const generateTarget = (useAI: boolean) => {
    const t = sel ? track(sel.t) : tracks[0];
    if (!t) return;
    const s = sel ? sel.s : Math.max(0, t.clips.findIndex(c => !c));
    generate(t.id, s, useAI);
  };
  const generateScene = async (useAI: boolean) => {
    const s = sel ? sel.s : 0;
    for (const t of tracks) await generate(t.id, s, useAI);
    say(`Filled scene ${s + 1} for every track.`, 'ok');
  };

  const exportAudio = async () => {
    if (recording) return;
    setRecording(true);
    if (!Object.values(playing).some(Boolean)) { const first = [...Array(SCENES).keys()].find(s => tracks.some(t => t.clips[s])); if (first !== undefined) await launchScene(first); }
    const secs = await engine.recordBars(4, (url, ext) => { download(`liveflow-${Date.now()}.${ext}`, url, ''); setRecording(false); say('Recorded 4 bars and downloaded the audio file.', 'ok'); });
    say(`Recording 4 bars (${secs.toFixed(1)} s) of what's playing…`, 'info');
  };
  const exportMid = () => { download(`liveflow-session.mid`, exportMidi(tracks, bpm), 'audio/midi'); say('MIDI file downloaded: scenes in order, one MIDI track per DAW track.', 'ok'); };

  const selTrack = sel ? tracks.find(t => t.id === sel.t) || null : null;
  const selClip = selTrack && sel ? selTrack.clips[sel.s] : null;

  return (
    <div className="flex flex-col h-screen bg-[#080808] text-[#d1d1d1] select-none">
      {/* TRANSPORT */}
      <header className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[#181818] border-b border-black">
        <span className="font-black tracking-widest text-[#00F0FF] text-sm mr-2">LIVEFLOW</span>
        <button aria-label={running ? 'Stop' : 'Play'} onClick={togglePlay} className={`h-10 w-10 grid place-items-center rounded-lg ${running ? 'bg-[#00FF41] text-black' : 'bg-[#333] text-white'}`}>{running ? <Square size={16} fill="black" /> : <Play size={18} />}</button>
        <label className="flex items-center gap-1 bg-black/40 rounded-lg px-2 h-10 text-[10px] font-black">BPM
          <input aria-label="BPM" type="number" min={40} max={220} value={bpm} onChange={e => setBpm(Math.max(40, Math.min(220, +e.target.value || 96)))} className="bg-transparent w-12 text-white font-mono text-sm outline-none" /></label>
        <label className="flex items-center gap-1 bg-black/40 rounded-lg px-2 h-10 text-[10px] font-black">LAUNCH
          <select aria-label="Launch quantization" value={quant} onChange={e => setQuant(e.target.value as Quantization)} className="bg-[#181818] text-white text-xs outline-none">{(['1/16', '1/8', '1/4', '1 Bar'] as Quantization[]).map(q => <option key={q}>{q}</option>)}</select></label>
        <div className="flex gap-1 items-center h-10 px-2 rounded-lg bg-black/40" aria-label="Beat">{[0, 1, 2, 3].map(b => <span key={b} className={`w-2 h-2 rounded-full ${running && Math.floor((step % 16) / 4) === b ? 'bg-[#FF9500]' : 'bg-white/10'}`} />)}</div>
        <div className="flex-1 min-w-[240px] flex items-center gap-1">
          <input aria-label="Vibe prompt" list="vibes" value={prompt} onChange={e => setPrompt(e.target.value)} onKeyDown={e => e.key === 'Enter' && generateTarget(keyOn)}
            placeholder="Describe a vibe: 'dark trap 140 bpm', 'happy house', 'lofi chill'…" className="flex-1 bg-black/60 border border-white/10 rounded-full px-4 py-2 text-sm text-white outline-none focus:border-[#00F0FF]/50" />
          <datalist id="vibes">{PRESET_PROMPTS.map(p => <option key={p} value={p} />)}</datalist>
          <button onClick={() => generateTarget(false)} className="px-3 py-2 rounded-full bg-[#333] text-xs font-black hover:bg-[#444]" title="Rule-based generator, no key needed"><Shuffle size={12} className="inline mr-1" />Generate</button>
          <button onClick={() => generateTarget(true)} disabled={busy} className="px-3 py-2 rounded-full bg-[#00F0FF] text-black text-xs font-black disabled:opacity-40" title="Ask Gemini (needs your key)"><Sparkles size={12} className="inline mr-1" />{busy ? 'Thinking…' : 'AI'}</button>
          <button onClick={() => generateScene(keyOn)} className="px-3 py-2 rounded-full bg-[#333] text-xs font-black hover:bg-[#444]" title="Generate the selected scene for every track">Fill scene</button>
        </div>
        <button onClick={exportAudio} disabled={recording} className="px-3 py-2 rounded-lg bg-white/5 text-[10px] font-black uppercase disabled:opacity-40"><Download size={12} className="inline mr-1" />{recording ? 'Recording…' : 'Export audio'}</button>
        <button onClick={exportMid} className="px-3 py-2 rounded-lg bg-white/5 text-[10px] font-black uppercase"><FileMusic size={12} className="inline mr-1" />Export MIDI</button>
        <button onClick={openKeyPanel} className={`px-3 py-2 rounded-lg text-[10px] font-black uppercase ${keyOn ? 'text-[#00FF41] bg-[#00FF41]/10' : 'text-orange-400 bg-orange-500/10'}`}><Key size={12} className="inline mr-1" />{keyOn ? 'AI key on' : 'Add AI key'}</button>
      </header>

      <div className={`px-3 py-1 text-[11px] ${audioState === 'running' ? 'text-white/40' : 'text-orange-300'}`} role="status">
        {msg ? <span className={msg.kind === 'err' ? 'text-red-300' : msg.kind === 'ok' ? 'text-[#00FF41]' : 'text-[#00F0FF]'}>{msg.text}</span>
          : audioState === 'running' ? 'Audio on. Tap a clip to loop it, a ▶ on the right to launch a whole scene, an empty slot to select it for Generate.'
          : 'Audio starts on your first tap: press ▶ Play to hear the starter beat.'}
      </div>

      {/* SESSION GRID */}
      <main className="flex-1 overflow-auto p-2">
        <div className="flex gap-2 min-w-max">
          {tracks.map(t => (
            <div key={t.id} className={`w-40 flex flex-col gap-1.5 rounded-lg border-2 ${sel?.t === t.id ? 'border-white/15 bg-[#202020]' : 'border-transparent'}`}>
              <button onClick={() => setSel({ t: t.id, s: sel?.s ?? 0 })} className="h-9 rounded-t-lg text-black text-[11px] font-black tracking-widest" style={{ background: t.color }}>{t.name}</button>
              {t.clips.map((c, s) => {
                const isSel = sel?.t === t.id && sel?.s === s, isPlay = c && playing[t.id] === c.id;
                return (
                  <div key={s} className={`h-9 rounded-md border flex items-center ${isSel ? 'border-[#00F0FF]' : 'border-black'} ${isPlay ? 'bg-[#3d3d3d]' : 'bg-[#2B2B2B]'}`}>
                    {c ? (
                      <button aria-label={`${isPlay ? 'Stop' : 'Launch'} ${t.name} ${c.name}`} onClick={() => { setSel({ t: t.id, s }); launch(t.id, s); }} className="flex-1 h-full flex items-center gap-2 px-2 text-left overflow-hidden">
                        {isPlay ? <Square size={10} className="text-[#00FF41] shrink-0" fill="#00FF41" /> : <Play size={11} className="text-white/60 shrink-0" />}
                        <span className="text-[10px] font-black truncate">{c.name}</span>
                        <span className="ml-auto text-[8px] text-white/30">{c.source === 'gemini' ? 'AI' : c.source === 'edited' ? 'ED' : ''}</span>
                      </button>
                    ) : (
                      <button aria-label={`Select empty ${t.name} slot ${s + 1}`} onClick={() => setSel({ t: t.id, s })} onDoubleClick={() => generate(t.id, s, false)} className="flex-1 h-full text-[9px] text-white/20 hover:text-[#00F0FF]">{isSel ? 'selected: Generate ↑' : '+'}</button>
                    )}
                  </div>
                );
              })}
              <div className="bg-black/40 rounded-b-lg p-2 flex flex-col gap-2">
                <input aria-label={`${t.name} volume`} type="range" min={0} max={100} value={t.volume} onChange={e => updateTrack(t.id, x => ({ ...x, volume: +e.target.value }))} style={{ accentColor: t.color }} />
                <div className="flex gap-1">
                  <button aria-pressed={t.muted} onClick={() => updateTrack(t.id, x => ({ ...x, muted: !x.muted }))} className={`flex-1 text-[9px] font-black rounded py-1 ${t.muted ? 'bg-[#FF9500] text-black' : 'bg-white/5'}`}><Volume2 size={10} className="inline" /> M</button>
                  <button aria-pressed={t.soloed} onClick={() => updateTrack(t.id, x => ({ ...x, soloed: !x.soloed }))} className={`flex-1 text-[9px] font-black rounded py-1 ${t.soloed ? 'bg-[#00F0FF] text-black' : 'bg-white/5'}`}><Headphones size={10} className="inline" /> S</button>
                  <button aria-label={`Delete track ${t.name}`} onClick={() => { if (tracks.length > 1) { engine.stopTrack(t.id); setTracks(ts => ts.filter(x => x.id !== t.id)); if (sel?.t === t.id) setSel(null); } }} className="text-[9px] rounded py-1 px-1.5 bg-white/5 hover:bg-red-500/30"><Trash2 size={10} /></button>
                </div>
              </div>
            </div>
          ))}
          <div className="w-32 flex flex-col gap-1.5">
            <select aria-label="Add track" value="" onChange={e => { const r = e.target.value as Role; if (r) setTracks(ts => [...ts, makeTrack(r, ts.length, false)]); }} className="h-9 rounded-lg bg-[#333] text-[10px] font-black text-white/70 px-2">
              <option value="">+ ADD TRACK</option>{ROLES.map(([r, n]) => <option key={r} value={r}>{n}</option>)}
            </select>
          </div>
          <div className="w-16 flex flex-col gap-1.5">
            <button onClick={() => { engine.stopAll(); setPlaying({}); }} className="h-9 rounded-lg bg-black/60 text-[9px] font-black">STOP ALL</button>
            {[...Array(SCENES).keys()].map(s => <button key={s} aria-label={`Launch scene ${s + 1}`} onClick={() => launchScene(s)} className="h-9 rounded-md bg-[#2b2b2b] hover:bg-[#3d3d3d] text-[10px] font-black text-white/50">▶ {s + 1}</button>)}
          </div>
        </div>
      </main>

      {/* DETAIL: clip editor + track FX */}
      <section className="h-64 border-t border-black bg-[#0d0d0d] flex overflow-hidden">
        {!selTrack ? <p className="m-auto text-white/30 text-sm">Select a clip or slot to edit it.</p> : (
          <>
            <div className="w-56 p-3 border-r border-black bg-[#141414] flex flex-col gap-2 text-[10px]">
              <b className="tracking-widest" style={{ color: selTrack.color }}>{selTrack.name} · FX</b>
              {(['cutoff', 'drive', 'delay', 'reverb'] as (keyof FX)[]).map(k => (
                <label key={k} className="flex flex-col gap-0.5 uppercase font-black text-white/50">{k} <span className="text-white/30 normal-case font-mono">{Math.round(selTrack.fx[k] * 100)}%</span>
                  <input aria-label={`${selTrack.name} ${k}`} type="range" min={0} max={1} step={0.01} value={selTrack.fx[k]} onChange={e => updateTrack(selTrack.id, x => ({ ...x, fx: { ...x.fx, [k]: +e.target.value } }))} style={{ accentColor: selTrack.color }} /></label>
              ))}
              <button onClick={() => updateTrack(selTrack.id, x => ({ ...x, fx: { ...DEFAULT_FX } }))} className="mt-auto py-1 rounded bg-white/5"><RotateCcw size={10} className="inline" /> Reset FX</button>
            </div>
            <div className="flex-1 overflow-auto p-3">
              {!selClip ? (
                <div className="h-full flex flex-col items-center justify-center gap-2 text-sm text-white/40">
                  Empty slot (scene {sel!.s + 1}).
                  <div className="flex gap-2"><button onClick={() => generate(selTrack.id, sel!.s, false)} className="px-3 py-1.5 rounded bg-[#333] text-white text-xs font-black">Generate here</button>
                    <button onClick={() => generate(selTrack.id, sel!.s, true)} className="px-3 py-1.5 rounded bg-[#00F0FF] text-black text-xs font-black">AI here</button>
                    <button onClick={() => setClip(selTrack.id, sel!.s, { id: newId(), name: 'EMPTY', bars: 1, notes: [], source: 'edited' })} className="px-3 py-1.5 rounded bg-[#333] text-white text-xs font-black">Blank clip</button></div>
                </div>
              ) : <ClipEditor track={selTrack} clip={selClip} step={playing[selTrack.id] === selClip.id ? step : -1}
                onChange={c => setClip(selTrack.id, sel!.s, c)} onAudition={n => engine.preview(selTrack.id, n)}
                onDelete={() => { if (playing[selTrack.id] === selClip.id) { engine.stopTrack(selTrack.id); setPlaying(p => ({ ...p, [selTrack.id]: null })); } setClip(selTrack.id, sel!.s, null); }}
                onDuplicate={() => { const s2 = selTrack.clips.findIndex((c, i) => !c && i > sel!.s); if (s2 < 0) return say('No empty slot below to copy into.', 'info'); setClip(selTrack.id, s2, { ...selClip, id: newId() }); setSel({ t: selTrack.id, s: s2 }); }}
                onVary={() => setClip(selTrack.id, sel!.s, { ...generateLocal(selTrack.role, selClip.prompt || prompt || 'lofi chill', Date.now()), name: selClip.name })} />}
            </div>
          </>
        )}
      </section>
      <footer className="px-3 py-1 text-[10px] text-white/30 flex justify-between"><span>Session autosaves in this browser · <button className="underline" onClick={() => { if (confirm('Start a new session? This replaces the current clips.')) { engine.stopAll(); setPlaying({}); setTracks(defaultSession()); setSel(null); } }}>New session</button></span><a className="underline" href="https://github.com/jonnyrnr/LivePrompt-G">Source</a></footer>
    </div>
  );
};

const ClipEditor: React.FC<{ track: Track; clip: Clip; step: number; onChange: (c: Clip) => void; onAudition: (n: number) => void; onDelete: () => void; onDuplicate: () => void; onVary: () => void }> = ({ track, clip, step, onChange, onAudition, onDelete, onDuplicate, onVary }) => {
  const steps = clip.bars * 16;
  const rows = useMemo(() => {
    if (track.role === 'drums') return DRUM_ROWS;
    const ns = clip.notes.map(n => n.note);
    const lo = Math.min(...(ns.length ? ns : [60])), hi = Math.max(...(ns.length ? ns : [60]));
    const mid = Math.round((lo + hi) / 2), top = Math.max(hi + 2, mid + 7), bottom = Math.min(lo - 2, mid - 7);
    const r: [number, string][] = []; for (let n = Math.min(top, bottom + 24); n >= bottom; n--) r.push([n, noteName(n)]); return r;
  }, [track.role, clip.id]); // eslint-disable-line
  const has = (note: number, s: number) => clip.notes.find(n => n.note === note && n.step === s);
  const toggle = (note: number, s: number) => {
    const ex = has(note, s);
    const notes = ex ? clip.notes.filter(n => n !== ex) : [...clip.notes, { step: s, note, len: 1, vel: 0.8 }];
    if (!ex) onAudition(note);
    onChange({ ...clip, notes, source: 'edited' });
  };
  const transpose = (d: number) => onChange({ ...clip, notes: clip.notes.map(n => ({ ...n, note: Math.max(24, Math.min(96, n.note + d)) })), source: 'edited' });
  return (
    <div>
      <div className="flex flex-wrap gap-2 items-center mb-2 text-[10px] font-black">
        <input aria-label="Clip name" value={clip.name} onChange={e => onChange({ ...clip, name: e.target.value.toUpperCase().slice(0, 16) })} className="bg-black/50 border border-white/10 rounded px-2 py-1 w-32 text-white" />
        <span className="text-white/30">{clip.notes.length} notes · {clip.source === 'gemini' ? 'from Gemini' : clip.source === 'edited' ? 'edited' : 'built-in generator'}</span>
        <button onClick={() => onChange({ ...clip, bars: clip.bars === 1 ? 2 : 1, notes: clip.bars === 2 ? clip.notes.filter(n => n.step < 16) : [...clip.notes, ...clip.notes.map(n => ({ ...n, step: n.step + 16 }))] })} className="px-2 py-1 rounded bg-white/5">{clip.bars} bar{clip.bars > 1 ? 's' : ''} ⇄</button>
        {track.role !== 'drums' && <><button onClick={() => transpose(-1)} className="px-2 py-1 rounded bg-white/5">−1 st</button><button onClick={() => transpose(1)} className="px-2 py-1 rounded bg-white/5">+1 st</button></>}
        <button onClick={onVary} className="px-2 py-1 rounded bg-white/5"><Shuffle size={10} className="inline" /> Variation</button>
        <button onClick={() => onChange({ ...clip, notes: [], source: 'edited' })} className="px-2 py-1 rounded bg-white/5">Clear</button>
        <button onClick={onDuplicate} className="px-2 py-1 rounded bg-white/5"><Copy size={10} className="inline" /> Duplicate</button>
        <button onClick={onDelete} className="px-2 py-1 rounded bg-red-500/20 text-red-200"><Trash2 size={10} className="inline" /> Delete clip</button>
      </div>
      <div className="inline-flex flex-col gap-px" role="grid" aria-label="Clip notes">
        {rows.map(([note, label]) => (
          <div key={note} className="flex gap-px items-center" role="row">
            <button onClick={() => onAudition(note)} className={`w-14 text-[9px] text-right pr-1 ${label.includes('#') ? 'text-white/30' : 'text-white/60'}`}>{label}</button>
            {[...Array(steps).keys()].map(s => {
              const on = !!has(note, s);
              return <button key={s} role="gridcell" aria-label={`${label} step ${s + 1}`} aria-pressed={on} onClick={() => toggle(note, s)}
                className={`w-5 h-4 rounded-sm ${on ? '' : s % 4 === 0 ? 'bg-white/10' : 'bg-white/5'} ${step >= 0 && step % steps === s ? 'ring-1 ring-white' : ''}`} style={on ? { background: track.color } : undefined} />;
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

export default App;
