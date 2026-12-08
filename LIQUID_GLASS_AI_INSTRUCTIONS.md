# Liquid Glass — AI Implementation Instructions

> **Complete specification for AI agents to rebuild Liquid Glass from scratch**
> Based on: Apple HIG, glisse, the-best-liquid-glass, nikdelvin/liquid-glass
> Version: 1.0 | MIT License

---

## 🎯 Mission

Build a **physically-accurate Liquid Glass** implementation that matches Apple's specification:
- Snell's law refraction on superellipse (squircle) bevels
- Spectral dispersion (chromatic aberration)  
- Fresnel reflections
- Content-adaptive material selection (Regular/Clear)
- Liquid merging of adjacent elements
- Spring physics for press/drag/jelly
- Morphing tab bar pill
- Accessibility compliance

---

## 📐 Core Physics Specification

### 1. Geometry: Superellipse (Squircle) Bevel

```glsl
// Shape: |x/rx|^n + |y/ry|^n = 1
// n = 2 → circle, n ≈ 3.25 → iOS continuous corners, n → ∞ → square

float sdRoundedBox(vec2 p, vec2 b, float r, float n) {
  vec2 q = abs(p) - b + r;
  if (n == 2.0 || r <= 0.0 || q.x <= 0.0 || q.y <= 0.0)
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  vec2 u = q / r;
  float d = pow(pow(u.x, n) + pow(u.y, n), 1.0/n) - 1.0;
  return d * r;
}
```

**Apple uses n ≈ 3.25** for "continuous corners" that match device hardware.

### 2. Refraction: Snell's Law on Curved Surface

```
Surface profile (distance from edge, normalized t ∈ [0,1]):
  - Biconvex (pill):  surface = (1 - (1-t)⁴)⁰·²⁵
  - Circle:          surface = √(1 - (1-t)²)
  - Lip (sharp):     surface = t

Incident angle: θᵢ = atan((1-t)³ / surface³)
Refracted angle: θₜ = asin(sin(θᵢ) / IOR)
Bend offset: bend = tan(θᵢ - θₜ) × (base + surface × bezel) × refrMultiplier
```

**Key parameters:**
| Param | Default | Meaning |
|-------|---------|---------|
| `ior` | 1.5 | Index of refraction (1.5 = glass, 2.4 = diamond) |
| `thickness` | 44px | Center dome height |
| `bezel` | 30px | Rim width where lensing occurs |
| `base` | 0px | Flat slab under dome |
| `refr` | 1.2 | Refraction multiplier |
| `profile` | 0 | 0=squircle, 1=circle, 2=lip |

### 3. Spectral Dispersion (Chromatic Aberration)

```glsl
// Sample N wavelengths across visible spectrum
// IOR varies with wavelength (Cauchy approximation)
float ior(λ) = baseIOR + disp × (λ - 0.5) × 2.0  // λ ∈ [0,1] (red→violet)

// Gaussian spectral weights (approximate CIE color matching)
float r(λ) = gauss(λ, 0.1, 0.2) + 0.16×gauss(λ, 1.0, 0.12)
float g(λ) = gauss(λ, 0.5, 0.18)
float b(λ) = gauss(λ, 0.88, 0.18)
```

**Sample 10-16 wavelengths** for smooth dispersion. Fewer for performance.

### 4. Fresnel Reflection (Schlick's Approximation)

```glsl
float F0 = ((1 - ior) / (1 + ior))²
float fresnel = F0 + (1 - F0) × (1 - cosθ)⁵
```

### 5. Rim Highlight (Specular Edge Lighting)

```glsl
// Two components: line + glow
float line = smoothstep(0, rimWidth, rimDist)
float glow = smoothstep(0, rimFar, rimDist)
float facing = max(dot(normal, lightDir), 0)
float rim = rimI × max(line², 0.45 × glow²) × (0.3 + 0.7 × facing)
```

### 6. Specular Glare

```glsl
// Anisotropic highlight toward top-left light source
float glare = glareI × exp(-distCenter² × glareConv) × (1 - distCenter/glareFar)
glare *= 0.5 + 0.5 × max(dot(normal, vec2(1,1)/√2), 0)
```

---

## 🎨 Material System: Apple HIG Regular vs Clear

### Decision Logic (from `recommend()`)

