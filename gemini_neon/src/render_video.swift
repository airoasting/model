import Foundation
import Metal
import AVFoundation
import Accelerate
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

// ============================================================================
// GEMINI 4 NEON — Native Apple M4 Metal 60fps Music Video Renderer
// Reads mastered orchestral WAV -> vDSP FFT -> 4-Pass HDR Metal GPU -> MP4
// ============================================================================

let WIDTH  = 1920
let HEIGHT = 1080
let FPS    = 60
let DURATION: Double = 50.0
let TOTAL_FRAMES = Int(DURATION * Double(FPS)) // 3000 frames
let NUM_PARTICLES = 36000

struct Uniforms {
    var time: Float
    var duration: Float
    var width: Float
    var height: Float
    var subBass: Float
    var lowMid: Float
    var highMid: Float
    var brilliance: Float
    var rms: Float
    var onset: Float
    var beatPhase: Float
    var barPhase: Float
    var titleAlpha: Float
    var titleReveal: Float
    var titleMode: Float
    var emblemAlpha: Float = 0
}

struct AudioFrame {
    var subBass: Float
    var lowMid: Float
    var highMid: Float
    var brilliance: Float
    var rms: Float
    var onset: Float
}

// ============================================================================
// 1. SAMPLE-ACCURATE 60FPS vDSP 6-BAND FFT AUDIO ANALYZER
// ============================================================================
func analyzeAudio(wavPath: String) throws -> [AudioFrame] {
    let file = try AVAudioFile(forReading: URL(fileURLWithPath: wavPath))
    let sr = file.processingFormat.sampleRate
    let totalSamples = Int(file.length)
    let buf = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(totalSamples))!
    try file.read(into: buf)

    let ch0 = buf.floatChannelData![0]
    let ch1 = buf.floatChannelData![1]
    var mono = [Float](repeating: 0, count: totalSamples)
    for i in 0..<totalSamples {
        mono[i] = 0.5 * (ch0[i] + ch1[i])
    }

    let fftSize = 2048
    let log2n = vDSP_Length(log2(Float(fftSize)))
    guard let fftSetup = vDSP_create_fftsetup(log2n, FFTRadix(kFFTRadix2)) else {
        fatalError("Failed to create vDSP FFT setup")
    }
    defer { vDSP_destroy_fftsetup(fftSetup) }

    var window = [Float](repeating: 0, count: fftSize)
    vDSP_hann_window(&window, vDSP_Length(fftSize), Int32(vDSP_HANN_NORM))

    var realp = [Float](repeating: 0, count: fftSize / 2)
    var imagp = [Float](repeating: 0, count: fftSize / 2)
    var mags  = [Float](repeating: 0, count: fftSize / 2)
    var windowed = [Float](repeating: 0, count: fftSize)

    let binHz = Float(sr) / Float(fftSize)
    func bandAvg(_ loHz: Float, _ hiHz: Float) -> Float {
        let i0 = max(1, Int(loHz / binHz))
        let i1 = min(fftSize / 2 - 1, Int(hiHz / binHz))
        if i1 <= i0 { return 0 }
        var sum: Float = 0
        for i in i0...i1 { sum += mags[i] }
        return sum / Float(i1 - i0 + 1)
    }

    var rawFrames = [AudioFrame]()
    rawFrames.reserveCapacity(TOTAL_FRAMES)

    var maxSub: Float = 1e-4, maxLow: Float = 1e-4, maxHigh: Float = 1e-4, maxBril: Float = 1e-4, maxRms: Float = 1e-4
    var prevEnergy: Float = 0

    for f in 0..<TOTAL_FRAMES {
        let center = Int((Double(f) / Double(FPS)) * sr)
        let start = center - fftSize / 2
        var sumSq: Float = 0
        for i in 0..<fftSize {
            let idx = start + i
            let sample: Float = (idx >= 0 && idx < totalSamples) ? mono[idx] : 0
            windowed[i] = sample * window[i]
            sumSq += sample * sample
        }
        let rms = sqrt(sumSq / Float(fftSize))

        realp.withUnsafeMutableBufferPointer { rPtr in
            imagp.withUnsafeMutableBufferPointer { iPtr in
                var split = DSPSplitComplex(realp: rPtr.baseAddress!, imagp: iPtr.baseAddress!)
                windowed.withUnsafeBufferPointer { wPtr in
                    wPtr.baseAddress!.withMemoryRebound(to: DSPComplex.self, capacity: fftSize / 2) { cPtr in
                        vDSP_ctoz(cPtr, 2, &split, 1, vDSP_Length(fftSize / 2))
                    }
                }
                vDSP_fft_zrip(fftSetup, &split, 1, log2n, FFTDirection(kFFTDirection_Forward))
                vDSP_zvmags(&split, 1, &mags, 1, vDSP_Length(fftSize / 2))
            }
        }
        for i in 0..<(fftSize / 2) {
            mags[i] = sqrt(mags[i])
        }

        let sub  = bandAvg(28, 110)
        let low  = bandAvg(110, 420)
        let high = bandAvg(420, 2400)
        let bril = bandAvg(2400, 12000)

        let energy = sub * 0.35 + low * 0.3 + high * 0.25 + bril * 0.1
        let onset = max(0, energy - prevEnergy * 0.92)
        prevEnergy = prevEnergy * 0.72 + energy * 0.28

        maxSub  = max(maxSub, sub)
        maxLow  = max(maxLow, low)
        maxHigh = max(maxHigh, high)
        maxBril = max(maxBril, bril)
        maxRms  = max(maxRms, rms)

        rawFrames.append(AudioFrame(subBass: sub, lowMid: low, highMid: high, brilliance: bril, rms: rms, onset: onset))
    }

    // Normalize & apply musical attack/release smoothing
    var maxOnset: Float = 1e-4
    for af in rawFrames { maxOnset = max(maxOnset, af.onset) }

    var out = [AudioFrame]()
    out.reserveCapacity(TOTAL_FRAMES)
    var sSub: Float = 0, sLow: Float = 0, sHigh: Float = 0, sBril: Float = 0, sRms: Float = 0, sOn: Float = 0
    func smooth(_ cur: inout Float, _ target: Float, _ atk: Float, _ rel: Float) -> Float {
        let k = target > cur ? atk : rel
        cur = cur + (target - cur) * k
        return cur
    }

    for af in rawFrames {
        let nSub  = pow(min(1, af.subBass / maxSub), 0.75)
        let nLow  = pow(min(1, af.lowMid / maxLow), 0.75)
        let nHigh = pow(min(1, af.highMid / maxHigh), 0.75)
        let nBril = pow(min(1, af.brilliance / maxBril), 0.72)
        let nRms  = pow(min(1, af.rms / maxRms), 0.75)
        let nOn   = pow(min(1, af.onset / maxOnset), 0.70)

        out.append(AudioFrame(
            subBass:    smooth(&sSub,  nSub,  0.55, 0.14),
            lowMid:     smooth(&sLow,  nLow,  0.45, 0.12),
            highMid:    smooth(&sHigh, nHigh, 0.45, 0.14),
            brilliance: smooth(&sBril, nBril, 0.50, 0.16),
            rms:        smooth(&sRms,  nRms,  0.35, 0.10),
            onset:      smooth(&sOn,   nOn,   0.85, 0.20)
        ))
    }
    return out
}

