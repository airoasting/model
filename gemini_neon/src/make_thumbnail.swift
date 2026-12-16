import Foundation
import Metal
import CoreGraphics
import CoreText
import ImageIO
import UniformTypeIdentifiers

// ============================================================================
// GEMINI 4 NEON — High-Impact 1920x1080 YouTube Thumbnail Renderer (Metal GPU)
// Combines the Gravitational-Lensing Neon Black Hole (Einstein Photon Ring)
// with colossal high-contrast "GEMINI 4 / NEON" optical typography!
// ============================================================================

let WIDTH  = 1920
let HEIGHT = 1080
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
    var emblemAlpha: Float
}

func createYouTubeTitleTexture(device: MTLDevice) -> MTLTexture {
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

    // Top line: "GEMINI 4" — crisp futuristic tracked display
    let topFont = CTFontCreateWithName("AvenirNext-DemiBold" as CFString, 102.0, nil)
    let topAttrs: [CFString: Any] = [
        kCTFontAttributeName: topFont,
        kCTForegroundColorAttributeName: CGColor(red: 1, green: 1, blue: 1, alpha: 0.98),
        kCTKernAttributeName: NSNumber(value: 28.0)
    ]
    let topStr = CFAttributedStringCreate(kCFAllocatorDefault, "GEMINI 4" as CFString, topAttrs as CFDictionary)!
    let topLine = CTLineCreateWithAttributedString(topStr)
    var asc1: CGFloat = 0, desc1: CGFloat = 0, lead1: CGFloat = 0
    let topW = CGFloat(CTLineGetTypographicBounds(topLine, &asc1, &desc1, &lead1))

    // Hero bottom line: "NEON" — bold commanding YouTube mobile-legible display framed cleanly inside the event horizon
    let heroFont = CTFontCreateWithName("AvenirNext-Bold" as CFString, 232.0, nil)
    let heroAttrs: [CFString: Any] = [
        kCTFontAttributeName: heroFont,
        kCTForegroundColorAttributeName: CGColor(red: 1, green: 1, blue: 1, alpha: 1.0),
        kCTKernAttributeName: NSNumber(value: 28.0)
    ]
    let heroStr = CFAttributedStringCreate(kCFAllocatorDefault, "NEON" as CFString, heroAttrs as CFDictionary)!
    let heroLine = CTLineCreateWithAttributedString(heroStr)
    var asc2: CGFloat = 0, desc2: CGFloat = 0, lead2: CGFloat = 0
    let heroW = CGFloat(CTLineGetTypographicBounds(heroLine, &asc2, &desc2, &lead2))

    // Center both lines cleanly inside the pitch-black Einstein Photon Ring void ABOVE the accretion disk.
    // Note: CG y=0 is bottom (higher y = higher on screen).
    // Pitch-black event horizon spans ~y=430..1000 in CG coords (uv.y = 0.07..0.60).
    let topY: CGFloat  = 728.0
    let heroY: CGFloat = 502.0
    ctx.textPosition = CGPoint(x: (CGFloat(WIDTH) - topW) * 0.5 + 14.0, y: topY)
    CTLineDraw(topLine, ctx)

    ctx.textPosition = CGPoint(x: (CGFloat(WIDTH) - heroW) * 0.5 + 14.0, y: heroY)
    CTLineDraw(heroLine, ctx)

    let desc = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: .rgba8Unorm, width: WIDTH, height: HEIGHT, mipmapped: false)
    desc.usage = [.shaderRead]
    let tex = device.makeTexture(descriptor: desc)!
    tex.replace(region: MTLRegionMake2D(0, 0, WIDTH, HEIGHT), mipmapLevel: 0, withBytes: pixels, bytesPerRow: bytesPerRow)
    return tex
}

func saveImage(bytes: UnsafeRawPointer, width: Int, height: Int, path: String, type: UTType, quality: Double = 0.92) {
    let cs = CGColorSpaceCreateDeviceRGB()
    let provider = CGDataProvider(dataInfo: nil, data: bytes, size: width * height * 4, releaseData: { _, _, _ in })!
    let cgImg = CGImage(
        width: width, height: height, bitsPerComponent: 8, bitsPerPixel: 32,
        bytesPerRow: width * 4, space: cs,
        bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue),
        provider: provider, decode: nil, shouldInterpolate: false, intent: .defaultIntent
    )!
    let url = URL(fileURLWithPath: path)
    let dest = CGImageDestinationCreateWithURL(url as CFURL, type.identifier as CFString, 1, nil)!
    let opts: CFDictionary? = (type == .jpeg) ? ([kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary) : nil
    CGImageDestinationAddImage(dest, cgImg, opts)
    CGImageDestinationFinalize(dest)
}

