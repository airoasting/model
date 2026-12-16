#include <metal_stdlib>
using namespace metal;

// ============================================================================
// GEMINI 4 NEON — Director's Cut 9-Shot Cinema HDR Metal Shader Suite (50.0s)
// Physical Water Reflections, Hand-Blown Glass Discharge, Quantum Field (10Ne),
// Dispersive Crystal Prism + 2s Reflected 10/Ne, Infinite 3D Mandelbox Cathedral,
// Curved-Spacetime Gravitational Lensing Black Hole, 2-Angle Mandelbulb Supernova,
// Infinite Mirror Ocean Aurora, and Water-Reflected Noble Octet Closing Signature!
// ============================================================================

struct Uniforms {
    float time;           // 0.0 .. 50.0s
    float duration;       // 50.0
    float width;          // 1920.0
    float height;         // 1080.0
    float subBass;
    float lowMid;
    float highMid;
    float brilliance;
    float rms;
    float onset;
    float beatPhase;
    float barPhase;
    float titleAlpha;     // Shot 1 (0.5-5.2s) & Shot 9 (43.5-49.4s)
    float titleReveal;    // Left-to-right high-voltage ignition / sweep
    float titleMode;      // 0 = opening, 1 = closing
    float emblemAlpha;    // Brief 2.0s optical reflection (17.5-19.5s) in Shot 4 ONLY!
};

constant float3 COL_OBSIDIAN  = float3(0.0010, 0.0007, 0.0020);
constant float3 COL_NEON_RED  = float3(1.00,   0.13,   0.04);   // 640.2 nm Iconic Neon Vermilion-Red
constant float3 COL_NEON_ORG  = float3(1.00,   0.36,   0.03);   // 614.3 nm Fiery Neon Orange
constant float3 COL_NEON_GOLD = float3(1.00,   0.74,   0.12);   // 585.2 nm Bright Neon Yellow-Gold
constant float3 COL_NEON_RUBY = float3(1.00,   0.04,   0.34);   // 650.6 nm Deep Ruby-Magenta
constant float3 COL_ION_CYAN  = float3(0.02,   0.88,   1.00);   // High-Voltage Ionized Ne+ Cyan
constant float3 COL_ION_BLUE  = float3(0.12,   0.30,   1.00);   // Ionized Ne II Deep Electric Blue
constant float3 COL_WHITE_HOT = float3(1.00,   0.95,   0.88);   // Incandescent Plasma Filament

static inline float hash11(float p) {
    p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p);
}

static inline float hash21(float2 p) {
    float3 p3 = fract(float3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

static inline float3 hash31(float p) {
    float3 p3 = fract(float3(p) * float3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xxy + p3.yzz) * p3.zyx);
}

static inline float noise3D(float3 p) {
    float3 i = floor(p);
    float3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n = i.x + i.y * 157.0 + 113.0 * i.z;
    return mix(
        mix(mix(hash11(n + 0.0),   hash11(n + 1.0),   f.x),
            mix(hash11(n + 157.0), hash11(n + 158.0), f.x), f.y),
        mix(mix(hash11(n + 113.0), hash11(n + 114.0), f.x),
            mix(hash11(n + 270.0), hash11(n + 271.0), f.x), f.y),
        f.z
    );
}

static inline float fbm3(float3 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * noise3D(p);
        p = p * 2.04 + float3(11.3, -7.8, 4.9);
        a *= 0.5;
    }
    return v;
}

static inline float2x2 rot2(float a) {
    float c = cos(a), s = sin(a);
    return float2x2(c, -s, s, c);
}

static inline float3 neonSpectrumColor(float t) {
    float x = fract(t);
    if (x < 0.28)      return mix(COL_NEON_RED,  COL_NEON_ORG,  x / 0.28);
    else if (x < 0.52) return mix(COL_NEON_ORG,  COL_NEON_GOLD, (x - 0.28) / 0.24);
    else if (x < 0.72) return mix(COL_NEON_GOLD, COL_ION_CYAN,  (x - 0.52) / 0.20);
    else if (x < 0.88) return mix(COL_ION_CYAN,  COL_NEON_RUBY, (x - 0.72) / 0.16);
    else               return mix(COL_NEON_RUBY, COL_NEON_RED,  (x - 0.88) / 0.12);
}

// ============================================================================
// PHYSICAL WATER RIPPLE NORMAL GENERATOR (Raindrops + Gentle Obsidian Swell)
// ============================================================================
static float2 waterRippleGrad(float2 xz, float t, float rainAmt) {
    float2 g = float2(0.0);
    // Gentle long cinema ocean swells
    g.x += cos(xz.x * 1.8 + t * 0.9 + xz.y * 0.6) * 0.018 + sin(xz.x * 3.9 - t * 1.4) * 0.008;
    g.y += sin(xz.y * 2.4 - t * 1.1 + xz.x * 0.5) * 0.022 + cos(xz.y * 5.2 + t * 1.8) * 0.010;

    // Animated expanding concentric raindrop ripples across the obsidian water mirror!
    if (rainAmt > 0.01) {
        float2 cell = floor(xz * 0.85);
        float2 local = fract(xz * 0.85) - 0.5;
        for (int dy = -1; dy <= 1; dy++) {
            for (int dx = -1; dx <= 1; dx++) {
                float2 nc = cell + float2(dx, dy);
                float h = hash21(nc);
                float phase = fract(t * 0.42 + h);
                float2 center = float2(hash21(nc + 13.1), hash21(nc + 37.7)) - 0.5;
                float2 dVec = local - (float2(dx, dy) + center);
                float d = length(dVec);
                float ringR = phase * 0.75;
                float wave = sin((d - ringR) * 34.0) * exp(-abs(d - ringR) * 14.0) * (1.0 - phase);
                g += normalize(dVec + float2(1e-4)) * wave * 0.042 * rainAmt;
            }
        }
    }
    return g;
}

// Shared atmospheric sky helper for Shots 1, 8, and 9 (reflected accurately in water!)
static float3 evalOceanSky(float3 dir, float t, Uniforms u, float auroraAmt, float octetAmt) {
    float3 col = COL_OBSIDIAN;
    float elev = max(dir.y, 0.0);

    // Subtle deep horizon atmospheric mist
    float horizonMist = exp(-elev * 7.5);
    col += mix(COL_NEON_RED * 0.14, COL_ION_CYAN * 0.16, 0.5 + 0.5 * sin(dir.x * 2.2 - t * 0.25)) * horizonMist * (0.65 + 0.6 * u.rms);

    // Volumetric 3D Nebular Sky Clouds
    float3 np = dir * (2.6 / (elev + 0.28)) + float3(0.0, 0.0, t * 0.12);
    float f1 = fbm3(np * 0.45);
    float f2 = fbm3(np * 0.95 - float3(t * 0.08, 0.0, f1 * 1.4));
    float cloud = pow(clamp(f1 * f2 * 2.2 - 0.15, 0.0, 1.0), 2.4) * smoothstep(0.0, 0.35, elev);
    col += mix(COL_NEON_RUBY * 0.55, COL_ION_CYAN * 0.65, f1) * cloud * (0.45 + 0.55 * u.rms);

    // Shot 8 Volumetric Sweeping 3D Neon Aurora Curtains!
    if (auroraAmt > 0.001) {
        float3 aur = float3(0.0);
        for (int i = 0; i < 16; i++) {
            float fi = float(i);
            float h = 1.4 + fi * 0.26;
            float dist = h / max(elev, 0.06);
            if (dist > 32.0) continue;
            float2 ap = dir.xz * dist;
            float wave = sin(ap.x * 0.38 + t * 0.48 + fi * 0.12) * 1.8 + cos(ap.x * 0.85 - t * 0.32) * 0.7;
            float curtain = exp(-abs(ap.y - 6.5 - wave) * 0.65) * (0.5 + 0.5 * fbm3(float3(ap * 0.32, t * 0.35 + fi * 0.05)));
            float curtain2 = exp(-abs(ap.y - 10.5 + wave * 0.8) * 0.55) * (0.5 + 0.5 * fbm3(float3(ap * 0.28 + 4.0, t * 0.28)));
            float heightGrad = exp(-fi * 0.14);
            float3 c1 = mix(COL_NEON_RED, COL_NEON_GOLD, fi / 15.0);
            float3 c2 = mix(COL_ION_CYAN, COL_NEON_RUBY, fi / 15.0);
            aur += (c1 * curtain + c2 * curtain2) * heightGrad * exp(-dist * 0.045);
        }
        col += aur * 0.19 * auroraAmt * (0.75 + 0.75 * u.rms + 0.45 * u.highMid);
    }

    // Shot 9 Noble Octet (2 + 8 = 10) Corona Halo suspended above the mirror ocean!
    if (octetAmt > 0.001) {
        // Center halo right behind the elevated closing GEMINI 4 NEON monolith (dir.y ~ 0.13)
        float2 hp = float2(dir.x / max(dir.z, 0.15), dir.y / max(dir.z, 0.15) - 0.115);
        float rad = length(hp);
        float ang = atan2(hp.y, hp.x);
        float ringR = 0.275;
        float turb = fbm3(float3(cos(ang) * 2.8, sin(ang) * 2.8, t * 0.5)) * 0.014;
        float ringD = abs(rad - (ringR + turb));
        float ringGlow = 0.0009 / (ringD * ringD + 0.00016);
        float3 rCol = mix(COL_NEON_RED, COL_ION_CYAN, 0.5 + 0.5 * sin(ang - t * 0.4));
        rCol = mix(rCol, COL_NEON_GOLD, 0.3 * (0.5 + 0.5 * cos(ang * 2.0 + t * 0.7)));
        float textBand = exp(-hp.y * hp.y * 110.0) * smoothstep(0.12, 0.35, abs(hp.x));
        col += rCol * ringGlow * 0.045 * (1.0 - 0.6 * textBand) * octetAmt * (0.75 + 0.55 * u.rms);

        // 8 Valence Octet Electron Nodes on the ring
        for (int k = 0; k < 8; k++) {
            float ea = (float(k) + 0.5) * 0.78539816 + sin(t * 0.35) * 0.04;
            float2 ep = float2(cos(ea), sin(ea)) * ringR;
            float de = length(hp - ep);
            float3 ec = (k % 2 == 0) ? COL_NEON_GOLD : COL_NEON_RED;
            col += mix(ec, COL_WHITE_HOT, 0.35) * (0.00024 / (de * de + 0.00009)) * 0.36 * octetAmt;
        }
        // 2 Inner Shell Poles (1s2 -> 2+8=10) at Top & Bottom
        float2 sT = float2(0.0,  ringR * 0.68);
        float2 sB = float2(0.0, -ringR * 0.68);
        float dT = length(hp - sT);
        float dB = length(hp - sB);
        col += COL_ION_CYAN * (0.0008 / (dT * dT + 0.00018) + exp(-abs(hp.y - sT.y) * 140.0) * exp(-abs(hp.x) * 6.0) * 0.65) * 0.38 * octetAmt;
        col += mix(COL_NEON_RED, COL_NEON_ORG, 0.4) * (0.0008 / (dB * dB + 0.00018) + exp(-abs(hp.y - sB.y) * 140.0) * exp(-abs(hp.x) * 6.0) * 0.65) * 0.38 * octetAmt;
    }

    // Distant pinpoint stars above horizon
    if (elev > 0.02) {
        float2 st = float2(atan2(dir.x, dir.z) * 52.0, asin(clamp(dir.y, 0.0, 1.0)) * 52.0);
        float sr = hash21(floor(st));
        if (sr > 0.986) {
            float2 fl = fract(st) - 0.5;
            float tw = 0.5 + 0.5 * sin(t * (3.0 + sr * 10.0) + sr * 50.0);
            col += mix(COL_WHITE_HOT, COL_ION_CYAN, fract(sr * 37.0)) * exp(-dot(fl, fl) * 48.0) * tw * smoothstep(0.02, 0.18, elev) * 0.85;
        }
    }
    return col;
}