// ============================================================================
// 2. ULTRA-CRISP CORETEXT WORDMARK TEXTURE ("GEMINI 4 NEON" — ONLY TEXT!)
// ============================================================================
func createTitleTexture(device: MTLDevice) -> MTLTexture {
    let bytesPerRow = WIDTH * 4
    var pixels = [UInt8](repeating: 0, count: HEIGHT * bytesPerRow)

    let cs = CGColorSpaceCreateDeviceRGB()
    let ctx = CGContext(
        data: &pixels,
        width: WIDTH,
        height: HEIGHT,
        bitsPerComponent: 8,
        bytesPerRow: bytesPerRow,
        space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!

    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)
    ctx.setAllowsFontSmoothing(true)
    ctx.setShouldSmoothFonts(true)

    // Sleek futuristic luxury display sans-serif (zero extra explanatory text!)
    let fontName = "AvenirNext-DemiBold" as CFString
    let font = CTFontCreateWithName(fontName, 118.0, nil)
    let text = "GEMINI 4 NEON" as CFString

    let attrs: [CFString: Any] = [
        kCTFontAttributeName: font,
        kCTForegroundColorAttributeName: CGColor(red: 1, green: 1, blue: 1, alpha: 1),
        kCTKernAttributeName: NSNumber(value: 26.0)
    ]
    let attrStr = CFAttributedStringCreate(kCFAllocatorDefault, text, attrs as CFDictionary)!
    let line = CTLineCreateWithAttributedString(attrStr)
    var ascent: CGFloat = 0, descent: CGFloat = 0, leading: CGFloat = 0
    let textW = CGFloat(CTLineGetTypographicBounds(line, &ascent, &descent, &leading))
    let textH = ascent - descent

    // Center perfectly inside 1920x1080
    let x = (CGFloat(WIDTH) - textW) * 0.5 + 13.0 // half-kern optical centering
    let y = (CGFloat(HEIGHT) - textH) * 0.5 + 4.0

    ctx.textPosition = CGPoint(x: x, y: y)
    CTLineDraw(line, ctx)

    let desc = MTLTextureDescriptor.texture2DDescriptor(
        pixelFormat: .rgba8Unorm,
        width: WIDTH,
        height: HEIGHT,
        mipmapped: false
    )
    desc.usage = [.shaderRead]
    let tex = device.makeTexture(descriptor: desc)!
    tex.replace(region: MTLRegionMake2D(0, 0, WIDTH, HEIGHT), mipmapLevel: 0, withBytes: pixels, bytesPerRow: bytesPerRow)
    return tex
}

