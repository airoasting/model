import Foundation
import AVFoundation

// ============================================================================
// GEMINI 4 NEON — Director's Cut Symphonic Score (50.0s, 120 BPM, 25 Bars)
// 15-Section Pure Instrumental Orchestra (Apple Logic Studio EXS + CoreAudio DLS)
// Zero vocals. Sample-accurate alignment to 9 Cinema Shots!
//
// Shot Map (1 bar = 2.0s, 1 beat = 0.5s):
//   0.0 -  5.5s (Beats  0-11): Shot 1 — Rain-Slicked Obsidian Mirror & 3D GEMINI 4 NEON Ignition
//   5.5 - 11.0s (Beats 11-22): Shot 2 — Macro Dive into Glass Discharge Tube & Plasma Arcs
//  11.0 - 16.5s (Beats 22-33): Shot 3 — Quantum Interference Field (10Ne)
//  16.5 - 20.5s (Beats 33-41): Shot 4 — Optical Crystal Prism & Brief 10/Ne Reflection (17.6-19.6s)
//  20.5 - 26.0s (Beats 41-52): Shot 5 — Monumental 3D Obsidian-Glass Neon Cathedral Flight
//  26.0 - 32.0s (Beats 52-64): Shot 6 — Sudden Hush -> Curved-Spacetime Black Hole -> Singularity Crescendo!
//  32.0 - 38.5s (Beats 64-77): Shot 7 — D MAJOR Supernova Detonation + Mandelbulb Macro Flyby!
//  38.5 - 43.0s (Beats 77-86): Shot 8 — Mirror Ocean & Volumetric Neon Aurora Sky
//  43.0 - 50.0s (Beats 86-100):Shot 9 — Noble Octet Reflection & Closing GEMINI 4 NEON
// ============================================================================

struct MidiEvent {
    let time: Double
    let track: Int
    let kind: EventKind
    let a: UInt8
    let b: UInt8
}

enum EventKind { case noteOn, noteOff, cc }

struct SeededRNG {
    var state: UInt64
    init(_ seed: UInt64) { self.state = seed }
    mutating func next() -> Double {
        state = state &* 6364136223846793005 &+ 1442695040888963407
        return Double((state >> 33) & 0x7FFFFFFF) / Double(0x7FFFFFFF)
    }
    mutating func range(_ lo: Double, _ hi: Double) -> Double { lo + (hi - lo) * next() }
}

let TR_VIOLINS      = 0
let TR_CELLOS       = 1
let TR_HORNS_LEG    = 2
let TR_HORNS_STAC   = 3
let TR_TRUMPETS     = 4
let TR_TROMBONES    = 5
let TR_TUBA         = 6
let TR_FLUTE        = 7
let TR_CLARINET     = 8
let TR_PIANO        = 9
let TR_HARP         = 10
let TR_CELESTA      = 11
let TR_TIMPANI      = 12
let TR_PERC         = 13
let TR_BELLS        = 14 // Tubular Bells (GM 14) for Supernova & Coda majesty!

func clamp(_ v: Int, _ lo: Int, _ hi: Int) -> Int { max(lo, min(hi, v)) }

func N(_ name: String) -> UInt8 {
    let base: [Character: Int] = ["C":0,"D":2,"E":4,"F":5,"G":7,"A":9,"B":11]
    let chars = Array(name)
    guard let b = base[chars[0]] else { fatalError("Bad note: \(name)") }
    var idx = 1
    var semi = b
    if idx < chars.count && (chars[idx] == "#" || chars[idx] == "b") {
        semi += (chars[idx] == "#") ? 1 : -1
        idx += 1
    }
    let oct = Int(String(chars[idx...]))!
    return UInt8(clamp((oct + 1) * 12 + semi, 0, 127))
}

let BPM: Double = 120.0
let BEAT: Double = 60.0 / BPM // 0.5s

var events: [MidiEvent] = []
var rng = SeededRNG(20261213)

func addNote(_ track: Int, _ note: UInt8, beat: Double, dur: Double, vel: Int, humanize: Double = 0.006) {
    let jitter = humanize > 0 ? rng.range(-humanize, humanize) : 0
    let t0 = max(0.0, beat * BEAT + jitter)
    let t1 = max(t0 + 0.03, (beat + dur) * BEAT + jitter * 0.5)
    let v = UInt8(clamp(vel + Int(rng.range(-3, 3)), 1, 127))
    events.append(MidiEvent(time: t0, track: track, kind: .noteOn, a: note, b: v))
    events.append(MidiEvent(time: t1, track: track, kind: .noteOff, a: note, b: 0))
}

func addChord(_ track: Int, _ notes: [String], beat: Double, dur: Double, vel: Int, strum: Double = 0.0) {
    for (i, ns) in notes.enumerated() {
        addNote(track, N(ns), beat: beat + Double(i) * strum, dur: max(0.08, dur - Double(i) * strum), vel: vel)
    }
}

func addCC(_ track: Int, cc: UInt8, val: Int, beat: Double) {
    events.append(MidiEvent(time: max(0.0, beat * BEAT), track: track, kind: .cc, a: cc, b: UInt8(clamp(val, 0, 127))))
}

func addExpr(_ track: Int, fromBeat: Double, toBeat: Double, fromVal: Int, toVal: Int, steps: Int = 16) {
    for i in 0...steps {
        let u = Double(i) / Double(steps)
        let b = fromBeat + (toBeat - fromBeat) * u
        let v = Int(Double(fromVal) + Double(toVal - fromVal) * u)
        addCC(track, cc: 11, val: v, beat: b)
        addCC(track, cc: 1,  val: v, beat: b)
    }
}

func addHarpGliss(_ notes: [String], startBeat: Double, totalBeats: Double, velStart: Int, velEnd: Int) {
    let count = notes.count
    for (i, ns) in notes.enumerated() {
        let u = count > 1 ? Double(i) / Double(count - 1) : 0
        addNote(TR_HARP, N(ns), beat: startBeat + u * totalBeats, dur: 1.6, vel: Int(Double(velStart) + Double(velEnd - velStart) * u), humanize: 0.002)
    }
}

