// ENVELOPES v3.6 by lucasE91
//
// Shows a picture of what you are turning: amp envelope, filter and modulation of the selected part. Version 3 also listens to the real sound of the part.
//
// Turn ATTACK, DECAY, CUTOFF, RESONANCE, EG INT, MOD DEPTH or SPEED, or press a filter key: the matching picture appears for a moment.
//
// AMP: the calculated envelope as a line, the real loudness of each new note as dots, and a dashed line where the sample ends (at its original pitch).
//
// FILTER: the filter curve over the live spectrum of the part.
//
// MOD: the picture is one note long (the sample length, shown top left). While the pattern plays, a dot runs along the curve with every note of the part, so you see where the modulation is right now. Tempo synced types run in time with the song over a grid of 16th steps. With target Level the real loudness is drawn as dots.
//
// Menu BLECH (1 = on, 0 = off):
//
// AMP ON: amp envelope.
//
// FILTER ON: filter curve.
//
// MOD ON: modulation shape.
//
// Needs BLECHTRIBE 1.5 on the red Electribe. For 1.4 use Envelopes 2.0.

// ---- Entwicklernotizen (Deutsch) ----
// BLECH-Kurven – ein Plugin fuer Huellkurve, Filter und Modulation (Entwurf)
// Laeuft im Hintergrund und zeigt beim Drehen kurz die passende Kurve.
// Es gibt nur EINEN Besitzer des Displays: gezeigt wird immer das,
// woran zuletzt gedreht wurde. Kein Flackern, kein Gerangel.
//
// AN/AUS je Anzeige: Menue BLECH, drei Seiten "KURVE AMP", "KURVE FLT", "KURVE MOD"
//   (0 = aus, 1 = an). Wird mit store dauerhaft gespeichert.
//
// Alle Werte kommen direkt aus dem gewaehlten Part (korg.parts[p], API ab Version 23):
//   Cutoff, Filtertyp, Modulationstyp und Amp EG stimmen immer, auch nach
//   Pattern- und Partwechsel. Kein Abgleichen, kein Mitzaehlen mehr.

const DEBUG = 0;

// ---------- Belegung (am Emulator ermittelt) ----------
const LEVEL_KNOB = 0;
const RES_KNOB = 3;
const EGINT_KNOB = 4;
const DEPTH_KNOB = 5;
const ATTACK_KNOB = 6;
const DECAY_KNOB = 8;
const SPEED_KNOB = 10;
const CUTOFF_ENC = 2;
const MOD_ENC = 3;
const LPF_KEY = 18;
const HPF_KEY = 20;
const BPF_KEY = 22;
const AMP_EG_KEY = 32;


const KNOB_MAX = 255;
const SHOW_MS = 6000;   // v3.4: noch laenger, damit die Punkte gut zu sehen sind
const LEFT = 4;
const WIDTH = 124;

// ---------- Zustand ----------
let showing = 0;
let justTook = 0;              // Display in genau diesem Frame genommen: gleichzeitig gedrueckte Tasten hat die Firmware schon
let owned = 0;                 // haben wir das Display wirklich (take() == 1)?
let until = 0;
let view = 0;             // 0 = Huellkurve, 1 = Filter, 2 = Modulation
let phase = -1;           // -1 = Ruhe
let dirty = 0;
let lastKey = -1;
let lastKnob = -1;
let lastEnc = -1;
let lastDelta = 0;

let onAmp = 1;
let onFlt = 1;
let onMod = 1;
let menuAmp = 0;
let menuFlt = 0;
let menuMod = 0;

// Huellkurve
let attack = 0;
let decay = 128;
let level = 255;
let modeAR = 0;
let hh = 50;
const E_TOP = 18;
const E_BOTTOM = 63;
const E_H = 45;

// Filter
let cutoff = 128;
let res = 0;
let egint = 128;
let ftype = 0;
let fOff = 0;              // Filter aus: flache Linie
const F_TOP = 13;
const F_BOTTOM = 63;
const Y0 = 26;
const LPT = [60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,61,61,61,60,58,55,52,49,46,42,39,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,62,63,64,64,61,57,53,50,46,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,63,65,66,67,63,59,54,50,46,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,62,63,65,68,71,65,59,54,50,47,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,62,64,66,70,74,67,60,55,50,47,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,62,64,66,70,79,67,60,55,50,47,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,62,64,66,70,83,67,60,55,50,47,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,60,61,61,61,62,62,64,66,71,88,68,60,55,50,47,43,40,36,33,30,27,24,21,18,15,12,9,6,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0];
const BPT = [60,60,58,57,55,53,51,50,48,47,45,44,42,40,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,64,62,60,58,56,54,52,50,48,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,67,65,62,59,56,54,52,50,48,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,71,67,62,59,56,54,52,50,48,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,74,68,63,59,56,54,52,50,49,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,79,69,63,59,56,54,52,50,49,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,83,69,63,59,56,54,52,50,49,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0,88,69,63,59,56,54,52,50,49,47,45,44,42,41,39,37,36,34,33,31,30,28,27,25,24,22,21,19,18,16,15,13,12,10,9,7,6,4,3,1,0];
const POW8 = [1000, 1091, 1189, 1297, 1414, 1542, 1682, 1834];
let fes = new Array(32);
let qcNow = 0;
let qeNow = 0;
let qiNow = 0;
let egOn = 0;
let ftNow = 0;
let resNow = 0;

// Modulation
let modType = 0;
let depth = 128;
let speed = 128;
const M_TOP = 22;
const M_BOTTOM = 63;
const YC = 42;
const AMAX = 20;          // halbe Hoehe des Kurvenbereichs um die Mittellinie
const RND = [165,77,202,24,37,48,187,29,109,19,44,222,214,35,123,46];
let gNow = 0;
let dNow = 0;
let aNow = 0;
let cNow = 1;
let lNow = 64;
let mStep = 0;
let prevY = 0;
let mT0 = 0;               // v3.5: Start der laufenden Note (MOD-Laufpunkt)
let mRun = 0;
let pdN = -1;              // gezeichneter Laufpunkt (Spalte), -1 keiner
let pdY = 0;
let ys = new Array(64);   // berechnete Kurve, 62 Punkte im Abstand von 2 Pixeln
let drawnView = -1;       // welches Bild gerade auf dem Display steht

