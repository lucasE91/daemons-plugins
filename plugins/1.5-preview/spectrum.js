// SPECTRUM v1.5 by lucasE91
//
// Turns the main screen into a live spectrum analyzer: 32 bars from bass (left) to highs (right) over a scale (100 Hz, 1 kHz, 10 kHz).
//
// Info line on top: pattern number, tempo, the master effect number (M), the part you see (CH) and a level meter of the output. A box at the right end lights up for a second when the output clips.
//
// PART< and PART> keep the spectrum: it follows the part you step to (with SPEC SOURCE 0).
//
// Turn a knob or press another key: the spectrum steps aside so you see the normal screen and the value. After a short pause it comes back. Menus work as usual. EXIT hides it for a while.
//
// Menu BLECH:
//
// SPECTRUM ON: 1 on, 0 off.
//
// SPEC SOURCE: 0 follows the selected pad, 1 to 16 a fixed part. The whole mix comes with the next BLECHTRIBE beta.
//
// SPEC SENS: 1 to 5, higher shows quieter sounds.
//
// SPEC RETURN: seconds until the spectrum comes back (1 to 9).
//
// Works together with Envelopes: Envelopes shows its picture first, then the spectrum comes back.
//
// The audio analysis is the service Luigi built for Spettro. Needs BLECHTRIBE 1.5 on the red Electribe.

// ---- Entwicklernotizen (Deutsch) ----
// Display mit korg.display.take() nehmen, solange der Hauptbildschirm offen ist.
// Regler, Encoder, Tasten: sofort freigeben (Taste an die Firmware weiterreichen, wie in Envelopes),
// Capture stoppen (damit Envelopes es bekommt) und nach SPEC RETURN Sekunden neu nehmen.
// Gezeichnet wird nur die Differenz je Balken (rect/clearRect), nie das ganze Bild.

const BARS = 32;
const BASE = 56;         // erste Zeile unter den Balken (dort liegt die Skala)
const HMAX = 45;         // hoechster Balken: y 11 bis 55
const SEGS = 5;          // Segmente der Pegelanzeige
const MX = 98;           // x der Pegelanzeige
const CLIPX = 120;       // x des Clip-Kastens

let spec = new Array(BARS);
let hNow = new Array(BARS);   // gezeichnete Balkenhoehe

let on = 1;
let source = 0;
let sens = 3;
let retSec = 2;
let menuOn = 0;
let menuSrc = 0;
let menuSens = 0;
let menuRet = 0;

let owned = 0;
let justLet = 0;               // Display in genau diesem Frame freigegeben: gleichzeitig gedrueckte Tasten fehlen der Firmware noch
let quietUntil = 0;
let fcount = 0;
let capSrc = 0;
let capAt = 0;
let floorDb = 36;

// Infozeile: was zuletzt gezeichnet wurde
let iPat = -1;
let iTempo = -1;
let iCh = -1;
let iMfx = -1;
let mDrawn = -1;
let clipUntil = 0;
let clipDrawn = -1;
let prevL = 0;
let prevR = 0;
let clipArmed = 0;   // erst nach einem Rahmen mit bekanntem Vorwert pruefen

let fwd = new Array(34);
let infoSoon = 0;

function setSens() {
  // SENS 1..5 -> untere Grenze in dB (96 = Vollaussteuerung)
  floorDb = 60 - sens * 8;
}

function shownPart() {
  if (source > 0) { return source - 1; }
  let p = korg.read.part();
  if (p > 15) { p = 0; }
  if (p < 0) { p = 0; }
  return p;
}

function stopCapture() {
  if (capSrc != 0) { korg.audio.capture(0); capSrc = 0; }
}

function resetBars() {
  let i = 0;
  while (i < BARS) { hNow[i] = 0; i += 1; }
}

function fresh() {
  korg.display.clear();
  resetBars();
  clipArmed = 0;
  iPat = -1; iTempo = -1; iCh = -1; iMfx = -1; mDrawn = -1; clipDrawn = -1;
  scale();
  info();
  meter();
}

function letGo(pause) {
  if (owned == 1) { justLet = 1; }
  stopCapture();
  if (owned == 1) { korg.display.release(); }
  owned = 0;
  quietUntil = korg.millis() + pause;
}

