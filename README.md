# Crimson Line — Base War

A vertical mobile strategy game: the **Red Army** (you) vs. the **Blue Army**
(AI) in an endless base war. Deploy units, manage energy, break through the
enemy line and destroy their base before they destroy yours. Built with
**React + Phaser 3 + TypeScript + Vite**, mobile-first, installable as a PWA.

See [`DESIGN.md`](./DESIGN.md) for the full architecture write-up — what
each system does and why it exists.

## Quick start

```bash
npm install
npm run dev
```

Open the printed `http://localhost:5173` URL in your browser.

## Testing on your iPhone (or any phone) over Wi-Fi

The dev server is already configured with `--host`, so it binds to your
machine's LAN IP, not just `localhost`.

1. Make sure your computer and your iPhone are on the **same Wi-Fi network**.
2. Run `npm run dev`.
3. Vite prints a `Network:` URL in the terminal, e.g. `http://192.168.1.23:5173`.
   If you don't see it, find your machine's local IP with `ipconfig getifaddr en0`
   (macOS) or `ipconfig` (Windows) and use `http://<that-ip>:5173`.
4. Open that URL in **Safari** on your iPhone.
5. Optional but recommended: tap the Share button → **Add to Home Screen**.
   The game will then launch full-screen, without Safari's UI, exactly like
   an installed app (this is the PWA manifest + service worker at work).

Every time you save a file, the dev server hot-reloads the page on your
phone automatically — no need to re-open Safari.

If your phone can't reach the dev server, it's almost always a firewall
blocking incoming connections on port 5173 — allow Node.js / the terminal
through your OS firewall, or temporarily disable it.

## Building for production

```bash
npm run build
```

Output goes to `dist/`. This runs a full TypeScript type-check
(`tsc -b`) before bundling with Vite, and generates the PWA service worker
+ precache manifest automatically (`vite-plugin-pwa`).

Preview the production build locally (also LAN-accessible):

```bash
npm run preview
```

## Deploying online

`dist/` is a fully static site — any static host works. A few options:

- **Vercel / Netlify**: connect the repo, build command `npm run build`,
  output directory `dist`. Zero config beyond that.
- **GitHub Pages**: `npm run build`, then publish the `dist/` folder to the
  `gh-pages` branch (e.g. with the `gh-pages` npm package or a GitHub Action).
  Note `vite.config.ts` uses `base: './'` (relative paths), which is what
  makes the build work from a subpath like `username.github.io/repo/`.
- **Any static file server**: `npx serve dist` or copy `dist/` to nginx/S3/etc.

Because the game is a PWA, once a player visits it once, it keeps working
offline (service worker precaches the app shell and code) and can be
installed to the home screen on iOS and Android.

## Project scripts

| Command            | What it does                                  |
|---------------------|------------------------------------------------|
| `npm run dev`       | Start the dev server (LAN-accessible)          |
| `npm run build`     | Type-check + production build                  |
| `npm run preview`   | Serve the production build locally             |
| `npm run typecheck` | Type-check only, no build                       |
| `npm run lint`      | ESLint                                          |

## What's actually implemented in this pass

This is a genuine, playable, production-architected game — not a mockup —
but it's honest to say what a real studio would still spend months on
beyond this:

**Fully implemented:** the full engine/gameplay/AI/UI architecture described
in `DESIGN.md`; 10 unit types with real, hand-balanced stats, counters and
unique abilities; 10 data-driven levels with an escalating, genuinely
reactive AI opponent; energy economy; object pooling; a full save/
progression/upgrade system; a complete premium mobile UI (home, level
select, HUD, pause, victory/defeat, settings, upgrades); PWA install +
offline support; LAN dev testing.

**Deliberately scoped down, with the architecture ready for it:**
- **Art**: every visual is procedurally generated in code
  (`TextureFactory` + tween-driven animation) rather than hand-authored
  sprite sheets — there's no external art pipeline available here. The
  result is a consistent, stylized, high-contrast vector look, not
  placeholder gray boxes, but it is not illustrated art.
- **Audio**: SFX are synthesized at runtime (WebAudio oscillators) so the
  game is never silent; music/ambience/voice lines have a real manifest
  and playback API (`AudioService`) but no authored tracks are included.
- **Multi-lane battles**: `LevelConfig.lanes` and the world config already
  support it; the current battle scene renders a single lane. Extending to
  parallel lanes is additive, not a rewrite (see `DESIGN.md`).
- **Future systems** (PvP, battle pass, clans, leaderboards, cosmetics,
  seasonal content): not built, but the module boundaries (event bus,
  data-driven configs, storage-agnostic save service) are specifically
  shaped so they can be added without touching the core engine — see the
  "Future systems" section of `DESIGN.md`.