// ---------- v3: echter Ton (Plugin-API 31/33) ----------
// dB (0..96 aus korg.audio.spectrum) -> lineare Lautstaerke in Promille
const DB2LIN = [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,2,2,2,2,3,3,3,4,4,4,5,6,6,7,8,9,10,11,13,14,16,18,20,22,25,28,32,35,40,45,50,56,63,71,79,89,100,112,126,141,158,178,200,224,251,282,316,355,398,447,501,562,631,708,794,891,1000];
let spec = new Array(62);    // Spektrum des Parts, 62 Baender 20 Hz .. 20 kHz (logarithmisch, wie die Filterachse)
let tr = new Array(62);      // gemessene Lautstaerke je Spalte als y, -1 = noch nichts
let trDone = new Array(62);  // 1 = Punkt schon gezeichnet
let tracing = 0;             // 1 = eine Note laeuft gerade und wird mitgeschrieben
let t0 = 0;                  // Zeitpunkt (ms) des Anschlags
let capSrc = 0;              // abgehoerte Quelle (Part + 1), 0 = nichts
let specOk = 0;              // 1 = spec[] ist gueltig
let sMs = -1;                // Laenge des Samples in ms bei Originaltonhoehe, -1 = unbekannt
let barMs = 2000;            // ein Takt in ms
let nlMs = 1000;             // v3.2: Notenlaenge im MOD-Bild (ms)
let c100 = 100;              // v3.2: Wellen im Bild x 100
let dbMax = 0;               // v3.2: lautestes Band dieser Note (dB), Punkte relativ dazu
let fcount = 0;              // v3.1: Frame-Zähler (Spektrum im Filterbild nur jeden 6. Frame)
let stepRan = 0;             // v3.1: in diesem Frame wurde schon gezeichnet/gerechnet



// ---------- Hilfen ----------
function px(x, y) {
  if (x < 0) { return 0; }
  if (x > 127) { return 0; }
  if (y < 0) { return 0; }
  if (y > 63) { return 0; }
  korg.display.pixel(x, y, 1);
  return 0;
}

// Senkrechte Linie als gefuelltes Rechteck: EIN Aufruf statt ein Pixel je Zeile
// (korg.display.rect kostet immer gleich viel, egal wie lang die Linie ist)
// v3.4: Messpunkt als kurzer senkrechter Strich (3 Pixel), deutlicher als ein einzelnes Pixel
function dot(x, y) {
  let a = y - 1;
  if (a < 0) { a = 0; }
  let h = 3;
  if (a + h > 64) { h = 64 - a; }
  korg.display.rect(x, a, 1, h);
  return 0;
}
function undot(x, y) {
  let a = y - 1;
  if (a < 0) { a = 0; }
  let h = 3;
  if (a + h > 64) { h = 64 - a; }
  korg.display.clearRect(x, a, 1, h);
  return 0;
}

function vline(x, y0, y1) {
  let a = y0;
  let b = y1;
  if (a > b) { a = y1; b = y0; }
  korg.display.rect(x, a, 1, b - a + 1);
  return 0;
}

function debugLine() {
  if (DEBUG == 1) {
    korg.display.clearRect(0, 54, 128, 10);
    if (lastKey >= 0) { korg.display.text("T", 0, 54); korg.display.number(lastKey, 8, 54); }
    if (lastKnob >= 0) { korg.display.text("K", 44, 54); korg.display.number(lastKnob, 52, 54); }
    if (lastEnc >= 0) {
      korg.display.text("E", 76, 54);
      korg.display.number(lastEnc, 84, 54);
      korg.display.text("d", 100, 54);
      korg.display.number(lastDelta, 108, 54);
    }
  }
  return 0;
}

// ================= HUELLKURVE =================
// Zeiten nach Messung im GELUMPE-Repo (Part-Byte 0, 8, 16 .. 128), in ms; Attack und Decay gleich
const ETIME = [20,30,48,85,130,200,275,380,490,590,700,880,1100,1800,2900,4100,5300];
let eAms = 0;
let eDms = 0;

// Zeit-Tabelle bei Byte (0..127) linear ablesen
// (Funktionen duerfen nur Zahlen bekommen, darum fest auf ETIME)
function etime(b) {
  let i = b / 8;
  let f = b % 8;
  return ETIME[i] + ((ETIME[i + 1] - ETIME[i]) * f) / 8;
}

// Gate des ersten gesetzten Steps im gewaehlten Part, als Zeit in ms (fuer A-R).
// -1, wenn der Part keinen Step hat.
function gateMs(p) {
  let st = 0;
  while (st < 64) {
    if (korg.seq.getOn(p, st) == 1) {
      let g = korg.seq.getGate(p, st);
      let tempo = korg.read.tempo();
      if (tempo < 100) { tempo = 100; }
      let stepMs = 150000 / tempo;       // ein 16tel in ms
      if (g > 96) { return stepMs * 2; } // TIE: mindestens zwei Steps (Annahme)
      return (g * stepMs) / 96;
    }
    st += 1;
  }
  return -1;
}

let eGms = 0;
let eTmax = 1000;

function eStart() {
  let a = attack;
  let d = decay;
  if (a > KNOB_MAX) { a = KNOB_MAX; }
  if (d > KNOB_MAX) { d = KNOB_MAX; }
  let l = level;
  if (l > KNOB_MAX) { l = KNOB_MAX; }
  let r = KNOB_MAX - l;
  hh = 1 + E_H - (E_H * r * r) / (KNOB_MAX * KNOB_MAX);
  if (hh > E_H) { hh = E_H; }
  let ab = a / 2;
  let db = d / 2;
  if (ab > 127) { ab = 127; }
  if (db > 127) { db = 127; }
  eAms = etime(ab);
  eDms = etime(db);
  if (ab == 0) { eAms = 1; }             // Attack ganz zu: sofort voll, keine Rampe
  if (eAms < 1) { eAms = 1; }
  if (eDms < 1) { eDms = 1; }
  let p = korg.read.part();
  if (p > 15) { p = 0; }
  eGms = gateMs(p);
  if (eGms < 0) { eGms = 250; }        // kein Step: Annahme 250 ms
  if (eGms < 1) { eGms = 1; }
  // Zeitachse: Wurzel der Zeit, damit kurze und lange Zeiten beide sichtbar sind.
  // Amp EG aus: bis zur laengsten Decay-Zeit; an: Gate + laengster Release.
  eTmax = 5300;
  if (modeAR == 1) { eTmax = eGms + 5300; }
  return 0;
}