// ============================================================================
// 2B. BLOWN-GLASS ELEMENT SYMBOL TEXTURE ("10 / Ne" — ZERO EXPLANATORY TEXT!)
// ============================================================================
func createElementEmblemTexture(device: MTLDevice) -> MTLTexture {
    let bytesPerRow = WIDTH * 4
    var pixels = [UInt8](repeating: 0, count: HEIGHT * bytesPerRow)

    let cs = CGColorSpaceCreateDeviceRGB()
    let ctx = CGContext(
        data: &pixels,
        width: WIDTH,
        height: HEIGHT,
        bitsPerComponent: 8,
        bytesPerRow: bytesPerRow,
        space: cs,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!

    ctx.setAllowsAntialiasing(true)
    ctx.setShouldAntialias(true)
    ctx.setAllowsFontSmoothing(true)
    ctx.setShouldSmoothFonts(true)

    // Sleek architectural rounded glass tube frame centered in 1920x1080 (480x480px)
    let boxSize: CGFloat = 460.0
    let boxRect = CGRect(
        x: (CGFloat(WIDTH) - boxSize) * 0.5,
        y: (CGFloat(HEIGHT) - boxSize) * 0.5,
        width: boxSize,
        height: boxSize
    )
    let path = CGPath(roundedRect: boxRect, cornerWidth: 36.0, cornerHeight: 36.0, transform: nil)
    ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.92))
    ctx.setLineWidth(7.5)
    ctx.addPath(path)
    ctx.strokePath()

    // Inner delicate double-tube hairline
    let innerRect = boxRect.insetBy(dx: 16.0, dy: 16.0)
    let innerPath = CGPath(roundedRect: innerRect, cornerWidth: 24.0, cornerHeight: 24.0, transform: nil)
    ctx.setStrokeColor(CGColor(red: 1, green: 1, blue: 1, alpha: 0.35))
    ctx.setLineWidth(2.5)
    ctx.addPath(innerPath)
    ctx.strokePath()

    // Atomic Number "10" cleanly in upper-left of element tile (CG y is bottom-up!)
    let numFont = CTFontCreateWithName("AvenirNext-Medium" as CFString, 64.0, nil)
    let numAttrs: [CFString: Any] = [
        kCTFontAttributeName: numFont,
        kCTForegroundColorAttributeName: CGColor(red: 1, green: 1, blue: 1, alpha: 0.95),
        kCTKernAttributeName: NSNumber(value: 4.0)
    ]
    let numStr = CFAttributedStringCreate(kCFAllocatorDefault, "10" as CFString, numAttrs as CFDictionary)!
    let numLine = CTLineCreateWithAttributedString(numStr)
    ctx.textPosition = CGPoint(x: boxRect.minX + 42.0, y: boxRect.maxY - 94.0)
    CTLineDraw(numLine, ctx)

    // Iconic Element Symbol "Ne" centered heroically inside the glass frame (zero words!)
    let symFont = CTFontCreateWithName("AvenirNext-DemiBold" as CFString, 218.0, nil)
    let symAttrs: [CFString: Any] = [
        kCTFontAttributeName: symFont,
        kCTForegroundColorAttributeName: CGColor(red: 1, green: 1, blue: 1, alpha: 1.0),
        kCTKernAttributeName: NSNumber(value: 6.0)
    ]
    let symStr = CFAttributedStringCreate(kCFAllocatorDefault, "Ne" as CFString, symAttrs as CFDictionary)!
    let symLine = CTLineCreateWithAttributedString(symStr)
    var asc: CGFloat = 0, desc: CGFloat = 0, lead: CGFloat = 0
    let symW = CGFloat(CTLineGetTypographicBounds(symLine, &asc, &desc, &lead))
    let symH = asc - desc
    ctx.textPosition = CGPoint(
        x: boxRect.midX - symW * 0.5 + 3.0,
        y: boxRect.midY - symH * 0.5 - 12.0
    )
    CTLineDraw(symLine, ctx)

    let descTex = MTLTextureDescriptor.texture2DDescriptor(
        pixelFormat: .rgba8Unorm,
        width: WIDTH,
        height: HEIGHT,
        mipmapped: false
    )
    descTex.usage = [.shaderRead]
    let tex = device.makeTexture(descriptor: descTex)!
    tex.replace(region: MTLRegionMake2D(0, 0, WIDTH, HEIGHT), mipmapLevel: 0, withBytes: pixels, bytesPerRow: bytesPerRow)
    return tex
}

