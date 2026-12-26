# Polyrhythm Lab

A pure, zero-dependency, ad-free dual-track polyrhythm trainer for phones, tablets, and desktops. Practice any ratio from **1:1 to 16:16** (such as `3:2`, `4:3`, `5:4`, `5:3`, `7:4`) with an interactive geometric visual disc, 4-level per-beat accent customization, and sample-accurate synthesized Web Audio.

Planned live URL (pending publication): `https://peterkuo.github.io/polyrhythm-lab/` · [Shared TaiOne Web Apps Directory](https://peterkuo.github.io/webApps/)

## Key Features

- **Concentric Dual-Track Visual Disc (Pure SVG):** Outer ring for Track A and inner ring for Track B with optional inscribed polygon chords (triangle, square, pentagon, etc.), coincident beat-1 highlight, and sweep arm synced to `AudioContext.currentTime`.
- **Per-Beat Accent Customization:** Tap any dot on the disc or step pill to cycle **Strong → Normal → Soft → Mute**. Mute tracks independently to internalize either pulse.
- **Arbitrary Ratios & Quick Presets:** One-tap `3:2`, `4:3`, `5:4`, `5:3`, `7:4`, instant ratio swap (`⇄`), steppers from `1` to `16` per track, Tap Tempo, and `20–300 BPM` control (follows Track A, Track B, or full cycle).
- **Ultra-Low-Latency Synthesized Audio:** Lookahead Web Audio scheduler with 5 built-in percussive voices (Woodblock, Clave, Low Drum, Soft Chime, Click) — zero audio files, zero CDN dependencies, zero silent anti-sleep loops.
- **Practice Trainer & Backups:** Built-in speed-up ramp (`+BPM` every N cycles), gap-click muted-bar trainer (`1/1`, `3/1`, `2/2`), local preset library with Undo, shareable URL setup inside **?**, and one-click JSON export/import backup.
- **Keyboard Shortcuts:** `Space` play/stop, `Arrow Up/Down` ±1 BPM (`Shift` for ±5), `?` help & settings, `Esc` close dialog, `Ctrl+S` / `⌘S` save standalone offline HTML.

## Beta Note & Languages

This release is **`v001 · Beta`**. English (`en`) and Traditional Chinese (`zh-TW`) feature complete native translations, while the remaining 16 locales provide localized shell instructions with English fallback for app-specific labels. Public directory names in `tools/directory-names.json` are localized for all 18 languages.

## Audio, Updates & Offline Use

- **iOS / iPadOS audio:** Check the hardware mute switch and screen lock behavior; switching apps or locking the screen may pause Web Audio playback. Use **? → Preview both sounds** to verify volume.
- **Browser vs. installed app:** Browser tabs check for updates automatically when opened or reloaded. Installed home-screen apps update only when you tap **? → Check for updates and install**. Both modes run offline once cached.
- **Offline HTML (`Ctrl+S` / `⌘S`):** Saves a fixed, standalone copy (`offline.html`) that works from `file://` without network, server, or analytics. It never updates itself; download again for newer versions.
- **Install:** On iPhone/iPad Safari, tap **Share → Add to Home Screen → Add**. On Android Chrome, open **⋮ → Install** or **Add to Home screen**.

## Privacy & Analytics

All saved presets, volumes, and language preferences stay locally in your browser (`localStorage`) with zero accounts, uploads, or ads. On the official GitHub Pages site only, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/polyrhythm-lab/` without URL parameters, user settings, or downloaded offline files.

## Development

Requires Node.js 22.15+ (or 24+) and Git. Run from the project root:

```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

See [docs/HANDOFF.md](docs/HANDOFF.md) for verification results and current publication status.

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE)