// Zeit (ms) an Pixel p: p = 124 * Wurzel(t / Tmax)
function tAt(p) {
  return (eTmax * p * p) / (WIDTH * WIDTH);
}

// Hoehe (Promille) bei Zeit t
function eLevel(t) {
  if (modeAR == 0) {
    // Amp EG aus: sofort voll, Schnitt nach der Decay-Zeit
    if (t <= eDms) { return 1000; }
    return 0;
  }
  // Amp EG an: Attack bis zum Gate-Ende, dann Release vom erreichten Pegel
  let u = 0;
  if (t < eGms) {
    if (t >= eAms) { return 1000; }
    u = (t * 1000) / eAms;
    return (u * u) / 1000;
  }
  let lg = 1000;
  if (eGms < eAms) {
    u = (eGms * 1000) / eAms;
    lg = (u * u) / 1000;
  }
  let rt = t - eGms;
  if (rt >= eDms) { return 0; }
  u = ((eDms - rt) * 1000) / eDms;
  return (lg * ((u * u) / 1000)) / 1000;
}

function eY(p) {
  return E_BOTTOM - (hh * eLevel(tAt(p))) / 1000;
}

function eCalc(n0) {
  let n = n0;
  while (n < n0 + 16) {
    if (n < 62) { ys[n] = eY(n * 2); }
    n += 1;
  }
  return 0;
}

// Zeit anzeigen: unter 1 s in ms, sonst x.y s
function showMs(ms, x, y) {
  if (ms < 1000) {
    korg.display.number(ms, x, y);
    let w = 6;
    if (ms >= 10) { w = 12; }
    if (ms >= 100) { w = 18; }
    korg.display.text("ms", x + w, y);
    return 0;
  }
  korg.display.number(ms / 1000, x, y);
  korg.display.text(".", x + 6, y);
  korg.display.number((ms % 1000) / 100, x + 10, y);
  korg.display.text("s", x + 16, y);
  return 0;
}

function eHead() {
  if (modeAR == 1) {
    korg.display.text("A-R", LEFT, 0);
    korg.display.text("A", 28, 0);
    showMs(eAms, 36, 0);
    korg.display.text("R", 72, 0);
    showMs(eDms, 80, 0);
    korg.display.text("G", LEFT, 9);
    showMs(eGms, LEFT + 8, 9);
  } else {
    korg.display.text("DECAY", LEFT, 0);
    korg.display.text("D", 72, 0);
    showMs(eDms, 80, 0);
  }
  if (sMs > 0) {
    korg.display.text("S", 72, 9);
    showMs(sMs, 80, 9);
  }
  return 0;
}

// ================= FILTER =================
function resp(d, qi) {
  if (fOff == 1) { return 60; }
  let a = d;
  if (ftNow == 1) { a = 0 - d; }
  if (ftNow == 2) {
    if (a < 0) { a = 0 - a; }
    if (a >= 4000) { return BPT[qi * 41 + 40]; }
    let i = a / 100;
    let f = a % 100;
    let v0 = BPT[qi * 41 + i];
    let v1 = BPT[qi * 41 + i + 1];
    return v0 + ((v1 - v0) * f) / 100;
  }
  if (a <= -4000) { return LPT[qi * 81]; }
  if (a >= 4000) { return LPT[qi * 81 + 80]; }
  let b = a + 4000;
  let i = b / 100;
  let f = b % 100;
  let v0 = LPT[qi * 81 + i];
  let v1 = LPT[qi * 81 + i + 1];
  return v0 + ((v1 - v0) * f) / 100;
}

// v kommt aus der Tabelle als dB + 60
function fY(v) {
  let y = Y0 - (v - 60) / 2;
  if (y < F_TOP) { y = F_TOP; }
  if (y > F_BOTTOM) { y = F_BOTTOM; }
  return y;
}

// Cutoff nach Messung im GELUMPE-Repo: f = 654 Hz * 2^((Byte - 64) / 12,09), Byte = intern / 2
// Ergebnis in Hundertstel Viertel-Oktaven ueber 20 Hz
function qOf(knob) {
  return (knob * 1654) / 100 - 105;
}

function showHz(q, x) {
  let e = (q * 2) / 100;
  if (e < 0) { e = 0; }
  let f = 20;
  let o = e / 8;
  while (o > 0) { f = f * 2; o -= 1; }
  f = (f * POW8[e % 8]) / 1000;
  if (f >= 1000) {
    korg.display.number(f / 1000, x, 0);
    let w = 6;
    if (f >= 10000) { w = 12; }
    korg.display.text(".", x + w, 0);
    korg.display.number((f % 1000) / 100, x + w + 4, 0);
    korg.display.text("k", x + w + 10, 0);
  } else {
    korg.display.number(f, x, 0);
    korg.display.text("Hz", x + 20, 0);
  }
  return 0;
}

function fStart() {
  qcNow = qOf(cutoff);
  qiNow = (res * 8) / (KNOB_MAX + 1);
  if (qiNow > 7) { qiNow = 7; }
  ftNow = ftype;
  resNow = res;
  let eg = egint - 128;
  egOn = 0;
  if (eg > 4) { egOn = 1; }
  if (eg < -4) { egOn = 1; }
  qeNow = qcNow + (eg * 2000) / 128;
  return 0;
}

function fCalcMain(n0) {
  let n = n0;
  while (n < n0 + 16) {
    if (n < 62) {
      let q = (n * 2 * 4000) / WIDTH;
      ys[n] = fY(resp(q - qcNow, qiNow));
    }
    n += 1;
  }
  return 0;
}

function fCalcEg(n0) {
  if (egOn == 0) { return 0; }
  let n = n0;
  while (n < n0 + 16) {
    if (n < 31) {
      let q = (n * 4 * 4000) / WIDTH;
      fes[n] = fY(resp(q - qeNow, qiNow));
    }
    n += 1;
  }
  return 0;
}