func savePNG(bytes: UnsafeRawPointer, width: Int, height: Int, path: String) {
    let cs = CGColorSpaceCreateDeviceRGB()
    let provider = CGDataProvider(dataInfo: nil, data: bytes, size: width * height * 4, releaseData: { _, _, _ in })!
    let cgImg = CGImage(
        width: width,
        height: height,
        bitsPerComponent: 8,
        bitsPerPixel: 32,
        bytesPerRow: width * 4,
        space: cs,
        bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue),
        provider: provider,
        decode: nil,
        shouldInterpolate: false,
        intent: .defaultIntent
    )!
    let url = URL(fileURLWithPath: path)
    let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, cgImg, nil)
    CGImageDestinationFinalize(dest)
}

func smoothstep(_ e0: Float, _ e1: Float, _ x: Float) -> Float {
    let t = max(0, min(1, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)
}

// ============================================================================
// MAIN RENDER PIPELINE
// ============================================================================
let args = CommandLine.arguments
let isPreview = args.contains("--preview")

guard let device = MTLCreateSystemDefaultDevice(),
      let queue = device.makeCommandQueue() else {
    fatalError("No Metal GPU available")
}

print("GPU:", device.name, "| Mode:", isPreview ? "PREVIEW KEYFRAMES" : "FULL 60FPS MASTER RENDER")

let audioFrames = try analyzeAudio(wavPath: "gemini_neon/out/soundtrack.wav")
print("Analyzed \(audioFrames.count) audio FFT frames.")

let shaderSrc = try String(contentsOfFile: "gemini_neon/src/shaders.metal", encoding: .utf8)
let library = try device.makeLibrary(source: shaderSrc, options: nil)

let scenePSO     = try device.makeComputePipelineState(function: library.makeFunction(name: "sceneKernel")!)
let brightPSO    = try device.makeComputePipelineState(function: library.makeFunction(name: "brightExtractKernel")!)
let blurPSO      = try device.makeComputePipelineState(function: library.makeFunction(name: "blurKernel")!)
let compositePSO = try device.makeComputePipelineState(function: library.makeFunction(name: "compositeKernel")!)

// Additive HDR Particle Render Pipeline
let pDesc = MTLRenderPipelineDescriptor()
pDesc.vertexFunction = library.makeFunction(name: "particleVertex")
pDesc.fragmentFunction = library.makeFunction(name: "particleFragment")
pDesc.colorAttachments[0].pixelFormat = .rgba16Float
pDesc.colorAttachments[0].isBlendingEnabled = true
pDesc.colorAttachments[0].sourceRGBBlendFactor = .one
pDesc.colorAttachments[0].destinationRGBBlendFactor = .one
pDesc.colorAttachments[0].rgbBlendOperation = .add
pDesc.colorAttachments[0].sourceAlphaBlendFactor = .one
pDesc.colorAttachments[0].destinationAlphaBlendFactor = .one
let particlePSO = try device.makeRenderPipelineState(descriptor: pDesc)

func makeTex(_ w: Int, _ h: Int, _ fmt: MTLPixelFormat, _ usage: MTLTextureUsage, storage: MTLStorageMode = .private) -> MTLTexture {
    let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: fmt, width: w, height: h, mipmapped: false)
    d.usage = usage
    d.storageMode = storage
    return device.makeTexture(descriptor: d)!
}

