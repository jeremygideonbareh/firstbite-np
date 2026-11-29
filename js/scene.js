/**
 * First Bite (@firstbite.np) — Three.js r160 PBR Studio & Single Continuous Master Motion Track (v3)
 *
 * Drives EVERY 3D transform (camera, root framing, 6 architectural parts, morph targets,
 * orbiting badges, and single active dashed leader line) from ONE unbroken, damped scroll
 * coordinate (`dScrollY`) mapped cleanly across live measured DOM landmarks:
 *   Hero -> Untie & Unveil -> Transition Seam -> Calm Architectural Anatomy (01..06)
 *   -> Seamless Re-Form -> Live 3D Customizer -> Tracked Upward Exit into Editorial.
 *
 * Zero dead zones, zero piecewise jumps, zero dangling ribbon straps, silk-smooth on PC & Mobile.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => {
  if (Math.abs(b - a) < 1e-5) return v >= b ? 1 : 0;
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
// C2-continuous quintic smootherstep for ultra-silky architectural keyframe transitions
const smoother = (a, b, v) => {
  if (Math.abs(b - a) < 1e-5) return v >= b ? 1 : 0;
  const t = clamp((v - a) / (b - a));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// Piecewise C2-smooth keyframe track evaluator: keyframes = [[x0, v0], [x1, v1], ...]
function sampleTrack(x, keys) {
  if (x <= keys[0][0]) return keys[0][1];
  const last = keys.length - 1;
  if (x >= keys[last][0]) return keys[last][1];
  for (let i = 0; i < last; i++) {
    const [x0, v0] = keys[i];
    const [x1, v1] = keys[i + 1];
    if (x <= x1) {
      return lerp(v0, v1, smoother(x0, x1, x));
    }
  }
  return keys[last][1];
}

// =========================================================================
// Procedural PBR CanvasTextures (fast on 4x CPU mobile, rich on desktop)
// =========================================================================
function makeCookieTexture(baseHex, speckDarkHex, speckLightHex, seed = 1, lowRes = false) {
  const size = lowRes ? 256 : 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  const g = ctx.createRadialGradient(size * 0.5, size * 0.5, size * 0.08, size * 0.5, size * 0.5, size * 0.52);
  g.addColorStop(0, baseHex);
  g.addColorStop(0.74, baseHex);
  g.addColorStop(1, speckDarkHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  let s = seed * 9973;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const dotCount = lowRes ? 200 : 480;
  const scale = size / 512;
  for (let i = 0; i < dotCount; i++) {
    const x = rnd() * size;
    const y = rnd() * size;
    const r = (1.2 + rnd() * 4.8) * scale;
    ctx.fillStyle = i % 3 === 0 ? speckLightHex : speckDarkHex;
    ctx.globalAlpha = 0.09 + rnd() * 0.16;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = speckDarkHex;
  const crackCount = lowRes ? 16 : 36;
  for (let i = 0; i < crackCount; i++) {
    ctx.globalAlpha = 0.14 + rnd() * 0.14;
    ctx.lineWidth = (1.2 + rnd() * 2.0) * scale;
    ctx.beginPath();
    let x = size * (0.18 + rnd() * 0.64);
    let y = size * (0.18 + rnd() * 0.64);
    ctx.moveTo(x, y);
    for (let k = 0; k < 4; k++) {
      x += (rnd() - 0.5) * 36 * scale;
      y += (rnd() - 0.5) * 36 * scale;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBumpTexture(seed = 7, lowRes = false) {
  const size = lowRes ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  let s = seed * 48271;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const n = lowRes ? 240 : 560;
  for (let i = 0; i < n; i++) {
    const v = Math.floor(72 + rnd() * 136);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.globalAlpha = 0.24;
    ctx.beginPath();
    ctx.arc(rnd() * size, rnd() * size, 1 + rnd() * 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePaperTexture(lowRes = false) {
  const size = lowRes ? 128 : 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#F6EDE0');
  g.addColorStop(0.5, '#FBF4EA');
  g.addColorStop(1, '#EFE2D1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  let s = 31337;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const n = lowRes ? 240 : 620;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#E6D6C1' : '#FFFFFF';
    ctx.globalAlpha = 0.24;
    ctx.fillRect(rnd() * size, rnd() * size, 2 + rnd() * 5, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBrandCardTexture(bgHex = '#7E192E') {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 384, 240);
  ctx.strokeStyle = 'rgba(255, 244, 230, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 356, 212);
  ctx.fillStyle = '#FFF9F2';
  ctx.textAlign = 'center';
  ctx.font = 'italic 600 50px Georgia, serif';
  ctx.fillText('First Bite', 192, 114);
  ctx.font = '600 17px sans-serif';
  ctx.fillStyle = '#F7DFC4';
  ctx.fillText('EST 2026 · LALITPUR', 192, 156);
  ctx.font = '500 14px sans-serif';
  ctx.fillText('100g EGGLESS GOOEY COOKIES', 192, 188);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeCareCardTexture() {
  const c = document.createElement('canvas');
  c.width = 384; c.height = 240;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#FFF7EC';
  ctx.fillRect(0, 0, 384, 240);
  ctx.strokeStyle = 'rgba(126, 25, 46, 0.35)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 360, 216);
  ctx.fillStyle = '#7E192E';
  ctx.textAlign = 'center';
  ctx.font = '700 22px Georgia, serif';
  ctx.fillText('COOKIE CARE', 192, 64);
  ctx.fillStyle = '#4B2830';
  ctx.font = '500 17px sans-serif';
  ctx.fillText('Warm 15 seconds for', 192, 118);
  ctx.fillText('a freshly baked gooey heart', 192, 148);
  ctx.fillStyle = '#7E192E';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('@firstbite.np', 192, 192);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSealTexture() {
  const c = document.createElement('canvas');
  c.width = 192; c.height = 192;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#D9AE59';
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = '#7E192E';
  ctx.beginPath(); ctx.arc(96, 96, 78, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#F7DCA0';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(96, 96, 68, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#FFF9F2';
  ctx.textAlign = 'center';
  ctx.font = 'italic 700 34px Georgia, serif';
  ctx.fillText('FB', 96, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowTexture() {
  const size = 192;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
  g.addColorStop(0, 'rgba(68, 22, 30, 0.30)');
  g.addColorStop(0.55, 'rgba(68, 22, 30, 0.12)');
  g.addColorStop(1, 'rgba(68, 22, 30, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// =========================================================================
// True Baked Albedo Presets for All 6 Live Customizer Flavours
// =========================================================================
const FLAVOUR_PRESETS = {
  'brown-butter': {
    heroCols: ['#C98A4C', '#6A3817', '#E6B982'],
    baseCols: ['#B47539', '#5A2E12', '#D7A36C'],
    core: 0x2A1109, discs: 0x241009, discRough: 0.20,
  },
  'red-velvet': {
    heroCols: ['#7C1829', '#450A14', '#A83244'],
    baseCols: ['#6B1322', '#3B0811', '#942839'],
    core: 0xF7ECDF, discs: 0xF5EAD9, discRough: 0.34,
  },
  'matcha': {
    heroCols: ['#628434', '#374D1B', '#8CB054'],
    baseCols: ['#527029', '#2E4016', '#7B9D47'],
    core: 0xF2E5C6, discs: 0xEFE1C1, discRough: 0.36,
  },
  'double-choc': {
    heroCols: ['#3E2118', '#1F0E09', '#5D3629'],
    baseCols: ['#321A12', '#1A0B07', '#4D2B20'],
    core: 0x1F0C07, discs: 0x190905, discRough: 0.18,
  },
  'biscoff': {
    heroCols: ['#CA8740', '#7B4616', '#E5AE6E'],
    baseCols: ['#B67431', '#6A3B12', '#D49A58'],
    core: 0xBD6E29, discs: 0xCF8E46, discRough: 0.30,
  },
  'pistachio': {
    heroCols: ['#3C2119', '#1D0E09', '#593326'],
    baseCols: ['#301A13', '#170A06', '#4A291E'],
    core: 0x8AA642, discs: 0x99B44D, discRough: 0.42,
  },
};

const RIBBON_PRESETS = {
  burgundy: { ribbon: 0x7E192E, trim: 0x7E192E, cardHex: '#7E192E' },
  berry:    { ribbon: 0xC45D78, trim: 0xB24B67, cardHex: '#B24B67' },
  honey:    { ribbon: 0xC28B34, trim: 0xA87526, cardHex: '#A87526' },
};

const ANATOMY_LAYERS = [
  {
    num: '01',
    title: 'Burgundy Satin Bow',
    sub: 'Signature hand-tied left-margin finish',
    desc: 'Hand-tied along the left edge of the box so the panoramic acetate window frames every warm 100g dome without blocking your first look.',
    tag: 'Signature Finish',
  },
  {
    num: '02',
    title: 'Patisserie Window Lid',
    sub: 'Ivory frame with embossed First Bite seal',
    desc: 'Crisp matte ivory patisserie board framed in cherry-burgundy trim and finished with our circular embossed First Bite corner seal.',
    tag: 'Protective Frame',
  },
  {
    num: '03',
    title: '100g Crinkled Crown',
    sub: 'Thick New York-style brown-butter dome',
    desc: 'Hand-scooped to a full 100 grams for caramelized golden edges, artisanal baked fissures, and glossy melted dark chocolate discs on top.',
    tag: '100g Eggless Bake',
  },
  {
    num: '04',
    title: 'Molten Eggless Heart',
    sub: 'Perfected over 30+ Lalitpur trial batches',
    desc: 'Lush, spoon-soft ganache and filling sealed inside the cookie so every warm break stretches and melts — 100% eggless core recipe.',
    tag: 'Zero Egg Craft',
  },
  {
    num: '05',
    title: 'Companion Trio & Liners',
    sub: 'Matcha, Red Velvet & pleated parchment',
    desc: 'Resting inside scalloped butter-parchment cups alongside our 3rd bestseller AAA Matcha White Chocolate and cream-cheese Red Velvet Crinkle.',
    tag: 'Fresh Daily Batch',
  },
  {
    num: '06',
    title: 'Hollow Tray & Care Card',
    sub: 'Includes our 15-second Cookie Care note',
    desc: 'A sturdy hollow ivory tray cradling every liner, tucked with our burgundy EST 2026 card and warm-up instructions for oven-fresh gooeyness.',
    tag: 'Kathmandu Ready',
  },
];

// =========================================================================
// Main Scene Bootstrap
// =========================================================================
export async function initScene() {
  const canvas = document.getElementById('scene-canvas');
  const poster = document.getElementById('scene-poster');
  if (!canvas || document.documentElement.classList.contains('motion-off')) {
    return null;
  }

  const isTouch = document.documentElement.classList.contains('touch');
  // Crisp mobile edges at 1.20x DPR + MSAA (plenty of headroom at ~58-60fps 4x CPU!)
  const dprCap = isTouch ? Math.min(window.devicePixelRatio || 1, 1.2) : Math.min(window.devicePixelRatio || 1, 1.5);

  let VW = window.innerWidth;
  let VH = window.innerHeight;
  let lastResizeH = VH;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(dprCap);
  renderer.setSize(VW, VH, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, VW / VH, 0.1, 40);
  camera.position.set(0.35, 2.35, 5.55);

  if (!isTouch) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.56;
    pmrem.dispose();
  }

  const hemi = new THREE.HemisphereLight(0xFFFDF8, 0xF2D5C4, isTouch ? 1.40 : 0.92);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xFFF4E4, isTouch ? 1.95 : 1.72);
  keyLight.position.set(4.2, 6.4, 5.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xFFE3EC, isTouch ? 0.90 : 0.68);
  fillLight.position.set(-4.8, 3.2, 3.6);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xFFF3DE, isTouch ? 0.85 : 0.95);
  rimLight.position.set(0.8, 4.4, -5.0);
  scene.add(rimLight);

  const heroPivot = new THREE.Group();
  scene.add(heroPivot);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: makeContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.78,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0, -0.02, 0);
  heroPivot.add(shadowPlane);

  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath('vendor/draco/');
  const gltfLoader = new GLTFLoader();
  gltfLoader.setDRACOLoader(dracoLoader);

  const gltf = await gltfLoader.loadAsync('assets/3d/hero.glb');
  const model = gltf.scene;
  heroPivot.add(model);

  const flavourTexCache = {};
  function getFlavourTextures(key) {
    if (flavourTexCache[key]) return flavourTexCache[key];
    const cfg = FLAVOUR_PRESETS[key] || FLAVOUR_PRESETS['brown-butter'];
    const seed = key.split('').reduce((a, ch) => a + ch.charCodeAt(0), 0);
    flavourTexCache[key] = {
      hero: makeCookieTexture(cfg.heroCols[0], cfg.heroCols[1], cfg.heroCols[2], seed, isTouch),
      base: makeCookieTexture(cfg.baseCols[0], cfg.baseCols[1], cfg.baseCols[2], seed + 7, isTouch),
    };
    return flavourTexCache[key];
  }

  const initBB = getFlavourTextures('brown-butter');
  const texMatcha = makeCookieTexture('#5B7D31', '#354A1B', '#84A84E', 27, isTouch);
  const texRV     = makeCookieTexture('#761829', '#410913', '#A63448', 33, isTouch);
  const texBump   = makeBumpTexture(42, isTouch);
  const texPaper  = makePaperTexture(isTouch);
  const texCardBrand = makeBrandCardTexture('#7E192E');
  const texCardCare  = makeCareCardTexture();
  const texSeal      = makeSealTexture();

  const makeMatte = (opts) => new THREE.MeshStandardMaterial(opts);
  const makeGloss = (opts) => isTouch
    ? new THREE.MeshStandardMaterial({
        color: opts.color, roughness: opts.roughness, metalness: opts.metalness || 0,
        transparent: opts.transparent || false, opacity: opts.opacity ?? 1,
        depthWrite: opts.depthWrite ?? true, side: opts.side ?? THREE.FrontSide,
      })
    : new THREE.MeshPhysicalMaterial(opts);

  const mats = {};
  const parts = {};
  const restPos = {};

  model.traverse((obj) => {
    if (obj.name) {
      parts[obj.name] = obj;
      restPos[obj.name] = obj.position.clone();
    }
    if (!obj.isMesh) return;
    const mName = obj.material?.name || '';

    if (mName === 'Mat_Box_Ivory') {
      mats.boxIvory = mats.boxIvory || makeMatte({ color: 0xFFFFFF, map: texPaper, roughness: 0.84 });
      obj.material = mats.boxIvory;
    } else if (mName === 'Mat_Trim_Burgundy') {
      mats.trim = mats.trim || makeMatte({ color: 0x7E192E, roughness: 0.38, metalness: 0.05 });
      obj.material = mats.trim;
    } else if (mName === 'Mat_Window_Clear') {
      mats.window = mats.window || makeGloss({
        color: 0xFFFFFF, roughness: 0.06, transparent: true, opacity: 0.16,
        clearcoat: 1.0, clearcoatRoughness: 0.06, depthWrite: false, side: THREE.DoubleSide,
      });
      obj.material = mats.window;
    } else if (mName === 'Mat_Ribbon_Burgundy') {
      mats.ribbon = mats.ribbon || makeGloss({
        color: 0x7E192E, roughness: 0.30, metalness: 0.04,
        sheen: 0.45, sheenColor: new THREE.Color(0xD9657E), sheenRoughness: 0.35,
        clearcoat: 0.22, clearcoatRoughness: 0.26,
      });
      obj.material = mats.ribbon;
    } else if (mName === 'Mat_Gold_Foil') {
      mats.seal = mats.seal || makeMatte({ color: 0xF2CE7E, map: texSeal, roughness: 0.28, metalness: 0.68 });
      obj.material = mats.seal;
    } else if (mName === 'Mat_Cookie_Hero') {
      mats.cookieHero = mats.cookieHero || makeMatte({
        color: 0xFFFFFF, map: initBB.hero, bumpMap: texBump, bumpScale: 0.024, roughness: 0.84,
      });
      obj.material = mats.cookieHero;
    } else if (mName === 'Mat_Cookie_Base') {
      mats.cookieBase = mats.cookieBase || makeMatte({
        color: 0xFFFFFF, map: initBB.base, bumpMap: texBump, bumpScale: 0.020, roughness: 0.88,
      });
      obj.material = mats.cookieBase;
    } else if (mName === 'Mat_Choc_Discs') {
      mats.chocDiscs = mats.chocDiscs || makeGloss({
        color: 0x241009, roughness: 0.20, metalness: 0.02, clearcoat: 0.82, clearcoatRoughness: 0.14,
      });
      obj.material = mats.chocDiscs;
    } else if (mName === 'Mat_Gooey_Core') {
      mats.gooeyCore = mats.gooeyCore || makeGloss({
        color: 0x2A1109, roughness: 0.14, metalness: 0.02, clearcoat: 0.95, clearcoatRoughness: 0.08,
      });
      obj.material = mats.gooeyCore;
    } else if (mName === 'Mat_Cookie_Matcha') {
      mats.matcha = mats.matcha || makeMatte({
        color: 0xFFFFFF, map: texMatcha, bumpMap: texBump, bumpScale: 0.024, roughness: 0.84,
      });
      obj.material = mats.matcha;
    } else if (mName === 'Mat_White_Choc') {
      mats.whiteChoc = mats.whiteChoc || makeMatte({ color: 0xF4E8CE, roughness: 0.32 });
      obj.material = mats.whiteChoc;
    } else if (mName === 'Mat_Cookie_RedVelvet') {
      mats.redVelvet = mats.redVelvet || makeMatte({
        color: 0xFFFFFF, map: texRV, bumpMap: texBump, bumpScale: 0.024, roughness: 0.84,
      });
      obj.material = mats.redVelvet;
    } else if (mName === 'Mat_Cream_Frosting') {
      mats.frosting = mats.frosting || makeMatte({ color: 0xFBF4E8, roughness: 0.36 });
      obj.material = mats.frosting;
    } else if (mName === 'Mat_Parchment') {
      mats.parchment = mats.parchment || makeMatte({ color: 0xF8ECDA, roughness: 0.88, side: THREE.DoubleSide });
      obj.material = mats.parchment;
    } else if (mName === 'Mat_Card_Burgundy') {
      mats.cardBrand = mats.cardBrand || makeMatte({ color: 0xFFFFFF, map: texCardBrand, roughness: 0.56 });
      obj.material = mats.cardBrand;
    } else if (mName === 'Mat_Card_Care') {
      mats.cardCare = mats.cardCare || makeMatte({ color: 0xFFFFFF, map: texCardCare, roughness: 0.72 });
      obj.material = mats.cardCare;
    }
  });

  // Identify morph target indices safely by name ('Untie', 'OpenTuck')
  const ribbonMorphDict = parts.Box_Ribbon?.morphTargetDictionary || {};
  const idxUntie = ribbonMorphDict.Untie ?? 0;
  const idxTuck  = ribbonMorphDict.OpenTuck ?? 1;

  if (!isTouch && typeof renderer.compileAsync === 'function') {
    await renderer.compileAsync(scene, camera);
  } else {
    renderer.render(scene, camera);
  }

  canvas.classList.add('is-ready');
  if (poster) poster.classList.add('is-hidden');

  // -------------------------------------------------------------------------
  // Orbiting Stat Badges (Beat 2 Unveil — dual z-layers, smooth fade & orbit)
  // -------------------------------------------------------------------------
  const orbitBack = document.getElementById('orbit-back');
  const orbitFront = document.getElementById('orbit-front');
  const orbitItems = [
    { text: '100g Each',     phase: 0.25,           yOff: 0.36 },
    { text: '100% Eggless',  phase: Math.PI * 0.78, yOff: 0.62 },
    { text: 'Core Nut-Free', phase: Math.PI * 1.42, yOff: 0.24 },
  ].map((cfg) => {
    const el = document.createElement('div');
    el.className = 'orbit-badge';
    el.textContent = cfg.text;
    orbitFront.appendChild(el);
    return { ...cfg, el, inFront: true };
  });

  // -------------------------------------------------------------------------
  // Sticky-Invariant Anatomy HUD & Liquid-Smooth Interpolated Leader Line
  // -------------------------------------------------------------------------
  const anatomySticky = document.querySelector('#anatomy .chapter__sticky');
  const leaderSvg = document.getElementById('leader-svg');
  const leaderLine = document.getElementById('leader-line');
  const leaderHalo = document.getElementById('leader-halo');
  const leaderCore = document.getElementById('leader-core');
  const indexButtons = Array.from(document.querySelectorAll('#anatomy-index .idx-item'));

  const elCounter = document.getElementById('anatomy-counter');
  const elTitle = document.getElementById('anatomy-title');
  const elDesc = document.getElementById('anatomy-desc');
  const elTag = document.getElementById('anatomy-tag');
  const elBar = document.getElementById('anatomy-bar');
  const elMNum = document.getElementById('mpill-num');
  const elMTitle = document.getElementById('mpill-title');
  const elMSub = document.getElementById('mpill-sub');
  const elMStep = document.getElementById('mpill-step');

  // DOM scroll landmarks measured ONCE on init & refresh (ZERO per-frame DOM reads!)
  const LM = {
    yHero: 0,
    yUnveilIn: 900,
    yUnveilOut: 1980,
    yAnatIn: 2880,
    yAnatOut: 4500,
    yCustIn: 5400,
    yCustEnd: 6300,
    yPromiseIn: 5400,
    yPromiseFull: 6100,
  };

  let idxAnchors = [];
  function measureLandmarks() {
    VW = window.innerWidth;
    VH = window.innerHeight;

    const getTop = (id) => {
      const el = document.getElementById(id);
      if (!el) return 0;
      const r = el.getBoundingClientRect();
      return Math.round(r.top + window.scrollY);
    };
    const getH = (id) => document.getElementById(id)?.offsetHeight || VH;

    const uTop = getTop('unveil');
    const uH   = getH('unveil');
    const aTop = getTop('anatomy');
    const aH   = getH('anatomy');
    const cTop = getTop('customizer');
    const cH   = getH('customizer');
    const pTop = getTop('promise');

    LM.yHero = 0;
    LM.yUnveilIn = uTop;
    LM.yUnveilOut = Math.max(uTop + 200, uTop + uH - VH);
    LM.yAnatIn = aTop;
    LM.yAnatOut = Math.max(aTop + 300, aTop + aH - VH);
    LM.yCustIn = cTop;
    LM.yCustEnd = cTop + Math.max(0, cH - VH);
    LM.yPromiseIn = Math.max(cTop + 40, pTop - VH);
    LM.yPromiseFull = Math.max(LM.yPromiseIn + VH * 0.52, pTop - VH * 0.28);

    // Expose measured landmarks so main.js index jump buttons use exact identical coordinates
    window.FB_LM = LM;

    if (leaderSvg && anatomySticky) {
      leaderSvg.setAttribute('viewBox', `0 0 ${VW} ${VH}`);
      const stickyRect = anatomySticky.getBoundingClientRect();
      idxAnchors = indexButtons.map((btn) => {
        const r = btn.getBoundingClientRect();
        return {
          x: r.left - 10,
          y: (r.top - stickyRect.top) + r.height * 0.5,
        };
      });
    }
  }
  measureLandmarks();

  const layerMeshes = [
    parts.Box_Ribbon,
    parts.Box_Lid,
    parts.Cookie_Hero_Top,
    parts.Core_Gooey,
    parts.Cookie_Stack_Base,
    parts.Box_Base,
  ];
  const tmpBox = new THREE.Box3();
  const tmpCenter = new THREE.Vector3();

  // Smoothly interpolated leader line coordinates (zero jumping when switching 01->02->03->04->05->06!)
  const leaderCur = { x1: 720, y1: 450, x2: 1120, y2: 450, init: false };

  let activeLayer = -1;
  function updateAnatomyHUD(idx) {
    if (idx === activeLayer) return;
    activeLayer = idx;
    const data = ANATOMY_LAYERS[idx];
    if (!data) return;
    if (elCounter) elCounter.textContent = `${data.num} / 06`;
    if (elTitle) elTitle.textContent = data.title;
    if (elDesc) elDesc.textContent = data.desc;
    if (elTag) elTag.textContent = data.tag;
    if (elBar) elBar.style.width = `${((idx + 1) / 6) * 100}%`;
    if (elMNum) elMNum.textContent = data.num;
    if (elMTitle) elMTitle.textContent = data.title;
    if (elMSub) elMSub.textContent = data.sub;
    if (elMStep) elMStep.textContent = `${idx + 1}/6`;

    indexButtons.forEach((b, i) => {
      const on = i === idx;
      b.classList.toggle('is-active', on);
      if (on) b.setAttribute('aria-current', 'step');
      else b.removeAttribute('aria-current');
    });
  }
  updateAnatomyHUD(0);

  // -------------------------------------------------------------------------
  // Live Customizer Target State
  // -------------------------------------------------------------------------
  const targetColors = {
    core: new THREE.Color(FLAVOUR_PRESETS['brown-butter'].core),
    discs: new THREE.Color(FLAVOUR_PRESETS['brown-butter'].discs),
    discRough: FLAVOUR_PRESETS['brown-butter'].discRough,
    ribbon: new THREE.Color(RIBBON_PRESETS.burgundy.ribbon),
    trim: new THREE.Color(RIBBON_PRESETS.burgundy.trim),
  };
  let customPulse = 0;

  window.FB_SCENE = {
    setFlavour(key) {
      const preset = FLAVOUR_PRESETS[key];
      if (!preset) return;
      const texSet = getFlavourTextures(key);
      if (mats.cookieHero) { mats.cookieHero.map = texSet.hero; mats.cookieHero.needsUpdate = true; }
      if (mats.cookieBase) { mats.cookieBase.map = texSet.base; mats.cookieBase.needsUpdate = true; }
      targetColors.core.setHex(preset.core);
      targetColors.discs.setHex(preset.discs);
      targetColors.discRough = preset.discRough;
      customPulse = 1.0;
    },
    setRibbon(key) {
      const preset = RIBBON_PRESETS[key];
      if (!preset) return;
      targetColors.ribbon.setHex(preset.ribbon);
      targetColors.trim.setHex(preset.trim);
      if (mats.cardBrand) {
        const oldMap = mats.cardBrand.map;
        mats.cardBrand.map = makeBrandCardTexture(preset.cardHex);
        mats.cardBrand.needsUpdate = true;
        if (oldMap) oldMap.dispose();
      }
      customPulse = 0.85;
    },
    remeasure: measureLandmarks,
  };

  // Pointer parallax & smart resize
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!isTouch) {
    window.addEventListener('pointermove', (e) => {
      pointer.tx = (e.clientX / VW) * 2 - 1;
      pointer.ty = (e.clientY / VH) * 2 - 1;
    }, { passive: true });
  }

  window.addEventListener('resize', () => {
    const nw = window.innerWidth;
    const nh = window.innerHeight;
    if (isTouch && nw === VW && Math.abs(nh - lastResizeH) < 160) return;
    VW = nw;
    VH = nh;
    lastResizeH = nh;
    camera.aspect = VW / VH;
    camera.updateProjectionMatrix();
    renderer.setSize(VW, VH, false);
    measureLandmarks();
  }, { passive: true });

  // -------------------------------------------------------------------------
  // SINGLE CONTINUOUS MASTER MOTION TRACK RENDER LOOP
  // -------------------------------------------------------------------------
  // Damped scrollY follows real scroll smoothly so wheel/touch/jump NEVER snaps!
  let lastTrace = null;
  window.FB_TRACE = () => lastTrace;

  let dScrollY = window.scrollY;
  let dispOp = 1.0;
  const projVec = new THREE.Vector3();
  const worldVec = new THREE.Vector3();
  const startTime = performance.now();
  let wasHidden = false;
  let orbitResetDone = false;
  let rafId = 0;

  function renderFrame(now) {
    rafId = requestAnimationFrame(renderFrame);
    if (document.documentElement.classList.contains('motion-off')) return;

    const liveY = typeof window.FB_SCROLL_Y === 'number' ? window.FB_SCROLL_Y : window.scrollY;
    // Responsive silky damping (tight enough for instant feedback, smooth enough to melt wheel ticks)
    dScrollY += (liveY - dScrollY) * 0.16;
    if (Math.abs(liveY - dScrollY) < 0.25) dScrollY = liveY;

    const y = dScrollY;
    const isNarrow = VW <= 820;
    const isTablet = !isNarrow && VW <= 1160;

    // Normalize key milestones cleanly along ONE unbroken track
    const yH  = LM.yHero;
    const yUI = LM.yUnveilIn;
    const yUM = lerp(LM.yUnveilIn, LM.yUnveilOut, 0.56);
    const yUO = LM.yUnveilOut;
    const yAI = LM.yAnatIn;
    const yAO = LM.yAnatOut;
    const yCI = LM.yCustIn;
    const yPI = LM.yPromiseIn;
    const yPF = LM.yPromiseFull;

    // Tracked scroll exit progress:
    // Mobile tracks 1:1 upward off-top AHEAD of Customizer card; Desktop glides smoothly ABOVE the blush scallop wave!
    const exitStart = isNarrow ? yCI : Math.min(yCI + 40, yPI);
    const exitEnd   = isNarrow ? yCI + VH * 0.34 : yPF;
    const exitT = smoother(exitStart, exitEnd, y);

    const targetOp = isNarrow
      ? (1.0 - smooth(0.28, 0.85, exitT))
      : (1.0 - smooth(0.22, 0.94, exitT));
    dispOp += (targetOp - dispOp) * 0.22;
    if (Math.abs(targetOp - dispOp) < 0.005) dispOp = targetOp;

    if (dispOp < 0.012 && exitT > 0.85) {
      if (!wasHidden) {
        canvas.style.opacity = '0';
        if (leaderSvg) leaderSvg.classList.remove('is-visible');
        orbitItems.forEach((o) => { o.el.style.opacity = '0'; });
        wasHidden = true;
      }
      lastTrace = { scrollY: Math.round(liveY), dScrollY: Math.round(y), canvasOp: 0, exitT: +exitT.toFixed(3), hidden: true };
      return;
    }
    if (wasHidden) wasHidden = false;
    canvas.style.opacity = clamp(dispOp, 0, 1).toFixed(3);

    // Smooth material lerps for live customizer
    if (mats.gooeyCore) mats.gooeyCore.color.lerp(targetColors.core, 0.14);
    if (mats.chocDiscs) {
      mats.chocDiscs.color.lerp(targetColors.discs, 0.14);
      mats.chocDiscs.roughness += (targetColors.discRough - mats.chocDiscs.roughness) * 0.14;
    }
    if (mats.ribbon) mats.ribbon.color.lerp(targetColors.ribbon, 0.14);
    if (mats.trim)   mats.trim.color.lerp(targetColors.trim, 0.14);
    customPulse *= 0.88;

    pointer.x += (pointer.tx - pointer.x) * 0.08;
    pointer.y += (pointer.ty - pointer.y) * 0.08;

    const t = (now - startTime) * 0.001;

    // -----------------------------------------------------------------------
    // 1. Continuous Unbroken Spline Tracks (ZERO Close-and-Reopen Glitch!)
    // -----------------------------------------------------------------------
    const yA_C_end   = lerp(yAO, yCI, 0.78);
    const yA_C_shift = lerp(yAO, yCI, 0.62);

    // Open-lid weight:
    //  - Begins subtle anticipation crack in Hero->Unveil seam (zero static void!)
    //  - Opens smoothly in Unveil (0.30 -> 1.0)
    //  - Crossfades smoothly into flat-floating Anatomy plate (1.0 -> 0.0 as explodeAmt rises 0.0 -> 1.0)
    //  - Crossfades DIRECTLY from flat-floating Anatomy plate into hinged open Customizer showcase
    //    (0.0 -> 1.0 simultaneously as explodeAmt settles 1.0 -> 0.0 — NEVER slams shut mid-seam!)
    const lidOpenAmt = sampleTrack(y, [
      [yH, 0.0],
      [yUI * 0.24, 0.0],
      [yUI * 0.56, 0.16],
      [yUI, 0.30],
      [yUM, 0.96],
      [yUO, 1.0],
      [yAI, 0.0],
      [yAO, 0.0],
      [yA_C_end, 1.0],
      [yCI, 1.0],
    ]);

    // Calm Architectural Explode weight (simultaneous crossfade with lidOpenAmt in Anatomy->Customizer!)
    const explodeAmt = sampleTrack(y, [
      [yUO, 0.0],
      [yAI, 1.0],
      [yAO, 1.0],
      [yA_C_end, 0.0],
      [yCI, 0.0],
    ]);

    // Continuous Ribbon Untie morph (begins untying during Hero->Unveil anticipation!)
    const untieAmt = sampleTrack(y, [
      [yH, 0.0],
      [yUI * 0.22, 0.06],
      [yUI * 0.55, 0.36],
      [yUI, 0.58],
      [yUM, 0.72],
      [yUO, 0.70],
      [yAI, 0.44],
      [yAO, 0.44],
      [yCI, 0.56],
    ]);

    // Unbroken OpenTuck morph: tucks cleanly before lid cracks open and stays 100% tucked through Customizer!
    const tuckAmt = sampleTrack(y, [
      [yH, 0.0],
      [yUI * 0.35, 0.08],
      [yUI * 0.72, 0.65],
      [lerp(yUI, yUM, 0.36), 1.0],
      [yCI, 1.0],
    ]);

    // Continuous Anatomy Layer Progress (0.0 -> 5.0 across [yAI, yAO])
    const anatProg = clamp((y - yAI) / Math.max(1, yAO - yAI), 0, 1);
    const layerFloat = anatProg * 5.0;
    const rawLayer = clamp(Math.floor(anatProg * 5.999), 0, 5);
    if (explodeAmt > 0.35) updateAnatomyHUD(rawLayer);

    const bellAmp = isNarrow ? 0.095 : 0.072;
    const bellLift = (idx) => {
      const dist = Math.abs(layerFloat - idx);
      const bell = Math.max(0, 1 - dist * 0.92);
      return bell * bell * bellAmp * explodeAmt;
    };

    // -----------------------------------------------------------------------
    // 2. Continuous Root Position, Scale, Rotation & Tracked Exit Lift
    // -----------------------------------------------------------------------
    const sc = sampleTrack(y, isNarrow
      ? [[yH, 0.62], [yUI, 0.60], [yUO, 0.60], [yAI, 0.55], [yAO, 0.55], [yCI, 0.49]]
      : isTablet
        ? [[yH, 0.76], [yUI, 0.78], [yUO, 0.78], [yAI, 0.65], [yAO, 0.65], [yCI, 0.82]]
        : [[yH, 0.88], [yUI, 0.85], [yUO, 0.85], [yAI, 0.78], [yAO, 0.78], [yCI, 0.90]]
    ) * (1 + customPulse * 0.03) * (1 - exitT * 0.08);
    heroPivot.scale.setScalar(sc);

    // Desktop/Tablet front-load right-lane slide BEFORE Customizer panel arrives (zero overlap at Seam 08!)
    const rootX = sampleTrack(y, isNarrow
      ? [[yH, 0.0], [yCI, 0.0]]
      : isTablet
        ? [[yH, -0.04], [yUI, 0.14], [yUO, 0.14], [yAI, 0.02], [yAO, 0.02], [yA_C_shift, 0.86], [yCI, 0.94]]
        : [[yH, 0.02], [yUI, 0.22], [yUO, 0.22], [yAI, 0.04], [yAO, 0.04], [yA_C_shift, 1.06], [yCI, 1.16]]
    );

    // Tracked scroll-linked upward glide on exit (clears cleanly above blush scallop wave on desktop & mobile!)
    const exitLiftY = exitT * (isNarrow ? 3.10 : 2.15);
    const baseRootY = sampleTrack(y, isNarrow
      ? [[yH, 0.08], [yUI, 0.04], [yUO, 0.04], [yAI, 0.05], [yAO, 0.05], [yCI, 0.96]]
      : isTablet
        ? [[yH, -0.15], [yUI, -0.40], [yUO, -0.40], [yAI, -0.78], [yAO, -0.78], [yCI, -0.30]]
        : [[yH, -0.24], [yUI, -0.40], [yUO, -0.40], [yAI, -0.78], [yAO, -0.78], [yCI, -0.30]]
    );
    const breathY = Math.sin(t * 1.25) * 0.018 * (1 - exitT);
    heroPivot.position.set(rootX, baseRootY + breathY + exitLiftY, 0);

    const idleYaw = Math.sin(t * 0.52) * 0.065;
    const trackYaw = sampleTrack(y, [
      [yH,  -0.26],
      [yUI, -0.10],
      [yUM,  0.04],
      [yUO,  0.08],
      [yAI, -0.18],
      [yAO,  0.16],
      [yCI, -0.28],
    ]);
    const trackPitch = sampleTrack(y, [
      [yH,  0.06],
      [yUI, 0.08],
      [yUO, 0.10],
      [yAI, 0.03],
      [yAO, 0.03],
      [yCI, 0.17],
    ]);
    heroPivot.rotation.set(
      trackPitch + pointer.y * 0.05,
      trackYaw + idleYaw + pointer.x * 0.12 + customPulse * 0.12,
      0
    );

    shadowMat.opacity = clamp(0.78 * (1 - explodeAmt * 0.68) * (1 - exitT) * dispOp, 0, 0.78);

    // -----------------------------------------------------------------------
    // 3. Continuous Studio Camera Spline (with subtle Anatomy layer focus glide!)
    // -----------------------------------------------------------------------
    const camX = isNarrow ? 0.0 : sampleTrack(y, [
      [yH, 0.34], [yUI, 0.16], [yUO, 0.12], [yAI, 0.10], [yAO, 0.10], [yCI, 0.10],
    ]);
    const camY = sampleTrack(y, isNarrow
      ? [[yH, 2.38], [yUI, 2.52], [yUO, 2.55], [yAI, 2.22], [yAO, 2.22], [yCI, 2.58]]
      : [[yH, 2.32], [yUI, 2.54], [yUO, 2.58], [yAI, 2.15], [yAO, 2.15], [yCI, 2.62]]
    );
    const camZ = sampleTrack(y, isNarrow
      ? [[yH, 6.35], [yUI, 6.20], [yUO, 6.15], [yAI, 7.05], [yAO, 7.05], [yCI, 6.15]]
      : [[yH, 5.55], [yUI, 5.50], [yUO, 5.45], [yAI, 6.30], [yAO, 6.30], [yCI, 5.20]]
    );
    const layerLookBias = lerp(0.16, -0.16, anatProg) * explodeAmt;
    const lookY = sampleTrack(y, isNarrow
      ? [[yH, 0.16], [yUI, 0.22], [yUO, 0.22], [yAI, 0.72], [yAO, 0.72], [yCI, 0.26]]
      : [[yH, 0.16], [yUI, 0.20], [yUO, 0.20], [yAI, 0.68], [yAO, 0.68], [yCI, 0.22]]
    ) + layerLookBias;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(isNarrow ? 0 : lerp(0.03, 0.04, explodeAmt), lookY, 0);

    // -----------------------------------------------------------------------
    // 4. Unified 6-Part Architectural Choreography
    // -----------------------------------------------------------------------
    if (parts.Box_Base) {
      const r = restPos.Box_Base;
      parts.Box_Base.position.set(r.x, r.y - 0.16 * explodeAmt + bellLift(5), r.z);
    }

    if (parts.Cookie_Stack_Base) {
      const r = restPos.Cookie_Stack_Base;
      parts.Cookie_Stack_Base.position.set(r.x, r.y + 0.30 * explodeAmt + bellLift(4), r.z);
    }

    if (parts.Core_Gooey) {
      const r = restPos.Core_Gooey;
      parts.Core_Gooey.position.set(r.x, r.y + 0.80 * explodeAmt + bellLift(3), r.z);
      parts.Core_Gooey.rotation.y = explodeAmt * (0.25 + anatProg * 0.45);
    }

    if (parts.Cookie_Hero_Top) {
      const r = restPos.Cookie_Hero_Top;
      parts.Cookie_Hero_Top.position.set(r.x, r.y + 1.18 * explodeAmt + customPulse * 0.04 + bellLift(2), r.z);
      parts.Cookie_Hero_Top.rotation.set(0, 0, 0);
    }

    // 02: Box_Lid (glides seamlessly from open Unveil -> flat overhead Anatomy -> hinged open Customizer!)
    const lidY = (restPos.Box_Lid?.y || 0.51) + lidOpenAmt * 0.54 + explodeAmt * 1.54 + bellLift(1);
    const lidZ = (restPos.Box_Lid?.z || 0) - lidOpenAmt * 0.72;
    const lidRx = -lidOpenAmt * 0.54;
    if (parts.Box_Lid) {
      parts.Box_Lid.position.set(restPos.Box_Lid.x, lidY, lidZ);
      parts.Box_Lid.rotation.set(lidRx, 0, 0);
    }

    // 01: Box_Ribbon (sits flush atop Box_Lid with clean open-lid clearance so zero red underside sliver shows!)
    if (parts.Box_Ribbon) {
      const r = restPos.Box_Ribbon;
      const bowExtraLift = explodeAmt * 0.44 + bellLift(0);
      const openClearY = lidOpenAmt * 0.050;
      const openClearZ = -lidOpenAmt * 0.022;
      parts.Box_Ribbon.position.set(r.x, lidY + bowExtraLift + openClearY, lidZ + openClearZ);
      parts.Box_Ribbon.rotation.set(lidRx, 0, 0);
      if (parts.Box_Ribbon.morphTargetInfluences) {
        if (parts.Box_Ribbon.morphTargetInfluences.length > idxUntie) {
          parts.Box_Ribbon.morphTargetInfluences[idxUntie] = untieAmt;
        }
        if (parts.Box_Ribbon.morphTargetInfluences.length > idxTuck) {
          parts.Box_Ribbon.morphTargetInfluences[idxTuck] = tuckAmt;
        }
      }
    }

    heroPivot.updateMatrixWorld(true);

    // Record live trace telemetry for automated scroll-continuity verification
    lastTrace = {
      scrollY: Math.round(liveY),
      dScrollY: Math.round(y),
      lidOpenAmt: +lidOpenAmt.toFixed(3),
      explodeAmt: +explodeAmt.toFixed(3),
      untieAmt: +untieAmt.toFixed(3),
      tuckAmt: +tuckAmt.toFixed(3),
      rootX: +rootX.toFixed(3),
      rootY: +(baseRootY + exitLiftY).toFixed(3),
      lidY: +lidY.toFixed(3),
      lidRx: +lidRx.toFixed(3),
      lookY: +lookY.toFixed(3),
      canvasOp: +clamp(dispOp, 0, 1).toFixed(3),
      exitT: +exitT.toFixed(3),
      activeLayer: rawLayer,
      hidden: false,
    };

    // -----------------------------------------------------------------------
    // 5. Dual-Layer Orbiting Stat Badges (Delayed until lid opens; clean clearance from lid & card!)
    // -----------------------------------------------------------------------
    const orbitStart = lerp(yUI, yUM, 0.34);
    const orbitAlpha = smooth(orbitStart, yUM + (yUO - yUM) * 0.25, y) * (1 - smooth(yUO - VH * 0.12, yUO + VH * 0.28, y));
    if (orbitAlpha > 0.01) {
      orbitResetDone = false;
      const rx = isNarrow ? 1.12 : 1.94;
      const rz = isNarrow ? 0.85 : 1.26;
      const unveilProg = clamp((y - yUI) / Math.max(1, yUO - yUI), 0, 1);
      orbitItems.forEach((item, idx) => {
        // On mobile, show the 2 front-most readable badges cleanly above/below cookies
        if (isNarrow && idx === 0) {
          item.el.style.opacity = '0';
          return;
        }
        const ang = item.phase + unveilProg * Math.PI * 1.15 + t * 0.22;
        const itemY = (isNarrow && idx === 1) ? 0.48 : item.yOff;
        worldVec.set(Math.cos(ang) * rx, itemY, Math.sin(ang) * rz);
        worldVec.applyMatrix4(heroPivot.matrixWorld);
        const depthSin = Math.sin(ang);
        const wantFront = depthSin >= 0;
        if (wantFront !== item.inFront) {
          item.inFront = wantFront;
          (wantFront ? orbitFront : orbitBack).appendChild(item.el);
        }
        projVec.copy(worldVec).project(camera);
        const sx = clamp((projVec.x * 0.5 + 0.5) * VW, 66, VW - 156);
        const sy = clamp((-projVec.y * 0.5 + 0.5) * VH, isNarrow ? 215 : 185, VH - (isNarrow ? 278 : 265));
        const scDepth = 0.88 + (depthSin + 1) * 0.08;
        item.el.style.opacity = (orbitAlpha * (wantFront ? 1 : 0.72)).toFixed(3);
        item.el.style.transform = `translate3d(${(sx - 56).toFixed(1)}px, ${(sy - 18).toFixed(1)}px, 0) scale(${scDepth.toFixed(3)})`;
      });
    } else if (!orbitResetDone) {
      orbitResetDone = true;
      orbitItems.forEach((o) => { o.el.style.opacity = '0'; });
    }

    // -----------------------------------------------------------------------
    // 6. Single Active Dashed Leader Line + Pearl Halo Dot (Calibrated Bow-Local Target for 01!)
    // -----------------------------------------------------------------------
    const leaderActive = !isNarrow && explodeAmt > 0.96 && y >= yAI && y <= yAO && idxAnchors[rawLayer] && layerMeshes[rawLayer];
    if (leaderSvg && leaderActive) {
      const targetMesh = layerMeshes[rawLayer];
      if (rawLayer === 0) {
        // Transform calibrated satin bow right-loop local coordinate straight into world space!
        worldVec.set(-0.84, 0.14, 0.08).applyMatrix4(targetMesh.matrixWorld);
      } else {
        tmpBox.setFromObject(targetMesh);
        tmpBox.getCenter(tmpCenter);
        if (rawLayer === 1) {
          worldVec.set(tmpBox.max.x - 0.08, tmpCenter.y, tmpCenter.z + 0.12);
        } else if (rawLayer === 2) {
          worldVec.set(tmpBox.max.x - 0.04, tmpCenter.y + 0.03, tmpCenter.z + 0.08);
        } else if (rawLayer === 3) {
          worldVec.set(tmpBox.max.x - 0.02, tmpCenter.y, tmpCenter.z + 0.06);
        } else if (rawLayer === 4) {
          worldVec.set(tmpBox.max.x - 0.12, tmpCenter.y + 0.04, tmpCenter.z + 0.12);
        } else {
          worldVec.set(tmpBox.max.x - 0.06, tmpCenter.y, tmpCenter.z + 0.18);
        }
      }

      projVec.copy(worldVec).project(camera);
      const tx1 = clamp((projVec.x * 0.5 + 0.5) * VW, 40, VW - 40);
      const ty1 = clamp((-projVec.y * 0.5 + 0.5) * VH, 40, VH - 40);
      const anchor = idxAnchors[rawLayer];

      if (!leaderCur.init) {
        leaderCur.x1 = tx1; leaderCur.y1 = ty1;
        leaderCur.x2 = anchor.x; leaderCur.y2 = anchor.y;
        leaderCur.init = true;
      } else {
        leaderCur.x1 += (tx1 - leaderCur.x1) * 0.22;
        leaderCur.y1 += (ty1 - leaderCur.y1) * 0.22;
        leaderCur.x2 += (anchor.x - leaderCur.x2) * 0.22;
        leaderCur.y2 += (anchor.y - leaderCur.y2) * 0.22;
      }

      leaderLine.setAttribute('x1', leaderCur.x1.toFixed(1));
      leaderLine.setAttribute('y1', leaderCur.y1.toFixed(1));
      leaderLine.setAttribute('x2', leaderCur.x2.toFixed(1));
      leaderLine.setAttribute('y2', leaderCur.y2.toFixed(1));
      leaderHalo.setAttribute('cx', leaderCur.x1.toFixed(1));
      leaderHalo.setAttribute('cy', leaderCur.y1.toFixed(1));
      leaderCore.setAttribute('cx', leaderCur.x1.toFixed(1));
      leaderCore.setAttribute('cy', leaderCur.y1.toFixed(1));
      leaderSvg.classList.add('is-visible');
    } else if (leaderSvg) {
      leaderSvg.classList.remove('is-visible');
      leaderCur.init = false;
    }

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(renderFrame);

  return {
    destroy() {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    },
  };
}