function fHead() {
  if (fOff == 1) { korg.display.text("FILTER OFF", LEFT, 0); return 0; }
  if (ftNow == 0) { korg.display.text("LPF", LEFT, 0); }
  if (ftNow == 1) { korg.display.text("HPF", LEFT, 0); }
  if (ftNow == 2) { korg.display.text("BPF", LEFT, 0); }
  showHz(qcNow, 28);
  korg.display.text("R", 84, 0);
  korg.display.number(resNow / 2, 92, 0);
  return 0;
}

// Griff am Cutoff (kleines Quadrat)
function fMark() {
  if (fOff == 1) { return 0; }
  let pc = (qcNow * WIDTH) / 4000;
  if (pc >= 0) {
    if (pc < WIDTH) {
      let cy = fY(resp(0, qiNow));
      let cx = LEFT + pc;
      let i = 0 - 2;
      while (i <= 2) {
        px(cx + i, cy - 2);
        px(cx + i, cy + 2);
        px(cx - 2, cy + i);
        px(cx + 2, cy + i);
        i += 1;
      }
    }
  }
  return 0;
}

// ================= MODULATION =================
// Ausschlag (Pixel, + = nach oben) an Spalte p.
// Nach Pascals Messung (Modulationstabelle): jede Art ist EINPOLIG, sie moduliert
// von 0 bis +Tiefe, die Arten EG-, SawUpB und SquUpB von 0 bis -Tiefe.
// Up/Dwn kommt vom Vorzeichen, nicht von der Wellenform.
function wave(p) {
  let g = gNow;
  let A = aNow;
  if (g <= 3) {
    // Huellkurven: springen beim Anschlag auf volle Staerke und klingen ab
    if (p >= lNow) { return 0; }
    let r = lNow - p;
    let v = (A * r * r) / (lNow * lNow);
    if (g >= 2) { return 0 - v; }
    return v;
  }
  let ph = ((p * c100 * 256) / (WIDTH * 100)) % 256;
  if (g <= 5) {
    // Dreieck 0 .. +A
    if (ph < 128) { return (A * ph) / 128; }
    return A - (A * (ph - 128)) / 128;
  }
  // fallender Saegezahn 1 -> 0
  let saw = 256 - ph;
  if (g == 6) { return 0 - (A * saw) / 256; }   // SawUpB: negativ -> steigt von -A auf 0
  if (g == 7) { return (A * saw) / 256; }       // SawDwnB: faellt von +A auf 0
  let sq = 0;
  if (ph < 128) { sq = 1; }
  if (g == 8) { return 0 - A * sq; }             // SquUpB: 0 / -A
  if (g == 9) { return A * sq; }                 // SquDwnB: +A / 0
  let k = (p * c100 * 2) / (WIDTH * 100);
  if (g == 10) { return (A * RND[k % 16]) / 256; }   // S&H 0 .. +A
  let f = ((p * c100 * 2) / WIDTH) % 100;
  let v0 = RND[k % 16];
  let v1 = RND[(k + 1) % 16];
  return (A * (v0 + ((v1 - v0) * f) / 100)) / 256;  // Random 0 .. +A
}

// Wellen im Bild (1 Takt) je Speed-Stufe bei BPM-Typen, nach Messung im GELUMPE-Repo:
// 1/2, 3/8, 1/3, 1/4, 3/16, 1/6, 1/8, 1/12, 1/16, 1/24, 1/32, 1/64 (untere 4 Stufen nicht gemessen)
const MCYC = [1,1,1,1,2,3,3,4,5,6,8,12,16,24,32,64];

function mStart() {
  gNow = modType / 6;
  dNow = modType % 6;
  aNow = (depth * AMAX) / KNOB_MAX;
  cNow = 1 + (speed * 7) / KNOB_MAX;
  let sb = speed / 2;
  if (sb > 127) { sb = 127; }
  mStep = sb / 8;
  c100 = cNow * 100;
  // v3.2: Noten-Ansicht. Das Bild zeigt die Laenge einer Note (Sample-Laenge), Tempo-LFOs
  // laufen dabei im echten Verhaeltnis zum Takt, mit 16tel-Raster.
  nlMs = sMs;
  if (nlMs <= 0) { nlMs = barMs / 2; }
  if (nlMs < barMs / 16) { nlMs = barMs / 16; }
  if (nlMs > barMs * 2) { nlMs = barMs * 2; }
  if (isBpm(gNow) == 1) {
    c100 = (MCYC[mStep] * 100 * nlMs) / barMs;
    if (c100 < 10) { c100 = 10; }
    if (c100 > 1600) { c100 = 1600; }   // mehr Wellen passen nicht sichtbar ins Bild
  }
  lNow = WIDTH - (speed * 110) / KNOB_MAX;
  return 0;
}

function mCalc(n0) {
  let n = n0;
  while (n < n0 + 16) {
    if (n < 62) {
      let y = YC - wave(n * 2);
      if (y < M_TOP) { y = M_TOP; }
      if (y > M_BOTTOM) { y = M_BOTTOM; }
      ys[n] = y;
    }
    n += 1;
  }
  return 0;
}

function groupName(g) {
  if (g == 0) { korg.display.text("EG+", LEFT, 0); }
  if (g == 1) { korg.display.text("EG+ BPM", LEFT, 0); }
  if (g == 2) { korg.display.text("EG-", LEFT, 0); }
  if (g == 3) { korg.display.text("EG- BPM", LEFT, 0); }
  if (g == 4) { korg.display.text("LFO Tri", LEFT, 0); }
  if (g == 5) { korg.display.text("Tri BPM", LEFT, 0); }
  if (g == 6) { korg.display.text("Saw Up", LEFT, 0); }
  if (g == 7) { korg.display.text("Saw Dn", LEFT, 0); }
  if (g == 8) { korg.display.text("Squ Up", LEFT, 0); }
  if (g == 9) { korg.display.text("Squ Dn", LEFT, 0); }
  if (g == 10) { korg.display.text("S&H BPM", LEFT, 0); }
  if (g == 11) { korg.display.text("Random", LEFT, 0); }
  return 0;
}

function destName(d) {
  if (d == 0) { korg.display.text("> Filter", 64, 0); }
  if (d == 1) { korg.display.text("> Pitch", 64, 0); }
  if (d == 2) { korg.display.text("> OSC", 64, 0); }
  if (d == 3) { korg.display.text("> Level", 64, 0); }
  if (d == 4) { korg.display.text("> Pan", 64, 0); }
  if (d == 5) { korg.display.text("> IFX", 64, 0); }
  return 0;
}

