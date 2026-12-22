# LiveFlow AI DAW

A browser-based, Ableton-style **Session View DAW** with AI loop generation. Launch clips in a scene grid, mix tracks, arrange, and ask Gemini to compose MIDI patterns by genre and mood, played back through Tone.js synths.

<!-- Screenshot: add a capture of the running app at docs/screenshot.png and uncomment the line below -->
<!-- ![Screenshot](docs/screenshot.png) -->

## Features

- **Session view** clip/scene grid with per-track launching
- **Arrangement view** timeline
- **Mixer** with per-track volume
- **Detail view / clip editor** with device chain and morph controls
- **Semantic browser** with prompt history
- **AI pattern generation:** Gemini returns a 1-bar MIDI pattern for the chosen genre/mood, which is loaded into a clip
- Transport with tempo and play/stop; onboarding + welcome screen

## Tech stack

React 19 · TypeScript · Vite 6 · Tone.js 15 · `@google/genai` (Gemini 3 Flash preview)

## Getting started

**Prerequisites:** Node.js 18+ and a free [Gemini API key](https://aistudio.google.com/app/apikey) for the AI features.

```bash
npm install
cp .env.example .env.local   # or create .env.local
# then put your key in .env.local:
# GEMINI_API_KEY=your_key_here
npm run dev                  # http://localhost:3000 (or the port Vite prints)
```

Production build:

```bash
npm run build && npm run preview
```

> **Security note:** Vite inlines `GEMINI_API_KEY` into the browser bundle, so this setup is for local use and demos. For a public deployment, move the Gemini calls behind a small server/proxy so the key never ships to the browser. Never commit `.env.local`.

## Project structure

```
App.tsx                      app shell, state, API-key gate
components/SessionView.tsx   clip launcher grid
components/ArrangementView.tsx, Mixer.tsx, DetailView.tsx, Browser.tsx, Transport.tsx
services/audioService.ts     Tone.js engine (synths, volumes, transport)
services/geminiService.ts    AI MIDI pattern generation
```

## Status

Builds and type-checks cleanly. Audio runs fully in the browser.

**Next steps:** MIDI/WAV export, saving projects to local storage, and Web MIDI input for hardware controllers.

## License

MIT — see [LICENSE](LICENSE).
