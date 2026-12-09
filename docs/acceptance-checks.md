# Acceptance verification — 9 December 2026

Base: `4adec46` (`main`). Branch: `feat/moonlit-birthday-redesign`.

## Delivered design

The user's updated direction is an intimate romantic birthday gift from Hamza to
Faridah. `AGENTS.md`, personal copy and README reflect that direction.

The interface uses aubergine, dusty rose, ivory and antique gold, with a pointed
invitation arch and a local eight-point pattern. Authored 3D geometry includes
brass lattice lanterns, curved sugar petals, cake reliefs, physical frame supports,
and an embossed geometric wax seal. The envelope carries a printed note and gold
trim. A grouped navigation dock replaces the workspace-style sidebar.

See [design direction and phone previews](design-direction.md).

## Results

| Check | Result |
| --- | --- |
| Unit tests | 5 pass, including microphone cancellation, late permission, duplicate requests, denial and cleanup |
| ESLint | Pass |
| TypeScript and production build | Pass |
| Welcome loading | One personal photo; no Three.js engine or scene chunks requested |
| Navigation and backtracking | Pass through all seven scenes |
| Touch target dimensions | All visible buttons at least 44 CSS pixels |
| Tap candle blow-out | Pass |
| Horizontal touch orbit and vertical page scrolling on canvas | Pass |
| Photo selection through buttons and canvas | Pass |
| Lantern selection through buttons and canvas | Pass |
| Envelope opening and skip | Pass |
| Letter scrolling | Pass |
| Reduced motion at startup and live preference changes | Pass; cake, gallery and lanterns remain still |
| Simulated microphone denial and unavailable API | Tap alternative remains usable |
| Simulated WebGL failure | Usable cake fallback, photo buttons and letter skip |
| Simulated missing photo | Visible placeholder, selection remains usable |
| Console and network | No unexpected errors in normal navigation |

Every scene was checked at the following sizes. The sealed envelope and opened
letter were captured separately (56 screenshots across seven viewports).

| Viewport | Horizontal overflow | Navigation/backtracking |
| --- | --- | --- |
| 360×800 | None | Pass |
| 375×812 | None | Pass |
| 390×844 | None | Pass |
| 430×932 | None | Pass |
| 768×1024 | None | Pass |
| 1440×900 | None | Pass |
| 844×390 landscape | None | Pass |

The viewport pass was followed by focused interaction and fallback reruns. A
lantern selection regression was found and fixed: auto-scrolling on pointer-up
could move another button underneath the touch before its synthesized click.
Selection now completes on click before revealing the note. The direct canvas
selection and reduced-motion audit was rerun after this fix.

## Reproduction

```bash
npm ci
npx playwright install chromium
npm run test
npm run lint
npm run test:browser
```

An existing browser can be used with `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`.
The production preview checks use ports 4174 and 4175. Generated screenshots and
machine-readable interaction results live under `artifacts/`, ignored by Git.
Curated phone previews are committed under `docs/previews/`.

## Method and limitations

Tested in headless Chromium `158.0.8127.0`, with software WebGL and simulated touch.
Screenshots were inspected for phone composition, photo proportions, candle
visibility, dimensional scenes, desktop layout and landscape letter readability.

Microphone denial and unavailable states were simulated; media cleanup and races
use mocked streams. Real microphone permission dialogs and hardware breath
detection, physical phones, Safari, notch hardware, slow-network timing and device
frame rates were not tested. Safe-area CSS and viewport metadata were inspected;
emulated viewports have zero hardware safe-area insets.

Vite still warns about the large Three.js engine chunk, which remains deferred
until a 3D chapter is visited. No third-party model, font or texture services were
added. Personal photographs remain local and preserve their proportions.