function isBpm(g) {
  if (g == 1) { return 1; }
  if (g == 3) { return 1; }
  if (g >= 5) {
    if (g <= 10) { return 1; }
  }
  return 0;
}

// Notenwert je Speed-Stufe: Zaehler 1 oder 3, Nenner als Zahl (spart Textplaetze)
const NDEN = [0, 0, 0, 0, 2, 8, 3, 4, 16, 6, 8, 12, 16, 24, 32, 64];
function noteName(st, x, y) {
  if (st < 4) { korg.display.text("?", x, y); return 0; }
  if (st == 5) { korg.display.text("3/", x, y); }
  else {
    if (st == 8) { korg.display.text("3/", x, y); }
    else { korg.display.text("1/", x, y); }
  }
  korg.display.number(NDEN[st], x + 12, y);
  return 0;
}

function mHead() {
  groupName(gNow);
  destName(dNow);
  showMs(nlMs, LEFT, 11);   // v3.2: Notenlaenge statt Typ-Nummer
  korg.display.text("S", 40, 11);
  if (isBpm(gNow) == 1) { noteName(mStep, 48, 11); }
  else { korg.display.number(speed / 2, 48, 11); }
  korg.display.text("D", 80, 11);
  korg.display.number(depth / 2, 88, 11);
  return 0;
}

// ================= v3: ECHTER TON =================
function isqrt(v) {
  // v3.3: Halbierung statt Hochzaehlen (hoechstens 8 Schritte statt bis zu 124)
  let lo = 0;
  let hi = 256;
  while (hi - lo > 1) {
    let m = (lo + hi) / 2;
    if (m * m <= v) { lo = m; } else { hi = m; }
  }
  return lo;
}

// Laenge des Samples im gewaehlten Part (ms, Originaltonhoehe), -1 wenn unbekannt
function sampleLen(p) {
  let slot = korg.parts[p].sample;
  if (slot < 0) { return -1; }
  if (slot > 997) { return -1; }     // mehr Plaetze kennt sampleInfo nicht, sonst wird das Plugin abgeschaltet
  let rate = korg.read.sampleInfo(slot, 7);
  let len = korg.read.sampleInfo(slot, 5);
  let st = korg.read.sampleInfo(slot, 4);
  if (rate < 1000) { return -1; }
  if (len <= 0) { return -1; }
  let frames = len / (2 * (st + 1));
  return (frames * 10) / (rate / 100);
}

// Wird der Ton gerade fuer ein Bild gebraucht?
function wantAudio() {
  if (view == 0) { return 1; }
  if (view == 1) { if (fOff == 0) { return 1; } }
  if (view == 2) { if (isBpm(gNow) == 1) { if (dNow == 3) { return 1; } } }
  return 0;
}

// Spalte (0..61) zur Zeit t nach dem Anschlag, -1 = ausserhalb
function traceCol(t) {
  let x = -1;
  if (view == 0) { x = isqrt((t * WIDTH * WIDTH) / eTmax); }
  if (view == 2) { x = (t * WIDTH) / nlMs; }
  if (x < 0) { return -1; }
  if (x >= WIDTH) { return -1; }
  return x / 2;
}

function traceY(lin) {
  // v3.5: lin kann ueber 1000 liegen (lauter als der Bezug) -> im Bild halten, nie in die Kopfzeile
  let l = lin;
  if (l > 1000) { l = 1000; }
  if (l < 0) { l = 0; }
  if (view == 2) { return M_BOTTOM - ((M_BOTTOM - M_TOP) * l) / 1000; }
  return E_BOTTOM - (E_H * l) / 1000;
}

function clearTrace() {
  let i = 0;
  while (i < 62) { tr[i] = -1; trDone[i] = 0; i += 1; }
  return 0;
}

// Senkrechte gestrichelte Linie am Sample-Ende (Spalte x), im Bereich top..63
function endLine(x, top, x0, w) {
  if (x < x0) { return 0; }
  if (x >= x0 + w) { return 0; }
  let y = top;
  while (y <= 63) { korg.display.pixel(x, y, 1); y += 2; }
  return 0;
}

// Spalte des Sample-Endes im aktuellen Bild, -1 = keins
function endX() {
  if (sMs <= 0) { return -1; }
  if (view == 0) {
    if (sMs >= eTmax) { return -1; }
    return LEFT + isqrt((sMs * WIDTH * WIDTH) / eTmax);
  }
  if (view == 2) {
    return -1;   // v3.2: das MOD-Bild ist selbst die Notenlaenge
  }
  return -1;
}

// ================= ABLAUF =================
// Alles in kleinen Etappen, je Frame nur ein Stueck (echtes Geraet: max. 5 ms):
//   1..4  Kurve rechnen (je 16 Punkte)
//   5..6  nur Filter: EG-Int-Kurve rechnen
//   7     Kopfzeile neu
//   8..11 Kurve zeichnen, je 32 Pixel breit (Streifen loeschen + neu malen)
//   12    nur Filter: Griff
// Es wird nie das ganze Display geloescht (ausser beim Wechsel der Ansicht).

// Aktuelle Werte des gewaehlten Parts holen (Geraeteeinheiten 0..127 -> intern 0..255)
function readPart() {
  let p = korg.read.part();
  if (p > 15) { p = 0; }
  if (p < 0) { p = 0; }
  attack = korg.parts[p].attack * 2;
  decay = korg.parts[p].decay * 2;
  level = korg.parts[p].level * 2;
  modeAR = korg.parts[p].ampEg;
  cutoff = korg.parts[p].cutoff * 2;
  res = korg.parts[p].resonance * 2;
  egint = korg.parts[p].egInt * 2 + 128;
  // Filtertyp: 0 aus, 1..6 LPF, 7..11 HPF, 12..16 BPF (alle Modelle)
  let ft = korg.parts[p].filterType;
  fOff = 0;
  ftype = 0;
  if (ft == 0) { fOff = 1; }
  if (ft >= 7) { ftype = 1; }
  if (ft >= 12) { ftype = 2; }
  modType = korg.parts[p].modType;
  if (modType > 71) { modType = 71; }
  speed = korg.parts[p].modSpeed * 2;
  depth = korg.parts[p].modDepth * 2;
  sMs = sampleLen(p);
  let tempo = korg.read.tempo();
  if (tempo < 100) { tempo = 100; }
  barMs = 2400000 / tempo;
  return 0;
}