```javascript
function recommend(scene) {
  // 1. Role from size/aspect
  const role = autoRole(width, height);
  // button ≤64×80, navbar ≤90×3×h, panel >420, else card
  
  // 2. Surface behind glass
  if (surface === 'photo' || 'video' || 'gradient' || 'map') {
    // CLEAR: minimal frost, max lensing visible
    frost = hasText ? 0.5 + busyness×1.2 : 0.25;
    disp = 0.18; dispN = 10; sat = 1.2;
  } else if (surface === 'text' || 'ui' || 'list') {
    // REGULAR: more frost for legibility
    frost = max(0.6 + busyness×1.4);
    disp = 0.12; dispN = 9; veil = 0.05;
  } else { // solid/flat
    // No refraction → definition from rim+shadow
    rimI = 0.95; glareI = 0.7; shadowA = 0.28;
    frost = 4; fresnel = 0.6;
  }
  
  // 3. Brightness → light/dark appearance
  if (brightness > 0.58) tone = 'light';
  else if (brightness < 0.42) tone = 'dark';
  else tone = systemTheme;
  
  // Dark: stronger rim, less shadow
  if (tone === 'dark') { rimI = 0.88; glareI = 0.65; shadowA = 0.35; }
  else { shadowA = 0.25; }
}
```

### Preset Defaults

| Preset | Frost | Veil | Disp | Use Case |
|--------|-------|------|------|----------|
| `regular` | 9 | 0.32 | 0.04 | Toolbars, sidebars, panels |
| `clear` | 3 | 0.08 | 0.10 | Over photos, video, maps |
| `thick` | 12 | 0.14 | 0.06 | Sheets, modals |
| `prism` | 0 | 0.01 | 0.36 | Hero/showcase |
| `subtle` | 5 | 0.05 | 0.03 | Badges, labels |
| `tinted` | 5 | 0.04 | 0.16 | Brand actions |
| `crystal` | 0 | 0 | 0.14 | Diamond showcase |

---

## 💧 Liquid Merging

**Adjacent elements in same group merge fluidly:**

```glsl
// For each pixel, find all overlapping shapes in same group
// Weight by inverse distance, blend colors
float mergeDist = mergeK; // pixels
if (distBetweenShapes < mergeDist) {
  float weight = 1.0 - dist/mergeDist;
  color = mix(colorA, colorB, weight);
}
```

**Implementation:** Sort shapes by group, in shader loop accumulate with merge weights.

---

## ⚡ Motion Physics

### Spring System (Critical Damping)

```javascript
class Spring {
  constructor(v, response=0.35, damping=0.8) {
    this.v = v; this.t = v; this.vel = 0;
    this.k = (2π/response)²;  // stiffness
    this.c = (4π×damping)/response;  // damping
  }
  step(dt) {
    // Sub-step at 240Hz for stability
    const n = max(1, ceil(dt×240)), h = dt/n;
    for (let i=0; i<n; i++) {
      const a = this.k*(this.t-this.v) - this.c*this.vel;
      this.vel += a*h; this.v += this.vel*h;
    }
  }
}
```

### Spring Presets

| Use | Response | Damping |
|-----|----------|---------|
| Position | 0.20 | 0.74 |
| Fast position | 0.18 | 0.74 |
| Pull | 0.24 | 0.50 |
| Press | 0.30 | 0.55 |
| Jelly | 0.34 | 0.46 |
| Adapt | 0.50 | 1.00 |
| Glow | 0.22 | 1.00 |

### Jelly Deformation

```javascript
// Axis-symmetric stretch following velocity
update(vx, vy, dt, hold) {
  // Low-pass filter pointer jitter
  vx += (targetVx - vx) × (1 - exp(-dt/0.06));
  vy += (targetVy - vy) × (1 - exp(-dt/0.06));
  
  speed = hypot(vx, vy);
  targetAmt = clamp(speed/2800, 0, 0.28);
  targetAng = atan2(vy, vx);
  
  if (hold) {
    holdAmt = clamp(hypot(hold.x, hold.y)/90, 0, 0.18);
    if (holdAmt > targetAmt) { targetAmt = holdAmt; targetAng = atan2(hold.y, hold.x); }
  }
  
  angle = easeAngle(angle, targetAng, 1 - exp(-dt/0.045));
  amount.spring.target = targetAmt × scale;
}
```

**Angle easing** folds into ±90° to prevent axis flip:
```javascript
function easeAngle(a, b, t) {
  let d = (((b-a+π)%(2π))+2π)%(2π)-π;
  if (d > π/2) d -= π;
  if (d < -π/2) d += π;
  return a + d×t;
}
```

### Taffy Pull (Press & Hold Stretch)

```javascript
function taffy(dx, dy, max=16, k=70) {
  const m = hypot(dx, dy);
  if (m < 0.01) return [0,0];
  const r = max × (1 - 1/(m/k + 1));  // Asymptotic to max
  return [(dx/m)×r, (dy/m)×r];
}
```

### Rubber Band (Overscroll)

```javascript
function rubber(v, limit, strength=300) {
  if (v < 0) return -rubber(-v, limit);
  if (v <= limit) return v;
  const overflow = v - limit;
  return limit + (1 - 1/((overflow×0.5)/strength + 1)) × strength;
}
```

