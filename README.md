<div align="center">
<img src="docs/banner.svg" alt="LiveFlow AI DAW" width="100%">

<a href="https://jonnyrnr.github.io/LivePrompt-G/"><img alt="demo live" src="https://img.shields.io/badge/demo-live-00b8d9?style=for-the-badge&logo=githubpages&logoColor=fff"></a>
<a href="https://github.com/jonnyrnr/LivePrompt-G/actions"><img alt="deploy" src="https://img.shields.io/github/actions/workflow/status/jonnyrnr/LivePrompt-G/pages.yml?style=for-the-badge&label=build"></a>
<a href="LICENSE"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge"></a>

<img alt="React" src="https://img.shields.io/badge/React-20232a?style=flat-square&logo=react&logoColor=61DAFB">
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=fff">
<img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=fff">
<img alt="Tone.js" src="https://img.shields.io/badge/Tone.js-F7DF1E?style=flat-square&logo=javascript&logoColor=000">
<img alt="Tailwind" src="https://img.shields.io/badge/Tailwind-06B6D4?style=flat-square&logo=tailwindcss&logoColor=fff">
<img alt="Gemini" src="https://img.shields.io/badge/Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=fff">

### An Ableton-style session-view DAW in the browser: describe a vibe, and Gemini composes MIDI clips that play through Tone.js.

**[▶ Open the live app](https://jonnyrnr.github.io/LivePrompt-G/)**

</div>

<p align="center"><img src="docs/screenshot.png" alt="LiveFlow AI DAW screenshot" width="820"></p>

Pick a workspace layout (studio desktop, laptop, tablet), then drive an 8-scene × multi-track clip launcher, a mixer with meters, an arrangement timeline and a device chain. Type a prompt like *"Dark cyberpunk 140 bpm with syncopated sub"* and the Neural Engine fills clips with generated patterns.

## ✨ Features

- **Session view**: scene × track clip launcher (Intro → Outro) with per-track launching
- **Arrangement view** timeline and **mixer** with per-track volume and stereo master meters
- **Detail view / device chain** with morph controls ("Neural Warp Engine")
- **Semantic browser**: search by mood/key/tag, prompt history
- **AI pattern generation**: Gemini returns MIDI patterns for genre + mood, loaded straight into clips
- **Responsive workspaces**: desktop multi-pane, laptop tabs, touch-friendly tablet mode
- Guided onboarding tour; transport with tempo, quantize and play/stop

<table><tr><td width="50%"><img src="docs/workspace-picker.png" alt="Workspace picker"><br><sub>Workspace picker</sub></td><td width="50%"><img src="docs/screenshot.png" alt="Session view, mixer and device chain"><br><sub>Session view, mixer and device chain</sub></td></tr></table>

## 🧠 How it works

```mermaid
flowchart LR
  P[Prompt bar<br/>vibe · genre · bpm] --> G[geminiService.ts<br/>Gemini → JSON MIDI pattern]
  G --> C[Clip in Session grid]
  C --> A[audioService.ts<br/>Tone.js synths · transport]
  M[Mixer / Device chain] --> A
  A --> O[🔊 Web Audio out]
```

```text
App.tsx                       shell, state, key gate, onboarding
components/SessionView.tsx    clip launcher grid
components/ArrangementView.tsx · Mixer.tsx · DetailView.tsx · Browser.tsx · Transport.tsx
services/audioService.ts      Tone.js engine (synths, volumes, transport)
services/geminiService.ts     AI MIDI pattern generation
public/byok.js                demo mode / bring-your-own-key
```

## 🚀 Run it

```bash
git clone https://github.com/jonnyrnr/LivePrompt-G.git && cd LivePrompt-G
npm install
echo "GEMINI_API_KEY=your_key" > .env.local   # optional, AI generation only
npm run dev
```

### 🔑 AI features & your API key

The public demo ships **without any API key**. Everything except the AI buttons works out of the box; to try the AI features, click **Add key** in the demo bar and paste a free [Gemini API key](https://aistudio.google.com/apikey). It is stored only in your browser's `localStorage` and sent only to Google. For local dev, put `GEMINI_API_KEY=...` in `.env.local` instead.

> For a production deployment, move Gemini calls behind a small server proxy so no key ever reaches the browser.

## 🗺️ Roadmap

- [ ] MIDI and WAV export
- [ ] Save/load projects (localStorage, then cloud)
- [ ] Web MIDI input for hardware controllers
- [ ] Sample-based tracks and audio clips

## 📄 License

MIT © Jonathan Wiese ([@jonnyrnr](https://github.com/jonnyrnr)). See [LICENSE](LICENSE).