guard let device = MTLCreateSystemDefaultDevice(), let queue = device.makeCommandQueue() else {
    fatalError("No Metal GPU")
}

// Load our existing cinema shader suite and append a dedicated thumbnail composite kernel
let baseShader = try String(contentsOfFile: "gemini_neon/src/shaders.metal", encoding: .utf8)
let thumbExtra = """
kernel void thumbCompositeKernel(
    texture2d<float, access::sample> sceneTex   [[texture(0)]],
    texture2d<float, access::sample> bloom1     [[texture(1)]],
    texture2d<float, access::sample> bloom2     [[texture(2)]],
    texture2d<float, access::sample> titleTex   [[texture(3)]],
    texture2d<float, access::sample> titleGlow1 [[texture(4)]],
    texture2d<float, access::sample> titleGlow2 [[texture(5)]],
    texture2d<float, access::write>  outTex     [[texture(6)]],
    constant Uniforms &u [[buffer(0)]],
    uint2 gid [[thread_position_in_grid]]
) {
    uint w = outTex.get_width(); uint h = outTex.get_height();
    if (gid.x >= w || gid.y >= h) return;

    constexpr sampler s(filter::linear, address::clamp_to_edge);
    float2 uv = (float2(gid) + 0.5) / float2(w, h);
    float2 centered = uv - 0.5;
    float rad2 = dot(centered, centered);

    // Subtle cinema chromatic dispersion around lens edges
    float2 caVec = centered * 0.0022 * (0.35 + rad2 * 2.0);
    float3 scene = float3(
        sceneTex.sample(s, uv + caVec).r,
        sceneTex.sample(s, uv).g,
        sceneTex.sample(s, uv - caVec).b
    );

    float3 b1 = bloom1.sample(s, uv).rgb;
    float3 b2 = bloom2.sample(s, uv).rgb;
    float3 anamorphic = float3(0.0);
    for (int k = -5; k <= 5; k++) {
        anamorphic += bloom2.sample(s, float2(uv.x + float(k) * 0.018, uv.y)).rgb * (1.0 - abs(float(k)) / 6.2);
    }
    anamorphic *= float3(1.00, 0.44, 0.24) * 0.040;

    float3 hdr = scene + b1 * 0.34 + b2 * 0.38 + anamorphic;

    // Sample crisp YouTube Title Lockup ("GEMINI 4 / NEON") with delicate chromatic glass edge
    float2 tuv = uv;
    float pShift = 0.0018;
    float tR = titleTex.sample(s, tuv + float2( pShift,  0.0004)).a;
    float tG = titleTex.sample(s, tuv).a;
    float tB = titleTex.sample(s, tuv + float2(-pShift, -0.0004)).a;

    // Zero-noise separable Gaussian glows (tight + wide atmospheric bloom; blurKernel blurs .rgb)
    float gTight = titleGlow1.sample(s, tuv).r;
    float gWide  = titleGlow2.sample(s, tuv).r;

    // Silky noise-free radial light streaks sampled from the pre-blurred titleGlow1 (zero grain, zero banding!)
    float2 rayDir = (tuv - float2(0.5, 0.40)) * 0.0046;
    float godRay = 0.0; float decay = 1.0;
    float2 sUV = tuv;
    for (int i = 0; i < 20; i++) {
        sUV -= rayDir;
        godRay += titleGlow1.sample(s, sUV).r * decay;
        decay *= 0.90;
    }
    godRay /= 9.5;

    // Rich Neon Spectral Gradient matching the Doppler Black Hole:
    // Ionized Electric Cyan left -> Incandescent Gold center -> 640.2nm Neon-Vermilion right!
    float3 specGrad = mix(COL_ION_CYAN, COL_NEON_GOLD, smoothstep(0.27, 0.53, tuv.x));
    specGrad = mix(specGrad, COL_NEON_RED, smoothstep(0.53, 0.76, tuv.x));

    // Gentle contrast shadow directly behind the wide text silhouette so edges stay razor-clean
    hdr *= mix(1.0, 0.36, clamp(gWide * 1.15, 0.0, 1.0));

    // Subtle vertical light sheen across the letter faces (gives crisp metallic depth instead of flat white clipping)
    float faceSheen = mix(0.84, 1.08, smoothstep(0.56, 0.24, tuv.y));

    // Layer: silky volumetric god-rays + wide neon gas aura + tight glass-tube halo + crisp chromatic rim + incandescent face
    hdr += mix(specGrad, COL_WHITE_HOT, 0.16) * godRay * 0.58;
    hdr += mix(specGrad, COL_NEON_ORG, 0.18) * gWide * 1.10;
    hdr += mix(specGrad, COL_WHITE_HOT, 0.32) * gTight * 0.92;
    hdr += float3(tR * 1.12, tG * 0.96, tB * 1.12) * mix(specGrad, COL_WHITE_HOT, 0.55) * 0.55;
    hdr += mix(COL_WHITE_HOT, mix(float3(0.96, 0.98, 1.0), specGrad, 0.14), 0.70) * tG * 1.55 * faceSheen;

    // Subtle cinema lens vignette
    float vig = smoothstep(1.02, 0.34, length(centered * float2(1.08, 1.0)));
    hdr *= mix(0.56, 1.06, vig);

    // Filmic ACES Tone Mapping + Rich Vibrancy
    float3 mapped = acesFilmic(hdr * 1.12);
    float luma = dot(mapped, float3(0.2126, 0.7152, 0.0722));
    mapped = mix(float3(luma), mapped, 1.24);
    mapped = clamp(mapped, 0.0, 1.0);
    mapped = pow(mapped, float3(1.0 / 2.2));
    mapped = smoothstep(float3(0.010), float3(1.0), mapped);

    outTex.write(float4(mapped, 1.0), gid);
}
"""

