# S922X-J.github.io

Static documentation hub and feature parity site for **S922X-J Mainline Linux** (`am6b-v7.2.11`, 74-patch series for Amlogic S922X-J / Ugoos AM6B+):

- **Live site:** <https://s922x-j.github.io/>
- **GitHub organization:** <https://github.com/S922X-J>

## Pages

- `index.html` — Ecosystem dependency & CI build graph (`dovi-core`, `linux`, `ffmpeg`, `alsa-ucm-conf`, `armbian-build`, `LibreELEC.tv`, `buildroot`, `linux-ugoos-am6b`, planned `mesa`), distribution comparison & non-destructive USB quick-start (`/boot/authorized_keys`), live AM6B+ silicon results, Auto-DV / Auto-FEL summary, and 7-track upstream Linux / ALSA / FFmpeg / Mesa submission tracker.
- `architecture.html` — 74-patch mainline kernel queue breakdown (`0001`–`0074`), `meson-vdec-sideband` Auto-DV / Auto-FEL / HDR10+→DV P8.1 kernel internals, zero-DV FFmpeg V4L2-DRMPRIME & ALSA UCM2 userspace contract, stock `U-Boot 2015.01` `cfgload` RAM boot mechanics, and index to the 4-part open G12A/G12B specification.
- `parity-matrix.html` — Interactive subsystem parity, licensing, and binary blob verification matrix comparing vendor BSP kernels (`4.9` / `5.15`) against mainline Linux `v7.2.11`.
- `.nojekyll` — Serves raw static HTML/CSS directly on GitHub Pages with zero build step or external dependencies.
