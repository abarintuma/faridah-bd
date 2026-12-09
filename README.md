# Faridah Birthday Experience

A mobile-first, cinematic birthday website built with Vue 3, TypeScript, Vite, Three.js, and Tailwind CSS.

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

All birthday copy is centralized in `src/content/birthday.ts`.

- `recipientName`, `greeting`, lantern messages, memories, wishes, and the complete personal letter live in this file.
- The letter is a friendship birthday message from Hamza to Faridah.

## Personal photos

The supplied photographs are stored in `public/photos/faridah/`. They appear as small keepsake accents and in a lazy-loaded interactive Three.js gallery, with accessible, tappable photo cards beneath it. The original image files are kept in the project using descriptive filenames.

The birthday scene includes a procedural 3D cake with textured, dripping frosting, strawberries, reflective materials, shadows, touch orbit controls, and a one-time 3D confetti burst. Falling stars use instanced 3D geometry and short trails rather than CSS particles. Visitors can allow microphone access to blow out the candles; audio is analysed locally only and is never recorded or uploaded. A tap-to-blow alternative is always available.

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

`senderName` is set to Hamza. The letter and wishes are written as a warm friendship birthday message from Hamza to Faridah, with prayers for her wellbeing and success.

## Deployment

Run `npm run build` and deploy the generated `dist/` directory to Vercel or another static host.
