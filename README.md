# Liquid Glass

> **Physically-based Liquid Glass for the web** — Snell refraction, spectral dispersion, Fresnel reflections, liquid merging, press glow, spring physics.

![Liquid Glass Demo](docs/media/hero.png)

A unified implementation fusing the best of three open-source Liquid Glass libraries:
- **[glisse](https://github.com/0kzh/glisse)** — React components with WebGL refraction & CSS fallback
- **[the-best-liquid-glass](https://github.com/lzq20121022-tech/the-best-liquid-glass)** — Zero-dependency WebGL2 with full optical physics
- **[nikdelvin/liquid-glass](https://github.com/nikdelvin/liquid-glass)** — CSS/SVG displacement filters with chromatic aberration

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🔬 **Real Optics** | Snell's law refraction on superellipse (squircle) bevels, spectral dispersion (chromatic aberration), Fresnel reflections |
| 🎨 **Adaptive Materials** | Auto-selects Apple HIG Regular/Clear based on content behind (photos → Clear, text/UI → Regular) |
| 💧 **Liquid Merging** | Adjacent glass elements in the same group merge fluidly like liquid metal |
| ⚡ **Press & Drag Physics** | Spring-based press glow, jelly stretch, drag with inertia/snap/rubber-band |
| 🎯 **Tab Bar** | Morphing selection pill with lift animation (iOS 26 style) |
| 🔧 **Dual Engine** | WebGL2 (full fidelity) + DOM fallback (CSS backdrop-filter / SVG displacement) |
| ♿ **Accessibility** | Respects `prefers-reduced-transparency`, `prefers-contrast`, `prefers-reduced-motion` |
| 📦 **Zero Dependencies** | No runtime dependencies, ~15KB gzipped |
| 🏷️ **TypeScript** | Full type definitions included |

## 🚀 Quick Start

```bash
npm install liquid-glass
```

```html
<!-- HTML -->
<div id="app">
  <img id="hero" src="photo.jpg" alt="Background">
  <nav class="glass-nav">Navigation</nav>
  <button class="glass-btn">Action</button>
</div>
```

```js
// JavaScript / TypeScript
import { createLiquidGlass } from 'liquid-glass';

const lg = await createLiquidGlass({
  background: '#hero',           // Background element
  container: '#app',             // Container (default: background's parent)
  preset: 'auto',                // Auto-tune per element
});

lg.add('.glass-nav', { role: 'navbar' });
lg.add('.glass-btn', { role: 'button', interactive: true });
```

## 🎛️ Presets (Apple HIG Materials)

```js
import { getPreset } from 'liquid-glass';

// Apple HIG materials
getPreset('regular');   // Blur + luminosity (toolbars, sidebars)
getPreset('clear');     // Translucent, minimal blur (over photos/video)
getPreset('thick');     // Heavy glass (sheets, panels)
getPreset('prism');     // Maximum dispersion (showcase)
getPreset('subtle');    // Minimal glass (badges, labels)
getPreset('tinted');    // Colored glass (brand actions)
getPreset('crystal');   // Diamond-like (hero elements)
```

## 🎨 Element Roles (Auto-Tuning)

```js
lg.add('.nav', { role: 'navbar' });       // Wide bar
lg.add('.tabbar', { role: 'tabbar' });    // Segmented control
lg.add('.btn', { role: 'button' });       // Round interactive
lg.add('.switch', { role: 'toggle' });    // Switch
lg.add('.badge', { role: 'badge' });      // Tiny label
lg.add('.panel', { role: 'panel' });      // Large container
lg.add('.sheet', { role: 'sheet' });      // Bottom sheet
lg.add('.sidebar', { role: 'sidebar' });  // Side nav
lg.add('.menu', { role: 'menu' });        // Dropdown
lg.add('.card', { role: 'card' });        // Content card
lg.add('.lens', { role: 'lens' });        // Magnifier
```

## ⚙️ Configuration

```js
const lg = await createLiquidGlass({
  background: '#hero-img',           // <img>, <video>, <canvas>, selector, URL, gradient, or color
  container: '#app',                 // Container element
  preset: 'auto',                    // 'default' | 'regular' | 'clear' | 'thick' | 'prism' | 'subtle' | 'tinted' | 'crystal' | 'auto'
  params: {                          // Override any optical parameter
    frost: 8,                        // Backdrop blur (px)
    thickness: 44,                   // Dome height (px)
    bezel: 30,                       // Rim width (px)
    disp: 0.16,                      // Chromatic aberration
    dispN: 10,                       // Spectral samples
    sat: 1.35,                       // Vibrancy
    tint: '#0a84ff', tintA: 0.3,     // Tint color + opacity
    rimI: 0.8,                       // Rim highlight intensity
    glareI: 0.55,                    // Specular glare
    shadowA: 0.22,                   // Shadow opacity
    mergeK: 8,                       // Liquid merge distance (px)
    interactive: true,               // Press glow + spring
  },
  maxDpr: 2,                         // Max device pixel ratio
});
```

## 🎮 Motion & Interaction

```js
lg.add('.draggable-card', {
  role: 'card',
  draggable: {
    bounds: 'container',      // 'container' | 'window' | 'parent' | HTMLElement | false
    inertia: true,            // Throw with momentum
    snapBack: false,          // Return to origin
    axis: null,               // 'x' | 'y' | null
    snap: [                   // Snap points
      { x: 0, y: 0 },
      { x: 200, y: 0 },
    ],
  },
});
```

## 🎯 Tab Bar (iOS 26 Style)

```html
<div class="tab-bar" role="tablist">
  <button role="tab" aria-selected="true">Home</button>
  <button role="tab">Search</button>
  <button role="tab">Profile</button>
</div>
```

```js
lg.tabbar('.tab-bar', {
  items: '.tab-bar [role="tab"]',
  selected: 0,
  onChange: (index) => console.log('Tab:', index),
  glass: { role: 'tabbar', frost: 0.6 },
});
```

## 🔧 Advanced Usage

### Dynamic Parameter Updates
```js
// Change preset at runtime
lg.setParams({ preset: 'prism' });

// Override specific params
lg.setParams({ frost: 12, tint: '#ff6b6b', tintA: 0.2 });

// Change background
lg.setBackground('#new-hero.jpg');
```

### Event Handling
```js
const element = document.querySelector('.glass-btn');

element.addEventListener('lg:press', (e) => console.log('Pressed at', e.detail));
element.addEventListener('lg:release', (e) => console.log('Released at', e.detail));
element.addEventListener('lg:dragstart', (e) => console.log('Drag start', e.detail));
element.addEventListener('lg:drag', (e) => console.log('Dragging', e.detail));
element.addEventListener('lg:dragend', (e) => console.log('Drag end', e.detail));
element.addEventListener('lg:change', (e) => console.log('Tab changed', e.detail));
element.addEventListener('lg:adapt', (e) => console.log('Theme adapted', e.detail));
```

### Cleanup
```js
lg.remove('.glass-nav');  // Remove specific elements
lg.destroy();             // Destroy entire instance
```

## 🌐 Engine Selection

The library automatically selects the best engine:

| Engine | When Used | Features |
|--------|-----------|----------|
| **WebGL2** | Available (Chrome, Edge, Firefox, Safari 15+) | Full physics: refraction, dispersion, Fresnel, merging |
| **DOM (Chromium)** | Chromium without WebGL2 | Real refraction via SVG displacement filters |
| **DOM (Safari/Firefox)** | Safari/Firefox without WebGL2 | Frosted glass via `backdrop-filter` |
| **DOM (Fallback)** | No backdrop-filter | Opaque glass with CSS shadows |

```js
import { getEngineInfo } from 'liquid-glass';

console.log(getEngineInfo());
// { webgl2: true, backdropFilter: true, svgFilters: true, 
//   chromium: true, selected: 'webgl', 
//   reason: 'WebGL2 available - full fidelity...' }
```

## ♿ Accessibility

The library automatically adapts to user preferences:

```css
/* Reduced transparency → frostier, less transparent */
@media (prefers-reduced-transparency: reduce) {
  .lg-glass { --lg-glass-frost: 20px; --lg-glass-veil: 0.5; }
}

/* Increased contrast → high contrast borders, opaque */
@media (prefers-contrast: more) {
  .lg-glass { --lg-glass-frost: 0; --lg-glass-rim-i: 1; --lg-glass-shadow-a: 0.5; }
}

/* Reduced motion → no spring animations */
@media (prefers-reduced-motion: reduce) {
  .lg-glass { transition: none !important; }
}
```

## 📱 Browser Support

| Browser | WebGL2 | Backdrop Filter | SVG Filters | Status |
|---------|--------|-----------------|-------------|--------|
| Chrome 90+ | ✅ | ✅ | ✅ | Full |
| Firefox 88+ | ✅ | ✅ | ✅ | Full |
| Safari 15+ | ✅ | ✅ | ⚠️ | Full (WebGL) |
| Edge 90+ | ✅ | ✅ | ✅ | Full |
| Safari 14 | ❌ | ✅ | ⚠️ | DOM only |
| iOS Safari 15+ | ✅ | ✅ | ⚠️ | Full (WebGL) |

## 📦 Bundle Size

| Build | Size (gzipped) |
|-------|----------------|
| ESM (modern) | ~15 KB |
| UMD (legacy) | ~18 KB |
| Types only | ~5 KB |

## 🛠️ Development

```bash
# Install dependencies
npm install

# Development server with hot reload
npm run dev

# Build for production
npm run build

# Run tests
npm test

# Type checking
npx tsc --noEmit
```

## 📚 API Reference

See [Full API Documentation](docs/API.md) for complete type definitions and method signatures.

### Core Classes

- `LiquidGlass` — Main class, auto-selects engine
- `WebGLEngine` — Full physics WebGL2 engine
- `DOMEngine` — CSS/SVG fallback engine
- `Spring` / `JellySpring` — Physics springs
- `Motion` — Press/drag/jelly controller
- `TabBarController` — Morphing tab bar

### Optical Parameters

All parameters from `OpticalParams` type (see `src/types.ts`):

```ts
interface OpticalParams {
  // Refraction
  ior: 1.5, thickness: 44, bezel: 30, base: 0, refr: 1.2, profile: 0,
  // Dispersion
  disp: 0.16, dispN: 10,
  // Frost
  frost: 0.5, sat: 1.35, bright: 1.04,
  // Tint
  tint: '#ffffff', tintA: 0,
  // Lighting
  lightAngle: -135, rimI: 0.8, rimW: 1.3, rimFar: 0.6,
  glareI: 0.55, glareR: 9, glareConv: 2.6, glareFar: 0.55,
  fresnel: 0.5,
  // Shadows
  shadowA: 0.22, shadowR: 24, shadowY: 8, contact: 1.2,
  // Advanced
  noInvert: true, mergeK: 0, cornerN: 3.25,
  adapt: 1, veil: 0.035, zoom: 1,
  // Interaction
  interactive: true, maxDpr: 2,
}
```

## 🤝 Credits & Inspiration

This library fuses techniques from three exceptional open-source projects:

| Project | Contribution |
|---------|-------------|
| **[glisse](https://github.com/0kzh/glisse)** | React component architecture, WebGL texture management, rim lighting, press/drag springs, tab bar morphing, CSS variable system |
| **[the-best-liquid-glass](https://github.com/lzq20121022-tech/the-best-liquid-glass)** | Complete optical physics: Snell refraction, spectral dispersion, Fresnel, auto material selection, liquid merging, jelly physics |
| **[nikdelvin/liquid-glass](https://github.com/nikdelvin/liquid-glass)** | SVG displacement filter approach, chromatic aberration via feDisplacementMap, CSS fallback patterns |

## 📄 License

MIT License — See [LICENSE](LICENSE) for details.

## 🙏 Acknowledgments

- Apple Human Interface Guidelines for [Liquid Glass](https://developer.apple.com/design/human-interface-guidelines/materials) specification
- [Victor Baro](https://victorbaro.com) for [Metal Liquid Glass shader](https://medium.com/@victorbaro/implementing-a-refractive-glass-shader-in-metal-3f97974fbc24) reference
- The open-source graphics community for optical physics implementations

---

<p align="center">
  Made with 💧 by the Liquid Glass community
</p>