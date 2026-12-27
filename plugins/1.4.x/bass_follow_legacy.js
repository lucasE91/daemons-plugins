// BASS FOLLOW LEGACY v2.6 by lucasE91
//
// Bass Follow for BLECHTRIBE 1.4.x, which has no CUT / CUT BY in the Part menu. The plugin brings its own cut groups and cuts the bass with ghost notes.
//
// Setup: hold SHIFT and press MFX HOLD. Pad = part, EDIT < > = group, MFX HOLD = switch CUT / CUT BY, EXIT = done. Example: kick CUT 1, bass CUT BY 1. The bass is set to MONO 2. Settings are kept for the last 6 patterns.
//
// CUT: on every kick step the plugin puts a ghost note (velocity 1) into the bass, which cuts the bass note.
//
// KICK FIRST: a bass note on the same step as a kick is silenced.
//
// FOLLOW: the bass plays 2 steps after each kick. Bass notes between kick rolls and triplets are hidden, missing ones are added.
//
// Menu BLECH (1 = on, 0 = off):
//
// BASS FOLLOW ON: the whole plugin. Off removes the ghost notes and restores all bass notes. Turn it off before WRITE, or the changes are saved.
//
// KICK MUTES BASS: 1 = muting the kick also mutes its bass after its next note, unmuting brings it back. 0 = kick and bass on their own.
//
// With BLECHTRIBE 1.5 use Bass Follow instead.

// ---- Entwicklernotizen (Deutsch) ----
// CUT GROUPS – wie "Cut" und "Cut by" in FL Studio, für die Electribe
// Läuft im Hintergrund. Jeder Part hat zwei Gruppen (1..3, 0 = keine):
//   CUT     – dieser Part schneidet alle Parts, deren CUT BY dieselbe Gruppe hat
//   CUT BY  – dieser Part wird von allen Parts mit CUT = dieser Gruppe geschnitten
// Beispiel: 3 Kicks CUT 1, 3 Bässe CUT BY 1 -> jede Kick schneidet jeden Bass.
// "Cut itself" ist auf der Electribe VOICE ASSIGN Mono1/Mono2 (eingebaut).
//
// So schneidet es: Das Plugin setzt in den geschnittenen Part dort eine
// Geisternote (Velocity 1, Gate 1), wo ein schneidender Part eine Note hat.
// Der geschnittene Part muss auf Mono2 stehen. Die Kick-Anordnung ist egal.
// Gemuteter schneidender Part -> schneidet nicht mehr, die Bässe brummen nach.
//
// Einstellen: SHIFT + MFX HOLD öffnet das Fenster (mit dem gewählten Part).
//   Pad 1..16   = Part auswählen (die Pads klingen dabei nicht)
//   EDIT < >    = Gruppe -1 / +1 (0 = keine, 1..3)
//   MFX HOLD    = zwischen CUT und CUT BY wechseln
//   EXIT        = schließen
// Bekommt ein Part CUT BY, stellt das Plugin ihn selbst auf Mono2.
// Liegt eine Kick auf demselben Step wie eine eigene Note des geschnittenen Parts, wird
// diese Note stumm (Velocity 1), solange die Kick da ist (immer an).
// Schneiden sich zwei Parts gegenseitig, gewinnt die niedrigere CUT-Gruppe (Kick CUT 1).
// Menü "CUT FOLLOW" (Vorgabe 1): der Bass liegt immer 2 Steps nach jeder Kick (nicht, wenn dort oder
// davor schon eine Kick liegt); eigene Noten an anderen Stellen werden so lange ausgeblendet.
// Kick muten nimmt ihre Bässe mit (immer an), aber erst nach deren nächstem Ton,
// so brummt der letzte Bass lang nach. Kick wieder an holt die Bässe zurück.
// Version für BLECHTRIBE 1.4.x (Plugin-API 25): Gruppen 1..3, das Plugin merkt sich
// die Einstellungen der letzten 6 Patterns (korg.store). Menü BLECH: "CUT GROUPS" 0/1.

