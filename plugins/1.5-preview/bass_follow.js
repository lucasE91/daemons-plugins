// BASS FOLLOW v2.8 by lucasE91
//
// Makes basslines play nicely with the CUT / CUT BY groups of BLECHTRIBE 1.5.
//
// Setup: set the kick to CUT 1 and the bass to CUT BY 1 in the Part menu. The plugin reads these values, there is nothing else to set.
//
// KICK FIRST: a bass note on the same step as a kick is silenced.
//
// FOLLOW: the bass plays 2 steps after each kick. Bass notes between kick rolls and triplets are hidden, missing ones are added.
//
// LINK MUTE: in PART MUTE, the kick pad switches the kick only, at once. Hold TAP while you tap the kick to take its bass along: muting takes the bass after its next note, so the last bass note rings out, and unmuting brings it back. In PART MUTE the TAP key does nothing else.
//
// Menu BLECH (1 = on, 0 = off):
//
// BASS FOLLOW ON: the whole plugin. Off restores all bass notes. WRITE saves your own notes: the plugin puts them back first and pauses for a moment.
//
// KICK MUTES BASS: 1 = TAP + kick as above. 0 = off, TAP is normal tap tempo.
//
// Needs BLECHTRIBE 1.5.

// ---- Entwicklernotizen (Deutsch) ----
// BASS FOLLOW (PATTERN) – Variante, die das Bass-Pattern verändert, für BLECHTRIBE 1.5
// Gegenstück: bass_follow_mute.js (Pattern bleibt unberührt, arbeitet mit Mute).
// Läuft im Hintergrund. Liest CUT und CUT BY jedes Parts direkt aus dem Pattern
// (Part-Menü der Firmware), keine eigenen Einstellungen, kein Fenster.
//
// Die Firmware schneidet den Bass, sobald die Kick anschlägt. Was sie nicht kann,
// macht das Plugin am Sequencer, ohne Geisternoten:
//   KICK ZUERST  Bassnote auf demselben Step wie eine Kick wird stumm (Velocity 1),
//                solange die Kick dort liegt.
//   FOLLOW       Der Bass liegt 2 Steps nach jeder Kick (nicht, wenn dort oder davor
//                schon eine Kick liegt). Eigene Bassnoten an anderen Stellen werden so
//                lange ausgeblendet, z. B. zwischen Triolen und Rolls. Fehlt dort eine Bassnote,
//                setzt das Plugin selbst eine (Ton und Velocity der letzten Bassnote). Immer an.
//   LINK MUTE    Kick muten nimmt ihre Bässe mit, nach deren nächstem Ton, so brummt
//                der letzte Bass lang nach. Kick wieder an holt die Bässe zurück.
//                Kick-Pad allein schaltet nur die Kick. TAP gehalten + Kick = Bass geht mit (TAP ist im PART MUTE versteckt).
//                (SHIFT + Pad ging nicht: das öffnet in der Firmware die Motion Sequence.)
// Plugin aus (Menü "BASS FOLLOW ON" auf 0): alle Bassnoten kommen zurück.
// Kompiliert mit Plugin-API 25, braucht aber BLECHTRIBE 1.5 (erst dort gibt es CUT/CUT BY).
// v2.7: WRITE wird abgefangen, das Plugin stellt erst alle eigenen Noten zurück und gibt WRITE dann weiter.
//       Ausgeblendete Noten sind im Pattern markiert und wandern beim Patternwechsel nicht mehr mit.

const PARTS = 16;
const NPAT = 250;
const GROUPS = 17;            // 0 = keine, 1..16
const PER_FRAME = 1;          // Parts je Frame beim Lesen der Kicks
const MARK = 125;             // Gate-Wert, der einen ausgeblendeten Step markiert (nie zu hören, der Step ist aus)
const CLEAN_MAX = 5;          // so viele Steps räumt das Plugin je Frame auf
const PAUSE = 250;            // so viele Frames ruht es höchstens nach WRITE (10 s)
const CHUNK = 8;             // Steps je Frame beim Abgleichen (Zeitbudget am Gerät)
const CUT_AT = 46;            // Byte im Part-Block: CUT
const BY_AT = 47;             // Byte im Part-Block: CUT BY