func addTimpaniRoll(_ note: String, startBeat: Double, durBeats: Double, velStart: Int, velEnd: Int, density: Double = 4.0) {
    let steps = max(1, Int(durBeats * density))
    let n = N(note)
    for i in 0..<steps {
        let u = Double(i) / Double(max(1, steps - 1))
        let v = Int(Double(velStart) + Double(velEnd - velStart) * pow(u, 1.35))
        addNote(TR_TIMPANI, n, beat: startBeat + Double(i) / density, dur: 0.25, vel: v, humanize: 0.003)
    }
}

for t in 0...14 {
    addCC(t, cc: 11, val: 105, beat: 0.0)
    addCC(t, cc: 1,  val: 105, beat: 0.0)
}

// ============================================================================
// SHOT 1 (0.0-5.5s, Beats 0-11): RAIN-SLICKED OBSIDIAN & 3D GEMINI 4 NEON IGNITION
// Atmospheric hush: solo celesta raindrops, deep cello swell, flute breath
// ============================================================================
addExpr(TR_CELLOS, fromBeat: 0, toBeat: 11, fromVal: 40, toVal: 92, steps: 20)
addExpr(TR_VIOLINS, fromBeat: 3, toBeat: 11, fromVal: 36, toVal: 96, steps: 16)
addExpr(TR_HORNS_LEG, fromBeat: 6, toBeat: 11, fromVal: 50, toVal: 98, steps: 12)

addChord(TR_CELLOS, ["D2", "A2", "D3"], beat: 0.0, dur: 7.5, vel: 60)
addChord(TR_CELLOS, ["Bb1", "F2", "D3"], beat: 7.5, dur: 3.5, vel: 72)

// Fragile luminous Celesta & Piano raindrops (D5-A5-F5-E5 signature Neon motif)
let s1Celesta: [(Double, String, Double, Int)] = [
    (0.0, "D5", 1.8, 66), (0.75,"A5", 1.6, 62), (2.0, "F5", 1.6, 58), (3.25,"E5", 1.8, 56),
    (4.5, "D5", 1.5, 72), (5.25,"A5", 1.5, 68), (6.5, "G5", 1.5, 66), (7.5, "F5", 1.5, 70),
    (8.5, "Bb5",1.5, 76), (9.5, "A5", 1.5, 82)
]
for (b, n, d, v) in s1Celesta {
    addNote(TR_CELESTA, N(n), beat: b, dur: d, vel: v)
    addNote(TR_PIANO, N(n) - 12, beat: b, dur: d + 0.5, vel: max(36, v - 12))
}
addCC(TR_PIANO, cc: 64, val: 115, beat: 0.0)
addCC(TR_PIANO, cc: 64, val: 0, beat: 10.9)

addNote(TR_FLUTE, N("A5"), beat: 4.0, dur: 2.5, vel: 68)
addNote(TR_FLUTE, N("G5"), beat: 6.5, dur: 1.5, vel: 66)
addNote(TR_FLUTE, N("F5"), beat: 8.0, dur: 1.5, vel: 74)
addNote(TR_FLUTE, N("A5"), beat: 9.5, dur: 1.5, vel: 84)

addChord(TR_VIOLINS, ["A4", "D5"], beat: 3.5, dur: 4.0, vel: 56)
addChord(TR_VIOLINS, ["Bb4", "D5", "F5"], beat: 7.5, dur: 3.5, vel: 72)
addChord(TR_HORNS_LEG, ["F3", "D4"], beat: 6.0, dur: 5.0, vel: 72)

// Sweeping Harp Glissando + Timpani swell into Shot 2 (Beat 11 = 5.5s)!
addHarpGliss(["D4","E4","F4","G4","A4","Bb4","C5","D5","E5","F5","G5","A5","D6"],
             startBeat: 9.2, totalBeats: 1.75, velStart: 62, velEnd: 106)
addTimpaniRoll("A2", startBeat: 9.5, durBeats: 1.5, velStart: 42, velEnd: 96, density: 4.0)

// ============================================================================
// SHOT 2 (5.5-11.0s, Beats 11-22): MACRO DIVE INTO GLASS TUBE & PLASMA IGNITION
// Driving kinetic pulse: staccato horns, electric piano 16ths, fiery violin motif!
// ============================================================================
addNote(TR_TIMPANI, N("D3"), beat: 11.0, dur: 1.0, vel: 106)
addNote(TR_PERC, 49, beat: 11.0, dur: 2.5, vel: 72) // Cymbal shimmer
addNote(TR_PERC, 36, beat: 11.0, dur: 0.6, vel: 92)

addExpr(TR_VIOLINS, fromBeat: 11, toBeat: 22, fromVal: 94, toVal: 112, steps: 14)
addExpr(TR_CELLOS, fromBeat: 11, toBeat: 22, fromVal: 90, toVal: 108, steps: 14)

// Energetic 16th-note electric piano & harp plasma sparks
let s2Arps: [(Double, Double, [String])] = [
    (11.0, 4.0, ["D4","A4","D5","F5","A5","F5","D5","A4"]),
    (15.0, 4.0, ["Bb3","F4","Bb4","D5","F5","D5","Bb4","F4"]),
    (19.0, 3.0, ["C4","G4","C5","E5","G5","E5","C5","G4"])
]
for (b0, durB, pat) in s2Arps {
    addCC(TR_PIANO, cc: 64, val: 92, beat: b0)
    let steps = Int(durB * 4)
    for i in 0..<steps {
        let ns = pat[i % pat.count]
        addNote(TR_PIANO, N(ns), beat: b0 + Double(i) * 0.25, dur: 0.35, vel: (i % 4 == 0 ? 88 : 68), humanize: 0.003)
    }
    addCC(TR_PIANO, cc: 64, val: 0, beat: b0 + durB - 0.06)
}

addChord(TR_CELLOS, ["D2", "A2", "D3"], beat: 11.0, dur: 4.0, vel: 90)
addChord(TR_CELLOS, ["Bb1", "F2", "Bb2"], beat: 15.0, dur: 4.0, vel: 92)
addChord(TR_CELLOS, ["C2", "G2", "C3"], beat: 19.0, dur: 3.0, vel: 98)