// ============================================================================
// SHOT 1 (0.0-5.5s): RAIN-SLICKED OBSIDIAN WATER MIRROR & MONOLITH DAWN
// ============================================================================
static float3 renderShot1(float2 uv, Uniforms u) {
    float t = u.time;
    // Low dramatic cinema camera skimming over dark mirror water
    float3 ro = float3(sin(t * 0.16) * 0.35, 0.42 - t * 0.015, -3.5 + t * 0.22);
    float3 dir = normalize(float3(uv.x, uv.y + 0.09, 1.38));

    // Twin excitation beacons framing the sky above the water
    float3 col;
    if (dir.y >= 0.0) {
        col = evalOceanSky(dir, t, u, 0.15, 0.0);
        // Twin horizon stars (Neon Red-Gold left, Ionized Cyan right)
        float2 s1 = float2(-0.54, 0.14 + 0.04 * sin(t * 0.5));
        float2 s2 = float2( 0.54, 0.24 - 0.04 * sin(t * 0.5));
        float d1 = length(uv - s1); float d2 = length(uv - s2);
        float sp = smoothstep(0.0, 1.5, t) * (0.7 + 0.5 * u.brilliance);
        col += mix(COL_NEON_RED, COL_NEON_GOLD, 0.42) * (0.0014 / (d1 * d1 + 0.0003) + exp(-abs(uv.y - s1.y) * 95.0) * exp(-abs(uv.x - s1.x) * 3.8) * 0.72) * sp * 0.55;
        col += COL_ION_CYAN * (0.0014 / (d2 * d2 + 0.0003) + exp(-abs(uv.y - s2.y) * 95.0) * exp(-abs(uv.x - s2.x) * 3.8) * 0.72) * sp * 0.55;
    } else {
        // REAL RAYTRACED MIRROR WATER PLANE WITH ANIMATED RAINDROP RIPPLES!
        float dist = -ro.y / dir.y;
        float3 wp = ro + dir * dist;
        float2 grad = waterRippleGrad(wp.xz, t, 1.0);
        float3 n = normalize(float3(grad.x, 1.0, grad.y));
        float3 refDir = reflect(dir, n);
        refDir.y = max(refDir.y, 0.002);

        float fresnel = 0.12 + 0.88 * pow(1.0 - max(dot(n, -dir), 0.0), 4.2);
        float3 refSky = evalOceanSky(refDir, t, u, 0.10, 0.0);
        // Tight glossy specular reflection columns from the two sky beacons on dark ink-black water!
        float r1 = pow(max(dot(refDir, normalize(float3(-0.54, 0.22, 1.38))), 0.0), 140.0);
        float r2 = pow(max(dot(refDir, normalize(float3( 0.54, 0.30, 1.38))), 0.0), 140.0);
        refSky += mix(COL_NEON_RED, COL_NEON_GOLD, 0.4) * r1 * 1.35 + COL_ION_CYAN * r2 * 1.35;

        float distFade = exp(-dist * 0.032);
        col = mix(COL_OBSIDIAN, refSky, fresnel * 0.85) * (0.45 + 0.55 * distFade);
    }

    // Subtle horizon glow line separating sky and wet obsidian mirror
    float hLine = exp(-abs(dir.y) * 95.0);
    col += mix(COL_NEON_ORG, COL_ION_CYAN, smoothstep(-0.6, 0.6, uv.x)) * hLine * (0.28 + 0.35 * u.rms);
    return col;
}

// ============================================================================
// SHOT 2 (5.5-11.0s): MACRO DIVE INSIDE BOROSILICATE GLASS NEON TUBE & LIGHTNING
// Real Specular Glass Tube Interior, Glowing Tungsten Cathode Coils & 3D Plasma Arcs!
// ============================================================================
static float3 renderShot2(float2 uv, Uniforms u) {
    float lt = max(0.0, u.time - 5.5); // 0..2.0s (safe during pre-roll dissolve!)
    float3 col = float3(0.0010, 0.0005, 0.0016);

    // High-speed macro dive through the curved glass bore of an energized Neon discharge tube
    float speedZ = lt * 3.8 + pow(lt, 1.45) * 0.45;
    float3 ro = float3(sin(lt * 0.85) * 0.22, cos(lt * 0.72) * 0.18, speedZ);
    float2 ruv = rot2(sin(lt * 0.55) * 0.22) * uv;
    float3 dir = normalize(float3(ruv, 1.22));

    float tDist = 0.0;
    float3 plasmaAcc = float3(0.0);
    bool hitWall = false;

    for (int i = 0; i < 84; i++) {
        float3 p = ro + dir * tDist;
        // Graceful gently sweeping borosilicate glass tube centerline (unobstructed view deep down the bore!)
        float2 tubeAxis = float2(sin(p.z * 0.16) * 0.18, cos(p.z * 0.13) * 0.15);
        float2 q = p.xy - tubeAxis;
        float rad = length(q);
        float ang = atan2(q.y, q.x);

        // Glass inner wall at rad = 1.68 with smooth glossy glass reflections
        float dGlass = 1.68 - rad;

        // Metallic Glowing Tungsten Electrode Rings spaced along the discharge tube!
        float cellZ = fmod(abs(p.z) + 2.2, 4.4) - 2.2;
        float dRing = length(float2(rad - 1.44, cellZ)) - 0.060;

        // TRUE 3D MULTI-BRANCHING HIGH-VOLTAGE PLASMA LIGHTNING FILAMENTS down the center bore!
        float nX1 = (fbm3(float3(p.z * 0.85, lt * 6.5, 1.3)) - 0.5) * 0.72;
        float nY1 = (fbm3(float3(p.z * 0.85, lt * 6.5, 5.7)) - 0.5) * 0.72;
        float dBolt1 = length(q - float2(nX1, nY1));

        float nX2 = (fbm3(float3(p.z * 1.45, -lt * 8.2, 9.1)) - 0.5) * 0.95;
        float nY2 = (fbm3(float3(p.z * 1.45, -lt * 8.2, 2.4)) - 0.5) * 0.95;
        float dBolt2 = length(q - float2(nX2, nY2));

        // Helical ionized gas ribbons hugging inside the glass bore
        float helixD = abs(sin(ang * 2.0 + p.z * 0.9 - lt * 4.5)) * 0.25 + abs(rad - 0.92);

        float depthFade = exp(-tDist * 0.14);
        float b1Glow = 0.00055 / (dBolt1 * dBolt1 + 0.00030);
        float b2Glow = 0.00045 / (dBolt2 * dBolt2 + 0.00032);
        float hGlow  = 0.00045 / (helixD * helixD + 0.0030);
        float rGlow  = 0.00055 / (dRing * dRing + 0.0009);

        plasmaAcc += mix(COL_NEON_RED, COL_WHITE_HOT, exp(-dBolt1 * 26.0)) * b1Glow * depthFade * (0.14 + 0.18 * u.rms + 0.22 * u.onset);
        plasmaAcc += mix(COL_ION_CYAN, COL_WHITE_HOT, exp(-dBolt2 * 26.0)) * b2Glow * depthFade * (0.12 + 0.18 * u.highMid + 0.20 * u.brilliance);
        plasmaAcc += mix(COL_NEON_ORG, COL_NEON_RUBY, 0.5 + 0.5 * sin(p.z * 0.6)) * hGlow * depthFade * (0.09 + 0.12 * u.lowMid);
        plasmaAcc += mix(COL_NEON_GOLD, COL_NEON_RED, 0.45) * rGlow * depthFade * (0.08 + 0.12 * u.subBass);

        if (!hitWall && dGlass < 0.02) {
            float3 nWall = normalize(float3(-q.x, -q.y, 0.0));
            float fres = pow(1.0 - max(dot(nWall, -dir), 0.0), 3.4);
            float glassCaustic = pow(0.5 + 0.5 * sin(ang * 8.0 + p.z * 1.8 - lt * 3.0), 8.0);
            float wallFade = smoothstep(15.5, 6.5, tDist) * depthFade;
            col += mix(COL_NEON_RED, COL_ION_CYAN, 0.5 + 0.5 * sin(ang * 2.0 + p.z * 0.4)) * (fres * 0.55 + glassCaustic * 0.38) * wallFade;
            hitWall = true;
            break;
        }

        tDist += clamp(min(dGlass, 0.25) * 0.62, 0.045, 0.26);
        if (tDist > 16.0) break;
    }

    col += plasmaAcc * 0.44;
    col += mix(COL_NEON_RED, COL_ION_CYAN, 0.5) * exp(-length(ruv) * 8.5) * (0.18 + 0.28 * u.rms);
    return col;
}

// ============================================================================
// SHOT 2B (7.5-11.5s): 3D HAND-BLOWN BOROSILICATE GLASS NEON HELICES
// Tactile glossy glass walls with Fresnel reflections & blazing 640nm/Cyan gas!
// ============================================================================
struct HelixDE { float dGlass; float dCore; float id; };

static HelixDE mapGlassHelices(float3 p, float lt) {
    float3 q = p;
    q.z = fmod(abs(q.z) + 3.0, 6.0) - 3.0;
    float dGlass = 1e6; float dCore = 1e6; float bestId = 0.0;

    for (int i = 0; i < 4; i++) {
        float fi = float(i);
        float helixA = p.z * 0.46 + fi * 1.5707963 + sin(lt * 0.42 + fi) * 0.25;
        float rad = 1.48 + 0.26 * sin(p.z * 0.6 + fi * 1.4);
        float distToAxis = length(p.xy - float2(cos(helixA) * rad, sin(helixA) * rad));
        float dg = distToAxis - 0.145;
        float dc = distToAxis - 0.056;
        if (dg < dGlass) { dGlass = dg; bestId = fi; }
        dCore = min(dCore, dc);
    }

    float ringR = 1.54 + 0.12 * sin(p.z * 0.35);
    float distRing = length(float2(length(p.xy) - ringR, q.z));
    float dgRing = distRing - 0.132;
    if (dgRing < dGlass) { dGlass = dgRing; bestId = 4.0; }
    dCore = min(dCore, distRing - 0.050);

    return HelixDE{ dGlass, dCore, bestId };
}