// ---------- Infozeile ----------
function info() {
  let pat = korg.read.pattern() + 1;
  let tempo = korg.read.tempo() / 10;
  let mfx = korg.pattern.current.mfxType + 1;
  let ch = shownPart() + 1;
  if (pat != iPat) {
    korg.display.clearRect(0, 0, 26, 8);
    korg.display.textNumber("P", pat, 0, 0);
    iPat = pat;
  }
  if (tempo != iTempo) {
    korg.display.clearRect(27, 0, 20, 8);
    korg.display.number(tempo, 27, 0);
    iTempo = tempo;
  }
  if (mfx != iMfx) {
    korg.display.clearRect(48, 0, 20, 8);
    korg.display.textNumber("M", mfx, 48, 0);
    iMfx = mfx;
  }
  if (ch != iCh) {
    korg.display.clearRect(70, 0, 26, 8);
    korg.display.textNumber("CH", ch, 70, 0);
    iCh = ch;
  }
  return 0;
}

// Skala unter den Balken: Striche bei 100 Hz, 1 kHz, 10 kHz und die Zahlen dazu
function scale() {
  korg.display.rect(0, BASE, 128, 1);
  korg.display.rect(29, BASE, 1, 2);
  korg.display.rect(72, BASE, 1, 2);
  korg.display.rect(115, BASE, 1, 2);
  korg.display.text("100", 21, 57);
  korg.display.text("1K", 67, 57);
  korg.display.text("10K", 107, 57);
  return 0;
}

function meter() {
  let l = korg.audio.level(0);
  let r = korg.audio.level(1);
  if (r > l) { l = r; }
  let now = korg.millis();
  let n = (l * (SEGS + 1)) / 255;
  if (n > SEGS) { n = SEGS; }
  if (n != mDrawn) {
    let k = 0;
    while (k < SEGS) {
      let x = MX + k * 4;
      if (k < n) {
        korg.display.rect(x, 1, 3, 5);
      } else {
        korg.display.clearRect(x, 1, 3, 5);
        korg.display.rect(x, 5, 3, 1);
      }
      k += 1;
    }
    mDrawn = n;
  }
  let c = 0;
  if (now < clipUntil) { c = 1; }
  if (c != clipDrawn) {
    korg.display.clearRect(CLIPX, 0, 8, 7);
    if (c == 1) {
      korg.display.rect(CLIPX, 0, 8, 7);
    } else {
      korg.display.rect(CLIPX, 0, 8, 1);
      korg.display.rect(CLIPX, 6, 8, 1);
      korg.display.rect(CLIPX, 0, 1, 7);
      korg.display.rect(CLIPX + 7, 0, 1, 7);
    }
    clipDrawn = c;
  }
  return 0;
}

// Clip: korg.audio.level ist geglaettet wie die LEDs (neu = 0,456 * Spitze + 0,544 * alt) und
// erreicht 254 praktisch nie. Darum jeden Rahmen die Glaettung zurueckrechnen und den echten
// Spitzenwert der letzten 40 ms pruefen (254 = Ausgang am Anschlag).
function clipCheck() {
  let l = korg.audio.level(0);
  let r = korg.audio.level(1);
  let pl = (l * 32768 - prevL * 17829) / 14938;
  let pr = (r * 32768 - prevR * 17829) / 14938;
  prevL = l;
  prevR = r;
  if (clipArmed == 0) { clipArmed = 1; return 0; }
  if (pr > pl) { pl = pr; }
  if (pl >= 250) { clipUntil = korg.millis() + 1000; }
  return 0;
}

// ---------- Spektrum ----------
function bars() {
  let p = shownPart();
  let now = korg.millis();
  if (capSrc != p + 1) {
    capSrc = p + 1;
    korg.audio.capture(capSrc);
    capAt = now;
  }
  if (now - capAt > 1000) {
    korg.audio.capture(capSrc);   // alle 2 s rufen, sonst schlaeft die Aufnahme ein
    capAt = now;
  }
  if (korg.audio.spectrum(spec, BARS, 0) != 0) { return 0; }
  let span = 96 - floorDb;
  let i = 0;
  while (i < BARS) {
    let db = spec[i];
    let h = ((db - floorDb) * HMAX) / span;
    if (h < 0) { h = 0; }
    if (h > HMAX) { h = HMAX; }
    let x = i * 4;
    let o = hNow[i];
    if (h > o) { korg.display.rect(x, BASE - h, 3, h - o); }
    if (h < o) { korg.display.clearRect(x, BASE - o, 3, o - h); }
    hNow[i] = h;
    i += 1;
  }
  return 0;
}

