# Faridah Birthday Experience

A mobile-first, Islamic-inspired romantic birthday keepsake built with Vue 3, TypeScript, Vite, Three.js, and Tailwind CSS.

## Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Quality checks

```bash
npm run test
npm run lint
npm run build
npm run preview
```

## Editing the experience

The personal letter, photo captions, lantern notes and wishes live in `src/content/birthday.ts`. Scene headings and short interface copy live in `src/App.vue`.

- `recipientName`, `greeting`, lantern messages, memories, wishes, and the complete personal letter live in this file.
- The letter is a warm, romantic birthday message from Hamza to Faridah, following the updated direction in `AGENTS.md`.

## Personal photos

The supplied photographs are stored in `public/photos/faridah/`. They appear as small keepsake accents and in a lazy-loaded interactive Three.js gallery, with accessible, tappable photo cards beneath it. The original image files are kept in the project using descriptive filenames.

The birthday scene includes a procedural 3D cake with textured, dripping frosting, sculpted sugar roses, geometric gold reliefs, reflective materials, shadows, touch orbit controls, and a one-time 3D confetti burst. Falling stars use instanced 3D geometry and short trails rather than CSS particles. Visitors can allow microphone access to blow out the candles; audio is analysed locally only and is never recorded or uploaded. A tap-to-blow alternative is always available.

The cake and photo gallery use the official Three.js `OrbitControls` and `RoomEnvironment` addons already bundled with Three.js. Their scenes load only when visited, use capped pixel ratios, and respect reduced-motion preferences. In the gallery, drag to orbit and tap a framed photo to select it.

To replace a photo, update the `memories` list in `src/content/birthday.ts`. Keep image files in `public/photos/` so they can be referenced by a root-relative path.

Example:

```ts
{
  src: '/photos/a-memory.jpg',
  alt: 'A descriptive memory caption',
  caption: 'The moments that became our story',
  orientation: 'portrait',
}
```

Use appropriately sized JPEG or WebP images. Missing or unavailable photos do not prevent the rest of the experience from working.

## Personal message

`senderName` is set to Hamza. The letter and wishes are written as an intimate birthday gift from Hamza to Faridah, with personal duas for her wellbeing and success. Decorative Islamic geometry is used without invented Arabic or religious quotations.

## Deployment

Run `npm run build` and deploy the generated `dist/` directory to Vercel or another static host.

## Browser acceptance checks

```bash
npm ci
npx playwright install chromium
npm run test:browser
```

The browser check builds and serves the production app, visits every scene at the
six sizes in `AGENTS.md` plus landscape, saves screenshots to
`artifacts/acceptance/`, and checks navigation, touch target sizes, overflow,
lazy loading, candle tap, envelope opening, letter scrolling, touch orbit/page
scroll, reduced motion, and simulated microphone/WebGL/photo failures.
It uses a local preview on port 4174; no personal audio is captured.
An existing Chromium executable can be selected with
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.

The envelope is made from locally generated, extruded Three.js paper panels with
a hinged flap and sliding note. It renders on demand and has an always-available
skip action. Photo frames preserve the images' original proportions. Microphone
sessions end on navigation, backgrounding, candle blow-out, or timeout; late
permission results are stopped immediately.

See [the verification record](docs/acceptance-checks.md) for tested scope and limitations.

## Moonlit rose garden design

The experience uses deep plum, dusty rose, ivory, and antique gold throughout.
A lightweight vector pointed arch opens the journey; Three.js stays deferred.
The next chapters contain a rose-decorated cake, four selectable brass lattice
lanterns with warm glass panels, dimensional photo frames with physical stands,
and a gold-trimmed envelope with an embossed geometric wax seal.

The local `public/design/girih.svg` pattern uses repeating eight-point geometry.
All 3D models are authored locally in code; no remote model, font, or texture
services are required. Existing personal photos keep their original proportions.
