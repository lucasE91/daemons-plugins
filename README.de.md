[English version](README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="Dämon's Plugins für BLECHTRIBE auf der roten Electribe" src="assets/banner-light.svg" width="100%">
</picture>

<h3 align="center">Plugins und Effekte für BLECHTRIBE auf dem roten Electribe 2 Sampler.</h3>

<p align="center">Von Dämon (lucasE91). Herzstück ist Envelopes: Hüllkurve, Filter, Modulation direkt auf dem Display. Dazu dynamische Basslines, die auf die Kick reagieren, sowie ein Touchpad im ESX-Stil.</p>

<p align="center">
  <a href="https://github.com/KuhlerBuhler/kuhlers-gelumpe"><img alt="Hauptprojekt: BLECHTRIBE von Kuhler Buhler" src="https://img.shields.io/badge/Hauptprojekt-BLECHTRIBE%20von%20Kuhler%20Buhler%20%E2%86%92-2d6579?style=for-the-badge" height="48"></a>
</p>

<p align="center"><b>Diese Plugins sind nur ein kleiner Nebenast von <a href="https://github.com/KuhlerBuhler/kuhlers-gelumpe">BLECHTRIBE</a>, der kostenlosen Firmware für die Electribe 2 von Kuhler Buhler.</b> Dort bekommst du die Firmware, die GELUMPE-App und alles andere. Ohne BLECHTRIBE tun diese Plugins nichts.</p>

<p align="center">
  <a href="#stabile-plugins-für-blechtribe-14x"><img alt="Stabil für 1.4.x" src="https://img.shields.io/badge/Stabil-BLECHTRIBE%201.4.x-2e7d32?style=for-the-badge"></a>
  <a href="#preview-plugins-für-blechtribe-15-beta"><img alt="Preview für 1.5 Beta" src="https://img.shields.io/badge/Preview-BLECHTRIBE%201.5%20Beta-b71c1c?style=for-the-badge"></a>
  <a href="../../issues/new?template=bug.md"><img alt="Fehler melden" src="https://img.shields.io/badge/%F0%9F%90%9E%20Fehler%20melden-d6262f?style=for-the-badge"></a>
</p>

> [!IMPORTANT]
> **Welche Version nehme ich?**
>
> Die **stabilen Plugins** sind auf **BLECHTRIBE 1.4.10** geschrieben und getestet (Plugin-API 25). BLECHTRIBE 1.4.11 hat dieselbe Plugin-API, dort laufen sie also auch. Wenn du eine normale Version nutzt, nimm diese.
>
> Die **1.5-Previews** brauchen die **öffentliche Beta von BLECHTRIBE 1.5**. Sie nutzen neue Funktionen der Firmware (Cut Groups, Audio-Analyse, Touchpad-Modi). Die Beta-Firmware und diese Plugins ändern sich noch: Rechne mit Fehlern, und mit der nächsten Beta kann etwas kaputtgehen. Speichere deine Patterns mit WRITE und sichere deine SD-Karte, bevor du sie ausprobierst.

## Inhalt

- [Stabile Plugins für BLECHTRIBE 1.4.x](#stabile-plugins-für-blechtribe-14x)
- [Preview-Plugins für BLECHTRIBE 1.5 Beta](#preview-plugins-für-blechtribe-15-beta)
- [Preview-Effekte](#preview-effekte)
- [Installieren](#installieren)
- [Gut zu wissen](#gut-zu-wissen)
- [Fehler melden](#fehler-melden)
- [Lizenz](#lizenz)
- [Danke](#danke)

## Stabile Plugins für BLECHTRIBE 1.4.x

Ordner: [`plugins/1.4.x`](plugins/1.4.x)

| Plugin | Was es macht | BLECH-Menü |
|---|---|---|
| **Envelopes Legacy 2.0** | Zeichnet die Amp-Hüllkurve, die Filterkurve oder die Modulation des gewählten Parts, während du am Regler drehst. Mit Zeiten in ms und Frequenzen in Hz. | AMP ON, FILTER ON, MOD ON |
| **Bass Follow Legacy 2.0** | Eigene Cut Groups: Die Kick schneidet den Bass. Bei jeder Kick schreibt das Plugin eine Ghost Note in den Bass. FOLLOW schiebt den Bass hinter Kickrolls und Triolen. Mutest du die Kick, wird auch der Bass stumm, mit gehaltenem SHIFT nur die Kick. Einstellen: SHIFT halten und MFX HOLD drücken. | BASS FOLLOW ON, KICK MUTES BASS |

## Preview-Plugins für BLECHTRIBE 1.5 Beta

Ordner: [`plugins/1.5-preview`](plugins/1.5-preview) · ⚠️ Beta, kann Fehler haben

| Plugin | Was es macht | BLECH-Menü |
|---|---|---|
| **Envelopes 3.0** | Alles aus Envelopes, dazu der echte Klang des Parts: die echte Lautstärke jeder neuen Note als Punkte, das Live-Spektrum hinter der Filterkurve und eine gestrichelte Linie, wo das Sample endet. | AMP ON, FILTER ON, MOD ON |
| **Bass Follow 2.0** | Nutzt das neue CUT / CUT BY der Firmware 1.5: keine Ghost Notes, kein erzwungenes MONO 2. FOLLOW hält den Bass hinter Kickrolls. Mutest du die Kick, wird auch der Bass stumm, mit gehaltenem SHIFT nur die Kick. | BASS FOLLOW ON, KICK MUTES BASS |
| **ESX Ribbon 1.1** | Macht das Touchpad zum Ribbon der ESX: das untere Drittel spielt Viertel, die Mitte Achtel, das obere Drittel Sechzehntel, immer auf dem Raster. Pads auf TRIGGER, GATE ARP an, Sequencer läuft, Part auf MONO 2. | RIBBON 1=ESX |

## Preview-Effekte

Ordner: [`effects/1.5-preview`](effects/1.5-preview) · gebaut mit der GELUMPE-App 1.5 Beta

| Effekt | Was er macht |
|---|---|
| **ESX Short Dly** | Kurzes Kreuz-Delay wie bei der Electribe ESX, nicht im Tempo. X: Zeit (links Doppelung, rechts längeres Echo). Y: Tiefe. |
| **Beat Gate 1–4** | Viertel-Gate wie ein Fader-Chop am DJ-Mixer: Touchpad halten, ein kurzer Schlag auf jedem Beat. Die vier Versionen setzen den Schlag an verschiedene Stellen im Beat. |

## Installieren

**Plugins**

1. Kopiere die `.blech`-Datei auf deine SD-Karte nach `KORG/blechtribe/Plugin/` (Einzahl, leg den Ordner an, falls er fehlt).
2. Öffne an der Electribe BLECH > PLUGINS.
3. Schalte es im BLECH-Menü an und aus.

Du kannst die `.js`-Datei auch in Kuhlers GELUMPE-App (Plugins) öffnen und selbst bauen. Nimm die App, die zu deiner Firmware passt: die 1.4.x-App für die stabilen Plugins, die 1.5-Beta-App für die Previews.

**Effekte**

Öffne die `.e2fx`-Datei in der GELUMPE-App im Baukasten und schreib sie in deine Effektsammlung.

## Gut zu wissen

- **Bass Follow vor WRITE ausschalten** (BASS FOLLOW ON = 0). Sonst landen die verschobenen Bassnoten und Ghost Notes in deinem Pattern.
- Lass nie ein Legacy-Plugin zusammen mit seiner 1.5-Version laufen.
- Bass Follow Legacy merkt sich seine Cut Groups für die letzten 6 Patterns.
- Envelopes liest nur und ändert nie deine Patterns.

## Fehler melden

Einen Fehler gefunden oder eine Idee? **[Fehler melden](../../issues/new?template=bug.md)** oder ein [Issue](../../issues) aufmachen. Schreib bitte deine BLECHTRIBE-Version (BLECH > VERSION), die Plugin-Version und was du gemacht hast dazu. Ein kurzes Video vom Display hilft sehr. Deutsch, Englisch oder Französisch ist okay.

## Lizenz

Plugins, Effekte und Code stehen unter der [MIT-Lizenz](LICENSE): frei nutzen, ändern und weitergeben, der Copyright-Hinweis muss nur erhalten bleiben. **Ausgenommen** sind der Name „Dämon“ und das Dämon-Logo (Banner- und Icon-Bilder). Diese bitte nicht weiterverwenden.

## Danke

An Kuhler Buhler (Pascal Fritzsche) für [BLECHTRIBE und die GELUMPE-App](https://github.com/KuhlerBuhler/kuhlers-gelumpe), ohne die es das alles nicht gäbe. Dies ist ein unabhängiges Projekt und kein Teil von BLECHTRIBE. Electribe ist eine Marke von KORG.