// Staccato French Horn plasma pulses on beats!
for off in [0.0, 0.75, 1.5, 2.0, 2.75, 3.5] {
    addNote(TR_HORNS_STAC, N("D3"), beat: 11.0 + off, dur: 0.32, vel: 88)
    addNote(TR_HORNS_STAC, N("A3"), beat: 11.0 + off, dur: 0.32, vel: 84)
    addNote(TR_HORNS_STAC, N("Bb2"),beat: 15.0 + off, dur: 0.32, vel: 90)
    addNote(TR_HORNS_STAC, N("F3"), beat: 15.0 + off, dur: 0.32, vel: 86)
}
for off in [0.0, 0.75, 1.5, 2.25] {
    addNote(TR_HORNS_STAC, N("C3"), beat: 19.0 + off, dur: 0.32, vel: 94)
    addNote(TR_HORNS_STAC, N("G3"), beat: 19.0 + off, dur: 0.32, vel: 90)
}

// Soaring Violins Neon Theme Statement I
let s2Theme: [(Double, String, Double, Int)] = [
    (11.0, "D5", 1.5, 96), (12.5, "F5", 0.5, 92), (13.0, "A5", 1.5, 104), (14.5, "G5", 0.5, 96),
    (15.0, "F5", 1.5, 96), (16.5, "D5", 0.5, 90), (17.0, "A5", 1.5, 104), (18.5, "F5", 0.5, 96),
    (19.0, "G5", 1.0, 102),(20.0, "A5", 1.0, 106),(21.0, "C6", 1.0, 112)
]
for (b, n, d, v) in s2Theme {
    addNote(TR_VIOLINS, N(n), beat: b, dur: d, vel: v)
    addNote(TR_VIOLINS, N(n) - 12, beat: b, dur: d, vel: v - 16)
}
addTimpaniRoll("C3", startBeat: 20.5, durBeats: 1.5, velStart: 68, velEnd: 108, density: 4.0)

// ============================================================================
// SHOT 3 (11.0-16.5s, Beats 22-33): QUANTUM INTERFERENCE FIELD (10Ne)
// Luminous shimmering harmonic orbit: Flute + Clarinet + Harp + Strings in F -> Dm -> Am
// ============================================================================
addNote(TR_TIMPANI, N("F2"), beat: 22.0, dur: 1.0, vel: 102)
addNote(TR_PERC, 49, beat: 22.0, dur: 2.5, vel: 70)

addChord(TR_CELLOS, ["F2", "C3", "A3"], beat: 22.0, dur: 4.0, vel: 88)
addChord(TR_CELLOS, ["D2", "A2", "F3"], beat: 26.0, dur: 4.0, vel: 92)
addChord(TR_CELLOS, ["A1", "E2", "C3"], beat: 30.0, dur: 3.0, vel: 96)

let s3Melody: [(Double, String, Double, Int)] = [
    (22.0, "A5", 1.5, 104), (23.5, "G5", 0.5, 96), (24.0, "F5", 1.5, 100), (25.5, "A5", 0.5, 98),
    (26.0, "D6", 1.5, 110), (27.5, "C6", 0.5, 104),(28.0, "A5", 1.5, 104), (29.5, "F5", 0.5, 98),
    (30.0, "E5", 1.5, 102), (31.5, "G5", 0.5, 104),(32.0, "A5", 1.0, 110)
]
for (b, n, d, v) in s3Melody {
    addNote(TR_VIOLINS, N(n), beat: b, dur: d, vel: v)
    addNote(TR_CLARINET, N(n) - 12, beat: b, dur: d, vel: v - 18)
    addNote(TR_FLUTE, N(n), beat: b + 0.25, dur: max(0.3, d - 0.2), vel: v - 16)
}
// Sparkling orbital Harp & Celesta arpeggios synced to 2+8 quantum shells!
let s3Chords: [(Double, Double, [String])] = [
    (22.0, 4.0, ["F4","A4","C5","F5","A5","C6"]),
    (26.0, 4.0, ["D4","F4","A4","D5","F5","A5"]),
    (30.0, 3.0, ["A3","C#4","E4","A4","C#5","E5"])
]
for (b0, durB, ch) in s3Chords {
    let steps = Int(durB * 4)
    for i in 0..<steps {
        let ns = ch[i % ch.count]
        addNote(TR_HARP, N(ns), beat: b0 + Double(i) * 0.25, dur: 0.9, vel: 76 + (i % 4 == 0 ? 14 : 0), humanize: 0.002)
        if i % 2 == 0 {
            addNote(TR_CELESTA, N(ns) + 12, beat: b0 + Double(i) * 0.25, dur: 0.6, vel: 68, humanize: 0.002)
        }
    }
}
addChord(TR_HORNS_LEG, ["C4", "A4"], beat: 22.0, dur: 4.0, vel: 86)
addChord(TR_HORNS_LEG, ["D4", "A4"], beat: 26.0, dur: 4.0, vel: 92)
addChord(TR_HORNS_LEG, ["E4", "A4"], beat: 30.0, dur: 3.0, vel: 100)
addTimpaniRoll("A2", startBeat: 31.5, durBeats: 1.5, velStart: 70, velEnd: 112, density: 4.0)

// ============================================================================
// SHOT 4 (16.5-20.5s, Beats 33-41): CRYSTAL PRISM SPECTROMETER & BRIEF 10/Ne FLASH!
// Heroic gleaming Brass fanfare at Beat 35 (17.5s) right as 10 / Ne ignites!
// ============================================================================
addNote(TR_TIMPANI, N("Bb2"), beat: 33.0, dur: 1.0, vel: 114)
addNote(TR_PERC, 49, beat: 33.0, dur: 3.0, vel: 88)
addNote(TR_PERC, 36, beat: 33.0, dur: 0.8, vel: 102)