let library = try device.makeLibrary(source: baseShader + "\n" + thumbExtra, options: nil)
let scenePSO  = try device.makeComputePipelineState(function: library.makeFunction(name: "sceneKernel")!)
let brightPSO = try device.makeComputePipelineState(function: library.makeFunction(name: "brightExtractKernel")!)
let blurPSO   = try device.makeComputePipelineState(function: library.makeFunction(name: "blurKernel")!)
let thumbPSO  = try device.makeComputePipelineState(function: library.makeFunction(name: "thumbCompositeKernel")!)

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
    d.usage = usage; d.storageMode = storage
    return device.makeTexture(descriptor: d)!
}

let sceneTex   = makeTex(WIDTH, HEIGHT, .rgba16Float, [.shaderWrite, .shaderRead, .renderTarget])
let bloom1A    = makeTex(WIDTH / 2, HEIGHT / 2, .rgba16Float, [.shaderWrite, .shaderRead])
let bloom1B    = makeTex(WIDTH / 2, HEIGHT / 2, .rgba16Float, [.shaderWrite, .shaderRead])
let bloom2A    = makeTex(WIDTH / 4, HEIGHT / 4, .rgba16Float, [.shaderWrite, .shaderRead])
let bloom2B    = makeTex(WIDTH / 4, HEIGHT / 4, .rgba16Float, [.shaderWrite, .shaderRead])
let titleGlow1A = makeTex(WIDTH / 2, HEIGHT / 2, .rgba16Float, [.shaderWrite, .shaderRead])
let titleGlow1B = makeTex(WIDTH / 2, HEIGHT / 2, .rgba16Float, [.shaderWrite, .shaderRead])
let titleGlow2A = makeTex(WIDTH / 4, HEIGHT / 4, .rgba16Float, [.shaderWrite, .shaderRead])
let titleGlow2B = makeTex(WIDTH / 4, HEIGHT / 4, .rgba16Float, [.shaderWrite, .shaderRead])
let outTex     = makeTex(WIDTH, HEIGHT, .rgba8Unorm, [.shaderWrite, .shaderRead], storage: .shared)
let titleTex   = createYouTubeTitleTexture(device: device)

func dispatch2D(_ enc: MTLComputeCommandEncoder, _ pso: MTLComputePipelineState, _ w: Int, _ h: Int) {
    enc.setComputePipelineState(pso)
    enc.dispatchThreads(MTLSize(width: w, height: h, depth: 1), threadsPerThreadgroup: MTLSize(width: 16, height: 16, depth: 1))
}

// Render peak visual moment of Shot 6 (t = 28.8s — iconic Interstellar Neon Black Hole & Einstein Photon Ring!)
var u = Uniforms(
    time: 28.8, duration: 50.0, width: Float(WIDTH), height: Float(HEIGHT),
    subBass: 0.72, lowMid: 0.78, highMid: 0.82, brilliance: 0.88,
    rms: 0.80, onset: 0.65, beatPhase: 0.1, barPhase: 0.2,
    titleAlpha: 1.0, titleReveal: 0.7, titleMode: 0.0, emblemAlpha: 0.0
)

let cb = queue.makeCommandBuffer()!

let enc1 = cb.makeComputeCommandEncoder()!
enc1.setTexture(sceneTex, index: 0)
enc1.setBytes(&u, length: MemoryLayout<Uniforms>.stride, index: 0)
dispatch2D(enc1, scenePSO, WIDTH, HEIGHT)
enc1.endEncoding()

let rp = MTLRenderPassDescriptor()
rp.colorAttachments[0].texture = sceneTex
rp.colorAttachments[0].loadAction = .load
rp.colorAttachments[0].storeAction = .store
let renc = cb.makeRenderCommandEncoder(descriptor: rp)!
renc.setRenderPipelineState(particlePSO)
renc.setVertexBytes(&u, length: MemoryLayout<Uniforms>.stride, index: 0)
renc.drawPrimitives(type: .point, vertexStart: 0, vertexCount: NUM_PARTICLES)
renc.endEncoding()

