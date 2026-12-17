# Al-Sabouni · Phase 01

Phase 01 established the Arabic header and Hero. Phase 02 replaced the temporary scroll area with the About scene and connected it to the Hero scroll cue.

## Run locally

```sh
npm ci
npm run dev
npm run verify
```

Use Node 24.20.0 and npm 10.9.8. The reproducible install uses package-lock.json. The older bun.lock is retained for reference only. Run verification with Chrome installed, before starting the production server. It launches its own local server and blocks external browser traffic.

- npm test runs isolated unit and HTTP handler tests with simulated providers.
- npm run build checks the archive before compilation and compares all generated detail routes with the publication list afterwards.
- npm run test:browser exercises the production build in Chrome. Set PLAYWRIGHT_CHANNEL to use another installed Chromium channel.
- npm run verify runs type checking, tests, the production build and browser checks in sequence.

See [التسليم والتشغيل](docs/handoff-1217.md) for operational decisions, acceptance limits and rollback.

## Reference and reconstruction

- The supplied desktop screenshot measures 1831 × 812 pixels. Its rightmost 15 pixels belong to the surrounding preview. The comparison crops that strip and pairs the resulting 1816 × 812 image with a Chromium capture at the same viewport. A separate capture uses the full 1831 × 812 viewport.
- The desktop reference places the ticker at y=110 and the question field at approximately x=994, y=658, with a 700 × 80 pixel footprint. The portrait source has a 1165 × 1350 opaque RGB canvas. The reconstructed image uses a transparent WebP matte derived from the supplied portrait. The mosque and logo also use derivatives of the supplied originals.
- The embedded preview in the SingleFile snapshot contains HTML, styling, font subsets, image data, and static states. The saved script tags are empty. Its wider portrait and two markedly different headline sizes also appear in the recording. The desktop screenshot and the three theme exports show the more even headline scale used here.
- Chromium reported Markazi Text SemiBold for the headline and IBM Plex Sans Arabic Medium for the navigation. The font files are served locally. The mosque crop uses the architectural alignment measured against the screenshot, with brighter midtones and more visible chandelier detail around the text.
- The Make export is a ZIP containing a binary canvas, metadata, and an empty chat history. The H2D file is an opaque binary export. The investigation recovered no usable source from those two files.

## Motion and interactions

| Motion | Reconstruction | Evidence |
| --- | --- | --- |
| Photo and logo | 1.4 s photo fade and scale, then a 1.5 s logo wipe starting at 0.3 s | Snapshot keyframes and declarations |
| Header and ticker entrance | 0.7 s settle, with navigation starting at 0.5 s and ticker at 0.7 s | Snapshot CSS and delay attributes |
| Portrait, headline and question | 1.25 s portrait reveal at 0.55 s, two 1 s line reveals at 0.98 s and 1.12 s, and a 0.8 s question rise at 1.35 s | Snapshot CSS and delay attributes |
| Ticker playback | Vertical 650 ms transition, 5.5 s playback interval, previous, next and pause controls | Snapshot transition and direction. Playback interval is estimated. |
| Scroll | Floating header with a 700 ms style transition. Copy and portrait move with scroll while the copy fades and the photo scales. | Recording and snapshot transforms. The 48 px threshold and progress mapping are estimated. |

The Al-Sabouni recording begins with the hero already visible. It shows the scroll exit and floating header but leaves the initial entrance, original dropdown behavior, search behavior and phone layout partly open to interpretation. The reconstruction uses keyboard-accessible dropdowns, a mobile menu, and reduced-motion handling. Both search surfaces use the same local sample index. The voice button uses Arabic browser speech recognition where supported. Microphone transcription depends on browser support and permissions.

## Phase 02 · Hero to About

The five comparison states use the 1862 × 874 recording viewport. FFmpeg decoded 261 frames at 30 fps from 00:05 to the end. The first five seconds were excluded. The reference still is 1881 × 907 and has smaller on-screen typography and controls than the motion recording. The reconstruction follows the recording’s layout during scrolling. The separate still comparison is labeled with the estimated 61.5% display scale, derived from the width of the floating header in the supplied still.

| Reference time | Observed behavior |
| --- | --- |
| 00:07.900 | Hero at rest before scrolling |
| 00:08.033–00:09.033 | The portrait rises while the Hero copy fades and the floating header takes over |
| 00:09.100 | The archival scene enters through a centered opening with a curved top and inset sides |
| 00:09.600 | The opening widens while part of the Hero is still visible. The About heading has appeared. |
| 00:10.133 | The footage reaches full width. The supporting copy brightens from right to left. |
| 00:10.700 | The scene has moved farther up the viewport. The curved fade blends into the dark page. |

The saved preview includes the starting inset of 9% at the top and 12% on each side, a rounded top edge, a 1.09 inner scale, and a separate radial foreground gradient. It also provides the Arabic copy, the biography sheet, the authentic archival still, and the original YouTube video ID. The source scroll offsets, progress curve, and phone behavior had to be inferred. The page uses one scroll frame loop, with the aperture and word illumination derived from the current position. The title has a short additional lift as the aperture opens.

Chromium checks covered forward and reverse scroll, a stationary midpoint, jumps between positions, the Hero cue, mobile navigation, reduced motion, biography focus restoration, and the offline archival poster. Playback, pause, resume, and mute were also tested separately with the real YouTube embed. The side-by-side comparison uses the saved archival poster so the images stay comparable across scroll positions. The MP4 shows the live embed in the reconstructed scene.


## Phase 03 · Scientific Library

The Library follows the existing About scene in the same scroll loop. The 1848 × 652 recording was decoded at 30 fps. The separate 1833 × 832 still guided the heading, category line, and initial volume.

| Reference time | Observed behavior |
| --- | --- |
| 00:00.9–00:02.3 | The Library heading appears below About and the shelf rises into view |
| 00:03.7–00:04.9 | Category changes move the track laterally. The new volume turns toward the viewer as its neighbors make room. |
| 00:07.0–00:07.8 | The Hadith volume rises from the shelf, travels left and grows. Its bibliographic detail appears on the right. |

The sharp shelf photograph and 21 title records came from the saved preview. The cloth covers are CSS illustrations. The Hadith detail description was transcribed from the recording. Titles without a description or verified digital edition show a documentation status using Arabic copy. The counts reflect all 21 recovered titles, so they differ from the counts in the separate still.

The shelf uses six faces per volume with shared perspective. Its spacing follows each book’s projected width as it turns. The return animation reverses the same path because the supplied recording ends in the detail view. Shorter viewports use a compact composition, and phone layout and drag inertia were inferred from the desktop material.