addNote(TR_TUBA, N("Bb1"), beat: 33.0, dur: 4.0, vel: 96)
addNote(TR_TUBA, N("C2"),  beat: 37.0, dur: 4.0, vel: 102)
addChord(TR_TROMBONES, ["Bb2", "F3", "D4"], beat: 33.0, dur: 4.0, vel: 94)
addChord(TR_TROMBONES, ["C3", "G3", "E4"],  beat: 37.0, dur: 4.0, vel: 100)
addChord(TR_CELLOS, ["Bb1", "F2", "Bb2", "D3"], beat: 33.0, dur: 4.0, vel: 96)
addChord(TR_CELLOS, ["C2", "G2", "C3", "E3"],   beat: 37.0, dur: 4.0, vel: 102)

// Gleaming Trumpet & Bell signature hit at Beat 35.2 (17.6s — EXACT 10/Ne optical ignition!)
addNote(TR_BELLS, N("D5"), beat: 35.0, dur: 2.5, vel: 88)
addNote(TR_TRUMPETS, N("F5"), beat: 33.0, dur: 2.0, vel: 96)
addNote(TR_TRUMPETS, N("Bb5"),beat: 35.0, dur: 2.0, vel: 112) // 10/Ne peak!
addNote(TR_TRUMPETS, N("C6"), beat: 37.0, dur: 2.0, vel: 114)
addNote(TR_TRUMPETS, N("A5"), beat: 39.0, dur: 2.0, vel: 116)

addNote(TR_VIOLINS, N("Bb5"), beat: 33.0, dur: 2.0, vel: 108)
addNote(TR_VIOLINS, N("D6"),  beat: 35.0, dur: 2.0, vel: 116)
addNote(TR_VIOLINS, N("C6"),  beat: 37.0, dur: 2.0, vel: 116)
addNote(TR_VIOLINS, N("E6"),  beat: 39.0, dur: 2.0, vel: 120)

addHarpGliss(["Bb3","C4","D4","F4","G4","A4","Bb4","C5","D5","F5","G5","A5","C6","E6"],
             startBeat: 39.2, totalBeats: 1.7, velStart: 82, velEnd: 118)

// ============================================================================
// SHOT 5 (20.5-26.0s, Beats 41-52): MONUMENTAL 3D NEON CATHEDRAL FPV FLIGHT
// Galloping heroic Horns + soaring Full Strings + thunderous Timpani driving to breath cut!
// ============================================================================
addNote(TR_TIMPANI, N("D3"), beat: 41.0, dur: 1.0, vel: 118)
addNote(TR_PERC, 49, beat: 41.0, dur: 3.0, vel: 96)
addNote(TR_PERC, 36, beat: 41.0, dur: 0.8, vel: 108)

addExpr(TR_VIOLINS, fromBeat: 41, toBeat: 51.4, fromVal: 112, toVal: 124, steps: 12)
addExpr(TR_CELLOS, fromBeat: 41, toBeat: 51.4, fromVal: 108, toVal: 122, steps: 12)

// Driving heroic 3+3+2 gallop across Dm -> F -> Gm -> A7 (ends cleanly at Beat 51.5 for DRAMATIC HUSH!)
let s5Bars: [(Double, Double, String, String, String)] = [
    (41.0, 4.0, "D1", "D3", "A3"),
    (45.0, 4.0, "F1", "F3", "C4"),
    (49.0, 2.5, "G1", "G3", "D4")
]
for (b0, durB, tubaN, h1, h2) in s5Bars {
    addNote(TR_TUBA, N(tubaN), beat: b0, dur: durB, vel: 106)
    addChord(TR_TROMBONES, [h1, h2], beat: b0, dur: durB, vel: 102)
    let pats: [Double] = durB > 3.0 ? [0.0, 0.75, 1.5, 2.0, 2.75, 3.5] : [0.0, 0.75, 1.5]
    for off in pats {
        addNote(TR_HORNS_STAC, N(h1), beat: b0 + off, dur: 0.35, vel: 104)
        addNote(TR_HORNS_STAC, N(h2), beat: b0 + off, dur: 0.35, vel: 98)
        addNote(TR_CELLOS, N(h1) - 12, beat: b0 + off, dur: 0.40, vel: 104)
    }
    addNote(TR_TIMPANI, N(h1) - 12, beat: b0, dur: 0.5, vel: 112)
    addNote(TR_TIMPANI, N(h1) - 12, beat: b0 + 1.5, dur: 0.4, vel: 104)
}

let s5Violins: [(Double, String, Double, Int)] = [
    (41.0, "D6", 1.5, 116), (42.5, "F6", 0.5, 114), (43.0, "A6", 1.5, 122), (44.5, "G6", 0.5, 114),
    (45.0, "F6", 1.5, 116), (46.5, "C6", 0.5, 110), (47.0, "A6", 1.5, 122), (48.5, "G6", 0.5, 116),
    (49.0, "Bb5",1.0, 114), (50.0, "D6", 1.4, 120)
]
for (b, n, d, v) in s5Violins {
    addNote(TR_VIOLINS, N(n), beat: b, dur: d, vel: v)
    addNote(TR_VIOLINS, N(n) - 12, beat: b, dur: d, vel: v - 12)
    addNote(TR_TRUMPETS, N(n) - 12, beat: b, dur: d, vel: v - 14)
}

// Sharp cutoff at Beat 51.4 (25.7s) -> 0.3s BREATHLESS CATHEDRAL REVERB SUSPENSION!

// ============================================================================
// SHOT 6 (26.0-32.0s, Beats 52-64): GRAVITATIONAL SINGULARITY BLACK HOLE!
// CHILLS MOMENT: Lone haunting Celesta ping + deep sub-bass -> MONUMENTAL CRESCENDO!
// ============================================================================
// Beat 52.0 (26.00s): Haunting lone Celesta + deep Tuba/Cello gravitational hum!
addNote(TR_CELESTA, N("A6"), beat: 52.0, dur: 2.0, vel: 78)
addNote(TR_CELESTA, N("E6"), beat: 53.0, dur: 2.0, vel: 72)
addNote(TR_TUBA, N("E1"), beat: 52.0, dur: 4.0, vel: 86)
addNote(TR_TUBA, N("A1"), beat: 56.0, dur: 8.0, vel: 122)