function start() {
  readPart();
  dirty = 0;
  if (view == 0) { eStart(); }
  if (view == 1) { fStart(); }
  if (view == 2) { mStart(); }
  phase = 1;
  return 0;
}

function topOf(v) {
  if (v == 2) { return M_TOP; }
  return E_TOP;
}

// ein 32 Pixel breiter Streifen: loeschen, Raster, Kurve
function strip(r) {
  let top = topOf(view);
  // v3.3: 8 schmale Streifen (16 px) statt 4 breite, halbiert die Arbeit je Frame
  let x0 = LEFT + r * 16;
  let w = 16;
  if (x0 + w > 128) { w = 128 - x0; }
  if (r == 0) { korg.display.clearRect(0, top, x0 + w, 64 - top); }
  if (r > 0) { korg.display.clearRect(x0, top, w, 64 - top); }

  let n = r * 8;
  let nEnd = n + 8;
  if (nEnd > 62) { nEnd = 62; }

  // waagerechte Referenz: Filter 0 dB, Modulation Mitte
  if (view >= 1) {
    let ry = Y0;
    if (view == 2) { ry = YC; }
    let x = x0;
    while (x < x0 + w) {
      if (((x - LEFT) % 4) == 0) { korg.display.pixel(x, ry, 1); }
      x += 1;
    }
  }

  // senkrechte Raster
  let g = 0;
  while (g < 4) {
    let gx = -1;
    if (view == 1) {
      if (g == 0) { gx = LEFT + 29; }
      if (g == 1) { gx = LEFT + 70; }
      if (g == 2) { gx = LEFT + 111; }
    }
    if (gx >= x0) {
      if (gx < x0 + w) {
        let gy = top;
        while (gy <= 63) { korg.display.pixel(gx, gy, 1); gy += 3; }
      }
    }
    g += 1;
  }

  // v3.2: MOD bei Tempo-Typen: 16tel-Raster ueber die Notenlaenge, Viertel dichter
  if (view == 2) {
    if (isBpm(gNow) == 1) {
      let st16 = barMs / 16;
      let sp = (st16 * WIDTH) / nlMs;   // Abstand zweier 16tel in Pixeln
      let k = 1;
      while (k <= 64) {
        if ((k * st16) >= nlMs) { k = 999; }
        if (k <= 64) {
          let gx2 = LEFT + (k * st16 * WIDTH) / nlMs;
          let d = 0;
          if ((k % 4) == 0) { d = 3; }
          if (d == 0) { if (sp >= 4) { d = 6; } }
          if (d > 0) {
            if (gx2 >= x0) {
              if (gx2 < x0 + w) {
                let gy2 = top;
                while (gy2 <= 63) { korg.display.pixel(gx2, gy2, 1); gy2 += d; }
              }
            }
          }
        }
        k += 1;
      }
    }
  }

  // v3: Filter: Spektrum des Parts als lockere Punkte
  if (view == 1) {
    if (specOk == 1) {
      let k = r * 8;
      while (k < r * 8 + 8) {
        if (k < 62) {
          let yt = F_BOTTOM - (spec[k] * (F_BOTTOM - F_TOP)) / 96;
          // v3.1: nur die Oberkante als Punkt (spart Rechenzeit), im Bass zusaetzlich ein Punkt darunter
          if (yt < F_BOTTOM) { korg.display.pixel(LEFT + k * 2 + 1, yt, 1); }
          if (yt + 6 < F_BOTTOM) { korg.display.pixel(LEFT + k * 2 + 1, yt + 6, 1); }
        }
        k += 1;
      }
    }
  }

  // v3.3: Messpunkte dieses Streifens gleich mitzeichnen, damit sie beim Drehen nicht verschwinden
  let kk = r * 8;
  while (kk < r * 8 + 8) {
    if (kk < 62) {
      trDone[kk] = 0;
      if (view != 1) {
        if (tr[kk] >= 0) { dot(LEFT + kk * 2 + 1, tr[kk]); trDone[kk] = 1; }
      }
    }
    kk += 1;
  }

  // v3: Sample-Ende gestrichelt
  endLine(endX(), top, x0, w);

  // Filter: EG-Int gepunktet
  if (view == 1) {
    if (egOn == 1) {
      let k = r * 4;
      while (k < r * 4 + 4) {
        if (k < 31) { px(LEFT + k * 4, fes[k]); }
        k += 1;
      }
    }
  }

  // Kurve
  let prev = 0;
  if (n == 0) {
    prev = ys[0];
    if (view == 0) { prev = E_BOTTOM; }
  } else {
    prev = ys[n - 1];
  }
  while (n < nEnd) {
    let x = LEFT + n * 2;
    vline(x, prev, ys[n]);
    px(x + 1, ys[n]);
    prev = ys[n];
    n += 1;
  }
  return 0;
}

// v3.5: Laufpunkt im MOD-Bild. Ein 5x5-Punkt plus Dreieck darueber auf der Kurve, der mit jeder Note des Parts
// von links nach rechts laeuft. Beim Weiterruecken wird die Kurve darunter neu gezeichnet.
function headErase() {
  if (pdN < 0) { return 0; }
  let x = LEFT + pdN * 2;
  // Dreieck ueber dem Bild
  korg.display.clearRect(x - 2, 19, 5, 3);
  // 5x5-Punkt auf der Kurve, darunter die Kurve neu
  let a = pdY - 2;
  if (a < M_TOP) { a = M_TOP; }
  let h = 5;
  if (a + h > 64) { h = 64 - a; }
  let x0 = x - 2;
  if (x0 < 0) { x0 = 0; }
  korg.display.clearRect(x0, a, 5, h);
  let k = pdN - 1;
  if (k < 0) { k = 0; }
  while (k <= pdN + 1) {
    if (k < 62) {
      let xk = LEFT + k * 2;
      let pv = ys[0];
      if (k > 0) { pv = ys[k - 1]; }
      vline(xk, pv, ys[k]);
      px(xk + 1, ys[k]);
    }
    k += 1;
  }
  if (YC >= a) {
    if (YC < a + h) {
      let xx = x - 2;
      while (xx <= x + 2) {
        if (((xx - LEFT) % 4) == 0) { px(xx, YC); }
        xx += 1;
      }
    }
  }
  pdN = -1;
  return 0;
}

