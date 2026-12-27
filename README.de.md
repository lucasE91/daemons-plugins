[English version](README.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.svg">
  <img alt="Dämon's Plugins für BLECHTRIBE auf der roten Electribe" src="assets/banner-light.svg" width="100%">
</picture>

<h3 align="center">Plugins und Effekte für BLECHTRIBE auf dem roten Electribe 2 Sampler.</h3>

<p align="center">Von Dämon (lucasE91). Plugins und Effekte für BLECHTRIBE. Envelopes zeichnet Hüllkurve, Filter und Modulation direkt aufs Display, jetzt mit einem Punkt, der beim Abspielen zeigt, wo die Modulation gerade steht. Spectrum macht den Startbildschirm zum Live-Spektrum mit Pegelmesser, Clip-Anzeige und Infozeile. Dazu Basslines, die auf die Kick reagieren, sowie ein Beat Gate als Master-Effekt.</p>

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
> Die **1.5-Previews** brauchen die **öffentliche Beta von BLECHTRIBE 1.5**. Sie nutzen neue Funktionen der Firmware (Cut Groups, Audio-Analyse). Die Beta-Firmware und diese Plugins ändern sich noch: Rechne mit Fehlern, und mit der nächsten Beta kann etwas kaputtgehen. Speichere deine Patterns mit WRITE und sichere deine SD-Karte, bevor du sie ausprobierst.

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
| **Bass Follow Legacy 2.6** | Eigene Cut Groups: Die Kick schneidet den Bass. Bei jeder Kick schreibt das Plugin eine Ghost Note in den Bass. FOLLOW schiebt den Bass hinter Kickrolls und Triolen. Mit KICK MUTES BASS an verstummt beim Muten der Kick auch ihr Bass nach seinem nächsten Ton, beim Entmuten kommt er zurück. Einstellen: SHIFT halten und MFX HOLD drücken. | BASS FOLLOW ON, KICK MUTES BASS |

## Preview-Plugins für BLECHTRIBE 1.5 Beta

Ordner: [`plugins/1.5-preview`](plugins/1.5-preview) · ⚠️ Beta, kann Fehler haben

| Plugin | Was es macht | BLECH-Menü |
|---|---|---|
| **Envelopes 3.5** | Alles aus Envelopes, dazu der echte Klang des Parts: die echte Lautstärke jeder neuen Note als Punkte, das Live-Spektrum hinter der Filterkurve und eine gestrichelte Linie, wo das Sample endet. Im MOD-Bild läuft bei jeder Note ein Punkt über die Kurve. | AMP ON, FILTER ON, MOD ON |
| **Spectrum 1.4** | Macht den Hauptbildschirm zum Live-Spektrum: 32 Balken über einer Skala mit 100 Hz, 1 kHz und 10 kHz. Infozeile mit Pattern, Tempo, Master-Effekt, dem angezeigten Part (CH), Pegelmesser und Clip-Anzeige. Folgt dem gewählten Part, auch mit PART< / PART>. Macht Platz, solange du drehst oder eine Taste drückst. Die ganze Summe als Quelle kommt mit der nächsten Beta. Audio-Analyse: Luigis Dienst aus Spettro. | SPECTRUM ON, SPEC SOURCE, SPEC SENS, SPEC RETURN |
| **Bass Follow 2.6** | Nutzt das neue CUT / CUT BY der Firmware 1.5: keine Ghost Notes, kein erzwungenes MONO 2. FOLLOW hält den Bass hinter Kickrolls. Im PART MUTE schaltet die Kick allein. Verstecktes Extra: TAP halten und dabei die Kick tippen, dann geht ihr Bass mit. | BASS FOLLOW ON, KICK MUTES BASS |

## Preview-Effekte

Ordner: [`effects/1.5-preview`](effects/1.5-preview) · gebaut mit der GELUMPE-App 1.5 Beta

| Effekt | Was er macht |
|---|---|
| **Beat Gate** | Viertel-Gate wie ein Fader-Chop am DJ-Mixer: Touchpad halten, der Sound geht auf jedem Beat auf und zu, dazwischen Stille. **Hinweis:** Wechselst du während Play auf diesen Effekt, kann der Gate neben dem Beat landen. Einmal PLAY drücken (Stop und Start), dann sitzt er wieder. |

## Installieren

**Plugins**

1. Kopiere die `.blech`-Datei auf deine SD-Karte nach `KORG/blechtribe/Plugin/` (Einzahl, leg den Ordner an, falls er fehlt).
2. Öffne an der Electribe BLECH > PLUGINS.
3. Wähl das Plugin und dreh das Hauptrad auf ACTIVE. Beim ersten Mal steht dort **WRITE=ALLOW**: Drück die Taste **WRITE**, um es zu erlauben (mit dem Rad allein geht es nicht). BLECHTRIBE fragt das einmal bei jedem Plugin, das nicht aus Kuhlers eigenem Katalog stammt.
4. Die Optionen des Plugins stellst du auf seinen Seiten im BLECH-Menü ein.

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