addExpr(TR_VIOLINS, fromBeat: 53, toBeat: 63.8, fromVal: 55, toVal: 127, steps: 24)
addExpr(TR_CELLOS, fromBeat: 52, toBeat: 63.8, fromVal: 60, toVal: 127, steps: 24)
addExpr(TR_HORNS_LEG, fromBeat: 54, toBeat: 63.8, fromVal: 68, toVal: 127, steps: 20)
addExpr(TR_TROMBONES, fromBeat: 55, toBeat: 63.8, fromVal: 70, toVal: 127, steps: 20)
addExpr(TR_TRUMPETS, fromBeat: 57, toBeat: 63.8, fromVal: 82, toVal: 127, steps: 16)

addChord(TR_CELLOS, ["E2", "Bb2", "G3"], beat: 52.0, dur: 4.0, vel: 84)
addChord(TR_CELLOS, ["A1", "E2", "A2", "D3"], beat: 56.0, dur: 4.0, vel: 112)
addChord(TR_CELLOS, ["A1", "E2", "A2", "C#3"], beat: 60.0, dur: 4.0, vel: 124)

// Relentless accelerating chromatic orchestral spiral into the event horizon!
let bhClimb: [String] = [
    "E5","G5","Bb5","D6","E6","D6","Bb5","G5",
    "A4","D5","E5","G5","A5","D6","E6","G6",
    "A4","C#5","E5","G5","A5","C#6","E6","G6",
    "A5","B5","C#6","D6","E6","F#6","G6","A6",
    "B5","C#6","D6","E6","F#6","G#6","A6","B6"
]
for (i, ns) in bhClimb.enumerated() {
    let b = 54.0 + Double(i) * 0.25
    if b >= 64.0 { break }
    let u = Double(i) / Double(bhClimb.count - 1)
    let vel = Int(72.0 + 52.0 * u)
    addNote(TR_VIOLINS, N(ns), beat: b, dur: 0.30, vel: vel, humanize: 0.002)
    if i >= 12 { addNote(TR_FLUTE, N(ns), beat: b, dur: 0.28, vel: vel - 8, humanize: 0.002) }
    if i % 2 == 0 { addNote(TR_PIANO, N(ns), beat: b, dur: 0.42, vel: vel - 4, humanize: 0.002) }
}

addChord(TR_HORNS_LEG, ["E4", "Bb4"], beat: 54.0, dur: 2.0, vel: 96)
addChord(TR_HORNS_LEG, ["D4", "A4"],  beat: 56.0, dur: 4.0, vel: 114)
addChord(TR_HORNS_LEG, ["E4", "C#5"], beat: 60.0, dur: 4.0, vel: 126)

addChord(TR_TROMBONES, ["G3", "Bb3", "E4"], beat: 55.0, dur: 1.0, vel: 100)
addChord(TR_TROMBONES, ["A3", "D4", "E4"],  beat: 56.0, dur: 4.0, vel: 114)
addChord(TR_TROMBONES, ["A3", "C#4", "E4"], beat: 60.0, dur: 4.0, vel: 126)

addNote(TR_TRUMPETS, N("A5"),  beat: 57.0, dur: 3.0, vel: 114)
addNote(TR_TRUMPETS, N("B5"),  beat: 60.0, dur: 1.5, vel: 122)
addNote(TR_TRUMPETS, N("C#6"), beat: 61.5, dur: 2.5, vel: 127)

// Monumental accelerating Timpani roll + Harp glissando right into 32.00s!
addTimpaniRoll("A2", startBeat: 56.0, durBeats: 4.0, velStart: 62, velEnd: 110, density: 4.0)
addTimpaniRoll("A2", startBeat: 60.0, durBeats: 4.0, velStart: 98, velEnd: 127, density: 6.0)
addHarpGliss(["A3","B3","C#4","D4","E4","F#4","G4","A4","B4","C#5","D5","E5","F#5","G5","A5","B5","C#6","D6"],
             startBeat: 61.5, totalBeats: 2.4, velStart: 88, velEnd: 126)

// ============================================================================
// SHOT 7 (32.0-38.5s, Beats 64-77): D MAJOR SUPERNOVA & MANDELBULB MACRO FLYBY!
// MAXIMUM SYMPHONIC EUPHORIA — Tubular Bells + Full Brass + Soaring Violins + Crashes!
// ============================================================================
addExpr(TR_VIOLINS, fromBeat: 64, toBeat: 77, fromVal: 124, toVal: 127, steps: 6)
addExpr(TR_CELLOS, fromBeat: 64, toBeat: 77, fromVal: 122, toVal: 126, steps: 6)
addExpr(TR_HORNS_LEG, fromBeat: 64, toBeat: 77, fromVal: 122, toVal: 126, steps: 6)
addExpr(TR_TRUMPETS, fromBeat: 64, toBeat: 77, fromVal: 122, toVal: 127, steps: 6)
addExpr(TR_TROMBONES, fromBeat: 64, toBeat: 77, fromVal: 120, toVal: 125, steps: 6)

// SUPERNOVA IMPACT AT 32.00s (Beat 64) + SHOT 7B CUT AT 35.5s (Beat 71)!
addNote(TR_PERC, 49, beat: 64.0, dur: 4.0, vel: 126)
addNote(TR_PERC, 57, beat: 64.0, dur: 4.0, vel: 120)
addNote(TR_PERC, 36, beat: 64.0, dur: 1.0, vel: 126)
addNote(TR_TIMPANI, N("D3"), beat: 64.0, dur: 1.5, vel: 127)
addNote(TR_BELLS, N("D5"), beat: 64.0, dur: 3.5, vel: 112) // Cathedral Bell!
addNote(TR_BELLS, N("A5"), beat: 68.0, dur: 3.0, vel: 104)
addNote(TR_BELLS, N("F#5"),beat: 71.0, dur: 3.0, vel: 106)