let enc3 = cb.makeComputeCommandEncoder()!
enc3.setTexture(sceneTex, index: 0); enc3.setTexture(bloom1A, index: 1)
dispatch2D(enc3, brightPSO, WIDTH / 2, HEIGHT / 2)

var s1H = SIMD2<Float>(1.0 / Float(WIDTH / 2), 0)
enc3.setTexture(bloom1A, index: 0); enc3.setTexture(bloom1B, index: 1)
enc3.setBytes(&s1H, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 2, HEIGHT / 2)

var s1V = SIMD2<Float>(0, 1.0 / Float(HEIGHT / 2))
enc3.setTexture(bloom1B, index: 0); enc3.setTexture(bloom1A, index: 1)
enc3.setBytes(&s1V, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 2, HEIGHT / 2)

var s2H = SIMD2<Float>(1.5 / Float(WIDTH / 4), 0)
enc3.setTexture(bloom1A, index: 0); enc3.setTexture(bloom2B, index: 1)
enc3.setBytes(&s2H, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

var s2V = SIMD2<Float>(0, 1.5 / Float(HEIGHT / 4))
enc3.setTexture(bloom2B, index: 0); enc3.setTexture(bloom2A, index: 1)
enc3.setBytes(&s2V, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

// Zero-noise separable Gaussian blur passes on titleTex for silky neon tube glow!
var tg1H = SIMD2<Float>(1.2 / Float(WIDTH / 2), 0)
enc3.setTexture(titleTex, index: 0); enc3.setTexture(titleGlow1B, index: 1)
enc3.setBytes(&tg1H, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 2, HEIGHT / 2)

var tg1V = SIMD2<Float>(0, 1.2 / Float(HEIGHT / 2))
enc3.setTexture(titleGlow1B, index: 0); enc3.setTexture(titleGlow1A, index: 1)
enc3.setBytes(&tg1V, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 2, HEIGHT / 2)

// Wide atmospheric neon glow (2 passes at quarter res)
var tg2H = SIMD2<Float>(1.8 / Float(WIDTH / 4), 0)
enc3.setTexture(titleGlow1A, index: 0); enc3.setTexture(titleGlow2B, index: 1)
enc3.setBytes(&tg2H, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

var tg2V = SIMD2<Float>(0, 1.8 / Float(HEIGHT / 4))
enc3.setTexture(titleGlow2B, index: 0); enc3.setTexture(titleGlow2A, index: 1)
enc3.setBytes(&tg2V, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

var tg2H2 = SIMD2<Float>(2.4 / Float(WIDTH / 4), 0)
enc3.setTexture(titleGlow2A, index: 0); enc3.setTexture(titleGlow2B, index: 1)
enc3.setBytes(&tg2H2, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

var tg2V2 = SIMD2<Float>(0, 2.4 / Float(HEIGHT / 4))
enc3.setTexture(titleGlow2B, index: 0); enc3.setTexture(titleGlow2A, index: 1)
enc3.setBytes(&tg2V2, length: MemoryLayout<SIMD2<Float>>.stride, index: 0)
dispatch2D(enc3, blurPSO, WIDTH / 4, HEIGHT / 4)

enc3.setTexture(sceneTex,    index: 0)
enc3.setTexture(bloom1A,     index: 1)
enc3.setTexture(bloom2A,     index: 2)
enc3.setTexture(titleTex,    index: 3)
enc3.setTexture(titleGlow1A, index: 4)
enc3.setTexture(titleGlow2A, index: 5)
enc3.setTexture(outTex,      index: 6)
enc3.setBytes(&u, length: MemoryLayout<Uniforms>.stride, index: 0)
dispatch2D(enc3, thumbPSO, WIDTH, HEIGHT)
enc3.endEncoding()

cb.commit()
cb.waitUntilCompleted()

var pixels = [UInt8](repeating: 0, count: WIDTH * HEIGHT * 4)
outTex.getBytes(&pixels, bytesPerRow: WIDTH * 4, from: MTLRegionMake2D(0, 0, WIDTH, HEIGHT), mipmapLevel: 0)

pixels.withUnsafeBytes { raw in
    saveImage(bytes: raw.baseAddress!, width: WIDTH, height: HEIGHT, path: "gemini_neon/thumbnail.jpg", type: .jpeg, quality: 0.92)
    saveImage(bytes: raw.baseAddress!, width: WIDTH, height: HEIGHT, path: "gemini_neon/thumbnail.png", type: .png)
}
print("Saved YouTube thumbnails cleanly!")
