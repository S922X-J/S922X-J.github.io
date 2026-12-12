# S922X-J.github.io

Static documentation hub and feature parity site for **S922X-J Mainline Linux** (`am6b-v7.2.11`, 75-patch series `f170a618c927` for Amlogic S922X-J / Ugoos AM6B+):

- **Live site:** <https://s922x-j.github.io/>
- **Signed Noble APT repo:** <https://s922x-j.github.io/apt/> (`S922X-J/apt`)
- **GitHub organization:** <https://github.com/S922X-J>

## Pages

- `index.html` — Ecosystem dependency & CI build graph (11 active repositories: `dovi-core`, `linux`, `ffmpeg`, `alsa-ucm-conf`, `mesa`, `apt`, `armbian-build`, `LibreELEC.tv`, `buildroot`, `linux-ugoos-am6b`, `S922X-J.github.io`, plus planned `batocera.linux` and `ugoos-jellyfin-kiosk`), distribution comparison & rolling `nightly` links, non-destructive USB quick-start (`/boot/authorized_keys`), live AM6B+ silicon & `panvk` Vulkan 1.3 results, Auto-DV / Auto-FEL summary, and upstream Linux / ALSA / FFmpeg / DRI / Mesa submission tracker (`01`–`08`).
- `architecture.html` — 75-patch mainline kernel queue breakdown (`0001`–`0075`), `meson-vdec-sideband` Auto-DV / Auto-FEL / HDR10+→DV P8.1 kernel internals (`0069`–`0072`), 10-bit AFBC `OSD1` & `panfrost` UAPI 1.7 (`0074`–`0075`), zero-DV FFmpeg V4L2-DRMPRIME & ALSA UCM2 userspace contract, stock `U-Boot 2015.01` `cfgload` RAM boot mechanics, and index to the 4-part open G12A/G12B specification.
- `parity-matrix.html` — Interactive subsystem parity, licensing, and binary blob verification matrix comparing vendor BSP kernels (`4.9` / `5.15`) against mainline Linux `v7.2.11` (`0001`–`0075`) and `S922X-J/mesa` `panvk-bifrost-v7`.
- `.nojekyll` — Serves raw static HTML/CSS/JS directly on GitHub Pages with zero build step.
- `analytics-core.mjs`, `analytics.mjs`, `vendor/posthog-1.438.1.mjs` — Privacy-respecting static analytics (vendored PostHog US Cloud ES module honoring GPC/DNT/`?analytics=off` with per-browser opt-out, zero replay/autocapture/person profiles, plus separate cookieless Cloudflare Web Analytics beacon).