let sceneTex  = makeTex(WIDTH, HEIGHT, .rgba16Float, [.shaderWrite, .shaderRead, .renderTarget])
let bloom1A   = makeTex(WIDTH / 2, HEIGHT / 2, .rgba16Float, [.shaderWrite, .shaderRead])
let bloom1B   = makeTex(WIDTH / 2, HEIGHT / 2, .rgba16Float, [.shaderWrite, .shaderRead])
let bloom2A   = makeTex(WIDTH / 4, HEIGHT / 4, .rgba16Float, [.shaderWrite, .shaderRead])
let bloom2B   = makeTex(WIDTH / 4, HEIGHT / 4, .rgba16Float, [.shaderWrite, .shaderRead])
let outTex    = makeTex(WIDTH, HEIGHT, .rgba8Unorm, [.shaderWrite, .shaderRead], storage: .shared)
let titleTex  = createTitleTexture(device: device)
let emblemTex = createElementEmblemTexture(device: device)

var frameBuffer = [UInt8](repeating: 0, count: WIDTH * HEIGHT * 4)

func dispatch2D(_ enc: MTLComputeCommandEncoder, _ pso: MTLComputePipelineState, _ w: Int, _ h: Int) {
    enc.setComputePipelineState(pso)
    let tg = MTLSize(width: 16, height: 16, depth: 1)
    let grid = MTLSize(width: w, height: h, depth: 1)
    enc.dispatchThreads(grid, threadsPerThreadgroup: tg)
}

