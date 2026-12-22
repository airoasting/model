import Foundation
import AVFoundation

struct NoteEvent: Decodable {
    let t: Double
    let dur: Double
    let note: UInt8
    let vel: UInt8
}

struct CCEvent: Decodable {
    let t: Double
    let val: UInt8
}

struct StemData: Decodable {
    let exs: String
    let notes: [NoteEvent]
    let cc11: [CCEvent]
    let cc1: [CCEvent]
}

struct MetaData: Decodable {
    let total_dur: Double
}

struct ScoreData: Decodable {
    let meta: MetaData
    let stems: [String: StemData]
}

struct MidiCmd {
    let sampleTime: Int64
    let kind: Int // 0 = cc11, 1 = cc1, 2 = noteOff, 3 = noteOn (noteOff before noteOn on tie)
    let a: UInt8
    let b: UInt8
}

func writeWAV(url: URL, left: [Float], right: [Float], sampleRate: Double) throws {
    let fmt = AVAudioFormat(commonFormat: .pcmFormatFloat32, sampleRate: sampleRate, channels: 2, interleaved: false)!
    let frameCount = AVAudioFrameCount(left.count)
    let buf = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: frameCount)!
    buf.frameLength = frameCount
    let cd = buf.floatChannelData!
    left.withUnsafeBufferPointer { src in cd[0].update(from: src.baseAddress!, count: left.count) }
    right.withUnsafeBufferPointer { src in cd[1].update(from: src.baseAddress!, count: right.count) }
    let file = try AVAudioFile(forWriting: url, settings: fmt.settings, commonFormat: .pcmFormatFloat32, interleaved: false)
    try file.write(from: buf)
}

func renderStem(name: String, stem: StemData, totalDur: Double, outDir: URL, sampleRate: Double) throws {
    if stem.notes.isEmpty { return }
    let totalFrames = Int64((totalDur * sampleRate).rounded())
    var cmds: [MidiCmd] = []
    cmds.reserveCapacity(stem.notes.count * 2 + stem.cc11.count + stem.cc1.count)

    for ev in stem.cc11 {
        let s = max(0, min(totalFrames - 1, Int64((ev.t * sampleRate).rounded())))
        cmds.append(MidiCmd(sampleTime: s, kind: 0, a: 11, b: ev.val))
    }
    for ev in stem.cc1 {
        let s = max(0, min(totalFrames - 1, Int64((ev.t * sampleRate).rounded())))
        cmds.append(MidiCmd(sampleTime: s, kind: 1, a: 1, b: ev.val))
    }
    for n in stem.notes {
        let sOn = max(0, min(totalFrames - 2, Int64((n.t * sampleRate).rounded())))
        let sOff = max(sOn + 1, min(totalFrames - 1, Int64(((n.t + n.dur) * sampleRate).rounded())))
        cmds.append(MidiCmd(sampleTime: sOn, kind: 3, a: n.note, b: n.vel))
        cmds.append(MidiCmd(sampleTime: sOff, kind: 2, a: n.note, b: 0))
    }
    cmds.sort {
        if $0.sampleTime != $1.sampleTime { return $0.sampleTime < $1.sampleTime }
        return $0.kind < $1.kind
    }

    let engine = AVAudioEngine()
    let sampler = AVAudioUnitSampler()
    engine.attach(sampler)
    let fmt = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 2)!
    engine.connect(sampler, to: engine.mainMixerNode, format: fmt)

    let maxChunk: AVAudioFrameCount = 1024
    try engine.enableManualRenderingMode(.offline, format: fmt, maximumFrameCount: maxChunk)
    try engine.start()
    if stem.exs.hasPrefix("gm:") { // macOS 기본 음원의 프로그램 번호
        try sampler.loadSoundBankInstrument(at: URL(fileURLWithPath: "/System/Library/Components/CoreAudio.component/Contents/Resources/gs_instruments.dls"), program: UInt8(stem.exs.dropFirst(3))!, bankMSB: 0x79, bankLSB: 0)
    } else { try sampler.loadInstrument(at: URL(fileURLWithPath: stem.exs)) }
    sampler.sendController(7, withValue: 115, onChannel: 0)
    sampler.sendController(11, withValue: 100, onChannel: 0)

    var left = [Float](repeating: 0, count: Int(totalFrames))
    var right = [Float](repeating: 0, count: Int(totalFrames))
    let buf = AVAudioPCMBuffer(pcmFormat: fmt, frameCapacity: maxChunk)!

    var curFrame: Int64 = 0
    var idx = 0
    var peak: Float = 0

    while curFrame < totalFrames {
        // Dispatch all events up to curFrame
        while idx < cmds.count && cmds[idx].sampleTime <= curFrame {
            let c = cmds[idx]
            switch c.kind {
            case 0: sampler.sendController(11, withValue: c.b, onChannel: 0)
            case 1: sampler.sendController(1, withValue: c.b, onChannel: 0)
            case 2: sampler.stopNote(c.a, onChannel: 0)
            case 3: sampler.startNote(c.a, withVelocity: c.b, onChannel: 0)
            default: break
            }
            idx += 1
        }
        // Render chunk sized up to next event (sub-block accurate!)
        let nextEvt = idx < cmds.count ? cmds[idx].sampleTime : totalFrames
        let want = max(1, min(Int64(maxChunk), min(nextEvt - curFrame, totalFrames - curFrame)))
        let st = try engine.renderOffline(AVAudioFrameCount(want), to: buf)
        if st == .success, let cd = buf.floatChannelData {
            let n = Int(buf.frameLength)
            let base = Int(curFrame)
            for i in 0..<n {
                let l = cd[0][i]
                let r = cd[1][i]
                left[base + i] = l
                right[base + i] = r
                let a = max(abs(l), abs(r))
                if a > peak { peak = a }
            }
            curFrame += Int64(n)
        } else if st == .cannotDoInCurrentContext {
            continue
        } else {
            break
        }
    }
    engine.stop()

    let outURL = outDir.appendingPathComponent("\(name).wav")
    try writeWAV(url: outURL, left: left, right: right, sampleRate: sampleRate)
    print(String(format: "Rendered %-12s peak=%.4f  notes=%d", (name as NSString).utf8String!, peak, stem.notes.count))
}

let args = CommandLine.arguments
let scorePath = args.count > 1 ? args[1] : "score.json"
let outPath = args.count > 2 ? args[2] : "stems"

let data = try Data(contentsOf: URL(fileURLWithPath: scorePath))
let score = try JSONDecoder().decode(ScoreData.self, from: data)
let outDir = URL(fileURLWithPath: outPath)
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

let sampleRate = 48000.0
for name in score.stems.keys.sorted() {
    if let stem = score.stems[name] {
        try renderStem(name: name, stem: stem, totalDur: score.meta.total_dur, outDir: outDir, sampleRate: sampleRate)
    }
}
print("ALL STEMS RENDERED!")