static float3 renderShot2B(float2 uv, Uniforms u) {
    float lt = u.time - 7.5; // 0..4.0s
    float3 col = float3(0.0010, 0.0006, 0.0018);

    float3 ro = float3(sin(lt * 0.72) * 0.30, cos(lt * 0.58) * 0.22, lt * 2.25);
    float2 ruv = rot2(sin(lt * 0.65) * 0.20) * uv;
    float3 dir = normalize(float3(ruv, 1.32));
    dir.xz = rot2(cos(lt * 0.52) * 0.14) * dir.xz;

    float tDist = 0.0;
    bool hitGlass = false;
    HelixDE res = HelixDE{10.0, 10.0, 0.0};
    float3 plasmaAcc = float3(0.0);

    for (int i = 0; i < 84; i++) {
        float3 p = ro + dir * tDist;
        res = mapGlassHelices(p, lt);

        float flow = fbm3(p * 2.8 - float3(0.0, 0.0, lt * 6.5));
        float pulse = 0.65 + 0.35 * sin(p.z * 2.2 - lt * 7.5 + res.id * 1.5);
        float3 gasCol = (int(res.id) % 2 == 0)
            ? mix(COL_NEON_RED, COL_NEON_ORG, flow * 0.55 + u.onset * 0.25)
            : mix(COL_ION_CYAN, COL_ION_BLUE, 0.22 + 0.45 * flow);
        if (res.id > 3.5) {
            gasCol = mix(COL_NEON_RUBY, COL_NEON_RED, 0.5 + 0.5 * sin(atan2(p.y, p.x) * 4.0 - lt * 3.0));
        }

        float depthFade = exp(-tDist * 0.115);
        float coreGlow = 0.0050 / (res.dCore * res.dCore + 0.0022);
        plasmaAcc += gasCol * coreGlow * pulse * depthFade * (0.036 + 0.044 * u.rms + 0.038 * u.highMid);

        if (!hitGlass && res.dGlass < 0.003) {
            float e = 0.003;
            float3 n = normalize(float3(
                mapGlassHelices(p + float3(e,0,0), lt).dGlass - mapGlassHelices(p - float3(e,0,0), lt).dGlass,
                mapGlassHelices(p + float3(0,e,0), lt).dGlass - mapGlassHelices(p - float3(0,e,0), lt).dGlass,
                mapGlassHelices(p + float3(0,0,e), lt).dGlass - mapGlassHelices(p - float3(0,0,e), lt).dGlass
            ));
            float fresnel = pow(1.0 - max(dot(n, -dir), 0.0), 3.4);
            float spec = pow(max(dot(n, normalize(normalize(float3(0.4, 0.8, -0.6)) - dir)), 0.0), 64.0);
            col += (COL_WHITE_HOT * spec * 1.9 + mix(gasCol, COL_WHITE_HOT, 0.45) * fresnel * 1.25) * depthFade;
            hitGlass = true;
        }

        tDist += clamp(max(abs(res.dGlass), 0.04) * 0.55, 0.04, 0.30);
        if (tDist > 16.5) break;
    }

    col += mix(COL_NEON_RED, COL_ION_CYAN, 0.45 + 0.4 * sin(lt * 0.9)) * exp(-length(ruv) * 3.8) * (0.26 + 0.42 * u.rms);
    return col + plasmaAcc;
}

// ============================================================================
// SHOT 3 (11.0-16.5s): QUANTUM INTERFERENCE FIELD OF 10Ne (NO PLASTIC BALLS!)
// Swirling Plasma Binding Core + Harmonic 2p Wave Lobes + 2+8 Continuous Comets
// ============================================================================
static float3 renderShot3(float2 uv, Uniforms u) {
    float lt = u.time - 11.5; // 0..5.0s
    float3 col = float3(0.0007, 0.0004, 0.0016);

    float camYaw = lt * 0.42 - 0.35;
    float camPitch = 0.28 + 0.18 * sin(lt * 0.55);
    float camDist = mix(4.65, 3.75, smoothstep(0.0, 5.2, lt)) - u.subBass * 0.14;
    float3 ro = float3(sin(camYaw) * cos(camPitch), sin(camPitch), -cos(camYaw) * cos(camPitch)) * camDist;
    float3 fw = normalize(-ro);
    float3 rt = normalize(cross(float3(0.0, 1.0, 0.0), fw));
    float3 up = cross(fw, rt);
    float3 dir = normalize(fw * 1.55 + rt * uv.x + up * uv.y);

    float3 ePos[10]; float3 ePrev[10]; float3 eCol[10];
    for (int k = 0; k < 2; k++) {
        float a0 = lt * 3.6 + float(k) * 3.1415926;
        float a1 = (lt - 0.13) * 3.6 + float(k) * 3.1415926;
        float3 p0 = float3(cos(a0) * 0.92, sin(a0) * 0.38, sin(a0) * 0.82);
        float3 p1 = float3(cos(a1) * 0.92, sin(a1) * 0.38, sin(a1) * 0.82);
        p0.xz = rot2(0.5) * p0.xz; p1.xz = rot2(0.5) * p1.xz;
        ePos[k] = p0; ePrev[k] = p1; eCol[k] = COL_ION_CYAN;
    }
    for (int k = 0; k < 8; k++) {
        int plane = k / 2;
        float side = float(k % 2) * 3.1415926;
        float speed = 1.75 + float(plane) * 0.22;
        float a0 = lt * speed + side + float(plane) * 0.7854;
        float a1 = (lt - 0.14) * speed + side + float(plane) * 0.7854;
        float radE = 1.96 + 0.06 * sin(lt * 2.2 + float(k));
        float3 p0 = float3(cos(a0) * radE, 0.0, sin(a0) * radE);
        float3 p1 = float3(cos(a1) * radE, 0.0, sin(a1) * radE);
        float tiltX = 0.55 + float(plane) * 0.7854; float tiltZ = float(plane) * 1.12;
        p0.yz = rot2(tiltX) * p0.yz; p0.xy = rot2(tiltZ) * p0.xy;
        p1.yz = rot2(tiltX) * p1.yz; p1.xy = rot2(tiltZ) * p1.xy;
        ePos[2 + k] = p0; ePrev[2 + k] = p1;
        eCol[2 + k] = (k % 2 == 0) ? COL_NEON_GOLD : COL_NEON_RED;
    }

    float bVol = dot(ro, dir);
    float cVol = dot(ro, ro) - 2.75 * 2.75;
    float discVol = bVol * bVol - cVol;
    float3 volAcc = float3(0.0);

    if (discVol > 0.0) {
        float tStart = max(0.0, -bVol - sqrt(discVol));
        float tEnd   = -bVol + sqrt(discVol);
        int steps = 64;
        float dt = (tEnd - tStart) / float(steps);
        float jitter = hash21(uv * 731.1 + fract(lt * 60.0) * 13.7) * dt;
        float2x2 rOrb1 = rot2(lt * 0.30); float2x2 rOrb2 = rot2(lt * 0.22);
        float2x2 rCore = rot2(-lt * 1.05);

        for (int i = 0; i < steps; i++) {
            float tCur = tStart + float(i) * dt + jitter;
            float3 p = ro + dir * tCur;
            float r = length(p);

            if (r < 0.72) {
                float3 pc = p;
                pc.xz = rCore * pc.xz;
                pc.xy = rot2(lt * 0.72 + r * 3.5) * pc.xy;
                float n1 = fbm3(pc * 6.8 - float3(0.0, lt * 2.4, 0.0));
                float n2 = fbm3(pc * 11.5 + float3(n1 * 2.2, -lt * 1.9, n1 * 1.8));
                float filament = pow(clamp(1.0 - abs(n2 - 0.5) * 3.6, 0.0, 1.0), 3.2);
                float shell1 = exp(-abs(r - 0.24) * 38.0) * (0.6 + 0.8 * n1);
                float shell2 = exp(-abs(r - 0.44) * 28.0) * (0.4 + 0.7 * filament);
                float coreHeart = exp(-r * r * 36.0);

                float3 coreCol = mix(COL_NEON_RED, COL_NEON_GOLD, filament * 0.85) * (shell1 * 2.4 + shell2 * 1.4);
                coreCol += COL_ION_CYAN * pow(clamp(n1 - 0.48, 0.0, 1.0), 2.6) * exp(-r * 3.2) * 3.2;
                coreCol += mix(COL_NEON_GOLD, COL_WHITE_HOT, 0.65) * coreHeart * (2.6 + 1.8 * u.subBass + 1.4 * u.onset);
                volAcc += coreCol * dt * 1.15;
            }

            float3 q = p; q.xz = rOrb1 * q.xz; q.yz = rOrb2 * q.yz;
            float3 qn = q / max(r, 0.01);
            float radial2p = (r * r) * exp(-r * 2.35);
            float fringe = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(r * 20.0 - lt * 5.2 + fbm3(q * 3.2) * 3.5), 2.5);
            float px = pow(abs(qn.x), 5.0) * radial2p * fringe;
            float py = pow(abs(qn.y), 5.0) * radial2p * fringe;
            float pz = pow(abs(qn.z), 5.0) * radial2p * fringe;

            float waveR = fract(u.time * 0.5) * 2.55;
            float photonWave = exp(-abs(r - waveR) * 34.0) * (1.0 - waveR / 2.55) * (u.onset * 1.2 + u.highMid * 0.48);

            float3 cloudCol = (COL_NEON_RED * px * 4.4 + COL_NEON_GOLD * py * 3.2 + COL_ION_CYAN * pz * 3.8) * (0.45 + 0.65 * u.rms + 0.42 * u.highMid);
            cloudCol += mix(COL_NEON_ORG, COL_NEON_GOLD, 0.5) * photonWave * 0.45;
            volAcc += cloudCol * dt * 0.34;
        }
    }

    float3 ringAcc = float3(0.0);
    {
        float3 nIn = float3(0.0, 1.0, 0.0);
        nIn.xy = rot2(0.45) * nIn.xy; nIn.xz = rot2(0.5) * nIn.xz;
        float den = dot(dir, nIn);
        if (abs(den) > 0.01) {
            float tPl = -dot(ro, nIn) / den;
            if (tPl > 0.0) {
                float dr = abs(length(ro + dir * tPl) - 0.92);
                ringAcc += COL_ION_CYAN * (0.00022 / (dr * dr + 0.00016)) * (0.05 + 0.06 * u.brilliance);
            }
        }
    }
    for (int plane = 0; plane < 4; plane++) {
        float tiltX = 0.55 + float(plane) * 0.7854; float tiltZ = float(plane) * 1.12;
        float3 nP = float3(0.0, 1.0, 0.0);
        nP.yz = rot2(tiltX) * nP.yz; nP.xy = rot2(tiltZ) * nP.xy;
        float denom = dot(dir, nP);
        if (abs(denom) > 0.01) {
            float tPl = -dot(ro, nP) / denom;
            if (tPl > 0.0) {
                float dr = abs(length(ro + dir * tPl) - 1.96);
                ringAcc += ((plane % 2 == 0) ? COL_NEON_RED : COL_ION_CYAN) * (0.00026 / (dr * dr + 0.00016)) * (0.048 + 0.058 * u.brilliance);
            }
        }
    }

    for (int k = 0; k < 10; k++) {
        for (int s = 0; s < 12; s++) {
            float uSeg = float(s) / 11.0;
            float3 ep = mix(ePos[k], ePrev[k], uSeg);
            float3 toE = ep - ro;
            float proj = dot(toE, dir);
            if (proj > 0.0) {
                float dPerp = length(toE - dir * proj);
                float fade = pow(1.0 - uSeg, 2.2);
                ringAcc += eCol[k] * ((0.00055 * fade) / (dPerp * dPerp + 0.00032)) * 0.48 * (0.9 + 0.7 * u.brilliance);
                if (s == 0) ringAcc += COL_WHITE_HOT * (0.00062 / (dPerp * dPerp + 0.00014));
            }
        }
    }

    return col + volAcc + ringAcc;
}