let s7Bass: [(Double, Double, String, [String], [String])] = [
    (64.0, 4.0, "D1", ["D2","A2","D3","F#3"], ["D3","A3","D4"]),
    (68.0, 3.0, "G1", ["G2","D3","G3","B3"],  ["G3","B3","D4"]),
    (71.0, 3.0, "B1", ["B2","F#3","B3","D4"], ["F#3","B3","D4"]),
    (74.0, 3.0, "A1", ["A2","E3","A3","C#4"], ["E3","A3","C#4"])
]
for (b, d, tubaN, celloCh, trombCh) in s7Bass {
    addNote(TR_TUBA, N(tubaN), beat: b, dur: d, vel: 118)
    addChord(TR_CELLOS, celloCh, beat: b, dur: d, vel: 116)
    addChord(TR_TROMBONES, trombCh, beat: b, dur: d, vel: 114)
}

let s7Melody: [(Double, String, Double, Int)] = [
    (64.0, "D6",  1.5, 126), (65.5, "F#6", 0.5, 122), (66.0, "A6",  1.5, 127), (67.5, "G6",  0.5, 120),
    (68.0, "F#6", 1.5, 124), (69.5, "D6",  0.5, 118), (70.0, "B5",  1.0, 120),
    (71.0, "F#6", 1.5, 126), (72.5, "E6",  0.5, 120), (73.0, "D6",  1.0, 122),
    (74.0, "E6",  1.0, 124), (75.0, "F#6", 1.0, 126), (76.0, "A6",  1.0, 127)
]
for (b, n, d, v) in s7Melody {
    addNote(TR_VIOLINS, N(n), beat: b, dur: d, vel: v)
    addNote(TR_VIOLINS, N(n) - 12, beat: b, dur: d, vel: v - 8)
    addNote(TR_FLUTE, N(n), beat: b, dur: d, vel: v - 14)
}

let s7Trumpets: [(Double, String, Double, Int)] = [
    (64.0, "D5", 1.5, 122), (65.5, "F#5",0.5, 118), (66.0, "A5", 2.0, 124),
    (68.0, "G5", 1.5, 120), (69.5, "F#5",0.5, 116), (70.0, "G5", 1.0, 120),
    (71.0, "F#5",2.0, 122), (73.0, "D5", 1.0, 118), (74.0, "A5", 2.0, 124), (76.0, "C#6",1.0, 126)
]
for (b, n, d, v) in s7Trumpets { addNote(TR_TRUMPETS, N(n), beat: b, dur: d, vel: v) }

let s7Horns: [(Double, String, Double, Int)] = [
    (64.0, "A4", 2.0, 118), (66.0, "F#4",1.0, 114), (67.0, "A4", 1.0, 120),
    (68.0, "B4", 2.0, 120), (70.0, "D5", 1.0, 122),
    (71.0, "D5", 2.0, 120), (73.0, "B4", 1.0, 118), (74.0, "C#5",2.0, 122), (76.0, "E5", 1.0, 124)
]
for (b, n, d, v) in s7Horns {
    addNote(TR_HORNS_LEG, N(n), beat: b, dur: d, vel: v)
    addNote(TR_HORNS_LEG, N(n) - 12, beat: b, dur: d, vel: v - 16)
}

for (b, ch) in [(64.0,["D3","A3","D4","F#4","A4","D5"]), (68.0,["G2","D3","G3","B3","D4","G4"]),
                (71.0,["B2","F#3","B3","D4","F#4","B4"]), (74.0,["A2","E3","A3","C#4","E4","A4"])] {
    addCC(TR_PIANO, cc: 64, val: 115, beat: b)
    addChord(TR_PIANO, ch, beat: b, dur: 2.8, vel: 110, strum: 0.03)
    addCC(TR_PIANO, cc: 64, val: 0, beat: b + 2.92)
}
addHarpGliss(["D4","F#4","A4","D5","F#5","A5","D6","F#6"], startBeat: 64.0, totalBeats: 1.0, velStart: 96, velEnd: 122)
addHarpGliss(["G4","B4","D5","F#5","G5","B5","D6","G6"], startBeat: 68.0, totalBeats: 1.0, velStart: 96, velEnd: 122)
addHarpGliss(["B3","D4","F#4","A4","B4","D5","F#5","B5","D6"], startBeat: 71.0, totalBeats: 1.0, velStart: 96, velEnd: 120)

for (b, n, v) in [(64.0,"D3",127),(66.0,"A2",114),(68.0,"G2",122),(70.0,"D3",114),(71.0,"B2",120),(74.0,"A2",120)] {
    addNote(TR_TIMPANI, N(n), beat: b, dur: 0.7, vel: v)
    addNote(TR_PERC, 36, beat: b, dur: 0.5, vel: max(70, v - 16))
}
addNote(TR_PERC, 49, beat: 71.0, dur: 3.0, vel: 108)
addTimpaniRoll("A2", startBeat: 75.0, durBeats: 2.0, velStart: 98, velEnd: 126, density: 5.0)

// ============================================================================
// SHOT 8 (38.5-43.0s, Beats 77-86): MIRROR OCEAN & VOLUMETRIC AURORA SKY
// Majestic luminous arrival (Gmaj7 -> A6 -> Dmaj9) gracefully exhaling!
// ============================================================================
addNote(TR_PERC, 49, beat: 77.0, dur: 4.5, vel: 116)
addNote(TR_PERC, 36, beat: 77.0, dur: 1.0, vel: 110)
addNote(TR_TIMPANI, N("G2"), beat: 77.0, dur: 1.5, vel: 120)
addNote(TR_TIMPANI, N("D3"), beat: 82.0, dur: 2.0, vel: 116)
addNote(TR_BELLS, N("D5"), beat: 82.0, dur: 4.0, vel: 96)

addExpr(TR_VIOLINS, fromBeat: 77, toBeat: 86, fromVal: 122, toVal: 92, steps: 16)
addExpr(TR_CELLOS, fromBeat: 77, toBeat: 86, fromVal: 118, toVal: 88, steps: 16)
addExpr(TR_HORNS_LEG, fromBeat: 77, toBeat: 86, fromVal: 116, toVal: 78, steps: 16)
addExpr(TR_TRUMPETS, fromBeat: 77, toBeat: 84, fromVal: 112, toVal: 20, steps: 12)
addExpr(TR_TROMBONES, fromBeat: 77, toBeat: 85, fromVal: 106, toVal: 25, steps: 12)