const cutG = new Array(16);       // Gruppe, die der Part schneidet
const byG = new Array(16);        // Gruppe, von der der Part geschnitten wird
const partMask = new Array(32);   // echte Noten je Part als Bits (2 x 32 Steps)
const groupMask = new Array(34);  // je Gruppe 0..16: an welchen Steps sie schneidet (Bits)
const origNote = new Array(1024); // Tonhöhe versteckter eigener Noten (FOLLOW)
const hidden = new Array(1024);   // 1 = eigene Note gerade ausgeblendet (FOLLOW), Daten in orig*
const followMask = new Array(34); // je Gruppe: wo der Bass bei FOLLOW hingehört (Bits)
const prev = new Array(1024);     // was auf einem leeren Step stand, bevor das Plugin ihn benutzt hat
const st = new Array(1024);       // was das Plugin auf dem Step gemacht hat, siehe checkStep
const used = new Array(16);       // 1 = in diesem Part hat das Plugin etwas verändert
const origVel = new Array(1024);  // Velocity eigener Noten, die für eine Kick stumm sind
const origGate = new Array(1024); // ihr Gate, falls es 1 war (sonst 0)
const rb = new Array(2);          // Lesepuffer CUT, CUT BY

let onCut = 1;
const prio = 1;               // Kick hat Vorrang vor Bassnoten auf demselben Step
const follow = 1;            // FOLLOW immer an (füllt Lücken, blendet falsch liegende Bassnoten aus)
let link = 1;                 // LINK MUTE an/aus (Menü KICK MUTES BASS)
let menuLink = -1;
const linkPending = new Array(16);
const linkMuted = new Array(16);
// v2.4: Pad-LEDs im PART MUTE. Schaltet das Plugin einen Part, zeigt die Firmware das nicht immer am Pad.
// Das Plugin lernt, wie hell die Firmware ein spielendes und ein stummes Pad zeigt, und setzt es selbst.
const ledFix = new Array(16);  // 0 nichts, 1 = gleich als "spielt" zeigen, 2 = als "stumm"
const ledAgain = new Array(16); // v2.5: dasselbe nach ein paar Frames nochmal (die Firmware schreibt manchmal hinterher)
const ledAgainT = new Array(16);
let ledOn = -1;
let ledOff = -1;
let learnPart = -1;
let learnState = 0;
let learnWait = 0;
let tapDown = 0;              // v2.6: TAP gerade gehalten (im PART MUTE vor der Firmware versteckt)
const ownBass = new Array(16);  // v2.3: 1/2 = das Plugin hat diesen Bass gerade selbst an/aus geschaltet
let menuOn = -1;
let started = 0;
let pat = 0;
let steps = 16;
let phase = -1;               // -1 Rollen lesen, 0..15 Noten lesen, 16 Gruppen, 17..32 abgleichen
let full = 1;                 // 1 = alle Parts durchgehen
let syncS = 0;

// Rollen aus dem Pattern (RAM) lesen. Gibt 1 zurück, wenn sich etwas geändert hat.
function loadRoles() {
  let changed = 0;
  let p = 0;
  while (p < PARTS) {
    rb[0] = 0; rb[1] = 0;
    korg.read.patternBytes(rb, -1, 2048 + 816 * p + CUT_AT);
    let c = rb[0];
    let b = rb[1];
    if (c < 0) { c = 0; }
    if (c >= GROUPS) { c = 0; }
    if (b < 0) { b = 0; }
    if (b >= GROUPS) { b = 0; }
    if (c != cutG[p]) { changed = 1; }
    if (b != byG[p]) { changed = 1; }
    cutG[p] = c;
    byG[p] = b;
    p += 1;
  }
  let bars = korg.read.patternValue(-1, -1, 2);
  if (bars < 1) { bars = 1; }
  if (bars > 4) { bars = 4; }
  if (bars * 16 != steps) { changed = 1; }
  steps = bars * 16;
  return changed;
}

// Echte Noten eines schneidenden Parts als Bits merken
function readPart(p) {
  let m0 = 0;
  let m1 = 0;
  if (cutG[p] > 0) {
    let s = 0;
    while (s < steps) {
      if (korg.seq.getOn(p, s) == 1) {
        if (korg.seq.getVelocity(p, s) != 1) {   // Geister und stumme Noten schneiden nicht
          if (s < 32) { m0 = m0 | (1 << s); } else { m1 = m1 | (1 << (s - 32)); }
        }
      }
      s += 1;
    }
  }
  partMask[p * 2] = m0;
  partMask[p * 2 + 1] = m1;
  return 0;
}

