<div align="center">

# LiveFlow · a session DAW in the browser

<a href="https://jonnyrnr.github.io/LivePrompt-G/"><img alt="live" src="https://img.shields.io/badge/demo-live-00b8d9?style=for-the-badge&logo=githubpages&logoColor=fff"></a>
<a href="https://github.com/jonnyrnr/LivePrompt-G/actions"><img alt="deploy" src="https://img.shields.io/github/actions/workflow/status/jonnyrnr/LivePrompt-G/pages.yml?style=for-the-badge&label=build"></a>
<a href="LICENSE"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge"></a>

**Clip launcher, step editor, synths and effects in Tone.js. Type a vibe to generate clips, with or without AI.**

**[▶ Open the live app](https://jonnyrnr.github.io/LivePrompt-G/)** · press ▶ and you hear the starter beat

</div>

<p align="center"><img src="docs/screenshot.png" alt="LiveFlow" width="820"></p>

## What works

- **Sound on first tap**: the AudioContext resumes on the first tap or key press (browser autoplay rules), and every play action resumes it again.
- **Session view**: 5 starter tracks (drums, bass, chords, lead, pad) with two ready-made grooves, 6 scenes. Tap a clip to loop it, tap again to stop. **▶ 1–6** launches a whole scene, **Stop all** stops everything. Launches are quantized (1/16 to 1 bar).
- **Real instruments per track**: synth drum kit (kick, snare, clap, hats, tom), mono bass, poly chords, FM lead, AM pad, arp. Add or delete tracks.
- **Mixer**: volume, mute, solo per track; **FX** per track: filter cutoff, drive, delay, reverb.
- **Clip editor**: piano-roll grid (drum rows for drums), tap to add/remove notes (each new note auditions), 1 or 2 bars, transpose, variation, clear, duplicate, delete, rename. Edits apply while the clip plays.
- **Generate from a prompt**: *Generate* uses a built-in rule-based composer (reads mood, genre, density and "140 bpm" from your words) and needs no key. *AI* asks Gemini for the notes when you add your own key (🔑 button, saved only in your browser); if Gemini fails, its exact error is shown and the built-in composer fills the clip. *Fill scene* writes a clip for every track.
- **Export audio**: records 4 bars of the live output and downloads it (WebM/Ogg).
- **Export MIDI**: a format-1 `.mid` with one MIDI track per DAW track, scenes in order, drums on channel 10.
- The session autosaves in the browser; *New session* resets it.

## Run locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # static site in dist/
```

## Tested

Headless Chromium with the real autoplay policy: before a tap the output is silent; after ▶ the measured peak at the speakers is above 0.4; launching a single clip, auditioning a note, exporting MIDI (valid `MThd`) and exporting audio all verified.

MIT licensed.
