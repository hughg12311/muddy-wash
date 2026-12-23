# Muddy Wash 3D (v1.0)

A zero-friction, hover-and-touch 3D car & dinosaur wash game built for toddlers (almost-3-year-olds) on laptops and tablets.

## Features (v1.0 — 1-Step Pure Scrub)

- **Zero-Friction Scrubbing**: Move the mouse/trackpad or drag a finger across the muddy 3D toy with a chunky soapy 3D sponge — no clicking or holding required, forgiving swept-path hitboxes, no fail states, and no timers.
- **7 Procedural 3D Toys (Zero External Assets)**:
  - **Brontosaurus** — mint-green body, cream belly, purple back bumps, wagging tail, and friendly cartoon roar.
  - **T-Rex** — sunny-orange chunky T-Rex with big smiling chomping jaw, tiny arms, and stomping walk.
  - **Stegosaurus** — sky-blue arched body with sunny-yellow diamond back plates and spiky thagomizer tail.
  - **Triceratops** — lavender-purple body with scalloped head frill and three rounded cream horns.
  - **Monster Truck** — coral-red pickup body, giant treaded tires, coil-spring suspension jumps, and dual-tone truck horn.
  - **Garbage Truck** — bright green compactor, yellow cab, flashing amber beacon, articulated rear bin-lifter, and double-beep horn.
  - **Digger / Excavator** — golden-yellow cab on caterpillar tracks with an articulated boom, stick, and scooping bucket.
- **Live Color Selectors**:
  - **Toy Paint Swatches** (left rail): Tap any glossy paint circle to repaint the active dinosaur or truck live (and update its thumbnail in the bottom dock).
  - **Mud / Mess Color Swatches** (top-left splats): Switch live between classic brown mud, green slime, purple paint, blue paint, and pink paint—matching splash droplets included.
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

## Deployment (GitHub Pages)

Muddy Wash 3D is 100% static client-side HTML/JS/CSS (~151 KB gzipped) with no backend or external assets. Once loaded, all 3D rendering and Web Audio run locally on the device.

Pushes to `main` automatically build and deploy to GitHub Pages via `.github/workflows/deploy.yml` (using `base: './'` in `vite.config.js`).

### Anti-Crawling Hardening (Included)
- `index.html` sets `<meta name="robots" content="noindex, nofollow, noarchive, nosnippet, noimageindex" />`
- `public/robots.txt` disallows all crawlers (`Disallow: /`)
- `public/_headers` sends `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet, noimageindex` and `Referrer-Policy: no-referrer` (used if deployed to Cloudflare Pages / Netlify)

## Planned Extensions (Architected Upfront)

The game loop (`ENTERING → DIRTY → FINISHING → CELEBRATING → EXITING`), `mudSystem.resolveHit(blob, mode)`, `input.setMode('hover' | 'drag')`, and `gameLoop.handleAction(action)` leave clean hooks for:

- **Phase B (2-Step Car Wash)**: Scrubbing turns mud blobs into puffy white 3D foam clusters, followed by a giant Hose / Raincloud rinse wave.
- **Phase C (Interactive Extras)**: Tap-to-honk/roar, Spacebar bubble chaos, swappable mess types (leaves, snow, paint), and a parent-controlled click-and-drag toggle.