// Für jede Gruppe: an welchen Steps schneidet sie (nur nicht gemutete Parts)
function buildGroups() {
  let g = 0;
  while (g < 2 * GROUPS) { groupMask[g] = 0; g += 1; }
  let p = 0;
  while (p < PARTS) {
    let c = cutG[p];
    if (c > 0) {
      if (korg.parts[p].muted == 0) {
        groupMask[c * 2] = groupMask[c * 2] | partMask[p * 2];
        groupMask[c * 2 + 1] = groupMask[c * 2 + 1] | partMask[p * 2 + 1];
      }
    }
    p += 1;
  }
  // FOLLOW: Bass 2 Steps nach jeder Kick, wenn auf den beiden Steps danach keine Kick liegt.
  // Mit Bit-Rechnung statt Schleife über alle Steps (Zeitbudget am Gerät):
  //   F = K um 2 gedreht UND NICHT K um 1 gedreht UND NICHT K
  g = 1;
  while (g < GROUPS) {
    followMask[g * 2] = 0;
    followMask[g * 2 + 1] = 0;
    if (follow == 1) {
      let k0 = groupMask[g * 2];
      let k1 = groupMask[g * 2 + 1];
      if ((k0 | k1) != 0) {
        rLo = k0; rHi = k1;
        rot1();
        let a0 = rLo; let a1 = rHi;          // K um 1
        rot1();                              // K um 2
        followMask[g * 2] = rLo & ~a0 & ~k0;
        followMask[g * 2 + 1] = rHi & ~a1 & ~k1;
      }
    }
    g += 1;
  }
  return 0;
}

// Maske (rLo = Steps 0..31, rHi = 32..63) um einen Step weiterdrehen, mit Umlauf bei der Patternlänge
let rLo = 0;
let rHi = 0;
function rot1() {
  if (steps <= 32) {
    let m = -1;
    if (steps < 32) { m = (1 << steps) - 1; }
    rLo = ((rLo << 1) | ((rLo >> (steps - 1)) & 1)) & m;
    rHi = 0;
    return 0;
  }
  let lh = steps - 32;
  let mh = -1;
  if (lh < 32) { mh = (1 << lh) - 1; }
  let cLo = (rLo >> 31) & 1;
  let cHi = (rHi >> (lh - 1)) & 1;
  rLo = (rLo << 1) | cHi;
  rHi = ((rHi << 1) | cLo) & mh;
  return 0;
}

// Letzte echte Note des Parts im Pattern (von hinten); 48 wenn keine
function lastNote(p) {
  let t = steps - 1;
  while (t >= 0) {
    if (korg.seq.getOn(p, t) == 1) {
      if (korg.seq.getVelocity(p, t) != 1) {
        let nt = korg.seq.getNote(p, t, 0);
        if (nt >= 0) { return nt; }
      }
    }
    t -= 1;
  }
  return 48;
}

// Geschnittenen Part abgleichen, Steps s0..s1-1 (in Stücken, damit ein Frame im Zeitbudget bleibt).
// Was auf einem Step liegen kann:
//   Geisternote      Velocity 1, Gate 1          (vom Plugin, schneidet den Bass an der Kick)
//   stumme Note      Velocity 1, anderes Gate     (eigene Note auf einem Kick-Step, KICK FIRST)
//   Folge-Note       Gate 95 oder 126             (vom Plugin, FOLLOW: Bass 2 Steps nach der Kick)
//   versteckte Note  Step aus, hidden = 1         (eigene Note, die bei FOLLOW gerade nicht passt)
//   eigene Note      alles andere
let syncNote = -1;             // Tonhöhe, Velocity und Gate der letzten eigenen Note
let syncVel = 100;
let syncGate = 96;
function isFollowGate(gt) {
  if (gt == 95) { return 1; }
  if (gt == 126) { return 1; }
  return 0;
}

// v2.8: Ganze Steps schreiben, damit alle vier Töne eines Akkords erhalten bleiben (korg.seq.setStep kennt nur einen Ton)
const rec = [0,0,0,1,0,0,0,0,0,0,0,0];
function setRec(p, s, on, gate, vel) {
  rec[0] = on; rec[1] = gate; rec[2] = vel;
  rec[3] = 1;
  if (s > 0) { if (korg.seq.getOn(p, s - 1) == 1) { if (korg.seq.getGate(p, s - 1) > 96) { rec[3] = 0; } } }   // hinter TIE kein neuer Anschlag
  rec[4] = korg.seq.getNote(p, s, 0) + 1;
  rec[5] = korg.seq.getNote(p, s, 1) + 1;
  rec[6] = korg.seq.getNote(p, s, 2) + 1;
  rec[7] = korg.seq.getNote(p, s, 3) + 1;
  korg.seq.writeSteps(rec, p, s);
  return 0;
}
// Leeren Step merken, bevor das Plugin dort etwas einsetzt, und später genau so zurückgeben
function keepEmpty(p, s, i) {
  prev[i] = (korg.seq.getNote(p, s, 0) + 1) | (korg.seq.getGate(p, s) << 8) | (korg.seq.getVelocity(p, s) << 16);
  return 0;
}
function dropOwn(p, s, i) {
  let v = prev[i];
  rec[0] = 0; rec[1] = 96; rec[2] = 100; rec[3] = 1;
  rec[4] = korg.seq.getNote(p, s, 0) + 1; rec[5] = 0; rec[6] = 0; rec[7] = 0;
  if (v > 0) {
    rec[4] = v & 255;
    rec[1] = (v >> 8) & 255;
    if (((v >> 16) & 255) > 1) { rec[2] = (v >> 16) & 255; }
  }
  korg.seq.writeSteps(rec, p, s);
  prev[i] = 0;
  st[i] = 0;
  return 0;
}