// ---------- Ereignisse ----------
korg.onEvent("ready", () => {
  on = korg.store.get(0, 1);
  source = korg.store.get(1, 0);
  sens = korg.store.get(2, 3);
  retSec = korg.store.get(3, 2);
  setSens();
  menuOn = korg.menu.add("SPECTRUM ON", 0, 1, on);
  menuSrc = korg.menu.add("SPEC SOURCE", 0, 16, source);
  menuSens = korg.menu.add("SPEC SENS", 1, 5, sens);
  menuRet = korg.menu.add("SPEC RETURN", 1, 9, retSec);
  resetBars();
});

korg.onEvent("menu", (id, value) => {
  if (id == menuOn) { on = value; korg.store.set(0, value); }
  if (id == menuSrc) { source = value; korg.store.set(1, value); }
  if (id == menuSens) { sens = value; korg.store.set(2, value); setSens(); }
  if (id == menuRet) { retSec = value; korg.store.set(3, value); }
  korg.store.save();
});

korg.onEvent("knob", (index, value) => {
  letGo(retSec * 1000);
});

korg.onEvent("encoder", (index, delta) => {
  letGo(retSec * 1000);
});

// Solange das Plugin das Display haelt, sieht die Firmware die Tasten nicht
// (ausser PLAY, STOP, REC, EXIT): freigeben und die Taste weiterreichen.
function passThrough(key) {
  if (key == korg.key.PLAY) { return 0; }
  if (key == korg.key.STOP) { return 0; }
  if (key == korg.key.REC) { return 0; }
  if (key == korg.key.EXIT) { return 0; }
  return 1;
}

korg.onEvent("buttonPress", (key) => {
  let had = owned | justLet;
  if (key == korg.key.PLAY) { return; }
  if (key == korg.key.STOP) { return; }
  // PART< / PART>: Spektrum bleibt, Taste geht an die Firmware, CH springt mit
  if (owned == 1) {
    if (key == korg.key.PART_LEFT) { korg.keyDown(key); fwd[key] = 1; infoSoon = 3; return; }
    if (key == korg.key.PART_RIGHT) { korg.keyDown(key); fwd[key] = 1; infoSoon = 3; return; }
  }
  letGo(retSec * 1000);
  if (had == 1) {
    if (key >= 0) {
      if (key < 34) {
        if (passThrough(key) == 1) { korg.keyDown(key); fwd[key] = 1; }
      }
    }
  }
});

korg.onEvent("buttonRelease", (key) => {
  if (key >= 0) {
    if (key < 34) {
      if (fwd[key] == 1) { korg.keyUp(key); fwd[key] = 0; }
    }
  }
});

// Die Firmware hat uns geschlossen (EXIT oder anderer Bildschirm): eine Weile in Ruhe lassen
korg.onEvent("close", () => {
  stopCapture();
  owned = 0;
  quietUntil = korg.millis() + 10000;
});

korg.onEvent("frame", () => {
  justLet = 0;
  fcount += 1;
  if (on == 0) {
    if (owned == 1) { letGo(0); }
    return;
  }
  if (owned == 0) {
    if (korg.millis() < quietUntil) { return; }
    if (korg.screen != 1) { return; }
    if ((fcount % 10) != 0) { return; }
    owned = korg.display.take();
    if (owned == 1) { fresh(); }
    return;
  }
  if (korg.screen != 1) { letGo(retSec * 1000); return; }
  clipCheck();
  if ((fcount % 2) == 0) {
    bars();
  } else {
    if ((fcount % 4) == 1) { meter(); }
    if ((fcount % 16) == 3) { info(); }
    if (infoSoon > 0) { infoSoon -= 1; if (infoSoon == 0) { info(); } }
  }
});