addNote(TR_TUBA, N("G1"), beat: 77.0, dur: 5.0, vel: 108)
addNote(TR_TUBA, N("D1"), beat: 82.0, dur: 8.0, vel: 96)
addChord(TR_TROMBONES, ["G3","B3","D4"], beat: 77.0, dur: 5.0, vel: 102)
addChord(TR_TROMBONES, ["D3","A3","D4"], beat: 82.0, dur: 5.0, vel: 90)
addChord(TR_CELLOS, ["G2","D3","G3","B3"], beat: 77.0, dur: 5.0, vel: 108)
addChord(TR_CELLOS, ["D2","A2","D3","F#3"], beat: 82.0, dur: 6.0, vel: 98)

addNote(TR_TRUMPETS, N("D6"), beat: 77.0, dur: 3.0, vel: 112)
addNote(TR_TRUMPETS, N("A5"), beat: 80.0, dur: 2.0, vel: 96)
addNote(TR_VIOLINS, N("B5"), beat: 77.0, dur: 2.5, vel: 116)
addNote(TR_VIOLINS, N("D6"), beat: 79.5, dur: 2.5, vel: 114)
addChord(TR_VIOLINS, ["D5","F#5","A5","D6"], beat: 82.0, dur: 6.0, vel: 102)

addNote(TR_HORNS_LEG, N("F#4"), beat: 82.0, dur: 2.0, vel: 102)
addNote(TR_HORNS_LEG, N("E4"),  beat: 84.0, dur: 2.0, vel: 90)

addHarpGliss(["G3","B3","D4","F#4","A4","B4","D5","F#5","A5","D6"], startBeat: 81.5, totalBeats: 2.4, velStart: 88, velEnd: 68)

// ============================================================================
// SHOT 9 (43.0-50.0s, Beats 86-100): CLOSING MIRROR WATER & GEMINI 4 NEON
// Poetic rhyme with Shot 1: Reborn D Major Celesta/Piano motif + warm Strings fade!
// ============================================================================
addExpr(TR_VIOLINS, fromBeat: 86, toBeat: 98.5, fromVal: 92, toVal: 12, steps: 24)
addExpr(TR_CELLOS, fromBeat: 86, toBeat: 98.5, fromVal: 86, toVal: 10, steps: 24)
addExpr(TR_HORNS_LEG, fromBeat: 86, toBeat: 93.0, fromVal: 78, toVal: 14, steps: 14)

addNote(TR_HORNS_LEG, N("D4"), beat: 86.0, dur: 5.5, vel: 78)
addChord(TR_CELLOS, ["D2","A2","D3"], beat: 88.0, dur: 10.5, vel: 68)
addChord(TR_VIOLINS, ["D5","F#5","A5","E6"], beat: 88.0, dur: 10.5, vel: 66)

addNote(TR_FLUTE, N("A5"),  beat: 86.5, dur: 2.0, vel: 68)
addNote(TR_FLUTE, N("F#5"), beat: 88.5, dur: 2.0, vel: 58)
addNote(TR_FLUTE, N("D5"),  beat: 90.5, dur: 4.5, vel: 48)

addCC(TR_PIANO, cc: 64, val: 120, beat: 86.5)
let codaMotif: [(Double, String, Double, Int)] = [
    (86.5, "D5", 2.0, 72), (87.25,"A5", 2.0, 66), (88.5, "F#5",2.0, 62), (89.75,"E5", 2.2, 56),
    (91.5, "D5", 5.5, 52), (92.25,"A5", 5.0, 48), (93.0, "F#6",4.5, 44), (94.0, "D6", 4.0, 40)
]
for (b, n, d, v) in codaMotif {
    addNote(TR_CELESTA, N(n), beat: b, dur: d, vel: v)
    addNote(TR_PIANO, N(n) - 12, beat: b, dur: d, vel: max(28, v - 8))
}
addNote(TR_TIMPANI, N("D2"), beat: 93.0, dur: 3.0, vel: 44)

events.sort { a, b in
    if a.time != b.time { return a.time < b.time }
    if a.kind == .noteOff && b.kind != .noteOff { return true }
    return false
}

// ============================================================================
// OFFLINE STUDIO ORCHESTRA RENDERER (48kHz Stereo Float CAF)
// ============================================================================
let sampleRate: Double = 48000.0
let totalDuration: Double = 50.0
let totalFrames = AVAudioFramePosition(sampleRate * totalDuration)
let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 2)!

let engine = AVAudioEngine()
let hallBus = AVAudioMixerNode()
let dryBus  = AVAudioMixerNode()
let hallReverb = AVAudioUnitReverb()
hallReverb.loadFactoryPreset(.cathedral)
hallReverb.wetDryMix = 40.0
let dryReverb = AVAudioUnitReverb()
dryReverb.loadFactoryPreset(.largeHall2)
dryReverb.wetDryMix = 18.0

engine.attach(hallBus); engine.attach(dryBus)
engine.attach(hallReverb); engine.attach(dryReverb)
engine.connect(hallBus, to: hallReverb, format: nil)
engine.connect(hallReverb, to: engine.mainMixerNode, format: nil)
engine.connect(dryBus, to: dryReverb, format: nil)
engine.connect(dryReverb, to: engine.mainMixerNode, format: nil)
engine.mainMixerNode.outputVolume = 0.50

struct TrackConfig {
    let name: String; let path: String?; let dlsBankMSB: UInt8; let dlsProgram: UInt8
    let channel: UInt8; let pan: Float; let vol: Float; let useHall: Bool
}

let logicBase = "/Library/Application Support/Logic/Sampler Instruments"
let dlsURL = URL(fileURLWithPath: "/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls")