func renderFrame(_ frameIdx: Int) {
    let t = Float(frameIdx) / Float(FPS)
    let af = audioFrames[min(frameIdx, audioFrames.count - 1)]

    // Opening title: 0.4s .. 5.35s | Closing title: 43.2s .. 49.6s (ONLY model name!)
    let openAlpha  = smoothstep(0.4, 1.3, t) * (1.0 - smoothstep(4.6, 5.35, t))
    let closeAlpha = smoothstep(43.2, 44.6, t) * (1.0 - smoothstep(48.0, 49.6, t))
    let titleAlpha = max(openAlpha, closeAlpha)
    let titleMode: Float = (t > 24.0) ? 1.0 : 0.0
    let titleReveal: Float = (t < 24.0)
        ? smoothstep(0.4, 4.8, t)
        : smoothstep(43.2, 48.2, t)

    // No mid-video text/symbols — only opening & closing GEMINI 4 NEON
    let emblemAlpha: Float = 0.0

    var u = Uniforms(
        time: t,
        duration: Float(DURATION),
        width: Float(WIDTH),
        height: Float(HEIGHT),
        subBass: af.subBass,
        lowMid: af.lowMid,
        highMid: af.highMid,
        brilliance: af.brilliance,
        rms: af.rms,
        onset: af.onset,
        beatPhase: fmod(t, 0.5) / 0.5,
        barPhase: fmod(t, 2.0) / 2.0,
        titleAlpha: titleAlpha,
        titleReveal: titleReveal,
        titleMode: titleMode,
        emblemAlpha: emblemAlpha
    )

    let cb = queue.makeCommandBuffer()!

    // Pass 1: HDR 3D Scene Raymarcher
    let enc1 = cb.makeComputeCommandEncoder()!
    enc1.setTexture(sceneTex, index: 0)
    enc1.setBytes(&u, length: MemoryLayout<Uniforms>.stride, index: 0)
    dispatch2D(enc1, scenePSO, WIDTH, HEIGHT)
    enc1.endEncoding()

    // Pass 2: 18,000 Additive 3D GPU Bokeh/Warp Particles directly onto HDR sceneTex
    let rp = MTLRenderPassDescriptor()
    rp.colorAttachments[0].texture = sceneTex
    rp.colorAttachments[0].loadAction = .load
    rp.colorAttachments[0].storeAction = .store
    let renc = cb.makeRenderCommandEncoder(descriptor: rp)!
    renc.setRenderPipelineState(particlePSO)
    renc.setVertexBytes(&u, length: MemoryLayout<Uniforms>.stride, index: 0)
    renc.drawPrimitives(type: .point, vertexStart: 0, vertexCount: NUM_PARTICLES)
    renc.endEncoding()

    // Pass 3: 2-Tier Cinema Pyramid HDR Bloom
    let enc3 = cb.makeComputeCommandEncoder()!
    // Extract bright -> bloom1A (half-res)
    enc3.setTexture(sceneTex, index: 0)
    enc3.setTexture(bloom1A, index: 1)
    dispatch2D(enc3, brightPSO, WIDTH / 2, HEIGHT / 2)

    // Blur 1 H & V
    var step1H = SIMD2<Float>(1.0 / Float(WIDTH / 2), 0)
    enc3.setTexture(bloom1A, index: 0)
    enc3.setTexture(bloom1B, index: 1)
    enc3.setBytes(&step1H, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
    dispatch2D(enc3, blurPSO, WIDTH / 2, HEIGHT / 2)

    var step1V = SIMD2<Float>(0, 1.0 / Float(HEIGHT / 2))
    enc3.setTexture(bloom1B, index: 0)
    enc3.setTexture(bloom1A, index: 1)
    enc3.setBytes(&step1V, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
    dispatch2D(enc3, blurPSO, WIDTH / 2, HEIGHT / 2)

    // Downsample/Extract -> bloom2A (quarter-res) & wide blur twice
    var step2H = SIMD2<Float>(1.5 / Float(WIDTH / 4), 0)
    enc3.setTexture(bloom1A, index: 0)
    enc3.setTexture(bloom2B, index: 1)
    enc3.setBytes(&step2H, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
    dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

    var step2V = SIMD2<Float>(0, 1.5 / Float(HEIGHT / 4))
    enc3.setTexture(bloom2B, index: 0)
    enc3.setTexture(bloom2A, index: 1)
    enc3.setBytes(&step2V, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
    dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

    // Pass 4: Cinema Composite (ACES Filmic + Volumetric Title + Blown-Glass 10/Ne Emblem + Grain)
    enc3.setTexture(sceneTex,  index: 0)
    enc3.setTexture(bloom1A,   index: 1)
    enc3.setTexture(bloom2A,   index: 2)
    enc3.setTexture(titleTex,  index: 3)
    enc3.setTexture(emblemTex, index: 4)
    enc3.setTexture(outTex,    index: 5)
    enc3.setBytes(&u, length: MemoryLayout<Uniforms>.stride, index: 0)
    dispatch2D(enc3, compositePSO, WIDTH, HEIGHT)
    enc3.endEncoding()

    cb.commit()
    cb.waitUntilCompleted()

    outTex.getBytes(&frameBuffer, bytesPerRow: WIDTH * 4, from: MTLRegionMake2D(0, 0, WIDTH, HEIGHT), mipmapLevel: 0)
}

if isPreview {
    let previewDir = "gemini_neon/out/previews"
    try FileManager.default.createDirectory(atPath: previewDir, withIntermediateDirectories: true)
    let times: [Double] = [5.5, 6.5, 7.5, 9.2, 11.5, 26.0, 35.5, 38.5]
    let t0 = Date()
    for (i, sec) in times.enumerated() {
        let fIdx = min(TOTAL_FRAMES - 1, Int(sec * Double(FPS)))
        renderFrame(fIdx)
        let outPath = String(format: "%@/frame_%02d_t%04.1fs.png", previewDir, i + 1, sec)
        frameBuffer.withUnsafeBytes { raw in
            savePNG(bytes: raw.baseAddress!, width: WIDTH, height: HEIGHT, path: outPath)
        }
        print("Saved preview:", outPath)
    }
    print(String(format: "Rendered %d 1080p previews in %.2fs!", times.count, Date().timeIntervalSince(t0)))
} else {
    // Full 2,880-frame 60fps master render piped straight into FFmpeg + AAC orchestral master!
    let outMP4 = "gemini_neon/gemini_4_neon_mv.mp4"
    let proc = Process()
    proc.executableURL = URL(fileURLWithPath: "/opt/homebrew/bin/ffmpeg")
    proc.arguments = [
        "-y",
        "-f", "rawvideo",
        "-pix_fmt", "rgba",
        "-s", "\(WIDTH)x\(HEIGHT)",
        "-r", "\(FPS)",
        "-i", "-",
        "-i", "gemini_neon/out/soundtrack.m4a",
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "17",
        "-maxrate", "28M",
        "-bufsize", "56M",
        "-pix_fmt", "yuv420p",
        "-color_primaries", "bt709",
        "-color_trc", "bt709",
        "-colorspace", "bt709",
        "-c:a", "copy",
        "-movflags", "+faststart",
        "-shortest",
        outMP4
    ]

    let pipe = Pipe()
    proc.standardInput = pipe
    try proc.run()

    let handle = pipe.fileHandleForWriting
    let t0 = Date()
    let byteCount = WIDTH * HEIGHT * 4

    for f in 0..<TOTAL_FRAMES {
        renderFrame(f)
        frameBuffer.withUnsafeBytes { raw in
            let data = Data(bytesNoCopy: UnsafeMutableRawPointer(mutating: raw.baseAddress!), count: byteCount, deallocator: .none)
            handle.write(data)
        }
        if f % 240 == 0 || f == TOTAL_FRAMES - 1 {
            let elapsed = Date().timeIntervalSince(t0)
            let fpsReal = Double(f + 1) / max(0.01, elapsed)
            print(String(format: "Frame %4d / %d (%.1f%%) — %.1f fps (elapsed %.1fs)", f + 1, TOTAL_FRAMES, 100.0 * Double(f + 1) / Double(TOTAL_FRAMES), fpsReal, elapsed))
            fflush(stdout)
        }
    }

    handle.closeFile()
    proc.waitUntilExit()
    if proc.terminationStatus != 0 {
        fatalError("FFmpeg exited with code \(proc.terminationStatus)")
    }
    print(String(format: "MASTER RENDER COMPLETE in %.2fs -> %@", Date().timeIntervalSince(t0), outMP4))
}