const PARTS = 16;
const MONO2 = 1;
const NPAT = 250;
const SLOTS = 6;              // so viele Patterns merkt sich das Plugin
const GROUPS = 4;             // 0 = keine, 1..3
const PER_FRAME = 1;          // Parts je Frame beim Lesen der Schneider
const CHUNK = 16;             // Steps je Frame beim Abgleichen (Zeitbudget am Gerät)

const cutG = new Array(16);       // Gruppe, die der Part schneidet
const byG = new Array(16);        // Gruppe, von der der Part geschnitten wird
const partMask = new Array(32);   // echte Noten je Part als Bits (2 x 32 Steps)
const groupMask = new Array(8);   // je Gruppe 0..3: an welchen Steps sie schneidet (Bits)
const origNote = new Array(1024); // Tonhöhe versteckter eigener Noten (FOLLOW)
const hidden = new Array(1024);   // 1 = eigene Note gerade ausgeblendet (FOLLOW), Daten in orig*
const followMask = new Array(8);  // je Gruppe: wo der Bass bei FOLLOW hingehört (Bits)
const origVel = new Array(1024);  // Velocity eigener Noten, die für eine Kick stumm sind
const origGate = new Array(1024); // ihr Gate, falls es 1 war (sonst 0)
const ghost = [1,1,1,1,0,0,0,0,0,0,0,0];   // an, Gate 1, Velocity 1, Trigger, Note+1

let onCut = 1;
const prio = 1;               // Kick hat Vorrang vor eigenen Noten auf demselben Step (immer an)
let follow = 1;               // 1 = Bass folgt der Kick (2 Steps nach jeder Kick), Vorgabe an
let link = 1;                 // Kick muten nimmt die Bässe mit, nach ihrem nächsten Ton (Menü KICK MUTES BASS)
let menuLink = -1;
const linkPending = new Array(16);  // Bass wartet auf seinen nächsten Ton, dann stumm
const linkMuted = new Array(16);    // Bass wurde vom Plugin stummgeschaltet
let ledRefresh = 0;            // v2.4: nach eigenem Mute die Firmware alle LEDs neu senden lassen (Pads im PART MUTE)
const ownBass = new Array(16);  // v2.3: 1/2 = das Plugin hat diesen Bass gerade selbst an/aus geschaltet
let menuFollow = -1;
let menuOn = -1;
let started = 0;
let shift = 0;
let pat = 0;
let steps = 16;
let phase = -1;               // -1 laden, 0..15 Noten lesen, 16 Gruppen, 17..32 abgleichen
let full = 1;                 // 1 = alle Parts durchgehen (nach Patternwechsel, Fenster, Menü)
let syncS = 0;                // nächster Step im Abgleich
let quiet = 0;                // 1 = in diesem Frame nichts tun (Fenster wurde gezeichnet)

let editing = 0;              // Fenster offen?
let edPart = 0;
let edField = 0;              // 0 CUT, 1 CUT BY

function isGhost(p, s) {
  if (korg.seq.getOn(p, s) == 0) { return 0; }
  if (korg.seq.getVelocity(p, s) != 1) { return 0; }
  if (korg.seq.getGate(p, s) != 1) { return 0; }
  return 1;
}

// Speicher (korg.store, 16 Zahlen):
//   0..11  je Pattern-Platz k zwei Zahlen (Parts 0..7 und 8..15, je Part 4 Bit: CUT | CUT BY << 2)
//   12, 13 Pattern-Nummer + 1 je Platz (8 Bit, Platz 0..3 in 12, 4..5 in 13)
//   14     nächster Platz zum Überschreiben, 15 Menü CUT GROUPS
function slotId(k) {
  if (k < 4) { return (korg.store.get(12, 0) >> (8 * k)) & 255; }
  return (korg.store.get(13, 0) >> (8 * (k - 4))) & 255;
}

function setSlotId(k, id) {
  let i = 12;
  let sh = 8 * k;
  if (k >= 4) { i = 13; sh = 8 * (k - 4); }
  let v = korg.store.get(i, 0);
  v = (v & ~(255 << sh)) | (id << sh);
  korg.store.set(i, v);
  return 0;
}

function findSlot(pt) {
  let k = 0;
  while (k < SLOTS) {
    if (slotId(k) == pt + 1) { return k; }
    k += 1;
  }
  return -1;
}

