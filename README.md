[Deutsche Version](README.de.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="Dämon's Plugins for BLECHTRIBE on the red Electribe" src="assets/banner-light.svg" width="100%">
</picture>

<h3 align="center">Plugins and effects for BLECHTRIBE on the red Electribe 2 Sampler.</h3>

<p align="center">By Dämon (lucasE91). The heart of it is Envelopes: amp envelope, filter, modulation, right on the display. Plus dynamic basslines that react to the kick, as well as an ESX style touchpad.</p>

<p align="center">
  <a href="https://github.com/KuhlerBuhler/kuhlers-gelumpe"><img alt="Main project: BLECHTRIBE by Kuhler Buhler" src="https://img.shields.io/badge/Main%20project-BLECHTRIBE%20by%20Kuhler%20Buhler%20%E2%86%92-2d6579?style=for-the-badge" height="48"></a>
</p>

<p align="center"><b>These plugins are a small side branch of <a href="https://github.com/KuhlerBuhler/kuhlers-gelumpe">BLECHTRIBE</a>, the free firmware for the Electribe 2 by Kuhler Buhler.</b> You get the firmware, the GELUMPE app and everything else there. Without BLECHTRIBE these plugins do nothing.</p>

<p align="center">
  <a href="#stable-plugins-for-blechtribe-14x"><img alt="Stable for 1.4.x" src="https://img.shields.io/badge/Stable-BLECHTRIBE%201.4.x-2e7d32?style=for-the-badge"></a>
  <a href="#preview-plugins-for-blechtribe-15-beta"><img alt="Preview for 1.5 beta" src="https://img.shields.io/badge/Preview-BLECHTRIBE%201.5%20beta-b71c1c?style=for-the-badge"></a>
  <a href="../../issues/new?template=bug.md"><img alt="Report a bug" src="https://img.shields.io/badge/%F0%9F%90%9E%20Report%20a%20bug-d6262f?style=for-the-badge"></a>
</p>

> [!IMPORTANT]
> **Which version should I use?**
>
> The **stable plugins** were written and tested on **BLECHTRIBE 1.4.10** (plugin API 25). BLECHTRIBE 1.4.11 has the same plugin API, so they run there too. If you are on a normal release, take these.
>
> The **1.5 previews** need the **BLECHTRIBE 1.5 public beta**. They use new firmware features (cut groups, audio analysis, touchpad modes). The beta firmware and these plugins are still changing, so expect bugs, and things may break with the next beta. Save your patterns with WRITE and back up your SD card before you try them.

## Contents

- [Stable plugins for BLECHTRIBE 1.4.x](#stable-plugins-for-blechtribe-14x)
- [Preview plugins for BLECHTRIBE 1.5 beta](#preview-plugins-for-blechtribe-15-beta)
- [Preview effects](#preview-effects)
- [Install](#install)
- [Good to know](#good-to-know)
- [Feedback](#feedback)
- [License](#license)
- [Thanks](#thanks)

## Stable plugins for BLECHTRIBE 1.4.x

Folder: [`plugins/1.4.x`](plugins/1.4.x)

| Plugin | What it does | BLECH menu |
|---|---|---|
| **Envelopes Legacy 2.0** | Draws the amp envelope, the filter curve or the modulation of the selected part while you turn the knob. With times in ms and frequencies in Hz. | AMP ON, FILTER ON, MOD ON |
| **Bass Follow Legacy 2.0** | Your own cut groups: the kick cuts the bass. On every kick the plugin writes a ghost note into the bass. FOLLOW moves the bass behind kick rolls and triplets. Muting the kick also mutes the bass, hold SHIFT to mute the kick only. Setup: hold SHIFT and press MFX HOLD. | BASS FOLLOW ON, KICK MUTES BASS |

## Preview plugins for BLECHTRIBE 1.5 beta

Folder: [`plugins/1.5-preview`](plugins/1.5-preview) · ⚠️ beta, may be buggy

| Plugin | What it does | BLECH menu |
|---|---|---|
| **Envelopes 3.0** | Everything from Envelopes, plus the real sound of the part: the real loudness of each new note as dots, the live spectrum behind the filter curve, and a dashed line where the sample ends. | AMP ON, FILTER ON, MOD ON |
| **Bass Follow 2.0** | Uses the new CUT / CUT BY of the 1.5 firmware, so no ghost notes and no forced MONO 2. FOLLOW keeps the bass behind kick rolls. Muting the kick also mutes the bass, hold SHIFT to mute the kick only. | BASS FOLLOW ON, KICK MUTES BASS |
| **ESX Ribbon 1.1** | Turns the touchpad into the ESX ribbon: bottom third plays 1/4, middle 1/8, top third 1/16, always on the grid. Needs pads in TRIGGER mode, GATE ARP on, the sequencer running and the part on MONO 2. | RIBBON 1=ESX |

## Preview effects

Folder: [`effects/1.5-preview`](effects/1.5-preview) · built with the GELUMPE app 1.5 beta

| Effect | What it does |
|---|---|
| **ESX Short Dly** | Short cross delay like the Electribe ESX, not synced to tempo. X: time (left doubling, right longer echo). Y: depth. |
| **Beat Gate 1–4** | Quarter note gate like a DJ fader chop: hold the touchpad for one short hit on every beat. The four versions put the hit at different spots in the beat. |

## Install

**Plugins**

1. Copy the `.blech` file to your SD card into `KORG/blechtribe/Plugin/` (singular, create the folder if it is missing).
2. On the Electribe open BLECH > PLUGINS.
3. Switch it on and off in the BLECH menu.

You can also open the `.js` file in Kuhler's GELUMPE app (Plugins) and build it yourself. Use the app that matches your firmware: the 1.4.x app for the stable plugins, the 1.5 beta app for the previews.

**Effects**

Open the `.e2fx` file in the GELUMPE app in the effect editor (Baukasten) and write it into your effect collection.

## Good to know

- **Switch Bass Follow off before WRITE** (BASS FOLLOW ON = 0). Otherwise the moved bass notes and ghost notes get saved into your pattern.
- Never run a Legacy plugin together with its 1.5 version.
- Bass Follow Legacy keeps its cut groups for the last 6 patterns.
- Envelopes only reads, it never changes your patterns.

## Feedback

Found a bug or have an idea? **[Report a bug](../../issues/new?template=bug.md)** or open an [issue](../../issues). Please tell me your BLECHTRIBE version (BLECH > VERSION), the plugin version and what you did. A short video of the display helps a lot.

## License

The plugins, effects and code are under the [MIT License](LICENSE): use, change and share them freely, just keep the copyright notice. **Not included:** the name "Dämon" and the Dämon logo (banner and icon images). Please do not reuse them.

## Thanks

To Kuhler Buhler (Pascal Fritzsche) for [BLECHTRIBE and the GELUMPE app](https://github.com/KuhlerBuhler/kuhlers-gelumpe), which make all of this possible. This is an independent project, not part of BLECHTRIBE. Electribe is a trademark of KORG.