// ============================================================================
// SHOT 4 (16.5-20.5s): 3D OPTICAL CRYSTAL PRISM SPECTROMETER ON OBSIDIAN BENCH
// True 3D Glass Prism splitting white light into Neon's Discrete Emission Lines!
// ============================================================================
static float sdTriPrism(float3 p, float2 h) {
    float3 q = abs(p);
    return max(q.z - h.y, max(q.x * 0.866025 + p.y * 0.5, -p.y) - h.x * 0.5) - 0.025;
}

static float3 renderShot4(float2 uv, Uniforms u) {
    float lt = u.time - 16.5; // 0..4.0s
    float3 col = float3(0.0008, 0.0006, 0.0018);

    // Sleek studio camera sweeping slowly across a glossy black obsidian optical table!
    float camA = -0.25 + lt * 0.14;
    float3 ro = float3(sin(camA) * 4.2, 0.52 + 0.12 * sin(lt * 0.6), -cos(camA) * 4.2);
    float3 target = float3(0.0, -0.08, 0.0);
    float3 fw = normalize(target - ro);
    float3 rt = normalize(cross(float3(0.0, 1.0, 0.0), fw));
    float3 up = cross(fw, rt);
    float3 dir = normalize(fw * 1.55 + rt * uv.x + up * uv.y);

    // 1. Glossy Black Obsidian Optical Table at y = -0.82
    float tableT = 1e6;
    if (dir.y < -0.005) {
        tableT = (-0.82 - ro.y) / dir.y;
        if (tableT > 0.0 && tableT < 28.0) {
            float3 fp = ro + dir * tableT;
            float fade = exp(-tableT * 0.09);
            // Subtle brushed dark obsidian sheen
            float micro = 0.85 + 0.15 * fbm3(float3(fp.xz * 4.0, 0.0));
            col += float3(0.008, 0.008, 0.014) * micro * fade;

            // Real Neon Discrete Emission Spectral Beams cast across the glossy black bench!
            // Incoming pure white laser from left (fp.x < 0)
            if (fp.x < 0.15) {
                float inBeam = exp(-abs(fp.z - fp.x * 0.18) * 14.0) * smoothstep(0.15, -0.35, fp.x);
                col += COL_WHITE_HOT * inBeam * 0.65 * fade;
            }
            // Refracted discrete Neon atomic lines fanning out to the right (fp.x > -0.1)!
            if (fp.x > -0.1) {
                float xPos = max(0.01, fp.x + 0.1);
                float fanAng = atan2(fp.z, xPos);
                // Exact 5 iconic Neon spectral fan angles!
                float b1 = exp(-abs(fanAng - (-0.34)) * 28.0); // 460nm Ne+ Cyan
                float b2 = exp(-abs(fanAng - (-0.16)) * 28.0); // 585nm Neon Gold
                float b3 = exp(-abs(fanAng - ( 0.00)) * 26.0); // 614nm Neon Orange
                float b4 = exp(-abs(fanAng - ( 0.15)) * 24.0); // 640nm Iconic Neon Red
                float b5 = exp(-abs(fanAng - ( 0.30)) * 26.0); // 650nm Deep Ruby
                float spreadFade = exp(-xPos * 0.22) * smoothstep(-0.1, 0.25, fp.x);
                float3 specLight = COL_ION_CYAN * b1 * 1.15
                                 + COL_NEON_GOLD * b2 * 1.25
                                 + COL_NEON_ORG  * b3 * 1.35
                                 + COL_NEON_RED  * b4 * 1.55
                                 + COL_NEON_RUBY * b5 * 1.15;
                col += specLight * spreadFade * fade * (0.65 + 0.75 * u.rms + 0.45 * u.brilliance);
            }
            // Caustic glow right beneath the crystal prism
            col += mix(COL_NEON_RED, COL_ION_CYAN, 0.5 + 0.5 * sin(fp.x * 2.5 - lt)) * exp(-dot(fp.xz, fp.xz) * 1.8) * 0.42 * fade;
        }
    }

    // 2. Volumetric Laser Beams floating in the dark optical chamber air (y ~ -0.12)!
    float3 beamAcc = float3(0.0);
    {
        float tNear = max(0.5, length(ro) - 3.6);
        float tFar  = min(tableT, length(ro) + 3.6);
        int steps = 36;
        float dt = (tFar - tNear) / float(steps);
        for (int i = 0; i < steps; i++) {
            float3 p = ro + dir * (tNear + (float(i) + 0.5) * dt);
            float yOff = abs(p.y - (-0.12));
            if (yOff < 0.35) {
                if (p.x < 0.05) {
                    float dIn = length(float2(yOff, p.z - p.x * 0.18));
                    beamAcc += COL_WHITE_HOT * exp(-dIn * 28.0) * smoothstep(0.05, -0.25, p.x) * dt * 1.8;
                } else {
                    float fanA = atan2(p.z, p.x);
                    float yMask = exp(-yOff * yOff * 160.0);
                    float3 lines = COL_ION_CYAN  * exp(-abs(fanA + 0.34) * 34.0) * 1.2
                                 + COL_NEON_GOLD * exp(-abs(fanA + 0.16) * 34.0) * 1.3
                                 + COL_NEON_ORG  * exp(-abs(fanA - 0.00) * 32.0) * 1.4
                                 + COL_NEON_RED  * exp(-abs(fanA - 0.15) * 30.0) * 1.7
                                 + COL_NEON_RUBY * exp(-abs(fanA - 0.30) * 32.0) * 1.2;
                    beamAcc += lines * yMask * exp(-p.x * 0.25) * dt * (1.2 + 1.1 * u.rms);
                }
            }
        }
    }

    // 3. Raymarch True 3D Refractive Optical Crystal Triangular Prism floating slightly above bench!
    float tDist = 0.0;
    bool hitPrism = false;
    for (int i = 0; i < 64; i++) {
        float3 p = ro + dir * tDist;
        float3 qp = p - float3(0.0, -0.10, 0.0);
        qp.xz = rot2(0.35 + lt * 0.18) * qp.xz;
        float d = sdTriPrism(qp, float2(1.05, 0.42));
        if (d < 0.002) {
            hitPrism = true;
            float e = 0.003;
            float3 p0 = qp;
            float3 n = normalize(float3(
                sdTriPrism(p0 + float3(e,0,0), float2(1.05,0.42)) - sdTriPrism(p0 - float3(e,0,0), float2(1.05,0.42)),
                sdTriPrism(p0 + float3(0,e,0), float2(1.05,0.42)) - sdTriPrism(p0 - float3(0,e,0), float2(1.05,0.42)),
                sdTriPrism(p0 + float3(0,0,e), float2(1.05,0.42)) - sdTriPrism(p0 - float3(0,0,e), float2(1.05,0.42))
            ));
            n.xz = rot2(-(0.35 + lt * 0.18)) * n.xz;
            float fres = pow(1.0 - max(dot(n, -dir), 0.0), 2.8);
            float spec1 = pow(max(dot(n, normalize(normalize(float3(-0.7, 0.6, -0.5)) - dir)), 0.0), 72.0);
            float spec2 = pow(max(dot(n, normalize(normalize(float3( 0.7, 0.4, -0.6)) - dir)), 0.0), 48.0);

            // Real Smoked Heavy Optical Crystal Glass: dark translucent interior + razor-sharp chromatic Fresnel edges!
            float3 internalDisp = neonSpectrumColor(dot(n, float3(0.5, 0.7, 0.2)) * 0.6 + p.x * 0.5 + lt * 0.18);
            float edgeGlow = pow(fres, 1.4);
            float3 glassCol = col * 0.55 + float3(0.012, 0.016, 0.032) + internalDisp * (0.06 + edgeGlow * 1.35) + COL_WHITE_HOT * (spec1 * 2.4 + spec2 * 1.2);
            col = glassCol;
            break;
        }
        tDist += clamp(d * 0.72, 0.004, 0.35);
        if (tDist > min(tableT, 10.0)) break;
    }

    col += beamAcc;
    return col;
}

// ============================================================================
// SHOT 5 (20.5-26.0s): MONUMENTAL 3D KIFS/MANDELBOX OBSIDIAN-GLASS NEON CATHEDRAL
// ============================================================================
struct TrapDE { float d; float trap1; float trap2; };

static TrapDE mapCathedral(float3 p, float lt) {
    float3 q = p;
    q.z = fmod(abs(q.z) + 2.4, 4.8) - 2.4;
    q.xy = abs(q.xy) - float2(1.45, 1.15);

    float scale = 2.08;
    float dr = 1.0;
    float trap1 = 1e6;
    float trap2 = 1e6;
    float3 c = float3(1.18, 0.92, 1.08);
    float2x2 rA = rot2(0.22 + 0.07 * sin(lt * 0.45));
    float2x2 rB = rot2(-0.18 + 0.05 * cos(lt * 0.35));

    for (int i = 0; i < 7; i++) {
        q = clamp(q, -1.0, 1.0) * 2.0 - q;
        float r2 = dot(q, q);
        if (r2 < 0.28) { float temp = 1.0 / 0.28; q *= temp; dr *= temp; }
        else if (r2 < 1.0) { float temp = 1.0 / r2; q *= temp; dr *= temp; }
        q.xy = rA * q.xy;
        q.yz = rB * q.yz;
        q = q * scale + c;
        dr = dr * abs(scale) + 1.0;
        trap1 = min(trap1, length(q.xz));
        trap2 = min(trap2, abs(q.y));
    }

    float dBox = (length(max(abs(q) - float3(1.1), 0.0)) - 0.04) / abs(dr);
    float dNave = -(length(p.xy) - 0.64);
    return TrapDE{ max(dBox, dNave), trap1, trap2 };
}

