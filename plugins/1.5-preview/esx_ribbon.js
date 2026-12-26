// ESX RIBBON v1.1 by lucasE91
//
// Plays the selected part from the touchpad like the ribbon of the Korg ESX-1.
//
// Setup: pads on TRIGGER, GATE ARP on, sequencer running.
//
// Touch the pad and hold: the selected part plays in time, no pad needs to be held. Bottom third: 1/4 notes. Middle: 1/8. Top third: 1/16.
//
// Every hit lands on the sequencer grid. If you touch a little early, the first hit comes on the next matching step.
//
// Tip: set the part to MONO 2 so each hit cuts the one before, like on the ESX.
//
// Menu BLECH: RIBBON 1=ESX. 1 = touchpad works like the ESX ribbon, 0 = normal E2S touchpad.
//
// Needs BLECHTRIBE 1.5.

// ---- Entwicklernotizen (Deutsch) ----
// ESX RIBBON – Touchpad spielt den gewählten Part wie das Ribbon der Electribe ESX
// Läuft im Hintergrund. Menü BLECH: "ESX RIBBON" 0 aus, 1 an.
//
// So geht's:
//   - Pads auf TRIGGER, Taste GATE ARP an (mit MFX 2 heißt das intern "Gate Arp + Touch Scale").
//   - Part wählen (z. B. die Kick), Finger aufs Touchpad: der Part spielt im Takt, solange der
//     Finger liegt. Kein Pad halten nötig.
//   - Y wählt den Notenwert, wie das Ribbon der ESX bei Drum-Parts:
//       unteres Drittel  1/4      Mitte  1/8      oberes Drittel  1/16
//     (v1.1: vorher X; laut Doku zählt y nach oben, am Gerät noch nicht geprüft)
//   - Jeder Schlag sitzt auf dem Raster des Sequencers: 1/4 auf den Vierteln, 1/8 auf den Achteln.
//     Tippst du etwas zu früh, kommt der erste Schlag auf dem nächsten passenden Step.
//   - Läuft nur, wenn der Sequencer spielt (ohne PLAY gibt es kein Raster).
// Braucht BLECHTRIBE 1.5 (Plugin-API 29 für den Pad-Modus).

const ZONE_Y1 = 341;      // Grenze 1/4 | 1/8  (Touchpad 0..1023, y nach oben)
const ZONE_Y2 = 682;      // Grenze 1/8 | 1/16
const VEL = 127;

let on = 0;
let menuOn = -1;
let touching = 0;
let div = 2;              // Steps pro Schlag: 4 = 1/4, 2 = 1/8, 1 = 1/16
let held = -1;            // Pad, das gerade für einen Schlag gehalten wird
let release = 0;          // Frames bis zum Loslassen

function zoneOf(y) {
  if (y < ZONE_Y1) { return 4; }
  if (y < ZONE_Y2) { return 2; }
  return 1;
}

function letGo() {
  if (held >= 0) { korg.padUp(held); held = -1; }
  release = 0;
  return 0;
}

korg.onEvent("ready", () => {
  on = korg.store.get(0, 0) & 1;
  menuOn = korg.menu.add("RIBBON 1=ESX", 0, 1, on);
});

korg.onEvent("menu", (id, value) => {
  if (id != menuOn) { return; }
  on = value;
  korg.store.set(0, on);
  korg.store.save();
  if (on == 0) {
    touching = 0;
    letGo();
  }
});

korg.onEvent("touch", (x, y, first) => {
  if (on == 0) { return; }
  touching = 1;
  div = zoneOf(y);
});

korg.onEvent("buttonRelease", (key) => {
  if (key == korg.key.TOUCHPAD) {
    touching = 0;
    letGo();
  }
});

korg.onEvent("stop", () => {
  touching = 0;
  letGo();
});

korg.onEvent("step", (st) => {
  if (on == 0) { return; }
  if (touching == 0) { return; }
  if (korg.pads.mode != 3) { return; }          // nur TRIGGER: sonst würde ein Pad Steps oder Noten setzen
  let tm = korg.touchpad.mode;                  // nur GATE ARP (0, mit MFX 2: 3): in den anderen Modi macht das Touchpad selbst Klang
  if (tm != 0) { if (tm != 3) { return; } }
  let part = korg.read.part();
  if (part < 0) { return; }
  if (part > 15) { return; }
  if ((st % div) != 0) { return; }
  letGo();
  korg.padDown(part, VEL);
  held = part;
  release = 2;                                  // nach 2 Frames (~80 ms) wieder los
});

korg.onEvent("frame", () => {
  if (release > 0) {
    release -= 1;
    if (release == 0) { letGo(); }
  }
});