function restoreOwn(p, s, i) {
  let v = origVel[i];
  if (v < 2) { v = 100; }
  let g = origGate[i];
  if (hidden[i] == 0) { if (g == 0) { g = korg.seq.getGate(p, s); } }
  setRec(p, s, 1, g, v);
  origVel[i] = 0;
  origGate[i] = 0;
  hidden[i] = 0;
  st[i] = 0;
  return 0;
}


// ---------- v2.7: Buchführung, damit nichts vom Plugin im falschen oder gespeicherten Pattern landet ----------
// hidden[i] = 1  eigene Note ist ausgeblendet. Zusätzlich trägt der (ausgeschaltete) Step im Pattern das Gate MARK.
//                Fehlt die Marke, wurde inzwischen ein anderes Pattern geladen: die gemerkte Note gehört nicht hierher.
// st[i]          2 = eigene Note stumm (Velocity 1), 3 = Folge-Note vom Plugin, 4 = Geisternote vom Plugin
function checkStep(p, s, i) {
  if (hidden[i] == 0) { if (st[i] == 0) { return 0; } }
  let on = korg.seq.getOn(p, s);
  let gt = korg.seq.getGate(p, s);
  let vel = korg.seq.getVelocity(p, s);
  let k = st[i];
  if (k > 0) {
    let ok = 0;
    if (on == 1) {
      if (k == 4) { if (vel == 1) { if (gt == 1) { ok = 1; } } }
      if (k == 3) { if (isFollowGate(gt) == 1) { if (korg.seq.getNote(p, s, 0) == origNote[i]) { ok = 1; } } }
      if (k == 2) { if (vel == 1) { if (gt != 1) { if (korg.seq.getNote(p, s, 0) == origNote[i]) { ok = 1; } } } }
    }
    if (ok == 0) { st[i] = 0; if (k == 4) { hidden[i] = 0; } }
    return 0;
  }
  if (gt != MARK) { hidden[i] = 0; return 0; }
  if (on == 1) { korg.seq.setGate(p, s, origGate[i]); hidden[i] = 0; }   // von Hand wieder eingeschaltet
  return 0;
}

// Eigene Note ausblenden: Step aus und markieren
function hideOwn(p, s, i, nt) {
  origNote[i] = nt;
  hidden[i] = 1;
  used[p] = 1;
  st[i] = 0;
  setRec(p, s, 0, MARK, origVel[i]);
  return 0;
}

// Alles vom Plugin auf diesem Step zurücknehmen
function cleanStep(p, s, i) {
  checkStep(p, s, i);
  let k = st[i];
  if (k >= 3) { if (hidden[i] == 1) { st[i] = 0; } else { dropOwn(p, s, i); } }
  if (k == 2) { restoreOwn(p, s, i); }
  if (hidden[i] == 1) { restoreOwn(p, s, i); }
  return 0;
}