static float3 renderShot5(float2 uv, Uniforms u) {
    float lt = u.time - 20.5; // 0..5.5s
    float3 ro = float3(sin(lt * 0.55) * 0.22, cos(lt * 0.45) * 0.14, lt * 1.48);
    float2 ruv = rot2(sin(lt * 0.42) * 0.22) * uv;
    float3 dir = normalize(float3(ruv, 1.24));
    dir.xz = rot2(sin(lt * 0.48) * 0.16) * dir.xz;

    float tDist = 0.0;
    bool hit = false;
    TrapDE res = TrapDE{10.0, 0.0, 0.0};
    float3 glowAcc = float3(0.0);
    int steps = 0;

    for (int i = 0; i < 84; i++) {
        steps = i;
        float3 p = ro + dir * tDist;
        res = mapCathedral(p, lt);

        float pulseWave = 0.5 + 0.5 * sin(p.z * 2.4 - lt * 6.5);
        float vein = exp(-res.trap2 * 4.5) * (0.4 + 0.6 * pulseWave);
        float3 veinCol = mix(COL_NEON_RED, COL_ION_CYAN, smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(p.z * 0.75 + res.trap1 * 1.5)));
        veinCol = mix(veinCol, COL_NEON_GOLD, pow(pulseWave, 4.0) * 0.55);

        glowAcc += veinCol * (0.0020 / (abs(res.d) + 0.015)) * vein * exp(-tDist * 0.16) * (0.12 + 0.16 * u.highMid + 0.14 * u.subBass);

        if (res.d < 0.0014 * (1.0 + tDist * 0.35)) { hit = true; break; }
        tDist += clamp(res.d * 0.80, 0.003, 0.42);
        if (tDist > 15.5) break;
    }

    float3 fogCol = mix(COL_OBSIDIAN, COL_NEON_RED * 0.10 + COL_ION_CYAN * 0.08, exp(-length(uv) * 2.2)) * (0.7 + 0.5 * u.rms);
    float3 col = fogCol;

    if (hit) {
        float3 p = ro + dir * tDist;
        float e = 0.0018 * (1.0 + tDist * 0.32);
        float3 n = normalize(float3(
            mapCathedral(p + float3(e,0,0), lt).d - mapCathedral(p - float3(e,0,0), lt).d,
            mapCathedral(p + float3(0,e,0), lt).d - mapCathedral(p - float3(0,e,0), lt).d,
            mapCathedral(p + float3(0,0,e), lt).d - mapCathedral(p - float3(0,0,e), lt).d
        ));
        float ao = pow(clamp(1.0 - float(steps) / 72.0, 0.04, 1.0), 1.9) * clamp(mapCathedral(p + n * 0.08, lt).d / 0.08, 0.12, 1.0);

        float3 lPos1 = ro + float3(0.38 * sin(lt * 1.5), 0.32 * cos(lt * 1.2), 2.4);
        float3 lPos2 = ro + float3(-0.38 * cos(lt * 1.3), -0.28 * sin(lt * 1.4), 4.8);
        float3 lDir1 = normalize(lPos1 - p); float3 lDir2 = normalize(lPos2 - p);
        float att1 = 1.0 / (1.0 + 0.28 * dot(lPos1 - p, lPos1 - p));
        float att2 = 1.0 / (1.0 + 0.22 * dot(lPos2 - p, lPos2 - p));

        float diff1 = max(dot(n, lDir1), 0.0); float diff2 = max(dot(n, lDir2), 0.0);
        float spec1 = pow(max(dot(n, normalize(lDir1 - dir)), 0.0), 56.0);
        float spec2 = pow(max(dot(n, normalize(lDir2 - dir)), 0.0), 42.0);
        float fresnel = pow(1.0 - max(dot(n, -dir), 0.0), 3.8);

        float ribLine = smoothstep(0.10, 0.015, res.trap2) * (0.4 + 0.6 * sin(p.z * 3.2 - lt * 7.0));
        float goldEdge = smoothstep(0.22, 0.05, res.trap1);
        float3 emissive = mix(COL_NEON_RED, COL_NEON_ORG, 0.35) * ribLine * (0.85 + 1.15 * u.highMid + 0.9 * u.onset)
                        + COL_NEON_GOLD * goldEdge * (0.14 + 0.28 * u.brilliance);

        // Dark liquid obsidian-titanium vaults veined with glowing neon conduits!
        float3 surf = float3(0.014, 0.012, 0.024) * (0.18 + diff1 * att1 * 1.5 + diff2 * att2 * 1.4);
        surf += COL_NEON_RED * (diff1 * 0.22 + spec1 * 1.45) * att1;
        surf += COL_ION_CYAN * (diff2 * 0.22 + spec2 * 1.45) * att2;
        surf += neonSpectrumColor(dot(n, float3(0.4, 0.7, 0.2)) + lt * 0.12) * fresnel * (0.48 + 0.42 * u.rms);
        surf = surf * ao + emissive * (0.45 + 0.55 * ao);

        col = mix(surf, fogCol, 1.0 - exp(-tDist * tDist * 0.025));
    }

    col += glowAcc * 0.22;
    col += mix(COL_NEON_GOLD, COL_ION_CYAN, 0.4) * exp(-length(ruv) * 7.2) * (0.28 + 0.42 * u.brilliance);
    return col;
}

// ============================================================================
// SHOT 6 (26.0-32.0s): INTERSTELLAR GRAVITATIONAL-LENSING NEON BLACK HOLE!
// True 96-step Null-Geodesic Curved Spacetime + Doppler Beamed Accretion Disk
// ============================================================================
static float3 renderShot6(float2 uv, Uniforms u) {
    float lt = max(0.0, u.time - 26.0); // 0..6.0s
    float accel = smoothstep(1.5, 5.8, lt);

    // Classic Interstellar Gargantua framing: wide majestic view showing the full black sphere & curved Einstein halo!
    float camYaw = lt * 0.22 - 0.55;
    float camElev = 0.14 + 0.06 * sin(lt * 0.45);
    float camDist = mix(9.4, 6.2, pow(accel, 1.6)) - u.subBass * 0.14;

    float3 ro = float3(sin(camYaw) * cos(camElev), sin(camElev), -cos(camYaw) * cos(camElev)) * camDist;
    float3 fw = normalize(-ro);
    float3 rt = normalize(cross(float3(0.0, 1.0, 0.0), fw));
    float3 up = cross(fw, rt);
    float2 ruv = rot2(-0.14 + 0.06 * sin(lt * 0.4)) * uv;
    float3 dir = normalize(fw * 1.65 + rt * ruv.x + up * ruv.y);

    float3 p = ro;
    float3 v = dir;
    float rs = 1.05;
    float3 acc = float3(0.0);
    float hitHorizon = 0.0;
    float minR = 1e6;

    for (int i = 0; i < 128; i++) {
        float r2 = dot(p, p);
        float r = sqrt(r2);
        minR = min(minR, r);
        if (r < rs) { hitHorizon = 1.0; break; }
        if (r > 18.0 && dot(p, v) > 0.0) break;

        float3 h = cross(p, v);
        float3 grav = -1.50 * rs * dot(h, h) * p / max(r2 * r2 * r, 0.001);
        float dt = clamp(0.036 * r, 0.028, 0.22);
        v = normalize(v + grav * dt);
        float3 pNext = p + v * dt;

        // Clean razor-thin equatorial volumetric accretion disk crossing (ZERO concentric artifacts!)
        float diskR = length(p.xz);
        float diskH = abs(p.y);
        if (diskR > rs * 1.55 && diskR < 6.2 && diskH < 0.38) {
            float ang = atan2(p.z, p.x);
            float swirl = ang + (4.2 / sqrt(diskR)) - lt * (1.75 + 0.55 / diskR + accel * 1.1);
            float3 sampleP = float3(cos(swirl) * diskR * 0.95, p.y * 4.5, sin(swirl) * diskR * 0.95);
            float n1 = fbm3(sampleP * 1.45 + float3(0.0, lt * 0.35, 0.0));
            float n2 = fbm3(sampleP * 3.4 - float3(lt * 0.85, 0.0, n1 * 1.8));

            float radialMask = smoothstep(rs * 1.55, rs * 2.05, diskR) * (1.0 - smoothstep(3.2, 6.1, diskR));
            float vertMask = exp(-diskH * diskH * (55.0 + diskR * 6.0));
            float streaks = pow(clamp(n1 * 0.72 + n2 * 0.58, 0.0, 1.0), 1.8) * (0.5 + 0.5 * sin(diskR * 9.0 - lt * 5.2 + n1 * 4.5));
            float density = radialMask * vertMask * streaks;

            // Relativistic Doppler beaming: approaching left side blazing White-Gold/Cyan, receding right side fiery 640nm Neon-Red!
            float3 tangent = normalize(float3(-p.z, 0.0, p.x));
            float doppler = clamp(dot(tangent, -v) * 0.5 + 0.5, 0.0, 1.0);
            float innerHeat = exp(-(diskR - rs * 1.55) * 1.25);

            float3 diskCol = mix(COL_NEON_RED, COL_ION_CYAN, pow(doppler, 1.4) * 0.72);
            diskCol = mix(diskCol, COL_NEON_GOLD, innerHeat * 0.78 + doppler * 0.35);
            diskCol = mix(diskCol, COL_WHITE_HOT, innerHeat * doppler * 0.58);

            acc += diskCol * density * dt * (2.6 + 1.8 * u.rms + 1.2 * u.subBass);
        }

        p = pNext;
    }

    float3 bg = COL_OBSIDIAN;
    if (hitHorizon < 0.5) {
        // Razor-crisp analytical Einstein Photon Sphere Ring ONLY on rays that grazed outside the shadow!
        float graze = exp(-abs(minR - rs * 1.48) * 14.0);
        acc += mix(COL_NEON_GOLD, COL_WHITE_HOT, 0.55) * graze * (0.85 + 0.85 * u.brilliance + 0.6 * accel);

        float3 bv = normalize(v);
        float neb = fbm3(bv * 3.5 + float3(lt * 0.04, 0.0, 0.0));
        bg += mix(COL_NEON_RUBY * 0.18, COL_ION_CYAN * 0.22, neb) * pow(neb, 3.4) * (0.4 + 0.45 * u.rms);
        float2 st = float2(atan2(bv.z, bv.x) * 38.0, asin(clamp(bv.y, -1.0, 1.0)) * 38.0);
        float sr = hash21(floor(st));
        if (sr > 0.978) {
            float2 fl = fract(st) - 0.5;
            bg += mix(COL_WHITE_HOT, COL_ION_CYAN, fract(sr * 37.0)) * exp(-dot(fl, fl) * 48.0) * 1.1;
        }
    }

    float3 col = bg + acc;
    float finalSurge = pow(smoothstep(5.55, 6.0, lt), 2.0);
    col += mix(COL_NEON_GOLD, COL_WHITE_HOT, 0.65) * exp(-length(uv) * (10.0 - 7.5 * finalSurge)) * finalSurge * 2.8;
    return col;
}

// ============================================================================
// SHOT 7 (32.0-38.5s): D MAJOR SUPERNOVA — 2-ANGLE 3D BLOOMING MANDELBULB!
// 7A (32.0-35.5s): Wide 10-Fold Supernova Crown | 7B (35.5-38.5s): Macro Canyon Flyby!
// ============================================================================
struct BulbDE { float d; float trapR; };

static BulbDE mapMandelbulb(float3 p, float lt, float audioPulse) {
    float3 z = p;
    z.xz = rot2(lt * 0.34) * z.xz;
    z.yz = rot2(0.35 + sin(lt * 0.42) * 0.24) * z.yz;
    float dr = 1.0; float r = 0.0;
    float power = 7.6 + 0.70 * sin(lt * 0.78) + audioPulse * 0.28;
    float trapR = 1e6;

    for (int i = 0; i < 8; i++) {
        r = length(z);
        if (r > 2.2) break;
        trapR = min(trapR, r);
        float theta = acos(clamp(z.z / max(r, 1e-5), -1.0, 1.0));
        float phi   = atan2(z.y, z.x);
        dr = pow(r, power - 1.0) * power * dr + 1.0;
        float zr = pow(r, power);
        theta = theta * power + lt * 0.14;
        phi   = phi   * power;
        z = zr * float3(sin(theta) * cos(phi), sin(phi) * sin(theta), cos(theta)) + p;
    }
    return BulbDE{ 0.5 * log(max(r, 1e-4)) * r / max(dr, 1e-4), trapR };
}

