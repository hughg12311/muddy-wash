# Muddy Wash 3D (v1.0)

A zero-friction, hover-and-touch 3D car & dinosaur wash game built for toddlers (almost-3-year-olds) on laptops and tablets.

## Features (v1.0 — 1-Step Pure Scrub)

- **Zero-Friction Scrubbing**: Move the mouse/trackpad or drag a finger across the muddy 3D toy with a chunky soapy 3D sponge — no clicking or holding required, forgiving swept-path hitboxes, no fail states, and no timers.
- **4 Procedural 3D Toys (Zero External Assets)**:
  - **Brontosaurus Dinosaur** — mint-green body, cream belly, purple back bumps, wagging tail, and friendly cartoon roar.
  - **Monster Truck** — coral-red pickup body, giant treaded tires, coil-spring suspension jumps, and dual-tone truck horn.
  - **Garbage Truck** — bright lime compactor, yellow cab, flashing amber beacon, articulated rear bin-lifter, and double-beep horn.
  - **Digger / Excavator** — golden-yellow cab on caterpillar tracks with an articulated boom, stick, and scooping bucket.
- **Picture Picker Dock**: Large chunky buttons at the bottom with live-rendered 3D thumbnails of each toy. Tap/click any toy at any time to swap immediately, or let the next toy roll in automatically after each celebration.
- **Auto-Finish & Celebration**: Once ~82% of the mud is washed away, the final few blobs cascade-pop automatically, triggering 3D confetti, clean-paint sparkles, a happy animation, and a Web Audio synth horn/roar + chime fanfare.
- **100% Web Audio API Synth**: Procedural bubble pops, squeaks, dino stomps & roar, engine rumbles, truck horns, and celebration chimes. Starts silently if browser autoplay is locked and unlocks automatically on the first tap, click, or keypress.
- **Toddler-Proofing**:
  - Parent-only fullscreen toggle (hold the top-right fullscreen icon for 2 seconds, then release).
  - Subtle sound/mute button with preference saved in `localStorage`.
  - Disabled right-click (`contextmenu`), text selection, drag gestures, and canvas `touch-action: none`.

## Local Development

```bash
npm install
npm run dev
```

Build and preview the production bundle:

```bash
npm run build
npm run preview
```

## Private Hosting & Authentication (Recommended)

Muddy Wash 3D is 100% static client-side HTML/JS/CSS (~150 KB gzipped) with no backend or external assets. Once loaded, all 3D rendering and Web Audio run locally on the device.

### Anti-Crawling Hardening (Included)
- `index.html` sets `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex" />`
- `public/robots.txt` disallows all crawlers (`Disallow: /`)
- `public/_headers` sends `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` and `Referrer-Policy: no-referrer` (supported automatically by Cloudflare Pages and Netlify)
- `.github/workflows/deploy.yml` is restricted to manual `workflow_dispatch` so pushes to `main` never accidentally publish a public site.

### Recommended Free Authenticated Hosting Options

> **Important:** GitHub Pages on Free and Pro personal plans is **publicly accessible** (even from a private repo); private Pages access control requires GitHub Enterprise Cloud.

1. **Cloudflare Pages + Cloudflare Access (Zero Trust) — Free & Recommended**
   - **Zero surprise bills:** Cloudflare Pages includes unlimited static requests and bandwidth on the free tier.
   - **Real edge authentication:** Cloudflare Zero Trust Access is free for up to 50 users. Connect your private `muddy-wash` GitHub repo to Cloudflare Pages (`npm run build`, output `dist`), then protect the domain with a Cloudflare Access policy allowing only your email (one-time PIN or Google login). Crawlers and unauthenticated visitors are blocked at the edge before the app loads.
2. **Home Wi-Fi / Tailscale Only (Zero Public Exposure)**
   - Serve locally with `npm run preview -- --host` on your laptop/home server (or expose privately over your Tailnet with `tailscale serve`). Completely invisible to the public internet with zero hosting fees.

## Planned Extensions (Architected Upfront)

The game loop (`ENTERING → DIRTY → FINISHING → CELEBRATING → EXITING`), `mudSystem.resolveHit(blob, mode)`, `input.setMode('hover' | 'drag')`, and `gameLoop.handleAction(action)` leave clean hooks for:

- **Phase B (2-Step Car Wash)**: Scrubbing turns mud blobs into puffy white 3D foam clusters, followed by a giant Hose / Raincloud rinse wave.
- **Phase C (Interactive Extras)**: Tap-to-honk/roar, Spacebar bubble chaos, swappable mess types (leaves, snow, paint), and a parent-controlled click-and-drag toggle.