// Aufräumen vor dem Speichern: je Frame höchstens CLEAN_MAX veränderte Steps
let saving = 0;                // 0 normal, 1 räumt auf, 2 sauber und Pause
let cleanAt = 0;
let pauseT = 0;
let writeHeld = 0;
function holdWrite(on) {
  if (on != writeHeld) { korg.keyHold(korg.key.WRITE, on); writeHeld = on; }
  return 0;
}
// v2.8: Zeigt die Korg gerade ihren Hauptbildschirm? (1 ja, 0 Fenster oder Menü offen)
function onMain() {
  if (korg.screen == 1) { return 1; }
  return 0;
}
let mainAt = -1;               // Hauptbildschirm beim Druck auf WRITE?
let cleanT = 0;                // Frames seit dem Druck
function cleanTick() {
  if (mainAt < 0) { mainAt = onMain(); }
  cleanT += 1;
  let n = 0;
  let scan = 0;
  while (cleanAt < 1024) {
    if ((cleanAt & 63) == 0) {
      while (cleanAt < 1024 && used[cleanAt >> 6] == 0) { cleanAt += 64; }   // Parts ohne Änderungen überspringen
      if (cleanAt >= 1024) { break; }
    }
    if (n >= CLEAN_MAX) { return 0; }
    if (scan >= 48) { return 0; }
    if ((hidden[cleanAt] | st[cleanAt]) != 0) { cleanStep(cleanAt >> 6, cleanAt & 63, cleanAt); n += 1; }
    cleanAt += 1;
    scan += 1;
  }
  if (cleanT < 5) { return 0; }
  saving = 2;
  pauseT = PAUSE;
  holdWrite(0);                // der nächste Druck (Bestätigen) geht direkt an die Firmware
  // Hatte ein anderes Plugin (Envelopes, Spectrum) das Display, hat es WRITE schon weitergegeben:
  // Das Fenster ist dann offen, ein zweites WRITE würde ungefragt speichern.
  if (mainAt == 1) { if (onMain() == 0) { return 0; } }
  korg.pressKey(korg.key.WRITE);
  return 0;
}
function savingFrame() {
  if (saving == 1) { cleanTick(); return 0; }
  pauseT -= 1;
  if (pauseT <= 0) { saving = 0; phase = -1; full = 1; syncS = 0; }
  return 0;
}
function savingKey(key) {
  if (key == korg.key.WRITE) {
    if (saving == 0) { if (writeHeld == 1) { saving = 1; cleanAt = 0; cleanT = 0; mainAt = -1; } }
    else { if (saving == 2) { pauseT = 50; } }        // bestätigt: 2 s später weiter
  }
  if (key == korg.key.EXIT) { if (saving == 2) { pauseT = 8; } }
  return 0;
}
// WRITE nur abfangen, solange das Plugin in diesem Pattern etwas zu tun hat
function updateHold() {
  let need = 0;
  if (onCut == 1) {
    let p = 0;
    while (p < PARTS) { if (byG[p] > 0) { need = 1; } p += 1; }
  }
  holdWrite(need);
  return 0;
}

// v2.7: Liegt im Pattern, das JETZT geladen ist, wirklich eine Kick dieser Gruppe auf dem Step?
// Nach einem Wechsel im laufenden Betrieb stimmen die gemerkten Kicks kurz nicht mehr.
function kickAt(g, s) {
  let q = 0;
  while (q < PARTS) {
    if (cutG[q] == g) {
      if (korg.seq.getOn(q, s) == 1) { if (korg.seq.getVelocity(q, s) != 1) { return 1; } }
    }
    q += 1;
  }
  return 0;
}
// 1 = die gemerkten Kicks passen nicht zum geladenen Pattern: alles neu lesen, nichts schreiben
let restart = 0;
function groupGone(g) {
  let s = 0;
  while (s < steps) {
    if (((groupMask[g * 2 + (s >> 5)] >> (s & 31)) & 1) == 1) { return 1 - kickAt(g, s); }
    s += 1;
  }
  return 0;
}

