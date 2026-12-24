# Vingo Video Editor

Phone-first video and photo editor that runs fully in the browser. Editing, preview and export happen on the phone; nothing is uploaded.

Live: https://usagaminghubcom-oss.github.io/vingo-studio/

## Build and deploy

The deployed site is built from the `vingo-site.zip` asset on the `site-v2` release. The workflow in `.github/workflows/deploy.yml` downloads that bundle and publishes it with GitHub Pages.

## Screens

- Home: VINGO v3.0 header with official logo, New Project hero, AI Video, Quick Cut, Photo Mode / Edit / Captions / Music / All Tools, templates row, projects list, bottom nav.
- Editor: timeline with real frame thumbnails, ruler, draggable playhead, video/audio/text/effect tracks, quick strip, Edit / Audio / Text / Overlay / Effects / Adjust / Filter tabs and all 21 tools.
- Text & Stickers Studio: v4.0 blue layout with right tool rail, clip strip, audio and text tracks, style presets, fonts, colours, animations, sticker grid and Split / Delete / Duplicate / Speed / Filter / Done bar.
- Export: v5.0 screen with preview, live progress bar, mini timeline, resolution / frame rate / bitrate / format cards, Save Draft and Export Now.
- Templates, Projects, Profile, Settings and Search.

## What works

- Pick a video or photo (or record with the camera input), load multiple clips, split at the playhead, trim, speed 0.25x–3x, reverse, delete/duplicate.
- 14 filters, 40+ effects including Fire, Lightning, Fire + Lightning, Inferno, Storm Strike, Burn, Ember, Thunder, Apocalypse, Wildfire, Voltage, Glow, Light Leak, VHS, 8mm, Glitch, CRT, Vaporwave and six 3D effects. Every effect changes both the live preview and the exported video.
- Text overlays with drag, resize, fonts, colours, opacity, alignment, background, outline, underline, animations and timing. Stickers with drag/resize. Picture-in-picture photo/video overlays with opacity and rounded corners.
- Canvas aspect 16:9 / 9:16 / 1:1 / 4:5, Cover or Contain with blurred background, background colour, crop zoom and move.
- Audio: original video volume, clip volume, built-in music tracks, upload audio, music volume and fade in/out.
- Transitions between clips (Fade, Slide, Zoom, Flash, Glitch, Spin, Cube, Wipe) and a draggable timeline playhead.
- Undo / redo history for edits.
- Drafts saved in IndexedDB with media blobs, thumbnails, duration, resolution and size; sample projects included.
- Export records the real edited timeline with MediaRecorder (canvas + audio mix into the recorded stream) at the chosen resolution, frame rate, bitrate and format where the browser supports it. MP4 is used where supported, otherwise WebM; photo projects export as PNG/JPG. The result downloads and can be downloaded/shared again.
- Fullscreen preview, search across tools/effects/templates, export defaults in Settings.

All editing and export runs locally on the device. No account and no server upload.