function headDraw() {
  if (view != 2) { return 0; }
  if (mRun == 0) { headErase(); return 0; }
  let el = korg.millis() - mT0;
  if (el >= nlMs) { headErase(); mRun = 0; return 0; }
  let n = (el * 62) / nlMs;
  if (n > 61) { n = 61; }
  if (n == pdN) { return 0; }
  headErase();
  let x = LEFT + n * 2;
  let y = ys[n];
  let a = y - 2;
  if (a < M_TOP) { a = M_TOP; }
  let h = 5;
  if (a + h > 64) { h = 64 - a; }
  let x0 = x - 2;
  if (x0 < 0) { x0 = 0; }
  korg.display.rect(x0, a, 5, h);
  // Dreieck ueber dem Bild, zeigt nach unten auf die Stelle
  korg.display.rect(x - 2, 19, 5, 1);
  korg.display.rect(x - 1, 20, 3, 1);
  korg.display.rect(x, 21, 1, 1);
  pdN = n;
  pdY = y;
  return 0;
}

// Eine Etappe pro Frame. Gibt 1 zurueck, wenn das Bild fertig ist.
function step() {
  let ph = phase;
  if (ph <= 4) {
    let n0 = (ph - 1) * 16;
    if (view == 0) { eCalc(n0); }
    if (view == 1) { fCalcMain(n0); }
    if (view == 2) { mCalc(n0); }
    phase = ph + 1;
    if (view != 1) { phase = 7; if (ph < 4) { phase = ph + 1; } }
    return 0;
  }
  if (ph == 5) { fCalcEg(0); phase = 6; return 0; }
  if (ph == 6) { fCalcEg(16); phase = 7; return 0; }
  if (ph == 7) {
    if (drawnView != view) {
      korg.display.clear();
      drawnView = view;
    } else {
      korg.display.clearRect(0, 0, 128, topOf(view));
    }
    if (view == 0) { eHead(); }
    if (view == 1) { fHead(); }
    if (view == 2) { mHead(); }
    phase = 8;
    return 0;
  }
  if (ph <= 15) {
    strip(ph - 8);
    phase = ph + 1;
    if (ph == 15) {
      if (view != 1) { return 1; }
    }
    return 0;
  }
  fMark();
  return 1;
}

function popup(v) {
  if (showing == 0) {
    // take() kann scheitern, solange das Wertefenster der Firmware offen ist.
    // Dann versucht es der Frame-Handler jeden Frame neu (statt aufzugeben).
    owned = korg.display.take();   // klappt nicht immer sofort (z. B. Wertefenster der Firmware offen)
    justTook = owned;
    showing = 1;
    drawnView = -1;
  }
  until = korg.millis() + SHOW_MS;
  if (v != view) {
    view = v;
    phase = -1;           // anderes Bild: sofort neu anfangen
    dirty = 0;
  }
  dirty = 1;               // gerechnet wird ab dem naechsten Frame (dann ist der neue Wert im Part)
  return 0;
}

// ---------- Ereignisse ----------
korg.onEvent("ready", () => {
  clearTrace();   // v3.5: Messpunkte leer starten (sonst stehen Punkte in der Kopfzeile)
  onAmp = korg.store.get(0, 1);
  onFlt = korg.store.get(1, 1);
  onMod = korg.store.get(2, 1);
  menuAmp = korg.menu.add("AMP ON", 0, 1, onAmp);
  menuFlt = korg.menu.add("FILTER ON", 0, 1, onFlt);
  menuMod = korg.menu.add("MOD ON", 0, 1, onMod);
});

korg.onEvent("menu", (id, value) => {
  if (id == menuAmp) { onAmp = value; korg.store.set(0, value); }
  if (id == menuFlt) { onFlt = value; korg.store.set(1, value); }
  if (id == menuMod) { onMod = value; korg.store.set(2, value); }
  korg.store.save();
});

korg.onEvent("knob", (index, value) => {
  lastKnob = index;
  let v = -1;
  if (index == ATTACK_KNOB) { v = 0; }
  if (index == DECAY_KNOB) { v = 0; }
  if (index == LEVEL_KNOB) { v = 0; }
  if (index == RES_KNOB) { v = 1; }
  if (index == EGINT_KNOB) { v = 1; }
  if (index == DEPTH_KNOB) { v = 2; }
  if (index == SPEED_KNOB) { v = 2; }
  if (v == 0) { if (onAmp == 0) { v = -1; } }
  if (v == 1) { if (onFlt == 0) { v = -1; } }
  if (v == 2) { if (onMod == 0) { v = -1; } }
  if (DEBUG == 1) { if (v < 0) { v = view; } }
  if (v >= 0) { popup(v); }
});

korg.onEvent("encoder", (index, delta) => {
  lastEnc = index;
  lastDelta = delta;
  let v = -1;
  if (index == CUTOFF_ENC) { v = 1; if (onFlt == 0) { v = -1; } }
  if (index == MOD_ENC) { v = 2; if (onMod == 0) { v = -1; } }
  if (DEBUG == 1) { if (v < 0) { v = view; } }
  if (v >= 0) { popup(v); }
});

// Solange das Plugin das Display haelt, gehoeren laut Doku ALLE Tasten dem Plugin
// (die Firmware sieht sie nicht; nur PLAY, STOP, REC und EXIT kommen immer durch).
// Darum: Popup sofort freigeben und die Taste an die Firmware weiterreichen,
// damit nichts "klemmt". Gehaltene Tasten (SHIFT, KEYBOARD ...) bleiben gehalten,
// bis du sie loslaesst.
let fwd = new Array(34);

function passThrough(key) {
  if (key == korg.key.PLAY) { return 0; }
  if (key == korg.key.STOP) { return 0; }
  if (key == korg.key.REC) { return 0; }
  if (key == korg.key.EXIT) { return 0; }
  return 1;
}