function syncPart(p, s0, s1) {
  let g = byG[p];
  if (onCut == 0) { g = 0; }
  if (g >= GROUPS) { g = 0; }
  if (g == 0) {                // nichts zu schneiden: nur eigene Änderungen zurücknehmen, sonst nichts anfassen
    if (used[p] == 0) { return 0; }
    let c = s0;
    while (c < s1) {
      if ((hidden[p * 64 + c] | st[p * 64 + c]) != 0) { cleanStep(p, c, p * 64 + c); }
      c += 1;
    }
    if (s1 >= 64) { used[p] = 0; }
    return 0;
  }
  if (groupGone(g) == 1) { restart = 1; return 0; }
  used[p] = 1;
  let fm = 0;                  // FOLLOW aktiv für diesen Part (nur wenn die Gruppe Kicks hat)
  if (g > 0) {
    if (follow == 1) {
      if (groupMask[g * 2] != 0) { fm = 1; }
      if (groupMask[g * 2 + 1] != 0) { fm = 1; }
    }
  }
  if (s0 == 0) {
    syncNote = -1;
    syncVel = 100;
    syncGate = 96;
  }
  let s = s0;
  while (s < s1) {
    let i = p * 64 + s;
    let want = 0;
    let fol = 1;               // ohne FOLLOW darf jede eigene Note spielen
    if (g > 0) {
      if (s < steps) {
        want = (groupMask[g * 2 + (s >> 5)] >> (s & 31)) & 1;
        if (fm == 1) { fol = (followMask[g * 2 + (s >> 5)] >> (s & 31)) & 1; }
      }
    }
    if (s >= steps) {          // hinter dem Patternende nichts setzen, nur Eigenes zurücknehmen
      while (s < s1) { cleanStep(p, s, p * 64 + s); s += 1; }
      return 0;
    }
    checkStep(p, s, i);
    if (korg.seq.getOn(p, s) == 1) {
      let vel = korg.seq.getVelocity(p, s);
      let gt = korg.seq.getGate(p, s);
      let nt = korg.seq.getNote(p, s, 0);
      if (vel == 1) {
        if (gt == 1) {
          // Geisternote (von Hand oder vom alten Cut-Groups-Plugin): nicht anfassen
        } else {
          // stumme eigene Note
          if (nt >= 0) { syncNote = nt; }
          if (st[i] != 2) { st[i] = 2; origNote[i] = nt; origVel[i] = 100; origGate[i] = 0; }   // aus einem früher so gespeicherten Pattern
          let back = 0;
          if (want == 0) { back = 1; }
          if (prio == 0) { back = 1; }
          if (back == 1) {
            if (fol == 1) { restoreOwn(p, s, i); }
            else {
              // passt bei FOLLOW nicht: ausblenden statt stumm
              if (origGate[i] == 0) { origGate[i] = gt; }
              hideOwn(p, s, i, nt);
            }
          }
        }
      } else {
        if (isFollowGate(gt) == 1) {
          // Folge-Note vom Plugin
          if (st[i] != 3) { prev[i] = 0; }
          st[i] = 3;
          origNote[i] = nt;
          if (want == 1) { dropOwn(p, s, i); }
          else { if (fm == 0) { dropOwn(p, s, i); } else { if (fol == 0) { dropOwn(p, s, i); } } }
        } else {
          // eigene Note
          if (nt >= 0) { syncNote = nt; }
          syncVel = vel;
          syncGate = gt;
          let win = 0;
          if (want == 1) {
            // Vorrang: die niedrigere CUT-Gruppe gewinnt (Kicks CUT 1 schlagen Bässe CUT 2)
            if (prio == 1) {
              if (cutG[p] == 0) { win = 1; }
              if (g < cutG[p]) { win = 1; }
            }
          }
          if (win == 1) {
            origVel[i] = vel;
            origGate[i] = 0;
            if (gt == 1) {
              origGate[i] = 1;
              gt = 2;                     // sonst sähe sie aus wie eine Geisternote
            }
            setRec(p, s, 1, gt, 1);
            origNote[i] = nt;
            st[i] = 2;
          } else {
            if (want == 0) {
              if (fol == 0) {
                // FOLLOW: eigene Note liegt nicht 2 Steps nach einer Kick -> ausblenden, merken
                origVel[i] = vel;
                origGate[i] = gt;
                hideOwn(p, s, i, nt);
              }
            }
          }
        }
      }
    } else {
      // Step ist aus
      if (hidden[i] == 1) {
        if (origVel[i] > 1) { syncNote = origNote[i]; syncVel = origVel[i]; syncGate = origGate[i]; }
      }
      if (want == 1) {
        // Kick-Step: hier schneidet die Firmware, keine Geisternote mehr nötig
      } else {
        if (hidden[i] == 1) {
          if (fol == 1) { restoreOwn(p, s, i); }
        } else {
          if (fm == 1) {
            if (fol == 1) {
              if (kickAt(g, (s + steps - 2) % steps) == 0) { restart = 1; return 0; }
              if (kickAt(g, s) == 1) { restart = 1; return 0; }
              if (kickAt(g, (s + steps - 1) % steps) == 1) { restart = 1; return 0; }
              // FOLLOW: hier gehört ein Bass hin -> Folge-Note mit Ton und Velocity der letzten eigenen Note
              if (syncNote < 0) { syncNote = lastNote(p); }
              keepEmpty(p, s, i);
              korg.seq.setStep(p, s, syncNote, syncVel);
              origNote[i] = syncNote;
              st[i] = 3;
              if (syncGate > 96) { korg.seq.setGate(p, s, 126); } else { korg.seq.setGate(p, s, 95); }
            }
          }
        }
      }
    }
    s += 1;
  }
  return 0;
}