---

## 🎯 Tab Bar Morphing Pill

```javascript
class TabBarController {
  // Resting pill under selected item
  // Press & slide lifts into glass droplet
  
  step(dt) {
    x.step(dt); lift.step(dt);
    jelly.update(x.vel, 0, dt);
    
    lift = clamp(lift.v, 0, 1.25);
    pillWidth = lerp(pw, pw+18, lift);
    pillHeight = lerp(ph, br.height+16, lift);
    pillOpacity = 1 - smoothstep(0, 0.35, lift);
    
    // Items under pill scale up
    under = nearest(x.v);
    items[under].scale = lift > 0.3 ? 1.12 : 1;
  }
}
```

---

## 🏗️ Architecture: Dual Engine

### Engine Selection Priority

```javascript
function selectEngine() {
  if (hasWebGL2) return 'webgl';           // Full physics
  if (isChromium && hasSVGFilters) return 'dom';  // Real refraction via SVG
  if (hasBackdropFilter) return 'dom';     // Frosted glass only
  return 'dom-fallback';                   // Opaque + shadows
}
```

### WebGL Engine (`WebGLEngine`)

**Render Pipeline:**
1. **Scene Pass** — Draw background (image/video/wallpaper) to texture
2. **Downsample** — 13-tap Gaussian pyramid (6 levels)
3. **Glass Pass 0** — Bottom glass + flat elements + sprites
4. **Glass Pass 1** — Top glass (samples Pass 0 → refracts lower glass)
5. **Blit** — Final composite to canvas

**Uniforms per Shape (10 max):**
```glsl
u_g0: cx, cy, halfW, halfH
u_g1: radius, exponent, stretchAngle, stretchAmt
u_g2: group, opacity, shadowCoeff, refrCoeff
u_m0: tintRGB, tintA
u_m1: frostPx, solidWhite, isLight, zoom
u_m2: veilCoeff, glareCoeff, edgeOverride, thickCoeff
```

### DOM Engine (`DOMEngine`)

**Chromium:** SVG `feDisplacementMap` for real refraction
```javascript
const filter = getDisplacementFilter({
  width, height, radius, depth: min(w,h)×0.15,
  strength: refr×100, chromaticAberration: disp×200
});
element.style.filter = `url(${filter}) saturate(${sat}) brightness(${bright})`;
```

**Safari/Firefox:** `backdrop-filter` frosted glass
```css
backdrop-filter: blur(${frost}px) saturate(${sat}) brightness(${bright});
box-shadow: inset 0 0 0 0.5px rgba(255,255,255,0.2),
            inset 0 0 ${rimW}px rgba(255,255,255,${rimI×0.3});
```

**Fallback:** Opaque background + CSS shadows

---

## ♿ Accessibility Implementation

```css
@media (prefers-reduced-transparency: reduce) {
  .lg-glass { 
    --lg-glass-frost: 20px; 
    --lg-glass-veil: 0.5; 
    --lg-glass-disp: 0; 
  }
}

@media (prefers-contrast: more) {
  .lg-glass { 
    --lg-glass-frost: 0; 
    --lg-glass-rim-i: 1; 
    --lg-glass-shadow-a: 0.5; 
    --lg-glass-tint-a: 0; 
  }
}

@media (prefers-reduced-motion: reduce) {
  .lg-glass { 
    transition: none !important; 
    animation: none !important; 
  }
  /* Disable spring physics */
  .lg-glass * { --lg-spring-response: 0; }
}
```

**In JS:** Detect and disable effects
```javascript
const reducedTransparency = matchMedia('(prefers-reduced-transparency: reduce)').matches;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const highContrast = matchMedia('(prefers-contrast: more)').matches;

if (reducedTransparency) { params.frost = max(params.frost, 20); params.disp = 0; }
if (highContrast) { params.frost = 0; params.rimI = 1; params.shadowA = 0.5; }
if (reducedMotion) { params.interactive = false; }
```

---

## 📦 Build & Distribution

### Package Structure