function loadRoles() {
  pat = korg.read.pattern();
  if (pat < 0) { pat = 0; }
  if (pat >= NPAT) { pat = 0; }
  let k = findSlot(pat);
  let p = 0;
  while (p < PARTS) {
    let b = 0;
    if (k >= 0) {
      let w = korg.store.get(2 * k + (p >> 3), 0);
      b = (w >> (4 * (p & 7))) & 15;
    }
    cutG[p] = b & 3;
    byG[p] = (b >> 2) & 3;
    p += 1;
  }
  let bars = korg.read.patternValue(-1, -1, 2);
  if (bars < 1) { bars = 1; }
  if (bars > 4) { bars = 4; }
  steps = bars * 16;
  return 0;
}

function saveRole(p) {
  let k = findSlot(pat);
  if (k < 0) {
    k = korg.store.get(14, 0) % SLOTS;
    korg.store.set(14, (k + 1) % SLOTS);
    setSlotId(k, pat + 1);
    korg.store.set(2 * k, 0);
    korg.store.set(2 * k + 1, 0);
    let q = 0;
    while (q < PARTS) {       // ganzes Pattern in den neuen Platz schreiben
      let w0 = korg.store.get(2 * k + (q >> 3), 0);
      let sh0 = 4 * (q & 7);
      w0 = (w0 & ~(15 << sh0)) | ((cutG[q] | (byG[q] << 2)) << sh0);
      korg.store.set(2 * k + (q >> 3), w0);
      q += 1;
    }
  } else {
    let w = korg.store.get(2 * k + (p >> 3), 0);
    let sh = 4 * (p & 7);
    w = (w & ~(15 << sh)) | ((cutG[p] | (byG[p] << 2)) << sh);
    korg.store.set(2 * k + (p >> 3), w);
  }
  korg.store.save();
  return 0;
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
  while (g < 8) { groupMask[g] = 0; g += 1; }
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
  while (g < 4) {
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

function restoreOwn(p, s, i) {
  let v = origVel[i];
  if (v < 2) { v = 100; }
  let nt = origNote[i];
  if (hidden[i] == 0) { nt = korg.seq.getNote(p, s, 0); }
  korg.seq.setStep(p, s, nt, v);
  if (origGate[i] > 0) { korg.seq.setGate(p, s, origGate[i]); }
  origVel[i] = 0;
  origGate[i] = 0;
  hidden[i] = 0;
  return 0;
}

function syncPart(p, s0, s1) {
  let g = byG[p];
  if (onCut == 0) { g = 0; }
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
    if (g > 0) {
      if (korg.parts[p].voiceAssign != MONO2) { korg.parts[p].voiceAssign = MONO2; }
    }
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
    if (korg.seq.getOn(p, s) == 1) {
      let vel = korg.seq.getVelocity(p, s);
      let gt = korg.seq.getGate(p, s);
      let nt = korg.seq.getNote(p, s, 0);
      if (vel == 1) {
        if (gt == 1) {
          // Geisternote
          if (want == 0) {
            korg.seq.setStep(p, s, -1, 0);
            if (hidden[i] == 1) { if (fol == 1) { restoreOwn(p, s, i); } }
          }
        } else {
          // stumme eigene Note
          if (nt >= 0) { syncNote = nt; }
          let back = 0;
          if (want == 0) { back = 1; }
          if (prio == 0) { back = 1; }
          if (back == 1) {
            if (fol == 1) { restoreOwn(p, s, i); }
            else {
              // passt bei FOLLOW nicht: ausblenden statt stumm
              origNote[i] = nt;
              hidden[i] = 1;
              korg.seq.setStep(p, s, -1, 0);
            }
          }
        }
      } else {
        if (isFollowGate(gt) == 1) {
          // Folge-Note vom Plugin
          if (want == 1) { korg.seq.setStep(p, s, -1, 0); }
          else { if (fm == 0) { korg.seq.setStep(p, s, -1, 0); } else { if (fol == 0) { korg.seq.setStep(p, s, -1, 0); } } }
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
              korg.seq.setGate(p, s, 2);  // sonst sähe sie aus wie eine Geisternote
            }
            korg.seq.setStep(p, s, nt, 1);
          } else {
            if (want == 0) {
              if (fol == 0) {
                // FOLLOW: eigene Note liegt nicht 2 Steps nach einer Kick -> ausblenden, merken
                origVel[i] = vel;
                origGate[i] = gt;
                origNote[i] = nt;
                hidden[i] = 1;
                korg.seq.setStep(p, s, -1, 0);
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
        if (syncNote < 0) { syncNote = lastNote(p); }
        ghost[4] = syncNote + 1;
        korg.seq.writeSteps(ghost, p, s);
      } else {
        if (hidden[i] == 1) {
          if (fol == 1) { restoreOwn(p, s, i); }
        } else {
          if (fm == 1) {
            if (fol == 1) {
              // FOLLOW: hier gehört ein Bass hin -> Folge-Note mit Ton und Velocity der letzten eigenen Note
              if (syncNote < 0) { syncNote = lastNote(p); }
              korg.seq.setStep(p, s, syncNote, syncVel);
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

// ---------- Fenster ----------
function drawEditor() {
  korg.display.clear();
  korg.display.textNumber("BASS FOLLOW PART ", edPart + 1, 4, 2);
  if (edField == 0) { korg.display.text(">", 4, 16); }
  if (edField == 1) { korg.display.text(">", 4, 28); }
  if (cutG[edPart] == 0) { korg.display.text("CUT     -", 12, 16); }
  else { korg.display.textNumber("CUT     ", cutG[edPart], 12, 16); }
  if (byG[edPart] == 0) { korg.display.text("CUT BY  -", 12, 28); }
  else { korg.display.textNumber("CUT BY  ", byG[edPart], 12, 28); }
  korg.display.text("PAD=PART EDIT<>=GRP", 4, 42);
  korg.display.text("HOLD=FIELD EXIT=OK", 4, 54);
  return 0;
}

let pendingOpen = 0;           // Fenster soll auf, Display aber noch nicht frei: so viele Frames weiter versuchen

function openEditor(first) {
  if (korg.display.take() == 0) {
    if (first == 1) { pendingOpen = 12; }          // z. B. hält gerade ein anderes Plugin (Kurven) das Display
    return 0;
  }
  pendingOpen = 0;
  editing = 1;
  edPart = korg.read.part();
  if (edPart < 0) { edPart = 0; }
  if (edPart >= PARTS) { edPart = 0; }
  edField = 0;
  korg.padHold(1);
  drawEditor();
  quiet = 1;
  return 0;
}

function closeEditor() {
  editing = 0;
  quiet = 1;
  korg.padHold(0);
  phase = -1;
  full = 1;
  syncS = 0;
  return 0;
}

// Gruppe des gewählten Feldes um d verstellen (0..16, mit Umlauf)
function stepGroup(d) {
  if (edField == 0) {
    cutG[edPart] = (cutG[edPart] + d + GROUPS) % GROUPS;
  } else {
    byG[edPart] = (byG[edPart] + d + GROUPS) % GROUPS;
    if (byG[edPart] > 0) {
      if (korg.parts[edPart].voiceAssign != MONO2) { korg.parts[edPart].voiceAssign = MONO2; }
    }
  }
  saveRole(edPart);
  drawEditor();
  return 0;
}

korg.onEvent("ready", () => {
  korg.display.popups = 0;     // beim Setzen von Werten kein Wertefenster der Firmware
  onCut = korg.store.get(15, 1) & 1;
  follow = 1;                                          // FOLLOW immer an, wie in Bass Follow 2.0
  link = 1 - ((korg.store.get(15, 1) >> 5) & 1);       // gespeichert als 'aus'-Bit, Vorgabe an
  menuOn = korg.menu.add("BASS FOLLOW ON", 0, 1, onCut);
  menuLink = korg.menu.add("KICK MUTES BASS", 0, 1, link);
  started = 1;
});

korg.onEvent("menu", (id, value) => {
  if (id == menuOn) { onCut = value; }
  if (id == menuLink) {
    link = value;
    if (link == 0) {
      let q = 0;
      while (q < PARTS) {
        linkPending[q] = 0;
        if (linkMuted[q] == 1) { ownBass[q] = 1; korg.mute(q, 0); ledRefresh = 2; linkMuted[q] = 0; }
        q += 1;
      }
    }
  }
  korg.store.set(15, onCut | ((1 - link) << 5));
  korg.store.save();
  phase = -1;
  full = 1;
  syncS = 0;
});

korg.onEvent("buttonPress", (key) => {
  if (key == korg.key.SHIFT) {
    shift = 1;
    korg.keyHold(korg.key.MFX_HOLD, 1);   // solange SHIFT gedrückt ist, bekommt die Firmware MFX HOLD nicht
  }
  if (editing == 1) {
    if (key == korg.key.MFX_HOLD) { edField = 1 - edField; drawEditor(); }
    if (key == korg.key.EDIT_LEFT) { stepGroup(-1); }
    if (key == korg.key.EDIT_RIGHT) { stepGroup(1); }
    if (key == korg.key.PART_LEFT) { edPart = (edPart + 15) % 16; drawEditor(); }
    if (key == korg.key.PART_RIGHT) { edPart = (edPart + 1) % 16; drawEditor(); }
    return;
  }
  if (key == korg.key.MFX_HOLD) {
    if (shift == 1) { openEditor(1); }
  }
});

korg.onEvent("buttonRelease", (key) => {
  if (key == korg.key.SHIFT) {
    shift = 0;
    korg.keyHold(korg.key.MFX_HOLD, 0);
  }
});

korg.onEvent("pad", (index, down, velocity) => {
  if (editing == 1) {
    if (down == 1) { edPart = index; drawEditor(); }
  }
});

korg.onEvent("close", () => {
  closeEditor();
});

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
          if (linkMuted[q] == 1) { ownBass[q] = 1; korg.mute(q, 0); ledRefresh = 2; linkMuted[q] = 0; }
        }
      }
    }
    q += 1;
  }
  return 0;
}

// Kick (CUT) muten nimmt ihre Bässe (CUT BY) mit, wenn KICK MUTES BASS an ist.
korg.onEvent("mute", (part, muted) => {
  // gemuteter Schneider schneidet nicht mehr: sofort Gruppen neu, dann abgleichen
  phase = 16;
  syncS = 0;
  if (link == 0) { return; }
  // Bass selbst von Hand gemutet oder entmutet -> das Plugin vergisst, dass es ihn mitgenommen hatte
  if (ownBass[part] == muted + 1) {
    ownBass[part] = 0;
  } else {
    ownBass[part] = 0;
    linkMuted[part] = 0;
    linkPending[part] = 0;
  }
  if (cutG[part] == 0) { return; }
  // Kick gemutet oder entmutet: ihre Bässe gehen mit (Menü KICK MUTES BASS)
  applyLink(part, muted);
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
            ownBass[q] = 2; korg.mute(q, 1); ledRefresh = 2;       // der Ton ist schon angeschlagen und klingt weiter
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
  phase = -1;
  full = 1;
  syncS = 0;
});

korg.onEvent("frame", () => {
  if (started == 0) { return; }
  if (ledRefresh > 0) {
    ledRefresh -= 1;
    if (ledRefresh == 0) { korg.ledHold(1); korg.ledHold(0); }
  }
  if (pendingOpen > 0) {
    pendingOpen -= 1;
    openEditor(0);
  }
  if (editing == 1) { return; }
  if (quiet == 1) { quiet = 0; return; }
  if (phase < 0) {
    if (full == 1) {
      loadRoles();
      phase = 0;
      return;
    }
    phase = 0;               // schnelle Runde: nur Schneider lesen, nur Geschnittene abgleichen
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
    phase = 17;
    return;
  }
  // Abgleich: ein Stück von CHUNK Steps je Frame; volle Runde bis 64, sonst bis zur Patternlänge.
  // Parts ohne CUT BY überspringt die schnelle Runde ohne Frame.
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
  let p = phase - 17;
  let lim = steps;
  if (full == 1) { lim = 64; }
  let e = syncS + CHUNK;
  if (e > lim) { e = lim; }
  syncPart(p, syncS, e);
  syncS = e;
  if (syncS < lim) { return; }
  syncS = 0;
  phase += 1;
  if (phase >= 33) {
    phase = -1;
    full = 0;
  }
});