korg.onEvent("ready", () => {
  korg.display.popups = 0;     // beim Setzen von Werten kein Wertefenster der Firmware
  let p = 0;
  while (p < PARTS) { cutG[p] = 0; byG[p] = 0; p += 1; }
  onCut = korg.store.get(15, 1) & 1;
  link = korg.store.get(14, 1) & 1;
  menuOn = korg.menu.add("BASS FOLLOW ON", 0, 1, onCut);
  menuLink = korg.menu.add("KICK MUTES BASS", 0, 1, link);
  tapHold();
  started = 1;
});

// v2.6: TAP nur im PART MUTE (und mit KICK MUTES BASS = 1) vor der Firmware verstecken,
// sonst bleibt Tap-Tempo wie gewohnt.
let tapHeld = 0;
function tapHold() {
  let want = 0;
  if (link == 1) { if (korg.pads.mode == 0) { want = 1; } }
  if (want != tapHeld) {
    korg.keyHold(korg.key.TAP, want);
    tapHeld = want;
    if (want == 0) { tapDown = 0; }
  }
  return 0;
}
korg.onEvent("padMode", (mode) => {
  tapHold();
});
korg.onEvent("buttonPress", (key) => {
  savingKey(key);
  if (key == korg.key.TAP) { if (tapHeld == 1) { tapDown = 1; } }
});
korg.onEvent("buttonRelease", (key) => {
  if (key == korg.key.TAP) { tapDown = 0; }
});

korg.onEvent("menu", (id, value) => {
  if (id == menuOn) { onCut = value; saving = 0; }
  if (id == menuLink) {
    link = value;
    if (link == 0) {
      // Verknüpfung aus: mitgenommene Bässe zurückgeben, wartende vergessen
      let q = 0;
      while (q < PARTS) {
        linkPending[q] = 0;
        if (linkMuted[q] == 1) { ownBass[q] = 1; korg.mute(q, 0); ledLater(q, 0); linkMuted[q] = 0; }
        q += 1;
      }
    }
  }
  tapHold();
  korg.store.set(15, onCut);
  korg.store.set(14, link);
  korg.store.save();
  phase = -1;
  full = 1;
  syncS = 0;
});

// Pad-LEDs im PART MUTE: was das Plugin selbst stumm/an schaltet, zeigt die Firmware nicht immer.
function ledLater(q, muted) {
  ledFix[q] = muted + 1;
  ledAgain[q] = muted + 1;
  ledAgainT[q] = 4;
  return 0;
}

// je Frame: vorgemerkte Pad-LEDs setzen und aus Handgriffen lernen
function ledTick() {
  if (learnPart >= 0) {
    learnWait -= 1;
    if (learnWait <= 0) {
      let lv = korg.read.led(korg.led.PAD_1_RED + 2 * learnPart);
      if (learnState == 1) { ledOff = lv; } else { ledOn = lv; }
      learnPart = -1;
    }
  }
  if (korg.pads.mode != 0) {
    let k = 0;
    while (k < 16) { ledFix[k] = 0; ledAgainT[k] = 0; k += 1; }
    return 0;
  }
  let q = 0;
  let unknown = 0;
  while (q < 16) {
    if (ledAgainT[q] > 0) {
      ledAgainT[q] -= 1;
      if (ledAgainT[q] == 0) { if (ledFix[q] == 0) { ledFix[q] = ledAgain[q]; } }
    }
    if (ledFix[q] > 0) {
      let lv = ledOn;
      if (ledFix[q] == 2) { lv = ledOff; }
      if (lv < 0) { unknown = 1; } else { korg.led(korg.led.PAD_1_RED + 2 * q, lv); }
      ledFix[q] = 0;
    }
    q += 1;
  }
  if (unknown == 1) { korg.ledHold(1); korg.ledHold(0); }
  return 0;
}

// LINK MUTE anwenden: Kick (part) ist jetzt "muted" -> Bässe dieser Gruppe mitnehmen bzw. zurückholen
function applyLink(part, muted) {
  let q = 0;
  while (q < PARTS) {
    let dir = 0;               // nur von der Kick zum Bass, nicht zurück:
    if (cutG[q] == 0) { dir = 1; }   // schneiden sich beide, nimmt die niedrigere CUT-Gruppe mit
    if (cutG[part] < cutG[q]) { dir = 1; }
    if (q == part) { dir = 0; }
    if (dir == 1) {
      if (byG[q] == cutG[part]) {
        if (muted == 1) {
          if (korg.parts[q].muted == 0) { linkPending[q] = 1; }
        } else {
          linkPending[q] = 0;
          if (linkMuted[q] == 1) { ownBass[q] = 1; korg.mute(q, 0); ledLater(q, 0); linkMuted[q] = 0; }
        }
      }
    }
    q += 1;
  }
  return 0;
}