korg.onEvent("buttonPress", (key) => {
  lastKey = key;
  if (showing == 1) {
    let had = owned;
    if (justTook == 1) { had = 0; }
    if (owned == 1) { korg.display.release(); }
    owned = 0;
    showing = 0;
    phase = -1;
    dirty = 0;
    drawnView = -1;
    if (key >= 0) {
      if (key < 34) {
        if (had == 1) {
          // nur wenn wir das Display hatten, hat die Firmware die Taste nicht bekommen
          if (passThrough(key) == 1) {
            korg.keyDown(key);
            fwd[key] = 1;
          }
        }
      }
    }
  }
});

korg.onEvent("buttonRelease", (key) => {
  if (key >= 0) {
    if (key < 34) {
      if (fwd[key] == 1) {
        korg.keyUp(key);
        fwd[key] = 0;
      }
    }
  }
});

// v3: je Frame Spektrum holen, Lautstaerke der laufenden Note mitschreiben, neue Punkte zeichnen
function listen() {
  if (wantAudio() == 0) {
    if (capSrc != 0) { korg.audio.capture(0); capSrc = 0; }
    specOk = 0;
    return 0;
  }
  let p = korg.read.part();
  if (p > 15) { p = 0; }
  if (p < 0) { p = 0; }
  if (capSrc != p + 1) {
    capSrc = p + 1;
    korg.audio.capture(capSrc);
    clearTrace();
    tracing = 0;
  }
  // v3.1: Rechenzeit sparen. Im Filterbild das Spektrum nur jeden 6. Frame und nur, wenn gerade
  // nichts gezeichnet wird; sonst nie im selben Frame wie Rechnen/Zeichnen.
  if (view == 1) {
    if (phase >= 0) { return 0; }
    if ((fcount % 6) != 0) { korg.audio.capture(capSrc); return 0; }
  }
  // (AMP/MOD messen jeden Frame weiter, sonst fehlt genau der Anschlag)
  specOk = 0;
  // v3.3: fuer die Punkte reichen 8 Baender (je das lauteste von 16), das spart viel Rechenzeit
  let nb = 8;
  if (view == 1) { nb = 62; }
  if (korg.audio.spectrum(spec, nb, 0) != 0) { return 0; }
  if (view == 1) { specOk = 1; }
  if (tracing == 1) {
    let m = 0;
    let i = 0;
    while (i < nb) { if (spec[i] > m) { m = spec[i]; } i += 1; }
    if (m > 96) { m = 96; }
    // v3.2: relativ zur lautesten Stelle dieser Note, linear wie die Kurve (lautester Moment = ganz oben)
    if (m > dbMax) { dbMax = m; }
    let idx = 96 - (dbMax - m);
    if (idx < 0) { idx = 0; }
    let n = traceCol(korg.millis() - t0);
    if (n < 0) { tracing = 0; }
    if (n >= 0) { if (tr[n] < 0) { tr[n] = traceY(DB2LIN[idx]); } }
  }
  if (phase < 0) {
    if (view == 1) {
      phase = 8;                    // Filter: Streifen laufend neu, damit das Spektrum lebt
    } else {
      let j = 0;
      while (j < 62) {
        if (tr[j] >= 0) {
          if (trDone[j] == 0) { dot(LEFT + j * 2 + 1, tr[j]); trDone[j] = 1; }
        }
        j += 1;
      }
    }
  }
  return 0;
}

// v3: neue Note des gewaehlten Parts -> neue Messung
korg.onEvent("step", (st) => {
  if (showing == 0) { return; }
  // v3.5: Notenanfang fuer den Laufpunkt im MOD-Bild
  if (view == 2) {
    let mp = korg.read.part();
    if (mp >= 0) {
      if (mp <= 15) {
        let ms = korg.read.step(mp);
        if (ms >= 0) {
          if (korg.seq.getOn(mp, ms) == 1) {
            if (korg.seq.getVelocity(mp, ms) > 1) { mT0 = korg.millis(); mRun = 1; }
          }
        }
      }
    }
  }
  if (wantAudio() == 0) { return; }
  if (view == 1) { return; }
  let p = korg.read.part();
  if (p > 15) { return; }
  if (p < 0) { return; }
  let s = korg.read.step(p);
  if (s < 0) { return; }
  if (korg.seq.getOn(p, s) == 1) {
    if (korg.seq.getVelocity(p, s) > 1) {
      // v3.2: alte Punkte einzeln loeschen statt das ganze Bild neu zu zeichnen (sonst fehlt der Anschlag)
      let j = 0;
      while (j < 62) {
        if (trDone[j] == 1) {
          undot(LEFT + j * 2 + 1, tr[j]);
          if (phase < 0) { px(LEFT + j * 2 + 1, ys[j]); }   // Kurvenpunkt an dieser Stelle zurück
        }
        j += 1;
      }
      t0 = korg.millis();
      tracing = 1;
      dbMax = 0;
      clearTrace();
    }
  }
});

korg.onEvent("frame", () => {
  justTook = 0;
  fcount += 1;
  stepRan = 0;
  if (showing == 1) {
    if (owned == 0) {
      // Display noch nicht bekommen: jeden Frame neu versuchen, dann ganz neu zeichnen
      owned = korg.display.take();
      if (owned == 1) { phase = -1; drawnView = -1; dirty = 1; }
    }
    if (phase < 0) {
      if (dirty == 1) { start(); }
    }
    if (phase >= 0) { pdN = -1; }   // Bild wird neu gezeichnet, alter Laufpunkt ist weg
    if (phase >= 1) {
      stepRan = 1;
      if (step() == 1) {
        debugLine();
        phase = -1;
        if (dirty == 1) { start(); }
      }
    }
    // v3: echten Ton abhoeren und mitschreiben
    if (owned == 1) { listen(); }
    if (owned == 1) { if (phase < 0) { headDraw(); } }
    if (korg.millis() > until) {
      if (capSrc != 0) { korg.audio.capture(0); capSrc = 0; }
      tracing = 0;
      specOk = 0;
      if (owned == 1) { korg.display.release(); }
      owned = 0;
      showing = 0;
      phase = -1;
      dirty = 0;
      drawnView = -1;
    }
  }
});

korg.onEvent("close", () => {
  showing = 0;
  owned = 0;
  phase = -1;
  drawnView = -1;
});