static float3 renderShot7(float2 uv, Uniforms u) {
    float lt = max(0.0, u.time - 32.0); // 0..6.5s
    // Smooth continuous camera dive from wide 10-fold Supernova reveal -> thrilling low-altitude macro canyon flyby!
    float macroBlend = smoothstep(2.4, 4.6, lt);
    float3 col = float3(0.0014, 0.0007, 0.0022);

    float rad = length(uv);
    float ang = atan2(uv.y, uv.x);

    // 10-Fold Radial Supernova Streamers gracefully receding as camera dives into the fractal ridges
    float wideVis = 1.0 - macroBlend * 0.85;
    if (wideVis > 0.01) {
        float waveR = lt * 0.95;
        float shock = exp(-abs(rad - waveR) * 24.0) * exp(-lt * 0.75);
        col += mix(COL_NEON_GOLD, COL_NEON_RED, 0.5 + 0.5 * sin(ang * 10.0)) * shock * 1.45 * wideVis;
        float tenRays = pow(0.5 + 0.5 * cos(ang * 10.0 - lt * 0.85), 10.0) * exp(-rad * 1.75) * smoothstep(0.18, 0.42, rad);
        col += mix(COL_NEON_RED, COL_NEON_GOLD, 0.5 + 0.5 * sin(ang * 5.0 + lt)) * tenRays * (0.48 + 0.65 * u.rms) * wideVis;

        float symX = abs(uv.x);
        float wCurve = sin(symX * 3.4 - lt * 1.25) * 0.22 + cos(symX * 2.0 + lt * 0.7) * 0.10;
        float wing = exp(-abs(uv.y - wCurve * (0.28 + symX)) * 13.0) * smoothstep(0.18, 0.52, symX) * exp(-symX * 0.78);
        col += mix(mix(COL_NEON_RED, COL_NEON_GOLD, 0.5 + 0.5 * sin(ang * 10.0 - lt * 4.0)), COL_ION_CYAN, smoothstep(0.32, 1.1, symX)) * wing * (0.44 + 0.68 * u.highMid) * wideVis;
    }

    // Continuous smooth orbital dive path (ZERO abrupt jump at 35.5s!)
    float camZ_wide = mix(-2.78, -3.28, smoothstep(0.0, 2.5, lt)) - u.subBass * 0.08;
    float3 roWide = float3(sin(lt * 0.36) * 0.62, cos(lt * 0.28) * 0.28, camZ_wide);
    float3 tgtWide = float3(0.0);

    float mt = max(0.0, lt - 2.6);
    float aM = mt * 0.44 + 0.55;
    float3 roMacro = float3(cos(aM) * 1.82, 0.40 - mt * 0.09, sin(aM) * 1.82);
    float3 tgtMacro = float3(-cos(aM) * 0.32, -0.14, -sin(aM) * 0.32);

    float3 ro = mix(roWide, roMacro, macroBlend);
    float3 target = mix(tgtWide, tgtMacro, macroBlend);

    float3 fw = normalize(target - ro);
    float3 rt = normalize(cross(float3(0.0, 1.0, 0.0), fw));
    float3 up = cross(fw, rt);
    float2 ruv = rot2((-0.14 + mt * 0.08) * macroBlend) * uv;
    float3 dir = normalize(fw * mix(1.48, 1.36, macroBlend) + rt * ruv.x + up * ruv.y);

    float b = dot(ro, dir);
    float cSph = dot(ro, ro) - 2.35 * 2.35;
    float disc = b * b - cSph;
    float3 coronaAcc = float3(0.0);

    if (disc > 0.0) {
        float tNear = max(0.0, -b - sqrt(disc));
        float tFar  = -b + sqrt(disc);
        float tDist = tNear;
        bool hit = false;
        BulbDE res = BulbDE{10.0, 0.0};
        int steps = 0;

        for (int i = 0; i < 88; i++) {
            steps = i;
            float3 p = ro + dir * tDist;
            res = mapMandelbulb(p, lt, u.subBass * 0.4 + u.onset * 0.4);
            coronaAcc += mix(COL_NEON_RED, COL_NEON_ORG, smoothstep(0.2, 0.9, res.trapR)) * (0.0009 / (abs(res.d) + 0.016)) * (0.14 + 0.16 * u.rms);
            if (res.d < mix(0.0012, 0.0008, macroBlend)) { hit = true; break; }
            tDist += clamp(res.d * 0.85, 0.0015, 0.18);
            if (tDist > tFar) break;
        }

        if (hit) {
            float3 p = ro + dir * tDist;
            float e = mix(0.0016, 0.0011, macroBlend);
            float aP = u.subBass * 0.4 + u.onset * 0.4;
            float3 n = normalize(float3(
                mapMandelbulb(p + float3(e,0,0), lt, aP).d - mapMandelbulb(p - float3(e,0,0), lt, aP).d,
                mapMandelbulb(p + float3(0,e,0), lt, aP).d - mapMandelbulb(p - float3(0,e,0), lt, aP).d,
                mapMandelbulb(p + float3(0,0,e), lt, aP).d - mapMandelbulb(p - float3(0,0,e), lt, aP).d
            ));
            float ao = pow(clamp(1.0 - float(steps) / 56.0, 0.04, 1.0), 2.1);
            float3 keyDir = normalize(float3(0.65, 0.85, -0.75));
            float3 rimDir = normalize(float3(-0.8, -0.4, -0.3));
            float diffKey = max(dot(n, keyDir), 0.0);
            float diffRim = max(dot(n, rimDir), 0.0);
            float specKey = pow(max(dot(n, normalize(keyDir - dir)), 0.0), 64.0);
            float specRim = pow(max(dot(n, normalize(rimDir - dir)), 0.0), 36.0);
            float fresnel = pow(1.0 - max(dot(n, -dir), 0.0), 3.6);

            float3 trapCol = mix(float3(0.06, 0.015, 0.025), COL_NEON_RED * 0.68, smoothstep(0.18, 0.68, res.trapR));
            trapCol = mix(trapCol, COL_NEON_GOLD * 0.65, smoothstep(0.65, 1.05, length(p)));
            float innerFire = pow(clamp(1.0 - res.trapR * 1.35, 0.0, 1.0), 3.2);

            float3 surf = trapCol * (0.12 + 0.85 * diffKey) * ao;
            surf += COL_NEON_GOLD * specKey * 1.45 * ao;
            surf += COL_NEON_RUBY * (diffRim * 0.35 + specRim * 1.15) * ao;
            surf += COL_ION_CYAN  * fresnel * (1.35 + 0.90 * u.brilliance) * (0.35 + 0.65 * ao);
            surf += mix(COL_NEON_RED, COL_NEON_ORG, 0.45) * innerFire * (0.85 + 0.75 * u.subBass + 0.55 * u.rms);
            col = surf;
        }
    }

    col += coronaAcc * 0.28;
    float burst1 = exp(-max(0.0, lt) * 5.8);
    col += mix(COL_WHITE_HOT, COL_NEON_GOLD, 0.45) * burst1 * exp(-rad * 2.0) * 1.15;
    return col;
}

// ============================================================================
// SHOTS 8 & 9 (38.5-50.0s): MIRROR OCEAN AURORA -> NOBLE OCTET CODA MONOLITH
// Poetic rhyme with Shot 1: Rippling Obsidian Sea reflecting Aurora, Octet & GEMINI 4 NEON!
// ============================================================================
static float3 renderShot89(float2 uv, Uniforms u) {
    float t = u.time;
    float lt = max(0.0, t - 38.5); // 0..11.5s
    float auroraAmt = 1.0 - smoothstep(3.5, 6.2, lt);
    float octetAmt  = smoothstep(3.8, 6.0, lt) * (1.0 - smoothstep(9.8, 11.5, lt));
    float fadeOut   = 1.0 - smoothstep(9.9, 11.5, lt);

    // Smooth camera descent from majestic aurora vista into intimate mirror-water closing framing
    float3 ro = float3(sin(lt * 0.14) * 0.30, mix(0.68, 0.40, smoothstep(0.0, 5.5, lt)), -3.5 + lt * 0.14);
    float3 dir = normalize(float3(uv.x, uv.y + 0.09, 1.38));

    float3 col;
    if (dir.y >= 0.0) {
        col = evalOceanSky(dir, t, u, auroraAmt, octetAmt);
    } else {
        float dist = -ro.y / dir.y;
        float3 wp = ro + dir * dist;
        float2 grad = waterRippleGrad(wp.xz, t, 0.55);
        float3 n = normalize(float3(grad.x, 1.0, grad.y));
        float3 refDir = reflect(dir, n);
        refDir.y = max(refDir.y, 0.002);

        float fresnel = 0.16 + 0.84 * pow(1.0 - max(dot(n, -dir), 0.0), 3.8);
        float3 refSky = evalOceanSky(refDir, t, u, auroraAmt, octetAmt);
        float distFade = exp(-dist * 0.025);
        col = mix(COL_OBSIDIAN, refSky, fresnel * 0.94) * (0.52 + 0.48 * distFade);
    }

    float hLine = exp(-abs(dir.y) * 95.0);
    col += mix(COL_NEON_RED, COL_ION_CYAN, smoothstep(-0.6, 0.6, uv.x)) * hLine * (0.28 + 0.35 * u.rms) * fadeOut;
    return col * fadeOut;
}

// ============================================================================
// PASS 1: CONTINUOUS MOMENTUM-MATCHED OPTICAL ZOOM-DISSOLVE SCENE KERNEL!
// Zero jarring cuts: every boundary bridges with matched forward optical zoom,
// smooth S-curve HDR dissolve, and shared chromatic light veil!
// ============================================================================
static float3 evalShotById(int id, float2 uv, Uniforms u) {
    if (id == 0) return renderShot1(uv, u);
    if (id == 1) return renderShot2(uv, u);
    if (id == 2) return renderShot2B(uv, u);
    if (id == 3) return renderShot3(uv, u);
    if (id == 4) return renderShot4(uv, u);
    if (id == 5) return renderShot5(uv, u);
    if (id == 6) return renderShot6(uv, u);
    if (id == 7) return renderShot7(uv, u);
    return renderShot89(uv, u);
}

kernel void sceneKernel(
    texture2d<float, access::write> outTex [[texture(0)]],
    constant Uniforms &u [[buffer(0)]],
    uint2 gid [[thread_position_in_grid]]
) {
    if (gid.x >= uint(u.width) || gid.y >= uint(u.height)) return;

    float2 res = float2(u.width, u.height);
    float2 uv = float2(
        (float(gid.x) + 0.5 - 0.5 * res.x) / res.y,
       -(float(gid.y) + 0.5 - 0.5 * res.y) / res.y
    );

    float t = u.time;
    // Shot boundary timestamps (8 smooth optical-zoom dissolves across 9 worlds!)
    const float cuts[8] = { 5.5, 7.5, 11.5, 16.5, 20.5, 26.0, 32.0, 38.5 };
    const float halfW[8] = { 0.45, 0.42, 0.48, 0.48, 0.48, 0.52, 0.42, 0.65 };

    // Determine primary shot and check if we are inside a smooth optical transition window
    int shotA = 8;
    for (int i = 0; i < 8; i++) {
        if (t < cuts[i]) { shotA = i; break; }
    }

    int transIdx = -1;
    float p = 0.0;
    for (int i = 0; i < 8; i++) {
        if (abs(t - cuts[i]) < halfW[i]) {
            transIdx = i;
            p = smoothstep(cuts[i] - halfW[i], cuts[i] + halfW[i], t);
            break;
        }
    }

    float3 col;
    if (transIdx >= 0) {
        // Momentum-matched optical zoom-dive dissolve: outgoing zooms smoothly inward while incoming glides forward!
        float zoomAmt = (transIdx == 5) ? 0.10 : (transIdx == 7 ? 0.12 : 0.22); // gentler on dramatic Black Hole & Ocean dissolves
        float2 uvOut = uv * (1.0 - p * zoomAmt);
        float2 uvIn  = uv * (1.0 + (1.0 - p) * zoomAmt);

        // Subtle matching optical roll twist during dive transitions
        float twist = sin(p * 3.14159265) * ((transIdx == 0 || transIdx == 1 || transIdx == 4) ? 0.09 : 0.03);
        uvOut = rot2(twist) * uvOut;
        uvIn  = rot2(-twist * 0.5) * uvIn;

        float3 cOut = evalShotById(transIdx,     uvOut, u);
        float3 cIn  = evalShotById(transIdx + 1, uvIn,  u);

        // Optical HDR mix + subtle luminous energy bridge peaking softly at p = 0.5 (except hush cut into Black Hole!)
        col = mix(cOut, cIn, p);
        float bridgePeak = sin(p * 3.14159265);
        float rad = length(uv);
        if (transIdx == 5) {
            // Cathedral circular nave smoothly darkening into Black Hole event horizon!
            col *= mix(1.0, 0.62, bridgePeak * 0.55);
        } else {
            float3 veilCol = (transIdx == 6) ? mix(COL_NEON_GOLD, COL_WHITE_HOT, 0.55)
                           : (transIdx % 2 == 0 ? mix(COL_NEON_ORG, COL_ION_CYAN, 0.45) : mix(COL_ION_CYAN, COL_NEON_RED, 0.45));
            col += veilCol * exp(-rad * 2.8) * bridgePeak * (transIdx == 6 ? 0.72 : 0.24);
        }
    } else {
        col = evalShotById(shotA, uv, u);
    }

    col = clamp(col, float3(0.0), float3(10.0));
    outTex.write(float4(col, 1.0), gid);
}