// Kick (CUT) muten: allein. Mit gehaltenem TAP gehen ihre Bässe (CUT BY) mit (Menü KICK MUTES BASS = 1).
korg.onEvent("mute", (part, muted) => {
  // gemuteter Schneider schneidet nicht mehr: sofort Gruppen neu, dann abgleichen
  phase = 16;
  syncS = 0;
  if (link == 0) { return; }
  // Bass selbst von Hand gemutet oder entmutet -> das Plugin vergisst, dass es ihn mitgenommen hatte
  if (ownBass[part] == muted + 1) {
    ownBass[part] = 0;
  } else {
    if (korg.pads.mode == 0) { if (cutG[part] == 0) { learnPart = part; learnState = muted; learnWait = 2; } }
    ownBass[part] = 0;
    linkMuted[part] = 0;
    linkPending[part] = 0;
  }
  if (cutG[part] == 0) { return; }
  // v2.6: TAP gehalten = Bass geht mit. Ohne TAP schaltet die Kick allein, sofort, wie in der Firmware.
  if (tapDown == 1) {
    applyLink(part, muted);
  } else {
    if (muted == 0) { forgetLink(part); }   // Kick allein wieder an: die Bässe gehören jetzt dir
  }
});

// Bässe dieser Kick-Gruppe nicht mehr als "mitgenommen" führen (sie bleiben, wie sie sind)
function forgetLink(part) {
  let q = 0;
  while (q < PARTS) {
    if (q != part) {
      if (byG[q] == cutG[part]) { linkMuted[q] = 0; linkPending[q] = 0; }
    }
    q += 1;
  }
  return 0;
}

// LINK MUTE: nach jedem Step prüfen, ob ein wartender Bass gerade einen eigenen Ton gespielt hat
korg.onEvent("step", (st) => {
  let q = 0;
  while (q < PARTS) {
    if (linkPending[q] == 1) {
      let s = korg.read.step(q);
      if (s >= 0) {
        if (korg.seq.getOn(q, s) == 1) {
          if (korg.seq.getVelocity(q, s) > 1) {
            ownBass[q] = 2; korg.mute(q, 1); ledLater(q, 1);       // der Ton ist schon angeschlagen und klingt weiter
            linkMuted[q] = 1;
            linkPending[q] = 0;
          }
        }
      }
    }
    q += 1;
  }
});

korg.onEvent("patternChange", (index) => {
  let q = 0;
  while (q < PARTS) { linkPending[q] = 0; q += 1; }   // ein wartender Bass gehört zum alten Pattern
  phase = -1;
  full = 1;
  syncS = 0;
});

korg.onEvent("frame", () => {
  if (started == 0) { return; }
  ledTick();
  if (saving > 0) { savingFrame(); return; }
  if (phase < 0) {
    if (loadRoles() == 1) { full = 1; }
    phase = 0;
    return;
  }
  if (phase < 16) {
    let n = 0;
    while (n < PER_FRAME) {
      if (full == 1) { readPart(phase); n += 1; }
      else { if (cutG[phase] > 0) { readPart(phase); n += 1; } }
      phase += 1;
      if (phase >= 16) { n = PER_FRAME; }
    }
    return;
  }
  if (phase == 16) {
    buildGroups();
    updateHold();
    phase = 17;
    return;
  }
  if (full == 0) {
    while (phase < 33) {
      if (byG[phase - 17] > 0) { phase = phase + 100; } else { phase += 1; }
    }
    if (phase >= 100) { phase -= 100; }
    if (phase >= 33) {
      phase = -1;
      return;
    }
  }
  if (syncS == 0) {
    while (phase < 33 && byG[phase - 17] == 0 && used[phase - 17] == 0) { phase += 1; }
    if (phase >= 33) { phase = -1; full = 0; return; }
  }
  let p = phase - 17;
  let lim = steps;
  if (full == 1) { lim = 64; }
  let e = syncS + CHUNK;
  if (e > lim) { e = lim; }
  korg.read.patternBytes(rb, -1, 2048 + 816 * p + CUT_AT);
  if (rb[1] != byG[p]) { if (rb[1] < GROUPS) { phase = -1; full = 1; syncS = 0; return; } }
  syncPart(p, syncS, e);
  if (restart == 1) { restart = 0; phase = -1; full = 1; syncS = 0; return; }
  syncS = e;
  if (syncS < lim) { return; }
  syncS = 0;
  phase += 1;
  if (phase >= 33) {
    phase = -1;
    full = 0;
  }
});