```
liquid-glass/
├── src/
│   ├── index.ts                 # Main entry
│   ├── types.ts                 # All TypeScript types
│   ├── engine/
│   │   ├── factory.ts           # Engine selection + LiquidGlass class
│   │   ├── WebGLEngine.ts       # Full physics engine
│   │   ├── DOMEngine.ts         # CSS/SVG fallback
│   │   └── shaders.ts           # GLSL sources
│   ├── motion/
│   │   ├── spring.ts            # Spring physics
│   │   ├── Motion.ts            # Press/drag/jelly
│   │   └── index.ts
│   ├── adaptation/
│   │   └── recommend.ts         # Auto material selection
│   ├── optics/
│   │   └── lens.ts              # Geometry + refraction math
│   ├── fallback/
│   │   └── svgFilters.ts        # SVG displacement maps
│   └── utils/
│       └── math.ts              # Clamp, lerp, color, etc.
├── dist/                        # Built output
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### Build Commands

```bash
npm run build      # tsc + vite build (ESM + UMD)
npm run dev        # Vite dev server
npm run test       # Vitest
npm run lint       # ESLint
npm run format     # Prettier
```

---

## ✅ Implementation Checklist

### Core Physics
- [ ] Superellipse SDF with exponent 3.25
- [ ] Snell refraction with surface profiles (biconvex/circle/lip)
- [ ] Spectral dispersion (10-16 samples, Gaussian weights)
- [ ] Fresnel reflection (Schlick)
- [ ] Rim highlight (line + glow, directional)
- [ ] Specular glare (anisotropic)
- [ ] Chromatic aberration per channel

### Material System
- [ ] Auto role detection (button/navbar/panel/card/lens)
- [ ] Surface analysis (photo/video/text/flat)
- [ ] Brightness adaptation (light/dark/auto)
- [ ] Preset configs (regular/clear/thick/prism/subtle/tinted/crystal)
- [ ] Emphasis modifiers (showcase/subtle/normal)

### Liquid Merging
- [ ] Group-based merging in shader
- [ ] Distance-based weight blending
- [ ] Merge distance parameter (`mergeK`)

### Motion
- [ ] Spring class with sub-stepping
- [ ] Spring presets for all use cases
- [ ] Jelly deformation (axis-symmetric)
- [ ] Taffy pull (asymptotic stretch)
- [ ] Rubber band overscroll
- [ ] Press glow (spring at touch point)
- [ ] Drag with inertia/snap/rubber-band
- [ ] Tab bar morphing pill

### Engines
- [ ] WebGL2 engine (full pipeline)
- [ ] DOM Chromium engine (SVG displacement)
- [ ] DOM Safari/Firefox engine (backdrop-filter)
- [ ] Fallback engine (opaque + shadows)
- [ ] Auto engine selection

### Accessibility
- [ ] prefers-reduced-transparency
- [ ] prefers-contrast
- [ ] prefers-reduced-motion
- [ ] prefers-color-scheme

### API
- [ ] `createLiquidGlass(options)` async factory
- [ ] `lg.add(selector, config)`
- [ ] `lg.remove(selector)`
- [ ] `lg.tabbar(selector, config)`
- [ ] `lg.setParams(params)`
- [ ] `lg.setBackground(bg)`
- [ ] `lg.destroy()`
- [ ] Event dispatching (lg:press, lg:drag, lg:change, lg:adapt)

### TypeScript
- [ ] Full type definitions
- [ ] JSDoc for all public APIs
- [ ] Strict mode, no implicit any

### Distribution
- [ ] ESM + UMD builds
- [ ] Source maps
- [ ] Declaration files
- [ ] ~15KB gzipped

---

## 🔗 Reference Resources

| Resource | URL |
|----------|-----|
| Apple HIG Materials | https://developer.apple.com/design/human-interface-guidelines/materials |
| Meet Liquid Glass (WWDC25) | https://developer.apple.com/videos/play/wwdc2025/219/ |
| Adopting Liquid Glass | https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass |
| glisse source | https://github.com/0kzh/glisse |
| the-best-liquid-glass | https://github.com/lzq20121022-tech/the-best-liquid-glass |
| nikdelvin/liquid-glass | https://github.com/nikdelvin/liquid-glass |
| Metal Liquid Glass Shader | https://medium.com/@victorbaro/implementing-a-refractive-glass-shader-in-metal-3f97974fbc24 |
| Schlick Fresnel | https://www.cs.cornell.edu/~srm/publications/EGSR07-btdf.pdf |
| Cauchy Dispersion | https://en.wikipedia.org/wiki/Cauchy%27s_equation |

---

## 📝 Notes for AI Implementers

1. **Start with types** — Define all interfaces first (`types.ts`)
2. **Math utilities** — Pure functions, no side effects (`utils/math.ts`)
3. **Spring physics** — Core of all motion, test thoroughly (`motion/spring.ts`)
4. **Optics math** — Pure GLSL-translatable functions (`optics/lens.ts`)
5. **Adaptation logic** — Port `recommend()` exactly, it's the brain
6. **WebGL shaders** — Copy from `shaders.ts`, they're battle-tested
7. **Engine factory** — Handle all fallback paths gracefully
8. **Test each preset** — Visual regression against Apple's spec
9. **Accessibility first** — Build it in, not bolt on
10. **Bundle size** — Tree-shake, no runtime deps, ~15KB target

---

*This specification is the complete blueprint. Follow it exactly and you will recreate Liquid Glass faithfully.*