// ============================================================================
// PASS 2: 36,000 CONTINUOUSLY MORPHING 3D GPU PARTICLES (ZERO TELEPORTING!)
// ============================================================================
struct ParticleOut {
    float4 position [[position]];
    float  pointSize [[point_size]];
    float4 color;
    float2 velDir;
    float  streakAmt;
};

static inline float segW(float t, float t0, float t1, float fade) {
    return smoothstep(t0 - fade, t0 + fade, t) * (1.0 - smoothstep(t1 - fade, t1 + fade, t));
}

vertex ParticleOut particleVertex(
    uint vid [[vertex_id]],
    constant Uniforms &u [[buffer(0)]]
) {
    ParticleOut out;
    float id = float(vid);
    float3 rnd  = hash31(id * 1.137 + 17.3);
    float3 rnd2 = hash31(id * 3.719 + 91.7);

    float t = u.time;
    float aspect = u.width / u.height;

    // Smooth overlapping weights so particles FLOW continuously between every scene!
    float wSeaOpen  = segW(t, -2.0,  5.5, 0.65);
    float wTunnel   = segW(t,  5.5, 11.5, 0.65);
    float wQuantum  = segW(t, 11.5, 16.5, 0.65);
    float wPrism    = segW(t, 16.5, 20.5, 0.65);
    float wCathedr  = segW(t, 20.5, 26.0, 0.65);
    float wBlackH   = segW(t, 26.0, 32.0, 0.65);
    float wSupernov = segW(t, 32.0, 38.5, 0.70);
    float wSeaClose = segW(t, 38.5, 52.0, 0.85);
    float wSum = max(0.001, wSeaOpen + wTunnel + wQuantum + wPrism + wCathedr + wBlackH + wSupernov + wSeaClose);

    // 1. Mist/raindrop motes above mirror sea (open & close)
    float3 pSea = float3((rnd.x - 0.5) * 6.5, fract(rnd.y - t * (0.04 + rnd2.x * 0.08)) * 3.4 - 0.9, 1.5 + rnd.z * 3.9);

    // 2. High-speed warp sparks down Glass Tube / Helices / Cathedral
    float zTun = 5.2 - fract(rnd.z + t * 0.36 * (0.6 + rnd2.x * 0.8)) * 4.8;
    float aTun = rnd.x * 6.28318 + zTun * 0.25;
    float rTun = 0.45 + rnd.y * 1.95;
    float3 pTun = float3(cos(aTun) * rTun, sin(aTun) * rTun, max(0.38, zTun));

    // 3. Quantum photon field orbiting the 10Ne core
    float thQ = rnd.x * 6.28318 + t * (0.45 + rnd2.x * 0.45);
    float phQ = acos(2.0 * rnd.y - 1.0);
    float rQ = 0.95 + pow(rnd.z, 0.6) * 2.1;
    float3 pQuant = float3(sin(phQ) * cos(thQ) * rQ, cos(phQ) * rQ * 0.85, 3.0 + sin(phQ) * sin(thQ) * rQ * 0.6);

    // 4. Optical-lab dust motes floating in Crystal Prism beams
    float3 pPrism = float3((rnd.x - 0.5) * 5.2 + sin(t * 0.2 + id) * 0.2, (rnd.y - 0.5) * 2.5 + cos(t * 0.3 + id) * 0.1, 1.8 + rnd.z * 3.2);

    // 5. Relativistic accretion embers spiraling around the Black Hole
    float rBH = 0.92 + pow(rnd.y, 0.7) * 2.5;
    float aBH = rnd.x * 6.28318 - t * (1.4 / sqrt(rBH));
    float3 pBH = float3(cos(aBH) * rBH * 1.25, sin(aBH) * rBH * 0.22 + (rnd2.y - 0.5) * 0.32, 3.4 + sin(aBH) * rBH * 0.6);

    // 6. 10-Fold Supernova diamond photon explosion
    float thS = rnd.x * 6.28318 + t * (0.28 + rnd2.x * 0.22);
    float phS = acos(2.0 * rnd.y - 1.0);
    float rS = (0.95 + fract(rnd.z + t * 0.14) * 2.85) * (1.0 + u.subBass * 0.14);
    float3 pSup = float3(sin(phS) * cos(thS) * rS * 1.35, cos(phS) * rS * 0.85, 2.9 + sin(phS) * sin(thS) * rS * 0.7);

    float3 pos3D = (pSea * (wSeaOpen + wSeaClose) + pTun * (wTunnel + wCathedr) + pQuant * wQuantum
                  + pPrism * wPrism + pBH * wBlackH + pSup * wSupernov) / wSum;

    float streakAmt = (wTunnel * 0.62 + wCathedr * 0.90 + wBlackH * 0.42 + wSupernov * 0.36) / wSum;
    float shotDim   = ((wSeaOpen + wSeaClose) * 0.64 + (wTunnel + wCathedr + wBlackH + wSupernov) * 1.0
                     + wQuantum * 0.72 + wPrism * 0.48) / wSum;

    float zSafe = max(0.38, pos3D.z);
    float fov = 1.45;
    float2 ndc = float2(pos3D.x * fov / (zSafe * aspect), pos3D.y * fov / zSafe);
    out.position = float4(ndc, 0.0, 1.0);

    float twinkle = 0.48 + 0.52 * sin(t * (3.5 + rnd2.x * 9.0) + id);
    float baseSz = mix(1.3, 7.2, pow(rnd2.y, 4.3));
    float audioBoost = 1.0 + u.brilliance * 0.45 + u.onset * 0.30;
    out.pointSize = clamp((baseSz / zSafe) * 1.85 * audioBoost * mix(1.0, 1.75, streakAmt), 1.3, 19.0);

    float3 col;
    if (rnd2.z < 0.34)      col = COL_NEON_RED;
    else if (rnd2.z < 0.58) col = COL_NEON_ORG;
    else if (rnd2.z < 0.78) col = COL_NEON_GOLD;
    else if (rnd2.z < 0.92) col = COL_ION_CYAN;
    else                    col = COL_WHITE_HOT;

    float envFade = smoothstep(0.0, 0.8, t) * (1.0 - smoothstep(48.2, 50.0, t));
    float titleClear = 1.0 - u.titleAlpha * exp(-dot((ndc - float2(0.0, 0.16)) * float2(1.0, 3.2), (ndc - float2(0.0, 0.16)) * float2(1.0, 3.2)) * 2.5) * 0.85;
    float alpha = clamp((0.18 + 0.48 * twinkle) * envFade * shotDim * titleClear * (0.50 + 0.55 * u.rms) / (0.75 + zSafe * 0.42), 0.0, 0.85);

    out.color = float4(col * (0.95 + u.brilliance * 0.58), alpha);
    out.velDir = normalize(ndc + float2(0.0001));
    out.streakAmt = streakAmt;
    return out;
}

fragment float4 particleFragment(
    ParticleOut in [[stage_in]],
    float2 ptCoord [[point_coord]]
) {
    float2 p = float2(ptCoord.x * 2.0 - 1.0, 1.0 - ptCoord.y * 2.0);
    float2 dir = in.velDir;
    float2 perp = float2(-dir.y, dir.x);
    float along = dot(p, dir);
    float across = dot(p, perp);
    float stretch = mix(1.0, 4.6, in.streakAmt);
    float thin    = mix(1.0, 0.34, in.streakAmt);
    float d2 = (along * along) / (stretch * stretch) + (across * across) / (thin * thin);

    float core = exp(-d2 * 14.5);
    float halo = exp(-d2 * 3.8) * 0.32;
    float intensity = (core + halo) * in.color.a;
    if (intensity < 0.004) discard_fragment();
    return float4(in.color.rgb * intensity, 1.0);
}

// ============================================================================
// PASS 3: MULTI-TIER HDR BLOOM
// ============================================================================
kernel void brightExtractKernel(
    texture2d<float, access::sample> inTex [[texture(0)]],
    texture2d<float, access::write> outTex [[texture(1)]],
    uint2 gid [[thread_position_in_grid]]
) {
    uint w = outTex.get_width(); uint h = outTex.get_height();
    if (gid.x >= w || gid.y >= h) return;
    constexpr sampler s(filter::linear, address::clamp_to_edge);
    float2 uv = (float2(gid) + 0.5) / float2(w, h);
    float3 c = inTex.sample(s, uv).rgb;
    float lum = dot(c, float3(0.2126, 0.7152, 0.0722));
    outTex.write(float4(c * smoothstep(0.68, 1.85, lum), 1.0), gid);
}

kernel void blurKernel(
    texture2d<float, access::sample> inTex [[texture(0)]],
    texture2d<float, access::write> outTex [[texture(1)]],
    constant float2 &dirStep [[buffer(0)]],
    uint2 gid [[thread_position_in_grid]]
) {
    uint w = outTex.get_width(); uint h = outTex.get_height();
    if (gid.x >= w || gid.y >= h) return;
    constexpr sampler s(filter::linear, address::clamp_to_edge);
    float2 uv = (float2(gid) + 0.5) / float2(w, h);
    const float weights[7] = { 0.1964825, 0.1760326, 0.1209854, 0.0647588, 0.0269955, 0.0087642, 0.0022159 };
    float3 sum = inTex.sample(s, uv).rgb * weights[0];
    for (int i = 1; i < 7; i++) {
        float2 off = dirStep * float(i) * 1.45;
        sum += inTex.sample(s, uv + off).rgb * weights[i];
        sum += inTex.sample(s, uv - off).rgb * weights[i];
    }
    outTex.write(float4(sum, 1.0), gid);
}

