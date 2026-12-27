[Deutsche Version](README.de.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="Dämon's Plugins for BLECHTRIBE on the red Electribe" src="assets/banner-light.svg" width="100%">
</picture>

<h3 align="center">Plugins and effects for BLECHTRIBE on the red Electribe 2 Sampler.</h3>

<p align="center">By Dämon (lucasE91). Plugins and effects for BLECHTRIBE. Envelopes draws amp envelope, filter and modulation right on the display, now with a marker that shows where the modulation is while the pattern plays. Spectrum turns the home screen into a live spectrum analyzer with level meter, clip light and an info line. Plus basslines that react to the kick, as well as a Beat Gate as master effect.</p>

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
> The **1.5 previews** need the **BLECHTRIBE 1.5 public beta**. They use new firmware features (cut groups, audio analysis). The beta firmware and these plugins are still changing, so expect bugs, and things may break with the next beta. Save your patterns with WRITE and back up your SD card before you try them.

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
| **Bass Follow Legacy 2.6** | Your own cut groups: the kick cuts the bass. On every kick the plugin writes a ghost note into the bass. FOLLOW moves the bass behind kick rolls and triplets. With KICK MUTES BASS on, muting the kick also mutes its bass after its next note, unmuting brings it back. Setup: hold SHIFT and press MFX HOLD. | BASS FOLLOW ON, KICK MUTES BASS |

## Preview plugins for BLECHTRIBE 1.5 beta

Folder: [`plugins/1.5-preview`](plugins/1.5-preview) · ⚠️ beta, may be buggy

| Plugin | What it does | BLECH menu |
|---|---|---|
| **Envelopes 3.5** | Everything from Envelopes, plus the real sound of the part: the real loudness of each new note as dots, the live spectrum behind the filter curve, and a dashed line where the sample ends. In the MOD picture a marker runs along the curve with every note. | AMP ON, FILTER ON, MOD ON |
| **Spectrum 1.4** | Turns the main screen into a live spectrum analyzer: 32 bars over a 100 Hz / 1 kHz / 10 kHz scale. Info line with pattern, tempo, master effect, the part you see (CH), level meter and clip light. Follows the selected part, also with PART< / PART>. Steps aside while you turn a knob or press a key. The whole mix as a source comes with the next beta. Audio analysis: Luigi's service from Spettro. | SPECTRUM ON, SPEC SOURCE, SPEC SENS, SPEC RETURN |
| **Bass Follow 2.6** | Uses the new CUT / CUT BY of the 1.5 firmware, so no ghost notes and no forced MONO 2. FOLLOW keeps the bass behind kick rolls. In PART MUTE the kick switches alone. Hidden goodie: hold TAP while you tap the kick, and its bass goes along. | BASS FOLLOW ON, KICK MUTES BASS |

## Preview effects

Folder: [`effects/1.5-preview`](effects/1.5-preview) · built with the GELUMPE app 1.5 beta

| Effect | What it does |
|---|---|
| **Beat Gate** | Quarter note gate like a DJ fader chop: hold the touchpad and the sound opens and closes on every beat, silence in between. **Note:** if you switch to this effect while the pattern plays, the gate can drift off the beat. Press PLAY once (stop and start) to line it up again. |

## Install

**Plugins**

1. Copy the `.blech` file to your SD card into `KORG/blechtribe/Plugin/` (singular, create the folder if it is missing).
2. On the Electribe open BLECH > PLUGINS.
3. Select the plugin, turn the main dial to ACTIVE. The first time it shows **WRITE=ALLOW**: press the **WRITE** key to allow it (the dial alone cannot). BLECHTRIBE asks this once for every plugin that is not from Kuhler's own catalog.
4. Switch the plugin's options in its pages in the BLECH menu.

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