let trackConfigs: [TrackConfig] = [
    TrackConfig(name: "Violins",    path: "\(logicBase)/09 Orchestral/09 Strings/String Ensemble.exs",        dlsBankMSB: 0x79, dlsProgram: 48, channel: 0, pan: -0.35, vol: 1.05, useHall: true),
    TrackConfig(name: "Cellos",     path: "\(logicBase)/09 Orchestral/09 Strings/String Ensemble.exs",        dlsBankMSB: 0x79, dlsProgram: 48, channel: 0, pan:  0.30, vol: 1.02, useHall: true),
    TrackConfig(name: "Horns Leg",  path: "\(logicBase)/09 Orchestral/02 Brass/French Horns Legato.exs",      dlsBankMSB: 0x79, dlsProgram: 60, channel: 0, pan: -0.20, vol: 0.94, useHall: true),
    TrackConfig(name: "Horns Stac", path: "\(logicBase)/09 Orchestral/02 Brass/French Horns Staccato.exs",    dlsBankMSB: 0x79, dlsProgram: 60, channel: 0, pan: -0.18, vol: 0.88, useHall: false),
    TrackConfig(name: "Trumpets",   path: "\(logicBase)/09 Orchestral/02 Brass/Trumpets Legato.exs",          dlsBankMSB: 0x79, dlsProgram: 56, channel: 0, pan:  0.22, vol: 0.70, useHall: true),
    TrackConfig(name: "Trombones",  path: "\(logicBase)/09 Orchestral/02 Brass/Trombones Legato.exs",         dlsBankMSB: 0x79, dlsProgram: 57, channel: 0, pan:  0.34, vol: 0.76, useHall: true),
    TrackConfig(name: "Tuba",       path: "\(logicBase)/09 Orchestral/02 Brass/Tuba Solo Legato.exs",         dlsBankMSB: 0x79, dlsProgram: 58, channel: 0, pan:  0.14, vol: 0.86, useHall: false),
    TrackConfig(name: "Flute",      path: "\(logicBase)/09 Orchestral/01 Woodwinds/Flute Solo Legato.exs",    dlsBankMSB: 0x79, dlsProgram: 73, channel: 0, pan: -0.14, vol: 0.74, useHall: true),
    TrackConfig(name: "Clarinet",   path: "\(logicBase)/09 Orchestral/01 Woodwinds/Clarinet Solo Legato.exs", dlsBankMSB: 0x79, dlsProgram: 71, channel: 0, pan:  0.14, vol: 0.72, useHall: true),
    TrackConfig(name: "Piano",      path: nil,                                                                dlsBankMSB: 0x79, dlsProgram: 0,  channel: 0, pan:  0.00, vol: 0.54, useHall: false),
    TrackConfig(name: "Harp",       path: nil,                                                                dlsBankMSB: 0x79, dlsProgram: 46, channel: 0, pan: -0.45, vol: 0.70, useHall: true),
    TrackConfig(name: "Celesta",    path: nil,                                                                dlsBankMSB: 0x79, dlsProgram: 8,  channel: 0, pan:  0.42, vol: 0.58, useHall: true),
    TrackConfig(name: "Timpani",    path: nil,                                                                dlsBankMSB: 0x79, dlsProgram: 47, channel: 0, pan: -0.26, vol: 0.66, useHall: false),
    TrackConfig(name: "Percussion", path: nil,                                                                dlsBankMSB: 0x78, dlsProgram: 0,  channel: 9, pan:  0.05, vol: 0.48, useHall: true),
    TrackConfig(name: "Bells",      path: nil,                                                                dlsBankMSB: 0x79, dlsProgram: 14, channel: 0, pan:  0.28, vol: 0.56, useHall: true)
]

var samplers: [AVAudioUnitSampler] = []
for cfg in trackConfigs {
    let s = AVAudioUnitSampler()
    engine.attach(s)
    engine.connect(s, to: cfg.useHall ? hallBus : dryBus, format: nil)
    s.pan = cfg.pan
    s.overallGain = 20.0 * log10(max(0.01, cfg.vol))
    samplers.append(s)
}

let sliceFrames: AVAudioFrameCount = 128
try engine.enableManualRenderingMode(.offline, format: format, maximumFrameCount: sliceFrames)
try engine.start()

for (i, cfg) in trackConfigs.enumerated() {
    if let p = cfg.path {
        try samplers[i].loadInstrument(at: URL(fileURLWithPath: p))
    } else {
        try samplers[i].loadSoundBankInstrument(at: dlsURL, program: cfg.dlsProgram, bankMSB: cfg.dlsBankMSB, bankLSB: 0)
    }
}

print("All 15 Director's Cut orchestral instruments loaded! Rendering \(totalDuration)s (\(events.count) MIDI events)...")
let outURL = URL(fileURLWithPath: "gemini_neon/out/orchestra_raw.caf")
let outFile = try AVAudioFile(forWriting: outURL, settings: engine.manualRenderingFormat.settings)
let buffer = AVAudioPCMBuffer(pcmFormat: engine.manualRenderingFormat, frameCapacity: sliceFrames)!
var evIdx = 0
var renderedFrames: AVAudioFramePosition = 0

while renderedFrames < totalFrames {
    let nextTime = Double(renderedFrames + AVAudioFramePosition(sliceFrames)) / sampleRate
    while evIdx < events.count && events[evIdx].time < nextTime {
        let ev = events[evIdx]
        let ch = trackConfigs[ev.track].channel
        switch ev.kind {
        case .noteOn:  samplers[ev.track].startNote(ev.a, withVelocity: ev.b, onChannel: ch)
        case .noteOff: samplers[ev.track].stopNote(ev.a, onChannel: ch)
        case .cc:      samplers[ev.track].sendController(ev.a, withValue: ev.b, onChannel: ch)
        }
        evIdx += 1
    }
    let nFrames = AVAudioFrameCount(min(AVAudioFramePosition(sliceFrames), totalFrames - renderedFrames))
    let status = try engine.renderOffline(nFrames, to: buffer)
    guard status == .success else { fatalError("Offline render failed") }
    try outFile.write(from: buffer)
    renderedFrames += AVAudioFramePosition(buffer.frameLength)
}
engine.stop()
print("Rendered 50.0s Director's Cut Orchestra cleanly!")