// ============================================================================
// PASS 4: CINEMA COMPOSITE + REAL WATER-REFLECTED 3D NEON TITLES & 2s 10/Ne!
// ============================================================================
static inline float3 acesFilmic(float3 x) {
    float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

kernel void compositeKernel(
    texture2d<float, access::sample> sceneTex  [[texture(0)]],
    texture2d<float, access::sample> bloom1    [[texture(1)]],
    texture2d<float, access::sample> bloom2    [[texture(2)]],
    texture2d<float, access::sample> titleTex  [[texture(3)]],
    texture2d<float, access::sample> emblemTex [[texture(4)]],
    texture2d<float, access::write>  outTex    [[texture(5)]],
    constant Uniforms &u [[buffer(0)]],
    uint2 gid [[thread_position_in_grid]]
) {
    uint w = outTex.get_width(); uint h = outTex.get_height();
    if (gid.x >= w || gid.y >= h) return;

    constexpr sampler s(filter::linear, address::clamp_to_edge);
    float2 uv = (float2(gid) + 0.5) / float2(w, h);
    float2 centered = uv - 0.5;
    float rad2 = dot(centered, centered);

    float caAmt = 0.0015 + 0.0026 * u.onset + 0.0014 * u.subBass;
    float2 caVec = centered * caAmt * (0.35 + rad2 * 2.0);
    float3 scene = float3(
        sceneTex.sample(s, uv + caVec).r,
        sceneTex.sample(s, uv).g,
        sceneTex.sample(s, uv - caVec).b
    );

    float3 b1 = bloom1.sample(s, uv).rgb;
    float3 b2 = bloom2.sample(s, uv).rgb;
    float3 anamorphic = float3(0.0);
    for (int k = -4; k <= 4; k++) {
        anamorphic += bloom2.sample(s, float2(uv.x + float(k) * 0.016, uv.y)).rgb * (1.0 - abs(float(k)) / 5.2);
    }
    anamorphic *= float3(1.00, 0.42, 0.25) * 0.034;

    float3 hdr = scene + b1 * 0.34 + b2 * 0.36 + anamorphic;

    // ========================================================================
    // BRIEF 2.0s HOLOGRAPHIC GLASS "10 / Ne" REFLECTED ON OPTICAL BENCH (Shot 4)
    // ========================================================================
    if (u.emblemAlpha > 0.001) {
        float lt4 = u.time - 16.5;
        float eScale = 1.25 - 0.06 * smoothstep(1.0, 3.0, lt4);
        // Elevate emblem slightly above the crystal prism (horizon/bench around uv.y = 0.62)
        float2 eCenter = float2(0.5, 0.42);
        float2 euv = (uv - eCenter) * eScale + 0.5;

        float eCore = emblemTex.sample(s, euv).a;
        float eHalo = 0.0; float wSum = 0.0;
        float jAng = hash21(float2(gid) + fract(u.time * 60.0) * 31.7) * 6.2831853;
        for (int k = 0; k < 20; k++) {
            float fk = float(k);
            float a = jAng + fk * 2.3999632;
            float rN = sqrt((fk + 0.5) / 20.0);
            float2 off = float2(cos(a), sin(a) * 1.7778) * (rN * 0.020);
            float wt = exp(-rN * rN * 2.8);
            eHalo += emblemTex.sample(s, euv + off).a * wt;
            wSum += wt;
        }
        eHalo /= max(wSum, 0.001);

        float buzz = 0.88 + 0.12 * sin(u.time * 54.0) * smoothstep(1.8, 0.8, lt4);
        float en = (0.95 + 0.55 * u.rms + 0.65 * u.onset) * buzz * u.emblemAlpha;
        hdr += mix(COL_NEON_RED, COL_NEON_ORG, 0.25) * eHalo * 2.2 * en;
        hdr += mix(COL_NEON_GOLD, COL_WHITE_HOT, 0.78) * eCore * 1.85 * en;

        // REAL MIRROR REFLECTION OF 10/Ne ON THE GLOSSY OBSIDIAN OPTICAL BENCH BELOW (uv.y > 0.62)!
        if (uv.y > 0.60) {
            float benchDist = uv.y - 0.60;
            float2 ruv = float2(uv.x, 0.60 - benchDist * 0.92);
            float2 reuv = (ruv - eCenter) * eScale + 0.5;
            reuv.x += sin(uv.y * 80.0 + u.time * 3.0) * 0.002 * benchDist;
            float rAlpha = emblemTex.sample(s, reuv).a * exp(-benchDist * 5.2) * 0.52 * en;
            hdr += mix(COL_NEON_RED, COL_NEON_GOLD, 0.45) * rAlpha * 1.65;
        }
    }

    // ========================================================================
    // SHOT 1 & SHOT 9: REAL WATER-REFLECTED HIGH-VOLTAGE "GEMINI 4 NEON"!!
    // ========================================================================
    if (u.titleAlpha > 0.001) {
        // Horizon sits at uv.y = 0.59 (dir.y = 0 -> uv.y_3d = -0.09 -> screen uv.y = 0.5 + 0.09 = 0.59!)
        float horizonY = 0.59;
        float2 tCenter = float2(0.5, 0.415); // Floating majestically right above the mirror water!
        float scale = mix(1.04, 0.99, u.titleReveal);
        float2 tuv = (uv - tCenter) * scale + 0.5;

        // High-voltage left-to-right neon tube ignition wave in Shot 1 (smooth fade in Shot 9)
        float igniteMask = (u.titleMode < 0.5)
            ? smoothstep(tuv.x - 0.14, tuv.x + 0.04, mix(-0.15, 1.35, clamp(u.titleReveal * 1.65, 0.0, 1.0)))
            : 1.0;
        // Authentic subtle transformer starter flicker right as each letter ignites!
        float edgeSpark = (u.titleMode < 0.5)
            ? (0.85 + 0.15 * sin(u.time * 58.0 + floor(tuv.x * 14.0) * 7.0) * (1.0 - smoothstep(0.4, 0.9, u.titleReveal)))
            : 1.0;
        float tVis = u.titleAlpha * igniteMask * edgeSpark;

        float3 prismGrad = mix(COL_NEON_RED, COL_ION_CYAN, smoothstep(0.22, 0.78, tuv.x));
        float sweepX = mix(-0.1, 1.1, u.titleReveal);
        float sweep = exp(-abs(tuv.x - sweepX) * 8.0);
        prismGrad = mix(prismGrad, COL_NEON_GOLD, sweep * 0.74 + u.titleMode * 0.22);

        // (A) ABOVE WATER: Crisp glass-tube wordmark + silky 28-tap dithered volumetric god-rays!
        if (uv.y < horizonY + 0.02) {
            float aboveMask = smoothstep(horizonY + 0.015, horizonY - 0.015, uv.y);
            float pShift = 0.0018 * (1.0 - 0.4 * u.titleReveal) + 0.0008 * u.brilliance;
            float tR = titleTex.sample(s, tuv + float2( pShift,  0.0003)).a;
            float tG = titleTex.sample(s, tuv).a;
            float tB = titleTex.sample(s, tuv + float2(-pShift, -0.0003)).a;

            float2 rayDir = (tuv - float2(0.5, 0.52)) * (0.0046 + 0.0032 * (1.0 - u.titleReveal));
            float jitter = hash21(float2(gid) + fract(u.time * 60.0) * 41.7);
            float godRay = 0.0; float decay = 1.0;
            float2 sUV = tuv - rayDir * jitter;
            for (int i = 0; i < 28; i++) {
                sUV -= rayDir;
                godRay += titleTex.sample(s, sUV).a * decay;
                decay *= 0.92;
            }
            godRay /= 14.0;

            float scrim = exp(-dot((uv - tCenter) * float2(1.4, 4.8), (uv - tCenter) * float2(1.4, 4.8)) * 2.2);
            hdr *= mix(1.0, 0.36, scrim * tVis * aboveMask);

            hdr += mix(prismGrad, COL_WHITE_HOT, 0.22) * godRay * (0.85 + 0.55 * u.brilliance) * tVis * aboveMask;
            hdr += float3(tR * 1.15, tG * 0.95, tB * 1.12) * mix(prismGrad, COL_WHITE_HOT, 0.42) * 0.78 * tVis * aboveMask;
            hdr += mix(COL_WHITE_HOT, float3(1.0, 0.98, 0.96), 0.78) * tG * (1.55 + 0.55 * sweep + 0.30 * u.brilliance) * tVis * aboveMask;
        }

        // (B) BELOW HORIZON: REAL RIPPLING UPSIDE-DOWN NEON WATER REFLECTION OF "GEMINI 4 NEON"!!
        if (uv.y >= horizonY - 0.01) {
            float waterMask = smoothstep(horizonY - 0.008, horizonY + 0.012, uv.y);
            float dWater = max(0.001, uv.y - horizonY);
            // Perspective foreshortening & multi-frequency animated wave ripple distortion!
            float waveX = sin(dWater * 95.0 - u.time * 3.8 + uv.x * 22.0) * 0.0055 * (0.4 + dWater * 4.5)
                        + cos(dWater * 170.0 + u.time * 5.2 - uv.x * 35.0) * 0.0028 * (0.4 + dWater * 3.5);
            float waveY = sin(dWater * 130.0 - u.time * 4.4 + uv.x * 16.0) * 0.0045 * (0.5 + dWater * 4.0);

            float2 refScreen = float2(uv.x + waveX, horizonY - dWater * 0.95 + waveY);
            float2 rtuv = (refScreen - tCenter) * scale + 0.5;

            // Softly blurred reflection sampling for wet glossy realism
            float rSamp = (titleTex.sample(s, rtuv).a * 0.50
                         + titleTex.sample(s, rtuv + float2( 0.004,  0.006)).a * 0.25
                         + titleTex.sample(s, rtuv + float2(-0.004, -0.006)).a * 0.25);

            // Water reflection fades naturally with distance from horizon & catches glowing ripple glints
            float rFade = exp(-dWater * 3.4) * (0.55 + 0.45 * sin(dWater * 110.0 - u.time * 4.2));
            float3 refCol = mix(prismGrad, COL_WHITE_HOT, 0.30) * rSamp * rFade * 1.15 * tVis * waterMask;
            // Broad hazy wet reflection shimmer beneath the wordmark
            float broadGlow = exp(-abs(rtuv.y - 0.5) * 6.5) * exp(-abs(rtuv.x - 0.5) * 3.2) * exp(-dWater * 4.5);
            refCol += prismGrad * broadGlow * 0.35 * tVis * waterMask;

            hdr += refCol;
        }
    }

    float vig = smoothstep(0.98, 0.30, length(centered * float2(1.10, 1.0)));
    hdr *= mix(0.50, 1.04, vig);

    float masterFade = smoothstep(0.0, 0.55, u.time) * (1.0 - smoothstep(48.4, 50.0, u.time));
    hdr *= masterFade;

    float3 mapped = acesFilmic(hdr * 1.08);
    float luma = dot(mapped, float3(0.2126, 0.7152, 0.0722));
    mapped = mix(float3(luma), mapped, 1.22);
    mapped = clamp(mapped, 0.0, 1.0);
    mapped = pow(mapped, float3(1.0 / 2.2));
    mapped = smoothstep(float3(0.012), float3(1.0), mapped);

    float grain = (hash21(float2(gid) + fract(u.time * 60.0) * 137.0) - 0.5) * 0.014;
    mapped = clamp(mapped + grain, 0.0, 1.0);

    outTex.write(float4(mapped, 1.0), gid);
}
