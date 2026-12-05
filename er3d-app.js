/* Escape Room 3D Builder – applicazione (versione per Gemini Canvas) */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
// ======================================================================
// ESCAPE ROOM 3D — MOTORE (Three.js): texture procedurali, catalogo
// arredi e oggetti, costruzione stanze, luci. Riutilizzato da player,
// editor ed export.
// ======================================================================

const V3 = THREE.Vector3;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function hashStr(s) { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const ENGINE = { light: false, maxAniso: 4, still: false };

// ---------------------------------------------------------------- TEXTURE
const texCanvasCache = new Map();
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
function wrapText(g, text, x, y, maxW, lh, maxLines) {
  const words = String(text || '').split(/\s+/); let line = ''; let n = 0;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y + n * lh); line = w; n++; if (n >= maxLines) return; }
    else line = test;
  }
  if (line && n < maxLines) g.fillText(line, x, y + n * lh);
}

function texCanvas(kind, color, seed = 1) {
  const S = ENGINE.light ? 256 : 512;
  const key = kind + '|' + color + '|' + seed + '|' + S;
  if (texCanvasCache.has(key)) return texCanvasCache.get(key);
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'); const r = rng(seed * 9973 + hashStr(kind + color)); const u = S / 512;
  const base = new THREE.Color(color);
  const sh = f => '#' + base.clone().offsetHSL(0, 0, f).getHexString();
  g.fillStyle = color; g.fillRect(0, 0, S, S);
  switch (kind) {
    case 'legno_chiaro': case 'legno_scuro': case 'legno': {
      const n = 4, ph = S / n;
      for (let i = 0; i < n; i++) {
        g.fillStyle = sh((r() - 0.5) * 0.08); g.fillRect(0, i * ph, S, ph);
        g.strokeStyle = sh(-0.12); g.globalAlpha = 0.35; g.lineWidth = 1.3 * u;
        for (let k = 0; k < 14; k++) {
          const y0 = i * ph + r() * ph, a = (2 + r() * 5) * u, f = 0.004 + r() * 0.01;
          g.beginPath();
          for (let x = 0; x <= S; x += 8 * u) { const y = y0 + Math.sin(x * f / u + k) * a; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
          g.stroke();
        }
        g.globalAlpha = 0.85; g.fillStyle = sh(-0.25); g.fillRect(0, i * ph, S, 2 * u); g.fillRect(r() * S, i * ph, 2 * u, ph); g.globalAlpha = 1;
      }
      break;
    }
    case 'pietra': {
      g.fillStyle = sh(-0.2); g.fillRect(0, 0, S, S);
      const rows = 6, rh = S / rows;
      for (let i = 0; i < rows; i++) {
        let x = -r() * 60 * u;
        while (x < S) { const w = (50 + r() * 80) * u; g.fillStyle = sh((r() - 0.5) * 0.16); rr(g, x + 3 * u, i * rh + 3 * u, w - 6 * u, rh - 6 * u, 10 * u); g.fill(); x += w; }
      }
      break;
    }
    case 'mattoni': {
      g.fillStyle = sh(0.14); g.fillRect(0, 0, S, S);
      const rows = 8, rh = S / rows, bw = S / 4;
      for (let i = 0; i < rows; i++) {
        const off = i % 2 ? bw / 2 : 0;
        for (let x = -bw; x < S + bw; x += bw) { g.fillStyle = sh((r() - 0.5) * 0.12); g.fillRect(x + off + 3 * u, i * rh + 3 * u, bw - 6 * u, rh - 6 * u); }
      }
      break;
    }
    case 'marmo': {
      g.strokeStyle = sh(-0.16); for (let k = 0; k < 8; k++) {
        g.globalAlpha = 0.18 + r() * 0.25; g.lineWidth = (0.8 + r() * 2.5) * u; g.beginPath();
        g.moveTo(r() * S, 0); g.bezierCurveTo(r() * S, S * 0.3, r() * S, S * 0.7, r() * S, S); g.stroke();
      }
      g.globalAlpha = 1; break;
    }
    case 'piastrelle': {
      const n = 4, ts = S / n;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = sh((r() - 0.5) * 0.05); g.fillRect(i * ts, j * ts, ts, ts); }
      g.strokeStyle = sh(-0.18); g.lineWidth = 4 * u;
      for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * ts, 0); g.lineTo(i * ts, S); g.stroke(); g.beginPath(); g.moveTo(0, i * ts); g.lineTo(S, i * ts); g.stroke(); }
      break;
    }
    case 'metallo': {
      for (let i = 0; i < 380; i++) { g.globalAlpha = 0.05 + r() * 0.06; g.fillStyle = r() < 0.5 ? sh(0.12) : sh(-0.12); g.fillRect(0, r() * S, S, (1 + r() * 2) * u); }
      g.globalAlpha = 1; g.fillStyle = sh(-0.2);
      for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) { g.beginPath(); g.arc(i * S / 4, j * S / 4, 4 * u, 0, 7); g.fill(); }
      break;
    }
    case 'cemento': case 'intonaco': case 'sabbia': {
      for (let i = 0; i < 24; i++) {
        const x = r() * S, y = r() * S, rad = (40 + r() * 120) * u; const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        const cc = new THREE.Color(sh((r() - 0.5) * 0.1)); const rgb = `${Math.round(cc.r * 255)},${Math.round(cc.g * 255)},${Math.round(cc.b * 255)}`; gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.globalAlpha = 0.35; g.fillStyle = gr; g.fillRect(0, 0, S, S);
      }
      g.globalAlpha = 1;
      if (kind === 'sabbia') { g.strokeStyle = sh(-0.08); g.lineWidth = 2 * u; for (let k = 0; k < 18; k++) { const y0 = r() * S; g.beginPath(); for (let x = 0; x <= S; x += 8 * u) { const y = y0 + Math.sin(x / (30 * u)) * 6 * u; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); } }
      break;
    }
    case 'moquette': {
      for (let i = 0; i < 9000 * u * u; i++) { g.fillStyle = r() < 0.5 ? sh(0.08) : sh(-0.08); g.fillRect(r() * S, r() * S, 1.5 * u, 1.5 * u); }
      break;
    }
    case 'erba': case 'prato_fiorito': {
      for (let i = 0; i < 2600 * u * u; i++) { const x = r() * S, y = r() * S; g.strokeStyle = sh((r() - 0.5) * 0.25); g.lineWidth = 1.4 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6 * u, y - (5 + r() * 9) * u); g.stroke(); }
      if (kind === 'prato_fiorito') for (let i = 0; i < 260 * u * u; i++) { g.fillStyle = ['#fde047', '#f472b6', '#ffffff', '#a78bfa', '#f87171'][Math.floor(r() * 5)]; g.beginPath(); g.arc(r() * S, r() * S, (1.6 + r() * 1.8) * u, 0, 6.3); g.fill(); }
      break;
    }
    case 'ghiaia': { for (let i = 0; i < 1800 * u * u; i++) { g.fillStyle = sh((r() - 0.5) * 0.4); g.beginPath(); g.ellipse(r() * S, r() * S, (2 + r() * 4) * u, (1.5 + r() * 3) * u, r() * 3, 0, 6.3); g.fill(); } break; }
    case 'terra': case 'neve': case 'roccia': case 'sottobosco': {
      for (let i = 0; i < 30; i++) { const x = r() * S, y = r() * S, rad = (30 + r() * 110) * u; const cc = new THREE.Color(sh((r() - 0.5) * (kind === 'neve' ? 0.06 : 0.16))); const rgb = `${Math.round(cc.r * 255)},${Math.round(cc.g * 255)},${Math.round(cc.b * 255)}`; const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.globalAlpha = 0.45; g.fillStyle = gr; g.fillRect(0, 0, S, S); }
      g.globalAlpha = 1;
      if (kind === 'roccia') { g.strokeStyle = sh(-0.22); g.lineWidth = 1.6 * u; for (let k = 0; k < 16; k++) { let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (r() - 0.5) * 70 * u; y += (r() - 0.5) * 70 * u; g.lineTo(x, y); } g.stroke(); } }
      if (kind === 'terra') for (let i = 0; i < 500 * u * u; i++) { g.fillStyle = r() < 0.5 ? sh(-0.18) : sh(0.1); g.beginPath(); g.arc(r() * S, r() * S, (1 + r() * 3) * u, 0, 7); g.fill(); }
      if (kind === 'sottobosco') for (let i = 0; i < 700 * u * u; i++) { const hue = [ '#8a5a2b', '#a0702a', '#6b4a22', '#4f6b2a', '#7a3a1a' ][Math.floor(r() * 5)]; g.fillStyle = hue; g.save(); g.translate(r() * S, r() * S); g.rotate(r() * 6.3); g.beginPath(); g.ellipse(0, 0, (4 + r() * 5) * u, (2 + r() * 2) * u, 0, 0, 7); g.fill(); g.restore(); }
      if (kind === 'neve') for (let i = 0; i < 600 * u * u; i++) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(r() * S, r() * S, 2 * u, 2 * u); }
      break;
    }
    case 'sanpietrini': case 'acciottolato': case 'lastricato': {
      const n = kind === 'lastricato' ? 4 : kind === 'sanpietrini' ? 14 : 10, ts = S / n;
      g.fillStyle = sh(-0.25); g.fillRect(0, 0, S, S);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const off = kind === 'lastricato' ? (j % 2) * ts / 2 : 0; g.fillStyle = sh((r() - 0.5) * 0.16); if (kind === 'acciottolato') { g.beginPath(); g.ellipse(i * ts + ts / 2 + (r() - 0.5) * 4, j * ts + ts / 2, ts * 0.44, ts * 0.38, r() * 3, 0, 6.3); g.fill(); } else g.fillRect(i * ts + off + 1.5 * u, j * ts + 1.5 * u, (kind === 'lastricato' ? ts * 1.0 : ts) - 3 * u, ts - 3 * u); }
      break;
    }
    case 'asfalto': { for (let i = 0; i < 4000 * u * u; i++) { g.fillStyle = r() < 0.5 ? sh(-0.1) : sh(0.08); g.fillRect(r() * S, r() * S, 2 * u, 2 * u); } break; }
    default: break;
  }
  for (let i = 0; i < 1400 * u * u; i++) { g.globalAlpha = 0.06; g.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(r() * S, r() * S, 1.5 * u, 1.5 * u); }
  g.globalAlpha = 1;
  texCanvasCache.set(key, cv);
  return cv;
}

function canvasTex(cv, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ENGINE.maxAniso;
  return t;
}

const ROUGH = { metallo: [0.45, 0.55], marmo: [0.22, 0], piastrelle: [0.35, 0], legno_chiaro: [0.7, 0], legno_scuro: [0.7, 0] };
function surfaceMat(kind, color, rx, ry, seed) {
  const [ro, me] = ROUGH[kind] || [0.88, 0];
  return new THREE.MeshStandardMaterial({ color: '#ffffff', map: canvasTex(texCanvas(kind, color, seed), rx, ry), roughness: ro, metalness: me });
}

// ------------------------------------------------------------- MATERIALI
const matCache = new Map();
function resetMaterialCache() { matCache.clear(); }
function cached(key, fn) { if (!matCache.has(key)) matCache.set(key, fn()); return matCache.get(key); }
const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.8, metalness: 0 }, o || {}));
const woodMat = c => cached('w' + c, () => std('#ffffff', { map: canvasTex(texCanvas('legno', c, 3)), roughness: 0.72 }));
const woodFresh = c => std('#ffffff', { map: canvasTex(texCanvas('legno', c, 5)), roughness: 0.7 });
const metalMat = c => cached('m' + c, () => std(c, { roughness: 0.35, metalness: 0.75 }));
const stoneMat = c => cached('s' + c, () => std('#ffffff', { map: canvasTex(texCanvas('pietra', c, 4), 0.5, 0.5), roughness: 0.9 }));
const marbleMat = c => cached('mb' + c, () => std('#ffffff', { map: canvasTex(texCanvas('marmo', c, 6)), roughness: 0.25 }));
const fabricMat = c => cached('f' + c, () => std('#ffffff', { map: canvasTex(texCanvas('moquette', c, 2)), roughness: 1 }));
const plain = (c, r = 0.8) => cached('p' + c + r, () => std(c, { roughness: r }));
const glassMat = (c = '#cfe8f0') => std(c, { transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false });
const glowMat = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
const BOOK_COLS = ['#7a2e2e', '#2e4a7a', '#2f6a45', '#8a6a2a', '#5a3a6a', '#9a4a2a', '#2a5a6a', '#6a2a3a', '#3a3a3a', '#a08040'];

// ---------------------------------------------------------- PRIMITIVE
const G = () => new THREE.Group();
function add(g, ...m) { m.forEach(x => g.add(x)); return g; }
function mesh(geo, mat, x = 0, y = 0, z = 0, o) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = !(o && o.cast === false); m.receiveShadow = true;
  if (o) { if (o.surface) m.userData.surface = true; if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; }
  return m;
}
const B = (w, h, d, mat, x, y, z, o) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
const BB = (w, h, d, mat, x, y0, z, o) => B(w, h, d, mat, x, y0 + h / 2, z, o);
const C = (rt, rb, h, mat, x, y0, z, seg = 18, o) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y0 + h / 2, z, o);
const S = (r, mat, x, y, z, o) => mesh(new THREE.SphereGeometry(r, 20, 14), mat, x, y, z, o);
const LA = (pts, mat, x = 0, y = 0, z = 0) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 26), mat, x, y, z);
const TOR = (r, t, mat, x, y, z, arc = Math.PI * 2, o) => mesh(new THREE.TorusGeometry(r, t, 10, 28, arc), mat, x, y, z, o);
const flame = (x, y, z, s = 1) => { const m = mesh(new THREE.ConeGeometry(0.018 * s, 0.06 * s, 8), glowMat('#ffb347', 1.4), x, y, z, { cast: false }); m.userData.flame = true; return m; };

// --------------------------------------------------------- DISEGNI CANVAS
function artCanvas(kind, seed, palette, text) {
  const cv = document.createElement('canvas'); const W = kind === 'lavagna' ? 1024 : 512, H = kind === 'lavagna' ? 560 : 512;
  cv.width = W; cv.height = H; const g = cv.getContext('2d'); const r = rng(seed);
  const p = palette || ['#4f46e5', '#0ea5e9', '#f59e0b'];
  if (kind === 'quadro') {
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, p[1]); sky.addColorStop(1, '#f6e7c8'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = p[2]; g.beginPath(); g.arc(W * (0.2 + r() * 0.6), H * 0.3, 40, 0, 7); g.fill();
    for (let k = 0; k < 3; k++) { g.fillStyle = new THREE.Color(p[0]).offsetHSL(0, 0, -0.1 * k).getStyle(); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, H * (0.55 + k * 0.12) - Math.sin(x / 70 + k * 2 + r() * 3) * 30); g.lineTo(W, H); g.fill(); }
  } else if (kind === 'arazzo') {
    g.fillStyle = p[0]; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 64) { g.fillStyle = y % 128 ? p[2] : p[1]; g.fillRect(0, y + 24, W, 14); }
    g.fillStyle = p[2]; for (let y = 60; y < H; y += 128) for (let x = 32; x < W; x += 96) { g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x + 22, y); g.lineTo(x, y + 22); g.lineTo(x - 22, y); g.fill(); }
  } else if (kind === 'mappa') {
    g.fillStyle = '#e8d6a8'; g.fillRect(0, 0, W, H); g.strokeStyle = '#7a5a30'; g.lineWidth = 3; g.fillStyle = '#c9b07a';
    for (let k = 0; k < 3; k++) { g.beginPath(); const cx = 80 + r() * 350, cy = 80 + r() * 350; for (let a = 0; a <= 6.3; a += 0.3) { const rad = 50 + r() * 50; const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.closePath(); g.fill(); g.stroke(); }
    g.setLineDash([10, 8]); g.strokeStyle = '#9a2a1a'; g.beginPath(); g.moveTo(60, 440); g.bezierCurveTo(200, 300, 300, 420, 420, 120); g.stroke(); g.setLineDash([]);
    g.lineWidth = 8; g.beginPath(); g.moveTo(400, 100); g.lineTo(440, 140); g.moveTo(440, 100); g.lineTo(400, 140); g.stroke();
  } else if (kind === 'globo') {
    g.fillStyle = p[0] || '#2c5f8a'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9b07a';
    for (let k = 0; k < 7; k++) { const cx = r() * W, cy = 80 + r() * 350; g.beginPath(); g.ellipse(cx, cy, 30 + r() * 60, 20 + r() * 50, r() * 3, 0, 7); g.fill(); }
  } else if (kind === 'schermo') {
    g.fillStyle = '#04141c'; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(34,211,238,.25)'; g.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = '#22d3ee'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= W; x += 6) { const y = H / 2 + Math.sin(x / 30) * 60 * Math.sin(x / 140); if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
  } else if (kind === 'portale') {
    const gr = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, p[0]); gr.addColorStop(1, '#100524');
    g.fillStyle = gr; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4;
    for (let k = 0; k < 9; k++) { g.beginPath(); for (let a = 0; a < 12; a += 0.1) { const rad = a * 18; const x = W / 2 + Math.cos(a + k * 0.7) * rad, y = H / 2 + Math.sin(a + k * 0.7) * rad; if (a === 0) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
  } else if (kind === 'lavagna') {
    g.fillStyle = '#2b4337'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) { g.globalAlpha = 0.05; g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(r() * W, r() * H, 60 + r() * 120, 20 + r() * 40, r() * 3, 0, 7); g.fill(); }
    g.globalAlpha = 0.92; g.fillStyle = '#f5f2e8'; g.font = '700 46px Caveat, "Comic Sans MS", cursive';
    wrapText(g, text || '', 48, 82, W - 96, 58, 8); g.globalAlpha = 1;
  } else if (kind === 'biglietto') {
    g.fillStyle = '#f3e6c4'; g.fillRect(0, 0, W, H); g.fillStyle = '#3a2a1a'; g.font = '700 54px Caveat, "Comic Sans MS", cursive';
    wrapText(g, text || '', 36, 90, W - 72, 62, 7);
  } else if (kind === 'cielo') {
    const day = { giorno: ['#7fb4ea', '#d6ecff'], tramonto: ['#ff8a4c', '#ffd08a'], laboratorio: ['#a9cdea', '#e8f4ff'] }[text] || ['#0b1430', '#26375e'];
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, day[0]); gr.addColorStop(1, day[1]); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    if (!['giorno', 'tramonto', 'laboratorio'].includes(text)) { g.fillStyle = '#f4f1de'; g.beginPath(); g.arc(W * 0.7, H * 0.3, 34, 0, 7); g.fill(); for (let i = 0; i < 60; i++) { g.fillRect(r() * W, r() * H * 0.8, 2, 2); } }
    g.fillStyle = 'rgba(20,30,25,.55)'; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 20) g.lineTo(x, H * 0.82 - Math.sin(x / 40) * 18 - r() * 10); g.lineTo(W, H); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ENGINE.maxAniso; return t;
}
function noteTexture(text) { return artCanvas('biglietto', 5, null, text); }

// =============================================================== ARREDI
const FURN = {
  tavolo: c => { const g = G(), w = woodMat(c); add(g, BB(1.6, 0.06, 0.9, w, 0, 0.72, 0, { surface: 1 })); [[-0.72, -0.38], [0.72, -0.38], [-0.72, 0.38], [0.72, 0.38]].forEach(([x, z]) => g.add(BB(0.07, 0.72, 0.07, w, x, 0, z))); return add(g, BB(1.44, 0.08, 0.03, w, 0, 0.62, -0.4), BB(1.44, 0.08, 0.03, w, 0, 0.62, 0.4)); },
  scrivania: c => { const g = G(), w = woodMat(c), d = plain(new THREE.Color(c).offsetHSL(0, 0, -0.08).getStyle()); add(g, BB(1.4, 0.05, 0.7, w, 0, 0.73, 0, { surface: 1 }), BB(0.42, 0.73, 0.66, w, -0.47, 0, 0), BB(0.05, 0.73, 0.05, w, 0.66, 0, -0.3), BB(0.05, 0.73, 0.05, w, 0.66, 0, 0.3), BB(0.9, 0.4, 0.02, w, 0.2, 0.33, -0.33)); for (let i = 0; i < 3; i++) add(g, BB(0.38, 0.2, 0.02, d, -0.47, 0.06 + i * 0.23, 0.34), S(0.015, metalMat('#c9a227'), -0.47, 0.16 + i * 0.23, 0.36)); return g; },
  tavolino: c => { const g = G(), w = woodMat(c); add(g, BB(0.8, 0.05, 0.8, w, 0, 0.42, 0, { surface: 1 })); [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]].forEach(([x, z]) => g.add(BB(0.05, 0.42, 0.05, w, x, 0, z))); return g; },
  sedia: c => { const g = G(), w = woodMat(c); add(g, BB(0.46, 0.05, 0.46, w, 0, 0.44, 0)); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, z]) => g.add(BB(0.04, 0.44, 0.04, w, x, 0, z))); return add(g, BB(0.04, 0.5, 0.04, w, -0.2, 0.49, -0.2), BB(0.04, 0.5, 0.04, w, 0.2, 0.49, -0.2), BB(0.42, 0.12, 0.03, w, 0, 0.82, -0.2), BB(0.42, 0.06, 0.03, w, 0, 0.62, -0.2)); },
  sgabello: c => { const g = G(), m = metalMat(c); add(g, C(0.2, 0.2, 0.05, plain('#30363c', 0.6), 0, 0.62, 0, 22)); for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(BB(0.035, 0.62, 0.035, m, Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15)); } return add(g, TOR(0.15, 0.012, m, 0, 0.22, 0, Math.PI * 2, { rx: Math.PI / 2 })); },
  divano: c => { const g = G(), f = fabricMat(c), f2 = fabricMat(new THREE.Color(c).offsetHSL(0, 0, 0.06).getStyle()); return add(g, BB(1.8, 0.42, 0.8, f, 0, 0, 0), BB(0.84, 0.12, 0.62, f2, -0.43, 0.42, 0.06, { surface: 1 }), BB(0.84, 0.12, 0.62, f2, 0.43, 0.42, 0.06, { surface: 1 }), BB(1.8, 0.5, 0.18, f, 0, 0.42, -0.31), BB(0.18, 0.25, 0.8, f, -0.81, 0.42, 0), BB(0.18, 0.25, 0.8, f, 0.81, 0.42, 0)); },
  letto: c => { const g = G(), w = woodMat('#6b4329'); return add(g, BB(1.1, 0.3, 2.0, w, 0, 0.05, 0), BB(1.0, 0.2, 1.9, plain('#efeae0'), 0, 0.35, 0, { surface: 1 }), BB(1.04, 0.06, 1.2, fabricMat(c), 0, 0.52, 0.35, { surface: 1 }), BB(0.6, 0.12, 0.35, plain('#f8f5ee'), 0, 0.55, -0.7), BB(1.1, 0.9, 0.06, w, 0, 0, -1.0)); },
  libreria: c => {
    const g = G(), w = woodMat(c), W = 1.2, H = 2.1, D = 0.38; const r = rng(hashStr(c) + 11);
    add(g, BB(0.05, H, D, w, -W / 2 + 0.025, 0, 0), BB(0.05, H, D, w, W / 2 - 0.025, 0, 0), BB(W, H, 0.03, w, 0, 0, -D / 2 + 0.015));
    const shelves = [0.04, 0.46, 0.88, 1.3, 1.72, 2.06];
    shelves.forEach((y, i) => {
      g.add(BB(W - 0.1, 0.04, D - 0.03, w, 0, y, 0.015, { surface: 1 }));
      if (i < shelves.length - 1 && i !== 2) {
        let x = -W / 2 + 0.08;
        while (x < W / 2 - 0.12) {
          const bw = 0.03 + r() * 0.04, bh = 0.24 + r() * 0.1, col = BOOK_COLS[Math.floor(r() * BOOK_COLS.length)];
          const b = BB(bw, bh, 0.25, cached('bk' + col, () => std(col, { roughness: 0.9 })), x + bw / 2, y + 0.04, 0.02, { cast: false });
          if (r() < 0.1) b.rotation.z = 0.16; g.add(b); x += bw + 0.004; if (r() < 0.07) x += 0.14;
        }
      }
    });
    return g;
  },
  scaffale: c => {
    const g = G(), m = metalMat(c), r = rng(hashStr(c) + 3);
    [[-0.48, -0.17], [0.48, -0.17], [-0.48, 0.17], [0.48, 0.17]].forEach(([x, z]) => g.add(BB(0.04, 1.92, 0.04, m, x, 0, z)));
    [0.1, 0.55, 1.0, 1.45, 1.88].forEach((y, i) => {
      g.add(BB(1.0, 0.03, 0.4, m, 0, y, 0, { surface: 1 }));
      if (i === 1 || i === 3) for (let k = 0; k < 4; k++) { const col = ['#3b82f6', '#ef4444', '#f59e0b', '#22c55e'][k]; add(g, C(0.045, 0.045, 0.16, glassMat(), -0.35 + k * 0.22, y + 0.03, 0.02), C(0.04, 0.04, 0.08 + r() * 0.06, plain(col, 0.4), -0.35 + k * 0.22, y + 0.03, 0.02, 14, { cast: false })); }
    });
    return g;
  },
  armadio: c => { const g = G(), w = woodMat(c), m = metalMat('#c9a227'); return add(g, BB(1.1, 2.1, 0.58, w, 0, 0, 0), BB(0.53, 1.95, 0.02, w, -0.27, 0.08, 0.3), BB(0.53, 1.95, 0.02, w, 0.27, 0.08, 0.3), BB(0.02, 0.18, 0.03, m, -0.04, 1.0, 0.32), BB(0.02, 0.18, 0.03, m, 0.04, 1.0, 0.32), BB(1.16, 0.06, 0.62, w, 0, 2.1, 0)); },
  cassettiera: c => { const g = G(), w = woodMat(c), d = woodMat(new THREE.Color(c).offsetHSL(0, 0, 0.06).getStyle()); add(g, BB(0.9, 0.86, 0.46, w, 0, 0, 0), BB(0.94, 0.04, 0.5, w, 0, 0.86, 0, { surface: 1 })); for (let i = 0; i < 3; i++) add(g, BB(0.82, 0.24, 0.02, d, 0, 0.06 + i * 0.27, 0.235), S(0.018, metalMat('#c9a227'), -0.2, 0.18 + i * 0.27, 0.25), S(0.018, metalMat('#c9a227'), 0.2, 0.18 + i * 0.27, 0.25)); return g; },
  baule: c => { const g = G(), w = woodMat(c), m = metalMat('#8a8f96'); return add(g, BB(0.9, 0.45, 0.5, w, 0, 0, 0), BB(0.92, 0.12, 0.52, w, 0, 0.45, 0, { surface: 1 }), BB(0.04, 0.58, 0.53, m, -0.3, 0, 0), BB(0.04, 0.58, 0.53, m, 0.3, 0, 0), BB(0.1, 0.12, 0.02, metalMat('#c9a227'), 0, 0.36, 0.26)); },
  cassa: c => { const g = G(), w = woodMat(c), d = woodMat(new THREE.Color(c).offsetHSL(0, 0, -0.1).getStyle()); g.add(BB(0.6, 0.6, 0.6, w, 0, 0, 0, { surface: 1 })); [[-0.29, -0.29], [0.29, -0.29], [-0.29, 0.29], [0.29, 0.29]].forEach(([x, z]) => g.add(BB(0.06, 0.62, 0.06, d, x, 0, z))); return g; },
  barile: c => { const g = G(), m = metalMat('#55595e'); return add(g, C(0.27, 0.27, 0.86, woodMat(c), 0, 0, 0, 22, { surface: 1 }), C(0.285, 0.285, 0.04, m, 0, 0.1, 0, 22), C(0.285, 0.285, 0.04, m, 0, 0.72, 0, 22), C(0.29, 0.29, 0.04, m, 0, 0.41, 0, 22)); },
  banco_laboratorio: c => {
    const g = G(), m = metalMat('#9aa3ab'); const r = rng(5);
    add(g, BB(2.0, 0.86, 0.75, plain(c, 0.6), 0, 0, 0), BB(2.06, 0.05, 0.8, plain('#2b2f33', 0.35), 0, 0.86, 0, { surface: 1 }), BB(0.4, 0.01, 0.3, plain('#5b6167', 0.3), 0.72, 0.912, -0.12), C(0.015, 0.015, 0.3, m, 0.72, 0.91, -0.33), BB(0.02, 0.02, 0.12, m, 0.72, 1.19, -0.28));
    for (let i = 0; i < 4; i++) g.add(BB(0.46, 0.7, 0.015, plain(new THREE.Color(c).offsetHSL(0, 0, -0.05).getStyle(), 0.6), -0.72 + i * 0.48, 0.08, 0.38));
    add(g, BB(0.03, 0.5, 0.03, m, -0.9, 0.91, -0.32), BB(0.03, 0.5, 0.03, m, 0.9, 0.91, -0.32), BB(1.86, 0.03, 0.18, m, 0, 1.38, -0.32, { surface: 1 }));
    for (let k = 0; k < 5; k++) { const col = ['#ef4444', '#3b82f6', '#a855f7', '#f59e0b', '#22c55e'][k]; add(g, C(0.035, 0.035, 0.14, glassMat(), -0.7 + k * 0.35, 1.41, -0.32), C(0.03, 0.03, 0.05 + r() * 0.07, plain(col, 0.4), -0.7 + k * 0.35, 1.41, -0.32, 12, { cast: false })); }
    return g;
  },
  lavagna: (c, ctx) => { const g = G(), w = woodMat('#6b4a2a'); const board = mesh(new THREE.PlaneGeometry(1.88, 1.03), std('#ffffff', { map: artCanvas('lavagna', 9, null, ctx.boardText), roughness: 0.95 }), 0, 1.525, 0.031, { cast: false }); return add(g, BB(2.0, 1.15, 0.05, w, 0, 0.95, 0), board, BB(1.9, 0.04, 0.08, w, 0, 0.93, 0.05, { surface: 1 })); },
  piedistallo: c => { const g = G(), m = marbleMat(c); return add(g, BB(0.45, 0.08, 0.45, m, 0, 0, 0), BB(0.34, 0.9, 0.34, m, 0, 0.08, 0), BB(0.45, 0.06, 0.45, m, 0, 0.98, 0, { surface: 1 })); },
  colonna: (c, ctx) => { const g = G(), m = marbleMat(c), H = ctx.colH || ctx.H; return add(g, BB(0.7, 0.2, 0.7, m, 0, 0, 0), C(0.24, 0.27, H - 0.5, m, 0, 0.2, 0, 24), BB(0.7, 0.3, 0.7, m, 0, H - 0.3, 0)); },
  camino: (c, ctx) => {
    const g = G(), s = stoneMat('#8a8178'), dark = plain('#1a1512', 0.95);
    add(g, BB(0.3, 1.1, 0.5, s, -0.6, 0, 0), BB(0.3, 1.1, 0.5, s, 0.6, 0, 0), BB(1.5, 0.35, 0.5, s, 0, 1.1, 0), BB(1.7, 0.08, 0.6, woodMat(c), 0, 1.45, 0.05, { surface: 1 }), BB(0.9, 1.1, 0.1, dark, 0, 0, -0.2), BB(1.7, 0.06, 0.8, s, 0, 0, 0.1), BB(1.3, Math.max(0.2, ctx.H - 1.53), 0.45, s, 0, 1.53, -0.02));
    const lw = woodMat('#4a2e1a'); add(g, C(0.06, 0.06, 0.6, lw, 0, 0.06 - 0.3, 0, 10, { rz: Math.PI / 2 }), C(0.05, 0.05, 0.5, lw, 0, 0.14 - 0.25, 0.05, 10, { rz: Math.PI / 2, ry: 0.5 }));
    for (let i = 0; i < 4; i++) { const f = mesh(new THREE.ConeGeometry(0.08 + (i % 2) * 0.03, 0.4 - i * 0.05, 8), glowMat(i % 2 ? '#ffb347' : '#ff6a1a', 1.3), -0.18 + i * 0.12, 0.35, 0.02, { cast: false }); f.userData.flame = true; g.add(f); }
    g.userData.lightSpec = { color: '#ff8a3a', i: 8, y: 0.6, z: 0.35, flicker: true }; return g;
  },
  tappeto: c => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); const b = new THREE.Color(c); x.fillStyle = c; x.fillRect(0, 0, 256, 256); x.strokeStyle = '#' + b.clone().offsetHSL(0.08, 0, 0.25).getHexString(); x.lineWidth = 10; x.strokeRect(14, 14, 228, 228); x.lineWidth = 4; x.strokeRect(34, 34, 188, 188); x.fillStyle = x.strokeStyle; x.beginPath(); x.moveTo(128, 70); x.lineTo(186, 128); x.lineTo(128, 186); x.lineTo(70, 128); x.fill(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; const m = mesh(new THREE.PlaneGeometry(2.4, 1.6), std('#ffffff', { map: t, roughness: 1 }), 0, 0.006, 0, { rx: -Math.PI / 2, cast: false, surface: 1 }); return add(G(), m); },
  pianta_vaso: c => { const g = G(); add(g, LA([[0, 0], [0.16, 0], [0.2, 0.34], [0.22, 0.36], [0, 0.36]], plain('#b5653a', 0.9)), C(0.19, 0.19, 0.02, plain('#3a2a1a'), 0, 0.33, 0)); const r = rng(hashStr(c)); for (let i = 0; i < 9; i++) { const l = mesh(new THREE.IcosahedronGeometry(0.16 + r() * 0.08, 0), std(new THREE.Color(c).offsetHSL(0, 0, (r() - 0.5) * 0.12).getStyle(), { flatShading: true, roughness: 0.9 }), (r() - 0.5) * 0.35, 0.55 + r() * 0.6, (r() - 0.5) * 0.35); g.add(l); } return g; },
  lampada_terra: c => { const g = G(), m = metalMat('#3a3a3a'); add(g, C(0.18, 0.2, 0.04, m, 0, 0, 0), C(0.015, 0.015, 1.45, m, 0, 0.04, 0), C(0.16, 0.25, 0.28, std(c, { emissive: c, emissiveIntensity: 0.55, side: THREE.DoubleSide }), 0, 1.4, 0), S(0.05, glowMat('#fff1c9', 1.2), 0, 1.47, 0, { cast: false })); g.userData.lightSpec = { color: '#ffd9a0', i: 5, y: 1.45 }; return g; },
  candelabro: c => { const g = G(), m = metalMat(c); add(g, C(0.14, 0.18, 0.05, m, 0, 0, 0), C(0.02, 0.02, 1.2, m, 0, 0.05, 0), BB(0.5, 0.02, 0.02, m, 0, 1.2, 0)); [-0.24, 0, 0.24].forEach(x => add(g, C(0.04, 0.03, 0.04, m, x, 1.2, 0), C(0.022, 0.022, 0.14, plain('#f4ecd8'), x, 1.24, 0), flame(x, 1.41, 0))); g.userData.lightSpec = { color: '#ffb35c', i: 4, y: 1.45, flicker: true }; return g; },
  globo_su_supporto: c => { const g = G(), w = woodMat('#5a3820'), br = metalMat('#c9a227'); for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = BB(0.04, 0.78, 0.04, w, Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17); l.rotation.z = Math.cos(a) * 0.2; l.rotation.x = -Math.sin(a) * 0.2; g.add(l); } const sp = S(0.3, std('#ffffff', { map: artCanvas('globo', 4, [c]), roughness: 0.5 }), 0, 1.08, 0); sp.rotation.z = 0.4; return add(g, sp, TOR(0.33, 0.012, br, 0, 1.08, 0, Math.PI * 2, { rz: 0.4 }), C(0.2, 0.2, 0.03, w, 0, 0.75, 0)); },
  telescopio: c => { const g = G(), w = woodMat('#5a3820'), br = metalMat(c); for (let i = 0; i < 3; i++) { const a = i * 2.094; const l = BB(0.03, 1.1, 0.03, w, Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22); l.rotation.z = Math.cos(a) * 0.2; l.rotation.x = -Math.sin(a) * 0.2; g.add(l); } const t = C(0.05, 0.08, 1.0, br, 0, 0, 0); t.position.set(0.1, 1.25, 0); t.rotation.z = -1.1; return add(g, t); },
  statua: c => { const g = G(), m = marbleMat(c); add(g, BB(0.5, 0.1, 0.5, m, 0, 0, 0), BB(0.4, 0.9, 0.4, m, 0, 0.1, 0), BB(0.5, 0.06, 0.5, m, 0, 1.0, 0)); g.add(LA([[0, 0], [0.2, 0], [0.22, 0.12], [0.16, 0.3], [0.08, 0.36], [0, 0.36]], m, 0, 1.06, 0)); return add(g, S(0.1, m, 0, 1.5, 0)); },
  console_scifi: c => { const g = G(), d = plain(c, 0.5); add(g, BB(1.4, 0.8, 0.6, d, 0, 0, 0), BB(1.4, 0.04, 0.62, plain('#1e2630', 0.4), 0, 0.8, 0, { surface: 1 })); const s = mesh(new THREE.PlaneGeometry(1.2, 0.55), new THREE.MeshBasicMaterial({ map: artCanvas('schermo', 3) }), 0, 1.18, -0.22, { cast: false }); s.rotation.x = -0.18; add(g, BB(1.3, 0.62, 0.04, d, 0, 0.88, -0.25), s); for (let i = 0; i < 6; i++) g.add(S(0.025, glowMat(['#22d3ee', '#f43f5e', '#a3e635'][i % 3]), -0.5 + i * 0.2, 0.83, 0.2, { cast: false })); g.userData.lightSpec = { color: '#22d3ee', i: 2, y: 1.1, z: 0.2 }; return g; },
  pannello_controllo: c => { const g = G(); add(g, BB(1.2, 0.8, 0.08, metalMat(c), 0, 0.9, 0)); for (let i = 0; i < 8; i++) g.add(S(0.03, glowMat(['#ef4444', '#22c55e', '#facc15', '#3b82f6'][i % 4]), -0.42 + (i % 4) * 0.28, 1.45 - Math.floor(i / 4) * 0.2, 0.05, { cast: false })); for (let i = 0; i < 3; i++) g.add(BB(0.03, 0.18, 0.03, plain('#222'), -0.3 + i * 0.3, 1.0, 0.06)); return g; },
  portale: c => { const g = G(), s = stoneMat('#6b655d'); const ring = TOR(1.1, 0.14, s, 0, 1.4, 0.15); const disc = mesh(new THREE.CircleGeometry(1.0, 48), new THREE.MeshBasicMaterial({ map: artCanvas('portale', 2, [c]), transparent: true, opacity: 0.92 }), 0, 1.4, 0.14, { cast: false }); disc.userData.spin = true; g.userData.lightSpec = { color: c, i: 10, y: 1.4, z: 0.8 }; return add(g, BB(2.8, 0.14, 1.0, s, 0, 0, 0.2), ring, disc); },
  scala_a_pioli: c => { const g = G(), w = woodMat(c); add(g, BB(0.05, 2.4, 0.05, w, -0.22, 0, 0), BB(0.05, 2.4, 0.05, w, 0.22, 0, 0)); for (let i = 0; i < 7; i++) g.add(BB(0.44, 0.03, 0.03, w, 0, 0.25 + i * 0.3, 0)); return g; }
};
const FURN_TYPES = Object.keys(FURN);
const WALL_TYPES = new Set(['libreria', 'scaffale', 'armadio', 'camino', 'lavagna', 'pannello_controllo', 'portale', 'scala_a_pioli', 'cassettiera']);
const NO_COLLIDE = new Set(['tappeto', 'campo', 'molo']);

// ============================================================ OGGETTI
function lidBox(g, w, h, d, bodyMat, lidMat, lidH) {
  add(g, BB(w, h, d, bodyMat, 0, 0, 0), B(w * 0.92, 0.005, d * 0.9, plain('#120c08', 1), 0, h - 0.004, 0, { cast: false }));
  const lid = new THREE.Group(); lid.position.set(0, h, -d / 2); lid.add(BB(w + 0.01, lidH, d + 0.01, lidMat, 0, 0, d / 2)); g.add(lid); g.userData.lid = lid; return lid;
}
const OBJ = {
  libro: (c, a) => add(G(), BB(0.17, 0.035, 0.24, std(c, { roughness: 0.8 }), 0, 0, 0), BB(0.16, 0.027, 0.225, std('#efe6cf'), 0.006, 0.004, 0, { cast: false }), BB(0.004, 0.036, 0.24, std(a, { roughness: 0.5, metalness: 0.4 }), -0.084, 0, 0, { cast: false })),
  pila_libri: (c, a) => { const g = G(); const cols = [c, a, new THREE.Color(c).offsetHSL(0.1, 0, 0.1).getStyle(), '#2f6a45']; let y = 0; cols.forEach((col, i) => { const b = OBJ.libro(col, '#c9a227'); b.position.y = y; b.rotation.y = (i % 2 ? 0.25 : -0.15) * (i + 1) * 0.6; b.scale.set(1 + i * 0.05, 1.4, 1 - i * 0.04); g.add(b); y += 0.05; }); return g; },
  pergamena: (c, a) => add(G(), C(0.03, 0.03, 0.28, std('#e8d6a8', { roughness: 0.9 }), 0, 0.03 - 0.14, 0, 16, { rz: Math.PI / 2 }), TOR(0.032, 0.006, std(a || '#9a1b1b'), 0, 0.03, 0, Math.PI * 2, { ry: Math.PI / 2 })),
  lettera_sigillata: (c, a) => add(G(), BB(0.22, 0.01, 0.14, std('#f1e6cc', { roughness: 0.9 }), 0, 0, 0), C(0.025, 0.025, 0.006, std(a || '#9a1b1b', { roughness: 0.4 }), 0, 0.01, 0)),
  chiave: (c, a) => { const m = std(c || '#d4a017', { metalness: 0.8, roughness: 0.3 }); return add(G(), TOR(0.03, 0.008, m, -0.1, 0.01, 0, Math.PI * 2, { rx: Math.PI / 2 }), BB(0.16, 0.012, 0.012, m, 0, 0.004, 0), BB(0.012, 0.012, 0.03, m, 0.06, 0.004, 0.015), BB(0.012, 0.012, 0.022, m, 0.075, 0.004, 0.011)); },
  lucchetto: (c, a) => { const m = std(c, { metalness: 0.7, roughness: 0.35 }); return add(G(), BB(0.1, 0.09, 0.04, m, 0, 0, 0), TOR(0.035, 0.009, std('#c0c4c8', { metalness: 0.9, roughness: 0.25 }), 0, 0.09, 0, Math.PI), C(0.008, 0.008, 0.002, std('#111'), 0, 0.03, 0.021, 10, { rx: Math.PI / 2 })); },
  scrigno: (c, a) => { const g = G(), w = woodFresh(c), m = std(a, { metalness: 0.75, roughness: 0.35 }); const lid = lidBox(g, 0.36, 0.2, 0.24, w, w, 0.08); add(g, BB(0.37, 0.02, 0.245, m, 0, 0.06, 0), BB(0.06, 0.07, 0.01, m, 0, 0.12, 0.122)); lid.add(BB(0.04, 0.085, 0.245, m, -0.12, 0, 0.12), BB(0.04, 0.085, 0.245, m, 0.12, 0, 0.12)); return g; },
  scatola: (c, a) => { const g = G(), b = std(c, { roughness: 0.75 }), l = std(a, { roughness: 0.7 }); lidBox(g, 0.32, 0.18, 0.24, b, l, 0.04); return g; },
  vaso: (c, a) => add(G(), LA([[0, 0], [0.07, 0], [0.1, 0.05], [0.11, 0.12], [0.07, 0.22], [0.05, 0.26], [0.07, 0.3], [0.065, 0.3], [0.045, 0.26]], std(c, { roughness: 0.25, side: THREE.DoubleSide })), C(0.112, 0.112, 0.02, std(a, { roughness: 0.3, metalness: 0.5 }), 0, 0.11, 0, 24)),
  anfora: (c, a) => { const m = std(c, { roughness: 0.7, side: THREE.DoubleSide }); return add(G(), LA([[0, 0], [0.05, 0], [0.12, 0.12], [0.13, 0.22], [0.06, 0.34], [0.05, 0.4], [0.07, 0.42], [0.06, 0.42]], m), TOR(0.05, 0.01, m, 0.09, 0.32, 0, Math.PI * 2, { ry: Math.PI / 2 }), TOR(0.05, 0.01, m, -0.09, 0.32, 0, Math.PI * 2, { ry: Math.PI / 2 })); },
  bottiglia: (c, a) => add(G(), LA([[0, 0], [0.06, 0], [0.065, 0.02], [0.065, 0.18], [0.025, 0.24], [0.02, 0.3], [0, 0.3]], std(c, { transparent: true, opacity: 0.55, roughness: 0.08 })), LA([[0, 0.01], [0.055, 0.01], [0.055, 0.12], [0, 0.12]], std(c, { roughness: 0.3, emissive: c, emissiveIntensity: 0.15 })), C(0.02, 0.02, 0.04, std(a || '#8b5a2b'), 0, 0.29, 0, 10)),
  ampolla: (c, a) => add(G(), S(0.09, glassMat(), 0, 0.09, 0, { cast: false }), C(0.025, 0.025, 0.12, glassMat(), 0, 0.16, 0, 12, { cast: false }), S(0.075, std(c, { emissive: c, emissiveIntensity: 0.7, roughness: 0.2 }), 0, 0.08, 0), C(0.028, 0.028, 0.02, std(a || '#0f766e'), 0, 0.27, 0, 10)),
  clessidra: (c, a) => { const w = woodFresh(a || '#5a3820'); const g = add(G(), C(0.08, 0.08, 0.02, w, 0, 0, 0), C(0.08, 0.08, 0.02, w, 0, 0.24, 0), mesh(new THREE.ConeGeometry(0.06, 0.11, 18), glassMat(), 0, 0.075, 0, { rx: Math.PI, cast: false }), mesh(new THREE.ConeGeometry(0.06, 0.11, 18), glassMat(), 0, 0.185, 0, { cast: false }), mesh(new THREE.ConeGeometry(0.045, 0.05, 16), std(c || '#e0b86a'), 0, 0.045, 0)); for (let i = 0; i < 3; i++) { const t = i * 2.094; g.add(C(0.007, 0.007, 0.22, w, Math.cos(t) * 0.068, 0.02, Math.sin(t) * 0.068, 8)); } return g; },
  candela: (c, a) => add(G(), C(0.06, 0.07, 0.02, std(a || '#c9a227', { metalness: 0.7, roughness: 0.3 }), 0, 0, 0), C(0.025, 0.025, 0.14, std(c || '#f4ecd8'), 0, 0.02, 0), flame(0, 0.19, 0, 1.2)),
  lanterna: (c, a) => { const m = std(c || '#3a3a3a', { metalness: 0.6, roughness: 0.4 }); const g = add(G(), BB(0.14, 0.02, 0.14, m, 0, 0, 0), BB(0.11, 0.16, 0.11, std(a || '#ffcf7a', { emissive: a || '#ffcf7a', emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }), 0, 0.02, 0, { cast: false }), mesh(new THREE.ConeGeometry(0.1, 0.07, 4), m, 0, 0.215, 0, { ry: Math.PI / 4 }), TOR(0.04, 0.006, m, 0, 0.27, 0)); [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]].forEach(([x, z]) => g.add(BB(0.012, 0.16, 0.012, m, x, 0.02, z))); return g; },
  busto: (c, a) => { const m = std(c || '#e4ddd0', { roughness: 0.3 }); return add(G(), BB(0.14, 0.05, 0.14, std(a || '#5a3820'), 0, 0, 0), LA([[0, 0], [0.1, 0], [0.11, 0.06], [0.08, 0.15], [0.03, 0.18], [0, 0.18]], m, 0, 0.05, 0), S(0.055, m, 0, 0.27, 0)); },
  cornice: (c, a) => { const g = G(); const f = BB(0.2, 0.26, 0.02, std(c || '#c9a227', { metalness: 0.6, roughness: 0.35 }), 0, 0, 0); f.rotation.x = -0.15; const p = mesh(new THREE.PlaneGeometry(0.16, 0.22), std('#ffffff', { map: artCanvas('quadro', 7, [a || '#3f7a3a', '#7fb4ea', '#f59e0b']) }), 0, 0.13, 0.012, { cast: false }); p.rotation.x = -0.15; return add(g, f, p, BB(0.02, 0.18, 0.02, std(c || '#c9a227'), 0, 0, -0.06)); },
  bussola: (c, a) => add(G(), C(0.07, 0.07, 0.03, std(a || '#c9a227', { metalness: 0.75, roughness: 0.3 }), 0, 0, 0), C(0.06, 0.06, 0.002, std('#f4efe2'), 0, 0.03, 0), BB(0.1, 0.004, 0.012, std(c || '#c0392b'), 0, 0.032, 0)),
  mappa_arrotolata: (c, a) => add(G(), mesh(new THREE.PlaneGeometry(0.26, 0.2), std('#ffffff', { map: artCanvas('mappa', 3), side: THREE.DoubleSide }), 0, 0.004, 0.02, { rx: -Math.PI / 2, cast: false }), C(0.025, 0.025, 0.26, std('#e8d6a8'), 0, 0.025 - 0.13, -0.1, 14, { rz: Math.PI / 2 })),
  orologio: (c, a) => { const g = add(G(), BB(0.16, 0.2, 0.08, woodFresh(c || '#6b4329'), 0, 0, 0), C(0.06, 0.06, 0.005, std('#f4efe2'), 0, 0.1 - 0.0025, 0.04, 24, { rx: Math.PI / 2 })); g.add(BB(0.006, 0.045, 0.004, std('#111'), 0, 0.12, 0.045), BB(0.035, 0.006, 0.004, std('#111'), 0.015, 0.1, 0.045)); return g; },
  provetta: (c, a) => { const w = woodFresh(c || '#8b5a2b'); const g = add(G(), BB(0.26, 0.02, 0.08, w, 0, 0, 0), BB(0.26, 0.02, 0.08, w, 0, 0.08, 0), BB(0.02, 0.1, 0.08, w, -0.12, 0, 0), BB(0.02, 0.1, 0.08, w, 0.12, 0, 0)); ['#ef4444', '#3b82f6', '#22c55e', a || '#f59e0b'].forEach((col, i) => add(g, C(0.013, 0.013, 0.16, glassMat(), -0.075 + i * 0.05, 0.02, 0, 10, { cast: false }), C(0.011, 0.011, 0.07, std(col, { emissive: col, emissiveIntensity: 0.3 }), -0.075 + i * 0.05, 0.021, 0, 10, { cast: false }))); return g; },
  microscopio: (c, a) => { const m = std(c || '#e5e7eb', { roughness: 0.4, metalness: 0.3 }), d = std(a || '#1f2937', { roughness: 0.4, metalness: 0.4 }); const tube = C(0.022, 0.022, 0.14, m, 0, 0, 0, 16); tube.position.set(0, 0.26, 0.02); tube.rotation.x = 0.3; return add(G(), BB(0.14, 0.03, 0.18, d, 0, 0, 0), BB(0.035, 0.24, 0.045, m, 0, 0.03, -0.06), BB(0.1, 0.012, 0.1, d, 0, 0.12, 0.02), tube, C(0.012, 0.012, 0.04, d, 0, 0.13, 0.03, 10)); },
  cubo_rompicapo: () => { const g = G(); const cols = ['#ef4444', '#f97316', '#ffffff', '#facc15', '#22c55e', '#3b82f6']; const mats = cols.map(x => std(x, { roughness: 0.4 })); const blk = std('#111', { roughness: 0.6 }); for (let x = -1; x <= 1; x++) for (let y = 0; y < 3; y++) for (let z = -1; z <= 1; z++) { const ms = [x === 1 ? mats[0] : blk, x === -1 ? mats[1] : blk, y === 2 ? mats[2] : blk, y === 0 ? mats[3] : blk, z === 1 ? mats[4] : blk, z === -1 ? mats[5] : blk]; g.add(mesh(new THREE.BoxGeometry(0.031, 0.031, 0.031), ms, x * 0.033, 0.0165 + y * 0.033, z * 0.033)); } return g; },
  sfera_cristallo: (c, a) => add(G(), C(0.05, 0.07, 0.05, std(a || '#5a3820', { metalness: 0.5, roughness: 0.4 }), 0, 0, 0), S(0.075, glassMat('#e0f2fe'), 0, 0.12, 0, { cast: false }), S(0.045, std(c || '#a855f7', { emissive: c || '#a855f7', emissiveIntensity: 0.9 }), 0, 0.12, 0, { cast: false })),
  cuscino: (c) => { const m = S(0.17, std(c, { roughness: 1 }), 0, 0.05, 0); m.scale.set(1, 0.3, 1); return add(G(), m); },
  cappello: (c, a) => add(G(), C(0.16, 0.16, 0.01, std(c || '#222', { roughness: 0.9 }), 0, 0, 0), C(0.09, 0.1, 0.16, std(c || '#222', { roughness: 0.9 }), 0, 0.01, 0), C(0.101, 0.101, 0.03, std(a || '#9a1b1b'), 0, 0.02, 0))
};
const OBJ_TYPES = Object.keys(OBJ);
const CONTAINER_TYPES = new Set(['scrigno', 'scatola']);

// ================================================================ LUCI
const PRESETS = {
  giorno: { bg: '#aebfd6', hemi: ['#e8f0ff', '#7a6650', 1.1], dir: ['#fff3dc', 2.2], point: ['#ffe9c4', 0], exp: 1.0 },
  tramonto: { bg: '#c98b5e', hemi: ['#ffd2a8', '#4a3424', 0.85], dir: ['#ff9e5e', 1.8], point: ['#ffb070', 5], exp: 1.0 },
  notte_lanterne: { bg: '#141e36', hemi: ['#8494c4', '#2c261c', 1.15], dir: ['#aec2ee', 1.1], point: ['#ffb35c', 12], exp: 1.5 },
  candele: { bg: '#14100c', hemi: ['#6a5640', '#1a120a', 0.6], dir: ['#ffcf99', 0.35], point: ['#ff9a3c', 12], exp: 1.3 },
  neon: { bg: '#120a2c', hemi: ['#7a5abf', '#1a1a40', 0.75], dir: ['#9ad8ff', 0.6], point: ['#ff3cc8', 11], exp: 1.2 },
  laboratorio: { bg: '#dfe8ec', hemi: ['#f4fbff', '#8a9298', 1.2], dir: ['#ffffff', 1.5], point: ['#eaf6ff', 7], exp: 1.0 },
  sotterraneo: { bg: '#0c1310', hemi: ['#6a8a78', '#141a16', 0.7], dir: ['#a0c0a8', 0.4], point: ['#ff8a3a', 13], exp: 1.3 },
  nuvoloso: { bg: '#c6ccd2', hemi: ['#e6eaee', '#6a6a60', 1.25], dir: ['#ffffff', 0.6], point: ['#ffffff', 0], exp: 1.0 },
  spazio: { bg: '#02030a', hemi: ['#8090c0', '#202020', 0.5], dir: ['#ffffff', 2.4], point: ['#9ad8ff', 6], exp: 1.05 },
  subacqueo: { bg: '#0b5d73', hemi: ['#7fd4e6', '#0a2a35', 0.95], dir: ['#a6e8ff', 1.0], point: ['#7fe0ff', 6], exp: 1.1 }
};
const MATERIALI = ['legno_chiaro', 'legno_scuro', 'pietra', 'mattoni', 'marmo', 'piastrelle', 'metallo', 'cemento', 'intonaco', 'moquette', 'erba', 'sabbia', 'terra', 'neve', 'roccia', 'sottobosco', 'sanpietrini', 'acciottolato', 'lastricato', 'asfalto', 'prato_fiorito', 'ghiaia'];

// ====================================================== COSTRUZIONE STANZA
function defaultSpec(seed = 1) {
  return { larghezza: 8, profondita: 8, altezza: 4, pavimento: { materiale: 'legno_scuro', colore: '#6b4329' }, pareti: { materiale: 'intonaco', colore: '#b9a281' }, soffitto: { materiale: 'legno_scuro', colore: '#3e2a1c' }, illuminazione: 'giorno', nebbia: 0.1, arredi: [{ tipo: 'tavolo', x: 0, z: 0, colore: '#6b4329' }, { tipo: 'libreria', x: -2, z: -3.8, colore: '#5a3820' }, { tipo: 'cassettiera', x: 3.6, z: 1, colore: '#5a3820' }], decorazioni: [{ tipo: 'finestra', parete: 'O', posizione: 0.5 }] };
}

function makeDecor(d, preset, palette, seed) {
  const g = G(); const k = d.tipo;
  if (k === 'finestra') {
    const fr = woodMat('#e9e2d4'); const glass = mesh(new THREE.PlaneGeometry(1.1, 1.3), new THREE.MeshBasicMaterial({ map: artCanvas('cielo', seed, null, preset) }), 0, 1.75, 0.01, { cast: false });
    add(g, glass, BB(1.24, 0.07, 0.08, fr, 0, 1.06, 0.02), BB(1.24, 0.07, 0.08, fr, 0, 2.37, 0.02), BB(0.07, 1.38, 0.08, fr, -0.585, 1.06, 0.02), BB(0.07, 1.38, 0.08, fr, 0.585, 1.06, 0.02), BB(0.04, 1.3, 0.04, fr, 0, 1.1, 0.03), BB(1.1, 0.04, 0.04, fr, 0, 1.73, 0.03), BB(1.36, 0.05, 0.16, fr, 0, 1.02, 0.06));
  } else if (k === 'porta') {
    const fr = woodMat('#4a2e1a'), dp = woodMat('#6b4329');
    add(g, BB(1.0, 2.1, 0.05, dp, 0, 0, 0.02), BB(0.08, 2.2, 0.1, fr, -0.54, 0, 0.03), BB(0.08, 2.2, 0.1, fr, 0.54, 0, 0.03), BB(1.16, 0.1, 0.1, fr, 0, 2.15, 0.03), S(0.035, metalMat('#c9a227'), 0.38, 1.0, 0.07), BB(0.8, 0.8, 0.01, woodMat('#5a3820'), 0, 1.15, 0.05), BB(0.8, 0.7, 0.01, woodMat('#5a3820'), 0, 0.2, 0.05));
  } else if (k === 'quadro' || k === 'arazzo' || k === 'mappa_parete') {
    const isA = k === 'arazzo', isM = k === 'mappa_parete'; const w = isA ? 1.1 : isM ? 1.2 : 0.95, h = isA ? 1.7 : isM ? 0.8 : 0.72, y = isA ? 2.35 : 1.75;
    const art = mesh(new THREE.PlaneGeometry(w, h), std('#ffffff', { map: artCanvas(isA ? 'arazzo' : isM ? 'mappa' : 'quadro', seed, palette), roughness: isA ? 1 : 0.6 }), 0, y - (isA ? h / 2 : 0), 0.03, { cast: false });
    g.add(art);
    if (isA) add(g, C(0.02, 0.02, w + 0.16, metalMat('#8a6a2a'), 0, y - (w + 0.16) / 2, 0.04, 10, { rz: Math.PI / 2 }));
    else { const f = woodMat(isM ? '#7a5a30' : '#a07a2a'); add(g, BB(w + 0.1, 0.05, 0.05, f, 0, y + h / 2, 0.03), BB(w + 0.1, 0.05, 0.05, f, 0, y - h / 2 - 0.05, 0.03), BB(0.05, h, 0.05, f, -w / 2 - 0.025, y - h / 2, 0.03), BB(0.05, h, 0.05, f, w / 2 + 0.025, y - h / 2, 0.03)); }
  } else if (k === 'orologio_parete') {
    add(g, C(0.24, 0.24, 0.04, metalMat('#3a3a3a'), 0, 2.4 - 0.02, 0.02, 32, { rx: Math.PI / 2 }), C(0.21, 0.21, 0.01, plain('#f4efe2'), 0, 2.4 - 0.005, 0.045, 32, { rx: Math.PI / 2 }), BB(0.015, 0.15, 0.01, plain('#111'), 0, 2.4, 0.055), BB(0.11, 0.015, 0.01, plain('#111'), 0.05, 2.4, 0.055));
  }
  return g;
}

function boxXZ(o) { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); }

/** Costruisce una stanza da specifica. Ritorna il contesto con superfici, collisori, pareti. */
function buildRoom(spec0, opts) {
  const spec = Object.assign(defaultSpec(), spec0 || {});
  const tipo = ['esterno', 'grotta'].includes(spec.tipo) ? spec.tipo : 'interno';
  const LIM = { interno: [5, 16, 2.8, 7], esterno: [8, 30, 3, 12], grotta: [6, 18, 3, 9] }[tipo];
  const W = clamp(+spec.larghezza || 8, LIM[0], LIM[1]), D = clamp(+spec.profondita || 8, LIM[0], LIM[1]), H = tipo === 'esterno' ? 10 : clamp(+spec.altezza || 4, LIM[2], LIM[3]);
  const SKY2P = { giorno: 'giorno', alba: 'giorno', tramonto: 'tramonto', notte: 'notte_lanterne', nuvoloso: 'nuvoloso', nebbia: 'nuvoloso', spazio: 'spazio', subacqueo: 'subacqueo' };
  const preset = PRESETS[spec.illuminazione] ? spec.illuminazione : (spec.tipo === 'esterno' && SKY2P[spec.cielo]) || 'giorno'; const P = PRESETS[preset];
  const palette = (opts && opts.palette) || ['#7a2e2e', '#2c5f8a', '#d4a017'];
  const seed = hashStr(JSON.stringify(spec).slice(0, 200));
  const root = G();
  const ctx = { W, D, H, tipo, colH: tipo === 'esterno' ? 4.5 : H, root, preset, P, surfaces: [], colliders: [], walls: [], wallMap: {}, slots: [], updaters: [], furniture: [], flames: [], spinners: [], flickerLights: [], boardText: (opts && opts.boardText) || '' };
  const pav = spec.pavimento || {}, par = spec.pareti || {}, sof = spec.soffitto || {};
  if (tipo === 'esterno') buildOutdoor(ctx, spec); else if (tipo === 'grotta') buildCave(ctx, spec);
  if (tipo === 'interno') {

  const floor = mesh(new THREE.PlaneGeometry(W, D), surfaceMat(pav.materiale || 'legno_scuro', pav.colore || '#6b4329', W / 2, D / 2, 1), 0, 0, 0, { rx: -Math.PI / 2, cast: false, surface: 1 });
  floor.userData.floor = true; root.add(floor); ctx.floor = floor; ctx.surfaces.push(floor);
  const ceil = mesh(new THREE.PlaneGeometry(W, D), surfaceMat(sof.materiale || 'intonaco', sof.colore || '#cccccc', W / 2.5, D / 2.5, 2), 0, H, 0, { rx: Math.PI / 2, cast: false });
  root.add(ceil); ctx.ceiling = ceil;

  const defs = [{ k: 'N', len: W, x: 0, z: -D / 2, ry: 0, n: [0, 0, 1] }, { k: 'S', len: W, x: 0, z: D / 2, ry: Math.PI, n: [0, 0, -1] }, { k: 'E', len: D, x: W / 2, z: 0, ry: -Math.PI / 2, n: [-1, 0, 0] }, { k: 'O', len: D, x: -W / 2, z: 0, ry: Math.PI / 2, n: [1, 0, 0] }];
  ctx.wallMap = {};
  defs.forEach((d, i) => {
    const holder = G(); holder.position.set(d.x, 0, d.z); holder.rotation.y = d.ry;
    const plane = mesh(new THREE.PlaneGeometry(d.len, H), surfaceMat(par.materiale || 'intonaco', par.colore || '#b9a281', d.len / 2.5, H / 2.5, 3 + i), 0, H / 2, 0, { cast: false });
    const decor = G(); decor.add(BB(d.len, 0.12, 0.03, woodMat('#3e2a1c'), 0, 0, 0.015));
    holder.add(plane, decor); root.add(holder);
    const w = { k: d.k, len: d.len, holder, plane, decor, normal: new V3(...d.n), center: new V3(d.x, H / 2, d.z) };
    ctx.walls.push(w); ctx.wallMap[d.k] = w;
  });
  (spec.decorazioni || []).forEach((d, i) => {
    const w = ctx.wallMap[d.parete]; if (!w) return;
    const p = clamp(d.posizione == null ? 0.5 : +d.posizione, 0.08, 0.92);
    const dec = makeDecor(d, preset, palette, seed + i); dec.position.x = lerp(-w.len / 2, w.len / 2, p); w.decor.add(dec);
  });
  }

  // arredi
  (spec.arredi || []).slice(0, 40).forEach((a, i) => {
    const fn = FURN[a.tipo]; if (!fn) return;
    const g = fn(a.colore || '#6b4329', ctx, a); g.userData.tipo = a.tipo; g.userData.idx = i;
    g.scale.setScalar(clamp(+a.scala || 1, 0.5, 2)); g.userData.spec = a;
    g.rotation.y = +a.rotazioneY || 0; g.position.set(clamp(+a.x || 0, -W / 2, W / 2), 0, clamp(+a.z || 0, -D / 2, D / 2));
    if (a._moved && a._pos) { g.position.set(a._pos.x, 0, a._pos.z); g.rotation.y = a._rot || 0; g.userData.fixed = true; }
    if (a.tipo === 'edificio' || a.tipo === 'monumento') g.userData.anchor = true;
    root.add(g); ctx.furniture.push(g);
  });
  // aggancio alle pareti dei mobili "a muro"
  ctx.furniture.forEach(g => {
    if (!WALL_TYPES.has(g.userData.tipo) || g.userData.fixed || ctx.tipo !== 'interno') return;
    const rot = g.rotation.y; g.rotation.y = 0; const b0 = boxXZ(g); const depth = b0.max.z - b0.min.z; const back = g.position.z - b0.min.z; g.rotation.y = rot;
    const p = g.position; const dist = [{ k: 'N', d: p.z + D / 2 }, { k: 'S', d: D / 2 - p.z }, { k: 'E', d: W / 2 - p.x }, { k: 'O', d: p.x + W / 2 }].sort((a, b) => a.d - b.d)[0];
    if (dist.d > 1.2) return;
    const off = back + 0.02;
    if (dist.k === 'N') { g.rotation.y = 0; p.z = -D / 2 + off; }
    if (dist.k === 'S') { g.rotation.y = Math.PI; p.z = D / 2 - off; }
    if (dist.k === 'E') { g.rotation.y = -Math.PI / 2; p.x = W / 2 - off; }
    if (dist.k === 'O') { g.rotation.y = Math.PI / 2; p.x = -W / 2 + off; }
    g.userData.wall = dist.k; void depth;
  });
  // risoluzione sovrapposizioni + contenimento
  const solid = ctx.furniture.filter(g => !NO_COLLIDE.has(g.userData.tipo));
  for (let it = 0; it < 10; it++) {
    let moved = false;
    for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
      const a = boxXZ(solid[i]), b = boxXZ(solid[j]);
      const ox = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) + 0.08, oz = Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) + 0.08;
      if (ox > 0.08 && oz > 0.08) {
        const fx = o => o.userData.fixed || o.userData.anchor; if (fx(solid[i]) && fx(solid[j])) continue;
        let mv = solid[j].userData.wall && !solid[i].userData.wall ? solid[i] : solid[j]; if (fx(mv)) mv = mv === solid[j] ? solid[i] : solid[j]; const other = mv === solid[j] ? solid[i] : solid[j];
        const s = mv.position.clone().sub(other.position);
        if (ox < oz && !(mv.userData.wall === 'E' || mv.userData.wall === 'O')) mv.position.x += Math.sign(s.x || 1) * ox;
        else if (!(mv.userData.wall === 'N' || mv.userData.wall === 'S')) mv.position.z += Math.sign(s.z || 1) * oz;
        else mv.position.x += Math.sign(s.x || 1) * ox;
        moved = true;
      }
    }
    ctx.furniture.forEach(g => { if (g.userData.anchor) return; const b = boxXZ(g); if (b.min.x < -W / 2) g.position.x += -W / 2 - b.min.x; if (b.max.x > W / 2) g.position.x -= b.max.x - W / 2; if (b.min.z < -D / 2) g.position.z += -D / 2 - b.min.z; if (b.max.z > D / 2) g.position.z -= b.max.z - D / 2; });
    if (!moved) break;
  }
  if (ctx.toShore) ctx.furniture.forEach(g => ctx.toShore(g));
  ctx.furniture.forEach(g => { const sp = g.userData.spec || {}; g.userData.base = { x: g.position.x, z: g.position.z, rot: g.rotation.y }; if (sp._runPos) { g.position.set(sp._runPos.x, 0, sp._runPos.z); g.rotation.y = sp._runRot || 0; } });
  root.updateMatrixWorld(true);
  let budget = ENGINE.light ? 1 : 4;
  ctx.furniture.forEach((g, fi) => {
    g.traverse(m => { m.userData.furnIdx = fi; if (m.isMesh && m.userData.surface) ctx.surfaces.push(m); if (m.userData && m.userData.flame) ctx.flames.push(m); if (m.userData && m.userData.spin) ctx.spinners.push(m); });
    const ls = g.userData.lightSpec;
    if (ls && budget > 0) { budget--; const l = new THREE.PointLight(ls.color, ls.i, 7, 2); l.position.set(0, ls.y || 1, ls.z || 0); g.add(l); if (ls.flicker) ctx.flickerLights.push({ l, base: ls.i, ph: Math.random() * 10 }); }
  });

  recomputeColliders(ctx);
  computeSlots(ctx);
  if (spec.particelle && spec.particelle !== 'nessuna' && !ENGINE.still) { const pt = makeParticles(spec.particelle, ctx); if (pt) { root.add(pt.points); ctx.updaters.push(pt.update); } }
  // luci globali
  root.add(new THREE.HemisphereLight(P.hemi[0], P.hemi[1], P.hemi[2]));
  const darkP = ['notte_lanterne', 'candele', 'neon', 'sotterraneo'].includes(preset) || (tipo === 'esterno' && spec.cielo === 'notte');
  root.add(new THREE.AmbientLight(darkP ? '#b8c6ff' : '#ffffff', (tipo === 'esterno' ? 0.22 : 0.12) + (darkP ? 0.3 : 0)));
  const dir = new THREE.DirectionalLight(P.dir[0], P.dir[1]); if (ctx.sunDir) dir.position.copy(ctx.sunDir).multiplyScalar(Math.max(W, D) * 1.2); else dir.position.set(W * 0.35, H * 2.4, D * 0.3);
  dir.castShadow = !ENGINE.light; const sc = dir.shadow.camera; const ext = Math.max(W, D) / 2 + 2;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 0.5; sc.far = Math.max(W, D) * 4 + 20;
  dir.shadow.mapSize.set(ext > 10 && !ENGINE.light ? 2048 : 1024, ext > 10 && !ENGINE.light ? 2048 : 1024); dir.shadow.bias = -0.0005; dir.shadow.normalBias = 0.02;
  root.add(dir, dir.target);
  if (P.point[1] > 0 && tipo !== 'esterno') { const n = W * D > 70 ? 2 : 1; for (let i = 0; i < n && budget >= 0; i++) { const l = new THREE.PointLight(P.point[0], P.point[1], Math.max(W, D) * 1.6, 2); l.position.set(n === 1 ? 0 : (i ? W / 4 : -W / 4), H - 0.4, 0); root.add(l); } }
  const fog = clamp(+spec.nebbia || 0, 0, 1);
  const bg = ctx.skyBg || P.bg; const big = tipo === 'esterno';
  ctx.bg = bg; const farView = big && spec.sfondo && spec.sfondo.length; ctx.fog = fog > 0.04 && !ENGINE.light ? (farView ? new THREE.Fog(bg, 40 + (1 - fog) * 80, 320 + (1 - fog) * 420) : new THREE.Fog(bg, big ? 6 + (1 - fog) * 22 : 3 + (1 - fog) * 12, big ? 25 + (1 - fog) * 60 : 10 + (1 - fog) * 30)) : null; ctx.exposure = P.exp;
  return ctx;
}

function recomputeColliders(ctx) {
  ctx.colliders = (ctx.staticColliders || []).slice();
  ctx.furniture.forEach(g => { if (NO_COLLIDE.has(g.userData.tipo)) return; const b = boxXZ(g); if (b.max.y > 0.3) ctx.colliders.push(b); });
}
const FIXED_FURN = new Set(['camino', 'portale', 'colonna', 'persona', 'animale', 'edificio', 'monumento', 'automobile', 'gondola', 'semaforo', 'cabina_telefonica', 'albero_viale', 'marciapiede']);
const FURN_NAMES = {
  Italiano: { tavolo: 'Tavolo', scrivania: 'Scrivania', tavolino: 'Tavolino', sedia: 'Sedia', sgabello: 'Sgabello', divano: 'Divano', letto: 'Letto', libreria: 'Libreria', scaffale: 'Scaffale', armadio: 'Armadio', cassettiera: 'Cassettiera', baule: 'Baule', cassa: 'Cassa', barile: 'Barile', banco_laboratorio: 'Bancone da laboratorio', lavagna: 'Lavagna', piedistallo: 'Piedistallo', colonna: 'Colonna', camino: 'Camino', tappeto: 'Tappeto', pianta_vaso: 'Pianta', lampada_terra: 'Lampada', candelabro: 'Candelabro', globo_su_supporto: 'Mappamondo', telescopio: 'Telescopio', statua: 'Statua', console_scifi: 'Console', pannello_controllo: 'Pannello di controllo', portale: 'Portale', scala_a_pioli: 'Scala' },
  Inglese: { tavolo: 'Table', scrivania: 'Desk', tavolino: 'Coffee table', sedia: 'Chair', sgabello: 'Stool', divano: 'Sofa', letto: 'Bed', libreria: 'Bookcase', scaffale: 'Shelf', armadio: 'Wardrobe', cassettiera: 'Chest of drawers', baule: 'Trunk', cassa: 'Crate', barile: 'Barrel', banco_laboratorio: 'Lab bench', lavagna: 'Blackboard', piedistallo: 'Pedestal', colonna: 'Column', camino: 'Fireplace', tappeto: 'Rug', pianta_vaso: 'Plant', lampada_terra: 'Floor lamp', candelabro: 'Candelabra', globo_su_supporto: 'Globe', telescopio: 'Telescope', statua: 'Statue', console_scifi: 'Console', pannello_controllo: 'Control panel', portale: 'Portal', scala_a_pioli: 'Ladder' }
};

/** Posa un punto sulla superficie sottostante (pavimento o piani d'appoggio). */
function dropPoint(ctx, x, z, yFrom, ignore) {
  const ray = new THREE.Raycaster(new V3(clamp(x, -ctx.W / 2 + 0.12, ctx.W / 2 - 0.12), yFrom == null ? ctx.H - 0.05 : yFrom, clamp(z, -ctx.D / 2 + 0.12, ctx.D / 2 - 0.12)), new V3(0, -1, 0));
  const hits = ray.intersectObjects(ctx.surfaces, false).filter(h => !ignore || !ignore(h.object));
  const p = ray.ray.origin.clone(); p.y = hits.length ? hits[0].point.y : 0; return p;
}

function makeObject(o) {
  const m = o.modello3D || {}; let tipo = m.tipo;
  if (o.ruolo === 'contenitore_apribile' && !CONTAINER_TYPES.has(tipo)) tipo = 'scrigno';
  const fn = OBJ[tipo] || OBJ.scatola;
  const g = fn(m.coloreBase || '#8b5a2b', m.coloreAccento || '#d4a017', m);
  g.traverse(x => { if (x.isMesh) { x.castShadow = x.castShadow !== false; x.receiveShadow = true; } });
  return g;
}

function disposeTree(root) {
  root.traverse(o => {
    if (o.isMesh) { o.geometry && o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (!m) return; if (m.map) m.map.dispose(); m.dispose(); }); }
    if (o.isLight && o.shadow && o.shadow.map) o.shadow.map.dispose();
  });
}

// ======================================================================
// AMBIENTI: esterni, grotte, cieli, confini, particelle, catalogo per
// natura ed epoche storiche, elementi composti da Claude (custom)
// ======================================================================
const OUT_SURFACE = new Set();
function addFurn(defs) { for (const k in defs) { FURN[k] = defs[k]; if (!FURN_TYPES.includes(k)) FURN_TYPES.push(k); } }
const leafMat = c => cached('lf' + c, () => std(c, { roughness: 0.9, flatShading: true }));
const barkMat = c => cached('bk2' + c, () => std(c, { roughness: 1 }));
const rockMat = c => cached('rk' + c, () => std('#ffffff', { map: canvasTex(texCanvas('roccia', c, 8), 0.6, 0.6), roughness: 0.95, flatShading: true }));
const ICO = (r, mat, x, y, z, d = 0) => mesh(new THREE.IcosahedronGeometry(r, d), mat, x, y, z);

addFurn({
  albero: c => { const g = G(); add(g, C(0.14, 0.2, 2.2, barkMat('#5a3d26'), 0, 0, 0, 8)); const r = rng(hashStr(c) + 1); for (let i = 0; i < 4; i++) g.add(ICO(0.9 + r() * 0.4, leafMat(new THREE.Color(c).offsetHSL(0, 0, (r() - 0.5) * 0.1).getStyle()), (r() - 0.5) * 0.9, 2.4 + r() * 0.9, (r() - 0.5) * 0.9, 1)); return g; },
  pino: c => { const g = G(); add(g, C(0.12, 0.16, 1.0, barkMat('#4a3220'), 0, 0, 0, 8)); for (let i = 0; i < 4; i++) g.add(mesh(new THREE.ConeGeometry(1.3 - i * 0.25, 1.4, 9), leafMat(c), 0, 1.4 + i * 0.75, 0)); return g; },
  palma: c => { const g = G(); for (let i = 0; i < 7; i++) { const s = C(0.13 - i * 0.008, 0.15 - i * 0.008, 0.6, barkMat('#8a6a42'), Math.sin(i * 0.35) * 0.15 * i, i * 0.58, 0, 8); s.rotation.z = -0.06 * i; g.add(s); } for (let i = 0; i < 7; i++) { const l = mesh(new THREE.BoxGeometry(1.9, 0.04, 0.35), leafMat(c), 0, 0, 0); const p = new THREE.Group(); p.position.set(0.9, 4.1, 0); p.rotation.y = i * 0.9; l.position.x = 0.9; l.rotation.z = -0.45; p.add(l); g.add(p); } return g; },
  albero_morto: c => { const g = G(), m = barkMat(c); add(g, C(0.12, 0.2, 2.6, m, 0, 0, 0, 7)); for (let i = 0; i < 5; i++) { const b = C(0.03, 0.06, 1.1, m, 0, 0, 0, 6); b.position.set(0, 1.4 + i * 0.25, 0); b.rotation.set((i % 2 ? 1 : -1) * 0.9, i * 1.3, 0.5); b.position.x = Math.cos(i * 1.3) * 0.35; b.position.z = Math.sin(i * 1.3) * 0.35; g.add(b); } return g; },
  cespuglio: c => { const g = G(); const r = rng(hashStr(c) + 2); for (let i = 0; i < 4; i++) g.add(ICO(0.35 + r() * 0.2, leafMat(c), (r() - 0.5) * 0.7, 0.35, (r() - 0.5) * 0.7, 1)); return g; },
  fiori: c => { const g = G(); const r = rng(hashStr(c) + 3); for (let i = 0; i < 14; i++) { const x = (r() - 0.5) * 1.2, z = (r() - 0.5) * 1.2; add(g, C(0.008, 0.008, 0.3, plain('#3f7a3a'), x, 0, z, 5, { cast: false }), S(0.05, plain(i % 3 ? c : '#fde047'), x, 0.32, z, { cast: false })); } return g; },
  roccia: c => { const g = G(); const m = ICO(0.6, rockMat(c), 0, 0.35, 0, 0); m.scale.set(1.3, 0.65, 1); m.userData.surface = true; return add(g, m); },
  masso: c => { const g = G(); const m = ICO(1, rockMat(c), 0, 0.8, 0, 1); m.scale.set(1.2, 0.85, 1); return add(g, m, ICO(0.45, rockMat(c), 0.9, 0.3, 0.4, 0)); },
  fungo_gigante: c => add(G(), C(0.12, 0.16, 0.9, plain('#f1ead8'), 0, 0, 0, 12), mesh(new THREE.SphereGeometry(0.55, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), plain(c, 0.6), 0, 0.85, 0), S(0.06, plain('#ffffff'), 0.25, 1.25, 0.1, { cast: false }), S(0.05, plain('#ffffff'), -0.2, 1.2, -0.25, { cast: false })),
  tronco_caduto: c => { const m = barkMat(c); const t = C(0.25, 0.28, 2.4, m, 0, 0.27 - 1.2, 0, 12, { rz: Math.PI / 2 }); t.userData.surface = true; return add(G(), t, C(0.24, 0.24, 0.01, plain('#c9a27a'), 1.205, 0.27 - 0.005, 0, 12, { rz: Math.PI / 2 })); },
  ceppo: c => add(G(), C(0.32, 0.38, 0.5, barkMat(c), 0, 0, 0, 12), C(0.3, 0.3, 0.01, plain('#c9a27a'), 0, 0.5, 0, 14, { surface: 1 })),
  laghetto: c => { const w = mesh(new THREE.CircleGeometry(1.4, 28), std(c, { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.85 }), 0, 0.02, 0, { rx: -Math.PI / 2, cast: false }); const g = add(G(), w); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; g.add(ICO(0.22, rockMat('#7a7a72'), Math.cos(a) * 1.45, 0.08, Math.sin(a) * 1.45, 0)); } return g; },
  falo: c => { const g = G(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; g.add(ICO(0.14, rockMat('#6a6a66'), Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.5, 0)); } for (let i = 0; i < 4; i++) { const l = C(0.05, 0.05, 0.7, barkMat('#4a3220'), 0, 0.15 - 0.35, 0, 7, { rz: Math.PI / 2 }); l.rotation.y = i * 0.8; g.add(l); } for (let i = 0; i < 4; i++) { const f = mesh(new THREE.ConeGeometry(0.12 + (i % 2) * 0.05, 0.55 - i * 0.06, 8), glowMat(i % 2 ? '#ffb347' : '#ff6a1a', 1.4), (i - 1.5) * 0.08, 0.4, 0, { cast: false }); f.userData.flame = true; g.add(f); } g.userData.lightSpec = { color: '#ff8a3a', i: 9, y: 0.6, flicker: true }; return g; },
  tenda: c => { const g = G(); const t = mesh(new THREE.ConeGeometry(1.6, 2.4, 4, 1, true), std(c, { roughness: 1, side: THREE.DoubleSide }), 0, 1.2, 0); t.rotation.y = Math.PI / 4; return add(g, t, C(0.03, 0.03, 2.6, barkMat('#5a3d26'), 0, 0, 0, 6)); },
  capanna: c => { const g = G(), w = woodMat(c); add(g, BB(2.4, 1.8, 2.0, w, 0, 0, 0), BB(0.7, 1.4, 0.04, plain('#2a1a10'), 0, 0, 1.01)); const r = mesh(new THREE.ConeGeometry(2.0, 1.3, 4), std('#8a7a4a', { roughness: 1, flatShading: true }), 0, 2.45, 0); r.rotation.y = Math.PI / 4; r.scale.set(1, 1, 0.85); return add(g, r); },
  staccionata: c => { const g = G(), w = woodMat(c); for (let i = 0; i < 5; i++) g.add(BB(0.08, 1.0, 0.08, w, -1.2 + i * 0.6, 0, 0)); return add(g, BB(2.5, 0.08, 0.04, w, 0, 0.75, 0.05), BB(2.5, 0.08, 0.04, w, 0, 0.35, 0.05)); },
  pozzo: c => { const g = G(), s = stoneMat(c); add(g, C(0.75, 0.75, 0.8, s, 0, 0, 0, 16), C(0.62, 0.62, 0.02, std('#0a1a2a', { roughness: 0.1 }), 0, 0.6, 0, 16, { cast: false }), BB(0.08, 1.4, 0.08, woodMat('#4a3220'), -0.7, 0.8, 0), BB(0.08, 1.4, 0.08, woodMat('#4a3220'), 0.7, 0.8, 0)); const roof = mesh(new THREE.ConeGeometry(1.1, 0.6, 4), std('#6b3a22', { flatShading: true }), 0, 2.45, 0); roof.rotation.y = Math.PI / 4; const rim = TOR(0.72, 0.08, s, 0, 0.8, 0, Math.PI * 2, { rx: Math.PI / 2 }); rim.userData.surface = true; return add(g, roof, rim); },
  carro: c => { const g = G(), w = woodMat(c); add(g, BB(1.8, 0.1, 1.0, w, 0, 0.55, 0, { surface: 1 }), BB(1.8, 0.35, 0.05, w, 0, 0.65, 0.48), BB(1.8, 0.35, 0.05, w, 0, 0.65, -0.48), BB(0.05, 0.35, 1.0, w, -0.88, 0.65, 0)); [[-0.55, 0.56], [0.55, 0.56], [-0.55, -0.56], [0.55, -0.56]].forEach(([x, z]) => g.add(TOR(0.32, 0.05, woodMat('#3e2a1c'), x, 0.36, z))); return add(g, BB(1.4, 0.06, 0.06, w, 1.5, 0.5, 0)); },
  arco_rovina: c => { const g = G(), m = marbleMat(c); add(g, BB(0.6, 2.6, 0.7, m, -1.3, 0, 0), BB(0.6, 1.9, 0.7, m, 1.3, 0, 0), BB(3.2, 0.5, 0.75, m, -0.3, 2.6, 0)); return add(g, BB(0.5, 0.4, 0.6, m, 1.6, 0, 0.8, { surface: 1 })); },
  obelisco: c => add(G(), BB(0.9, 0.3, 0.9, stoneMat(c), 0, 0, 0), mesh(new THREE.CylinderGeometry(0.22, 0.38, 3.6, 4), stoneMat(c), 0, 0.3 + 1.8, 0, { ry: Math.PI / 4 }), mesh(new THREE.ConeGeometry(0.31, 0.45, 4), plain('#d4a017', 0.3), 0, 4.12, 0, { ry: Math.PI / 4 })),
  piramide: c => { const m = mesh(new THREE.ConeGeometry(3.2, 3.6, 4), std('#ffffff', { map: canvasTex(texCanvas('sabbia', c, 4), 2, 2), roughness: 1, flatShading: true }), 0, 1.8, 0); m.rotation.y = Math.PI / 4; return add(G(), m); },
  sarcofago: c => add(G(), BB(0.8, 0.7, 2.0, stoneMat(c), 0, 0, 0), BB(0.86, 0.12, 2.06, stoneMat(c), 0, 0.7, 0, { surface: 1 }), BB(0.3, 0.02, 0.6, plain('#d4a017', 0.3), 0, 0.82, -0.4, { cast: false })),
  altare: c => add(G(), BB(1.4, 0.95, 0.8, stoneMat(c), 0, 0, 0), BB(1.55, 0.08, 0.9, marbleMat('#e4ddd0'), 0, 0.95, 0, { surface: 1 })),
  trono: c => { const g = G(), m = std(c, { roughness: 0.4, metalness: 0.3 }); return add(g, BB(0.8, 0.5, 0.7, m, 0, 0, 0), BB(0.7, 0.08, 0.6, fabricMat('#7a1a2a'), 0, 0.5, 0.02, { surface: 1 }), BB(0.8, 1.3, 0.12, m, 0, 0.5, -0.3), BB(0.1, 0.35, 0.6, m, -0.38, 0.5, 0.03), BB(0.1, 0.35, 0.6, m, 0.38, 0.5, 0.03), S(0.07, plain('#d4a017', 0.3), -0.3, 1.85, -0.3), S(0.07, plain('#d4a017', 0.3), 0.3, 1.85, -0.3)); },
  torcia: c => { const g = add(G(), C(0.03, 0.04, 1.5, woodMat('#4a3220'), 0, 0, 0, 8), C(0.07, 0.05, 0.14, metalMat('#3a3a3a'), 0, 1.5, 0, 10), flame(0, 1.72, 0, 3)); g.userData.lightSpec = { color: '#ff9a3c', i: 4, y: 1.75, flicker: true }; return g; },
  cartello: (c, ctx) => { const g = add(G(), BB(0.08, 1.6, 0.08, woodMat('#4a3220'), 0, 0, 0), BB(1.3, 0.8, 0.05, woodMat(c), 0, 0.95, 0.05)); if (ctx && ctx.boardText) g.add(mesh(new THREE.PlaneGeometry(1.18, 0.68), std('#ffffff', { map: noteTexture(ctx.boardText), roughness: 0.9 }), 0, 1.35, 0.081, { cast: false })); return g; },
  lampione: c => { const g = add(G(), C(0.06, 0.09, 3.0, metalMat(c), 0, 0, 0, 10), BB(0.3, 0.4, 0.3, std('#fff3c4', { emissive: '#ffcf7a', emissiveIntensity: 1 }), 0, 3.0, 0, { cast: false }), mesh(new THREE.ConeGeometry(0.28, 0.2, 4), metalMat(c), 0, 3.5, 0, { ry: Math.PI / 4 })); g.userData.lightSpec = { color: '#ffd9a0', i: 7, y: 3.1 }; return g; },
  panchina: c => { const g = G(), w = woodMat(c); add(g, BB(1.6, 0.06, 0.45, w, 0, 0.42, 0, { surface: 1 }), BB(1.6, 0.35, 0.05, w, 0, 0.55, -0.2)); [-0.7, 0.7].forEach(x => g.add(BB(0.06, 0.42, 0.4, metalMat('#2a2a2a'), x, 0, 0))); return g; },
  cristalli: c => { const g = G(); const r = rng(hashStr(c) + 4); for (let i = 0; i < 6; i++) { const m = mesh(new THREE.ConeGeometry(0.12 + r() * 0.1, 0.6 + r() * 0.9, 6), std(c, { emissive: c, emissiveIntensity: 0.5, roughness: 0.15, transparent: true, opacity: 0.85 }), (r() - 0.5) * 0.6, 0.4, (r() - 0.5) * 0.6); m.rotation.set((r() - 0.5) * 0.6, 0, (r() - 0.5) * 0.6); g.add(m); } g.userData.lightSpec = { color: c, i: 3, y: 0.8 }; return g; },
  stalagmite: c => { const g = G(); const r = rng(hashStr(c) + 5); for (let i = 0; i < 3; i++) g.add(mesh(new THREE.ConeGeometry(0.2 + r() * 0.15, 0.8 + r() * 1.2, 7), rockMat(c), (r() - 0.5) * 0.6, 0.6, (r() - 0.5) * 0.6)); return g; },
  razzo: c => add(G(), C(0.45, 0.5, 3.2, std(c, { metalness: 0.6, roughness: 0.3 }), 0, 0.6, 0, 18), mesh(new THREE.ConeGeometry(0.45, 1.1, 18), plain('#ef4444', 0.4), 0, 4.35, 0), ...[0, 1, 2].map(i => { const f = BB(0.08, 1.0, 0.7, plain('#ef4444', 0.4), Math.cos(i * 2.09) * 0.5, 0, Math.sin(i * 2.09) * 0.5); f.rotation.y = -i * 2.09; return f; }), C(0.16, 0.16, 0.02, glowMat('#7dd3fc'), 0, 2.6, 0.49, 14, { rx: Math.PI / 2, cast: false })),
  antenna: c => add(G(), C(0.04, 0.06, 2.6, metalMat(c), 0, 0, 0, 8), mesh(new THREE.SphereGeometry(0.7, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), std('#e5e7eb', { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.4 }), 0, 2.4, 0, { rx: -0.6 }), S(0.05, glowMat('#ef4444'), 0, 2.65, 0, { cast: false })),
  vela_relitto: c => { const g = G(), w = woodMat(c); add(g, BB(3.4, 0.9, 1.4, w, 0, 0, 0, { surface: 1 }), BB(0.12, 3.6, 0.12, w, 0.3, 0.9, 0)); const s = mesh(new THREE.PlaneGeometry(1.6, 2.2), std('#e8dcc0', { side: THREE.DoubleSide, roughness: 1 }), 0.3, 3.0, 0.08, { cast: false }); s.rotation.y = Math.PI / 2; s.rotation.z = 0.15; g.rotation.z = 0.08; return add(g, s); },
  custom: (c, ctx, a) => buildParts(a && a.parti, 24, 8)
});
['ceppo', 'roccia', 'altare', 'sarcofago', 'pozzo', 'carro', 'panchina', 'trono', 'tronco_caduto', 'arco_rovina', 'vela_relitto'].forEach(k => OUT_SURFACE.add(k));
const OUTDOOR_FIXED = ['piramide'];
Object.assign(FURN_NAMES.Italiano, { albero: 'Albero', pino: 'Pino', palma: 'Palma', albero_morto: 'Albero secco', cespuglio: 'Cespuglio', fiori: 'Fiori', roccia: 'Roccia piatta', masso: 'Masso', fungo_gigante: 'Fungo gigante', tronco_caduto: 'Tronco caduto', ceppo: 'Ceppo', laghetto: 'Laghetto', falo: 'Falò', tenda: 'Tenda', capanna: 'Capanna', staccionata: 'Staccionata', pozzo: 'Pozzo', carro: 'Carro', arco_rovina: 'Rovine con arco', obelisco: 'Obelisco', piramide: 'Piramide', sarcofago: 'Sarcofago', altare: 'Altare', trono: 'Trono', torcia: 'Torcia', cartello: 'Cartello', lampione: 'Lampione', panchina: 'Panchina', cristalli: 'Cristalli', stalagmite: 'Stalagmiti', razzo: 'Razzo', antenna: 'Antenna parabolica', vela_relitto: 'Relitto con vela', custom: 'Elemento su misura' });
Object.assign(FURN_NAMES.Inglese, { albero: 'Tree', pino: 'Pine tree', palma: 'Palm tree', albero_morto: 'Dead tree', cespuglio: 'Bush', fiori: 'Flowers', roccia: 'Flat rock', masso: 'Boulder', fungo_gigante: 'Giant mushroom', tronco_caduto: 'Fallen log', ceppo: 'Tree stump', laghetto: 'Pond', falo: 'Campfire', tenda: 'Tent', capanna: 'Hut', staccionata: 'Fence', pozzo: 'Well', carro: 'Cart', arco_rovina: 'Ruined arch', obelisco: 'Obelisk', piramide: 'Pyramid', sarcofago: 'Sarcophagus', altare: 'Altar', trono: 'Throne', torcia: 'Torch', cartello: 'Sign', lampione: 'Street lamp', panchina: 'Bench', cristalli: 'Crystals', stalagmite: 'Stalagmites', razzo: 'Rocket', antenna: 'Satellite dish', vela_relitto: 'Shipwreck', custom: 'Custom element' });
OUTDOOR_FIXED.forEach(k => FIXED_FURN.add(k));
OBJ.custom = (c, a, m) => buildParts(m && m.parti, 14, 0.7);

// --------------------------------------------- ELEMENTI COMPOSTI (custom)
const PART_FORMS = ['box', 'cilindro', 'cono', 'sfera', 'toro', 'piramide', 'capsula'];
const PART_MATS = ['opaco', 'lucido', 'metallo', 'vetro', 'luce', 'legno', 'pietra', 'tessuto'];
function partMat(p) {
  const c = /^#[0-9a-f]{6}$/i.test(p.colore || '') ? p.colore : '#8a8a8a';
  switch (p.materiale) {
    case 'metallo': return std(c, { metalness: 0.8, roughness: 0.3 });
    case 'lucido': return std(c, { roughness: 0.22 });
    case 'vetro': return glassMat(c);
    case 'luce': return glowMat(c, 1.15);
    case 'legno': return woodFresh(c);
    case 'pietra': return std('#ffffff', { map: canvasTex(texCanvas('pietra', c, 4), 0.5, 0.5), roughness: 0.9 });
    case 'tessuto': return std('#ffffff', { map: canvasTex(texCanvas('moquette', c, 2)), roughness: 1 });
    default: return std(c, { roughness: 0.8 });
  }
}
function buildParts(parts, maxParts, lim) {
  const g = G(); const n = v => (Number.isFinite(+v) ? +v : 0);
  (Array.isArray(parts) ? parts : []).slice(0, maxParts).forEach(p => {
    if (Array.isArray(p)) p = { forma: p[0], dim: p[1], pos: p[2], rot: p[3], colore: p[4], materiale: p[5], appoggio: p[6] === true };
    if (!p || typeof p !== 'object') return; const d = (Array.isArray(p.dim) ? p.dim : []).map(v => clamp(Math.abs(n(v)) || 0.1, 0.005, lim));
    let geo;
    switch (p.forma) {
      case 'box': geo = new THREE.BoxGeometry(d[0] || 0.2, d[1] || 0.2, d[2] || 0.2); break;
      case 'cilindro': geo = new THREE.CylinderGeometry(d[0] || 0.1, d[1] == null ? (d[0] || 0.1) : d[1], d[2] || 0.3, 18); break;
      case 'cono': geo = new THREE.ConeGeometry(d[0] || 0.1, d[1] || 0.3, 18); break;
      case 'sfera': geo = new THREE.SphereGeometry(d[0] || 0.1, 18, 12); break;
      case 'toro': geo = new THREE.TorusGeometry(d[0] || 0.1, Math.min(d[1] || 0.03, (d[0] || 0.1) * 0.9), 10, 24); break;
      case 'piramide': geo = new THREE.ConeGeometry(d[0] || 0.2, d[1] || 0.3, 4); break;
      case 'capsula': geo = new THREE.CapsuleGeometry(d[0] || 0.05, d[1] || 0.1, 6, 12); break;
      default: return;
    }
    const pos = Array.isArray(p.pos) ? p.pos : [0, 0, 0], rot = Array.isArray(p.rot) ? p.rot : [0, 0, 0];
    const m = mesh(geo, partMat(p), clamp(n(pos[0]), -lim, lim), clamp(n(pos[1]), -lim, lim * 2), clamp(n(pos[2]), -lim, lim), { surface: !!p.appoggio, cast: p.materiale !== 'luce' && p.materiale !== 'vetro' });
    m.rotation.set(n(rot[0]) * Math.PI / 180, n(rot[1]) * Math.PI / 180, n(rot[2]) * Math.PI / 180);
    if (p.forma === 'sfera' && Array.isArray(p.scala)) m.scale.set(clamp(n(p.scala[0]) || 1, 0.1, 5), clamp(n(p.scala[1]) || 1, 0.1, 5), clamp(n(p.scala[2]) || 1, 0.1, 5));
    if (p.materiale === 'luce' && !g.userData.lightSpec && lim > 1) g.userData.lightSpec = { color: p.colore || '#ffd9a0', i: 4, y: n(pos[1]), z: n(pos[2]) };
    g.add(m);
  });
  if (!g.children.length) g.add(BB(0.3, 0.3, 0.3, plain('#8a8a8a'), 0, 0, 0));
  g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g);
  if (Number.isFinite(b.min.y) && Math.abs(b.min.y) > 0.001) { g.children.forEach(ch => { ch.position.y -= b.min.y; }); if (g.userData.lightSpec) g.userData.lightSpec.y -= b.min.y; }
  return g;
}

// ------------------------------------------------------------- CIELO
const SKIES = { giorno: ['#4f8fd6', '#cfe6f5', '#fff6d6'], alba: ['#6f9fd6', '#ffc9a3', '#fff0c0'], tramonto: ['#2d3480', '#ff9a5a', '#ffb070'], notte: ['#0b1538', '#2e4578', '#eef2ff'], nuvoloso: ['#7f8b98', '#d3d8dd', '#ffffff'], nebbia: ['#aab3b8', '#dde2e4', '#ffffff'], tempesta: ['#2a3140', '#5a6270', '#c8d0dc'], aurora: ['#06142a', '#1f6f5a', '#e8fff4'], deserto: ['#5a8fd0', '#f3d9a4', '#fff2cc'], crepuscolo: ['#3a2a6a', '#e07a8a', '#ffd0a0'], spazio: ['#000004', '#070a1c', '#ffffff'], subacqueo: ['#022536', '#0d7f94', '#bff4ff'] };
function makeSky(ctx, kind, spec) {
  const S0 = SKIES[kind] || SKIES.giorno; const top = new THREE.Color((spec && spec.coloreAlto) || S0[0]), bot = new THREE.Color((spec && spec.coloreBasso) || S0[1]);
  const g = G();
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { top: { value: top }, bot: { value: bot } }, vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying vec3 vP; void main(){ float h = smoothstep(-0.05, 0.55, vP.y); gl_FragColor = vec4(mix(bot, top, h), 1.0); }' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), mat); dome.renderOrder = -10; g.add(dome);
  const sunDir = { giorno: [0.4, 0.8, 0.3], alba: [0.9, 0.25, 0.2], tramonto: [-0.9, 0.22, -0.3], notte: [0.3, 0.7, -0.6], nuvoloso: [0.2, 0.9, 0.2], nebbia: [0.2, 0.9, 0.2], spazio: [0.6, 0.5, -0.6], subacqueo: [0, 1, 0] }[kind] || [0.4, 0.8, 0.3];
  ctx.sunDir = new V3(...sunDir).normalize();
  if (!['nuvoloso', 'nebbia', 'subacqueo'].includes(kind)) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(kind === 'notte' ? 3 : 5, 32), new THREE.MeshBasicMaterial({ color: S0[2], fog: false }));
    disc.position.copy(ctx.sunDir).multiplyScalar(88); disc.lookAt(0, 0, 0); g.add(disc);
  }
  if (kind === 'notte' || kind === 'spazio' || kind === 'aurora') {
    const n = kind === 'spazio' ? 1400 : 700, pos = new Float32Array(n * 3), r = rng(77);
    for (let i = 0; i < n; i++) { const u = r() * 2 - 1, t = r() * 6.283, s = Math.sqrt(1 - u * u); const y = Math.abs(u) * (kind === 'spazio' ? (r() < 0.5 ? -1 : 1) : 1); pos.set([Math.cos(t) * s * 90, y * 90, Math.sin(t) * s * 90], i * 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false, fog: false })));
  }
  if (kind === 'spazio') { const pl = new THREE.Mesh(new THREE.SphereGeometry(16, 40, 24), new THREE.MeshStandardMaterial({ color: (spec && spec.colorePianeta) || '#c2603a', roughness: 1, fog: false })); pl.position.set(-40, 26, -60); g.add(pl); }
  if (kind === 'nuvoloso' || kind === 'giorno') { const r = rng(9); for (let i = 0; i < (kind === 'nuvoloso' ? 18 : 8); i++) { const a = r() * 6.28, d = 60 + r() * 20; const cl = G(); for (let k = 0; k < 4; k++) cl.add(new THREE.Mesh(new THREE.SphereGeometry(3 + r() * 3, 10, 8), new THREE.MeshBasicMaterial({ color: kind === 'nuvoloso' ? '#e6e9ec' : '#ffffff', fog: false, transparent: true, opacity: 0.9 }))); cl.children.forEach((m, k) => m.position.set(k * 4 - 6, r() * 1.5, r() * 2)); cl.position.set(Math.cos(a) * d, 28 + r() * 14, Math.sin(a) * d); cl.lookAt(0, cl.position.y, 0); g.add(cl); } }
  ctx.skyBg = '#' + bot.getHexString();
  return g;
}

// ---------------------------------------------------------- ESTERNO
function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
function buildOutdoor(ctx, spec) {
  const { W, D, root } = ctx; const t = spec.terreno || {};
  const matK = MATERIALI.includes(t.materiale) ? t.materiale : 'erba'; const col = /^#[0-9a-f]{6}$/i.test(t.colore || '') ? t.colore : '#4a7a3a';
  const ril = clamp(t.rilievo == null ? 0.5 : +t.rilievo, 0, 1); const EX = spec.sfondo && spec.sfondo.length ? 260 : 45; setupWater(ctx, spec);
  const Q = spec.sotto === 'duomo_milano' ? 49 : clamp(+spec.quota || 0, 0, 150);
  let low = root;
  if (Q > 0) { // scena in alto (tetto, terrazza, torre): pavimento sospeso, mondo sotto a -Q
    const ter = mesh(new THREE.BoxGeometry(W + 0.6, 0.6, D + 0.6), surfaceMat(matK, col, W / 3, D / 3, 1), 0, -0.3, 0, { surface: 1 }); ter.userData.floor = true; root.add(ter); ctx.floor = ter; ctx.surfaces.push(ter);
    const bal = std('#ffffff', { map: canvasTex(texCanvas('marmo', '#ece6da', 3)), roughness: 0.4 });
    [[0, -D / 2, W, 0.25], [0, D / 2, W, 0.25], [-W / 2, 0, 0.25, D], [W / 2, 0, 0.25, D]].forEach(([x, z, w, d]) => { root.add(mesh(new THREE.BoxGeometry(w + 0.25, 0.12, d + 0.25), bal, x, 0.95, z)); const n = Math.round(Math.max(w, d) / 0.4); for (let k = 0; k <= n; k++) { const t2 = k / n - 0.5; root.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 6), bal, x + (w > d ? t2 * w : 0), 0.45, z + (d > w ? t2 * d : 0))); } });
    low = G(); low.position.y = -Q; root.add(low);
  }
  const geo = new THREE.PlaneGeometry(W + EX * 2, D + EX * 2, EX > 100 ? 140 : 90, EX > 100 ? 140 : 90); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i); const dx = Math.max(0, Math.abs(x) - W / 2 - 1), dz = Math.max(0, Math.abs(z) - D / 2 - 1); const d = Math.hypot(dx, dz);
    const y = d > 0 ? smooth01(d / 14) * ril * 9 + (Math.sin(x * 0.31) * Math.sin(z * 0.27) + Math.sin(x * 0.11 + 1.3) * 0.7) * ril * Math.min(1, d / 5) * 1.6 : 0;
    pos.setY(i, ctx.waterY ? ctx.waterY(x, z, y) : y);
  }
  geo.computeVertexNormals();
  const ground = mesh(geo, surfaceMat(Q > 0 ? 'lastricato' : matK, Q > 0 ? '#9a948a' : col, (W + EX * 2) / 3, (D + EX * 2) / 3, 1), 0, 0, 0, { cast: false, surface: Q > 0 ? 0 : 1 });
  if (Q > 0) low.add(ground); else { ground.userData.floor = true; root.add(ground); ctx.floor = ground; ctx.surfaces.push(ground); }
  if (matK === 'sabbia' && spec.cielo === 'subacqueo') { /* fondale */ }
  const sky = makeSky(ctx, SKIES[spec.cielo] ? spec.cielo : 'giorno', spec.cielo3D || spec); sky.scale.setScalar(8); root.add(sky); ctx.spec = spec; if (spec.sfondo) { const r0 = ctx.root, f0 = ctx.floor; ctx.root = low; ctx.floor = ground; buildSfondo(ctx, spec.sfondo); ctx.root = r0; ctx.floor = f0; } ctx.ceiling = new THREE.Object3D(); root.add(ctx.ceiling);
  if (ctx.water && Q === 0) buildWater(ctx, spec);
  if (Q > 0) {
    if (spec.sotto === 'duomo_milano') { const dm = buildDuomoMilano(); dm.position.set(0, -Q, -20); root.add(dm); }
    const st = (spec.confine && spec.confine.stile) || 'borgo_italiano', r = rng(7), off = spec.sotto ? 75 : 18; const ring = perimeterPoints(W, D, off, 10, r).concat(perimeterPoints(W, D, off + 14, 12, r));
    ring.forEach(([x, z, k], i) => { const b = buildEdificio({ edificio: { stile: st, piani: 3 + Math.round(k * 4), larghezza: 9, profondita: 8 }, x: i % 4, z: 0 }); b.position.set(x, 0, z); b.rotation.y = Math.atan2(-x, -z); low.add(b); });
  }
  const cf = spec.confine || {}; if (Q > 0 && cf.tipo !== 'guglie' && cf.tipo !== 'nessuno') { const r0 = ctx.root; ctx.root = low; buildBoundary(ctx, cf.tipo, null); ctx.root = r0; return; }
  buildBoundary(ctx, cf.tipo || (matK === 'sabbia' ? 'dune' : matK === 'neve' ? 'pini' : 'alberi'), /^#[0-9a-f]{6}$/i.test(cf.colore || '') ? cf.colore : null);
}
function perimeterPoints(W, D, off, step, r) {
  const pts = []; const hw = W / 2 + off, hd = D / 2 + off; const per = 2 * (2 * hw + 2 * hd); const n = Math.max(8, Math.floor(per / step));
  for (let i = 0; i < n; i++) { let s = i / n * per, x, z; if (s < 2 * hw) { x = -hw + s; z = -hd; } else if ((s -= 2 * hw) < 2 * hd) { x = hw; z = -hd + s; } else if ((s -= 2 * hd) < 2 * hw) { x = hw - s; z = hd; } else { s -= 2 * hw; x = -hw; z = hd - s; } const o = (r() - 0.3) * 1.2; const nx = Math.abs(x) >= hw - 0.01 ? Math.sign(x) : 0, nz = Math.abs(z) >= hd - 0.01 ? Math.sign(z) : 0; pts.push([x + nx * o + (r() - 0.5) * 0.8, z + nz * o + (r() - 0.5) * 0.8, r()]); }
  return pts;
}
function instanced(geo, mat, items, fn) { const im = new THREE.InstancedMesh(geo, mat, items.length); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new V3(), p = new V3(), e = new THREE.Euler(); items.forEach((it, i) => { const t = fn(it, i); p.set(t.x, t.y, t.z); e.set(t.rx || 0, t.ry || 0, t.rz || 0); q.setFromEuler(e); s.set(t.sx, t.sy, t.sz); m4.compose(p, q, s); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; return im; }
function buildBoundary(ctx, tipo, colore) {
  const { W, D, root } = ctx; const r = rng(hashStr(tipo + W + D)); if (tipo === 'nessuno') return;
  const DV = { N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0], NE: [0.7, -0.7], NO: [-0.7, -0.7], SE: [0.7, 0.7], SO: [-0.7, 0.7] }; const vis = ((ctx.spec && ctx.spec.sfondo) || []).map(s => DV[s.direzione] || DV.N);
  const dry = p => (!ctx.wetZone || !ctx.wetZone(p[0], p[1])) && !vis.some(d => { const l = Math.hypot(p[0], p[1]) || 1; return (p[0] * d[0] + p[1] * d[1]) / l > 0.82; });
  const rows = [perimeterPoints(W, D, 1.6, 2.1, r), perimeterPoints(W, D, 4.2, 2.6, r), perimeterPoints(W, D, 7.5, 3.2, r)].map(rw => rw.filter(dry));
  const all = rows.flat();
  const leaf = colore || { alberi: '#3f7a3a', pini: '#2f5a3a', palme: '#4f9a3a', siepe: '#356b2e' }[tipo] || '#3f7a3a';
  if (tipo === 'alberi' || tipo === 'pini' || tipo === 'palme' || tipo === 'bosco_morto') {
    const trunkH = tipo === 'palme' ? 4 : tipo === 'pini' ? 1.4 : 2.4;
    root.add(instanced(new THREE.CylinderGeometry(0.15, 0.22, trunkH, 7), barkMat(tipo === 'palme' ? '#8a6a42' : '#4a3220'), all, ([x, z, k]) => { const s = 0.8 + k * 0.7; return { x, y: trunkH / 2 * s, z, sx: s, sy: s, sz: s, rz: tipo === 'palme' ? (k - 0.5) * 0.3 : 0 }; }));
    if (tipo === 'pini') root.add(instanced(new THREE.ConeGeometry(1.5, 3.6, 8), leafMat(leaf), all, ([x, z, k]) => { const s = 0.8 + k * 0.7; return { x, y: (1.4 + 1.8) * s, z, sx: s, sy: s, sz: s }; }));
    else if (tipo === 'palme') root.add(instanced(new THREE.ConeGeometry(2.0, 0.8, 7), leafMat(leaf), all, ([x, z, k]) => { const s = 0.8 + k * 0.7; return { x: x + (k - 0.5) * 0.6, y: 4.2 * s, z, sx: s, sy: s, sz: s }; }));
    else if (tipo === 'alberi') root.add(instanced(new THREE.IcosahedronGeometry(1.5, 1), leafMat(leaf), all, ([x, z, k]) => { const s = 0.8 + k * 0.7; return { x, y: 3.1 * s, z, sx: s * 1.1, sy: s * 0.95, sz: s * 1.1, ry: k * 6 }; }));
  } else if (tipo === 'rocce' || tipo === 'dune' || tipo === 'ghiaccio') {
    const c = colore || (tipo === 'dune' ? '#d9b97a' : tipo === 'ghiaccio' ? '#d6ecf7' : '#7a756c');
    const mat = tipo === 'dune' ? std('#ffffff', { map: canvasTex(texCanvas('sabbia', c, 5), 2, 2), roughness: 1 }) : tipo === 'ghiaccio' ? std(c, { roughness: 0.2, transparent: true, opacity: 0.92, flatShading: true }) : rockMat(c);
    root.add(instanced(tipo === 'dune' ? new THREE.SphereGeometry(2.4, 14, 8) : new THREE.IcosahedronGeometry(1.6, tipo === 'ghiaccio' ? 0 : 1), mat, all, ([x, z, k]) => { const s = 0.8 + k * 1.1; return tipo === 'dune' ? { x, y: -0.6, z, sx: s * 1.6, sy: s * 0.55, sz: s * 1.3 } : { x, y: s * 0.7, z, sx: s, sy: s * (tipo === 'ghiaccio' ? 1.8 : 1.1), sz: s, ry: k * 7, rx: k }; }));
  } else if (tipo === 'mura' || tipo === 'palizzata' || tipo === 'siepe' || tipo === 'recinzione') {
    const hw = W / 2 + 0.9, hd = D / 2 + 0.9; const c = colore || { mura: '#9a8e7e', palizzata: '#6b4a2a', siepe: '#356b2e', recinzione: '#555b62' }[tipo];
    const h = tipo === 'mura' ? 3.4 : tipo === 'siepe' ? 1.8 : tipo === 'recinzione' ? 2.2 : 2.6;
    const mat = tipo === 'mura' ? stoneMat(c) : tipo === 'siepe' ? leafMat(c) : tipo === 'recinzione' ? std(c, { metalness: 0.6, roughness: 0.4, wireframe: false }) : woodMat(c);
    if (tipo === 'palizzata') { const pts = perimeterPoints(W, D, 0.9, 0.32, rng(3)).filter(dry); root.add(instanced(new THREE.CylinderGeometry(0.15, 0.15, h, 7), mat, pts, ([x, z, k]) => ({ x, y: h / 2 + k * 0.2, z, sx: 1, sy: 1 + k * 0.15, sz: 1 }))); root.add(instanced(new THREE.ConeGeometry(0.15, 0.4, 7), mat, pts, ([x, z, k]) => ({ x, y: h + k * 0.32 + 0.2, z, sx: 1, sy: 1, sz: 1 }))); }
    else { const th = tipo === 'recinzione' ? 0.08 : 0.6; [[0, -hd, 2 * hw + th, th], [0, hd, 2 * hw + th, th], [-hw, 0, th, 2 * hd], [hw, 0, th, 2 * hd]].forEach(([x, z, w, d]) => root.add(B(w, h, d, mat, x, h / 2, z))); if (tipo === 'mura') { const pts = perimeterPoints(W, D, 0.9, 1.1, rng(5)).filter(dry); root.add(instanced(new THREE.BoxGeometry(0.55, 0.5, 0.75), mat, pts, ([x, z]) => ({ x, y: h + 0.25, z, sx: 1, sy: 1, sz: 1 }))); } }
    if (tipo !== 'siepe') root.add(instanced(new THREE.IcosahedronGeometry(1.5, 1), leafMat('#3f6a3a'), rows[2], ([x, z, k]) => { const s = 0.9 + k * 0.7; return { x, y: 2.6 * s, z, sx: s, sy: s, sz: s }; }));
  } else if (tipo === 'cristalli') {
    const c = colore || '#7dd3fc'; root.add(instanced(new THREE.ConeGeometry(0.6, 3.2, 6), std(c, { emissive: c, emissiveIntensity: 0.45, roughness: 0.15, transparent: true, opacity: 0.85 }), all, ([x, z, k]) => { const s = 0.6 + k * 1.2; return { x, y: 1.4 * s, z, sx: s, sy: s, sz: s, rx: (k - 0.5) * 0.5, rz: (k - 0.3) * 0.4 }; }));
  } else if (tipo === 'montagne') {
    const c = colore || '#6f6a64'; const far = [perimeterPoints(W, D, 16, 9, r).filter(dry), perimeterPoints(W, D, 28, 12, r).filter(dry)].flat();
    root.add(instanced(new THREE.ConeGeometry(9, 16, 7), rockMat(c), far, ([x, z, k]) => { const s = 0.7 + k * 0.9; return { x, y: 6 * s, z, sx: s * 1.2, sy: s, sz: s * 1.1, ry: k * 6 }; }));
    root.add(instanced(new THREE.ConeGeometry(3.4, 6, 7), std('#f4f7fa', { roughness: 0.6, flatShading: true }), far.filter(p => p[2] > 0.45), ([x, z, k]) => { const s = 0.7 + k * 0.9; return { x, y: 6 * s + 8 * s - 1.6 * s, z, sx: s * 1.2, sy: s, sz: s * 1.1, ry: k * 6 }; }));
    root.add(instanced(new THREE.IcosahedronGeometry(1.5, 1), leafMat('#2f5a3a'), rows[1], ([x, z, k]) => { const s = 0.7 + k * 0.6; return { x, y: 1.4 * s, z, sx: s, sy: s * 1.6, sz: s }; }));
  } else if (tipo === 'mare' || tipo === 'lago') {
    const c = colore || (tipo === 'mare' ? '#1f6f9a' : '#2f6f6a'); const wm = std(c, { roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.9 });
    const hw = W / 2 + 1.2, hd = D / 2 + 1.2, S = 160;
    [[0, -hd - S / 2, S * 2, S], [0, hd + S / 2, S * 2, S], [-hw - S / 2, 0, S, 2 * hd], [hw + S / 2, 0, S, 2 * hd]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, 1, 1), wm); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.35, z); root.add(m); });
    const sand = std('#ffffff', { map: canvasTex(texCanvas('sabbia', '#d9c08a', 5), 2, 2), roughness: 1 });
    root.add(instanced(new THREE.SphereGeometry(1, 12, 6), sand, perimeterPoints(W, D, 0.6, 1.4, r).filter(dry), ([x, z, k]) => ({ x, y: -0.15, z, sx: 1.6, sy: 0.55, sz: 1.6 })));
    if (ctx.updaters) ctx.updaters.push((dt, t) => { wm.opacity = 0.86 + Math.sin(t * 0.8) * 0.04; });
  } else if (tipo === 'grattacieli') {
    const c = colore || '#5b6573';
    const wt = cached('win' + c, () => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = c; x.fillRect(0, 0, 64, 128); for (let i = 0; i < 8; i++) for (let j = 0; j < 16; j++) { x.fillStyle = Math.random() < 0.35 ? '#ffe7a3' : '#26303c'; x.fillRect(i * 8 + 2, j * 8 + 2, 5, 5); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3); return t; });
    root.add(instanced(new THREE.BoxGeometry(4, 1, 4), std('#ffffff', { map: wt, emissive: '#ffffff', emissiveMap: wt, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.3 }), rows[1].concat(rows[2]), ([x, z, k]) => { const h = 8 + k * 26; return { x, y: h / 2, z, sx: 1, sy: h, sz: 1 }; }));
  } else if (tipo === 'giungla') {
    root.add(instanced(new THREE.CylinderGeometry(0.2, 0.3, 6, 7), barkMat('#5a4026'), all, ([x, z, k]) => { const s = 0.8 + k * 0.8; return { x, y: 3 * s, z, sx: s, sy: s, sz: s }; }));
    root.add(instanced(new THREE.IcosahedronGeometry(2.2, 1), leafMat(colore || '#2f7a2a'), all, ([x, z, k]) => { const s = 0.8 + k * 0.8; return { x, y: 6 * s, z, sx: s * 1.3, sy: s * 0.8, sz: s * 1.3, ry: k * 5 }; }));
    root.add(instanced(new THREE.ConeGeometry(1.4, 0.3, 6), leafMat('#3f9a3a'), perimeterPoints(W, D, 1.0, 1.1, r).filter(dry), ([x, z, k]) => ({ x, y: 0.6 + k * 0.6, z, sx: 1, sy: 1, sz: 1, ry: k * 6, rz: 0.3 })));
  } else if (tipo === 'campi' || tipo === 'canneto') {
    const cane = tipo === 'canneto'; const c = colore || (cane ? '#7a9a4a' : '#d9b54a'); const pts = []; for (let i = 0; i < 3; i++) pts.push(...perimeterPoints(W, D, 1.0 + i * 0.9, cane ? 0.45 : 0.6, r).filter(dry));
    root.add(instanced(new THREE.CylinderGeometry(0.02, 0.03, cane ? 2.6 : 1.0, 4), std(c, { roughness: 0.9 }), pts, ([x, z, k]) => ({ x: x + (k - 0.5) * 0.4, y: (cane ? 1.3 : 0.5) * (0.8 + k * 0.4), z: z + (k - 0.5) * 0.4, sx: 1, sy: 0.8 + k * 0.4, sz: 1, rz: (k - 0.5) * 0.2 })));
    if (cane) root.add(instanced(new THREE.SphereGeometry(0.08, 6, 4), std('#6b4a2a'), pts.filter((p, i) => i % 3 === 0), ([x, z, k]) => ({ x: x + (k - 0.5) * 0.4, y: 2.6 * (0.8 + k * 0.4), z: z + (k - 0.5) * 0.4, sx: 1, sy: 2.2, sz: 1 })));
    root.add(instanced(new THREE.IcosahedronGeometry(1.5, 1), leafMat('#3f7a3a'), rows[2], ([x, z, k]) => { const s = 0.9 + k * 0.7; return { x, y: 2.6 * s, z, sx: s, sy: s, sz: s }; }));
  } else if (tipo === 'villaggio') {
    const c = colore || '#d9c4a0'; const pts = rows[1].concat(rows[2]);
    root.add(instanced(new THREE.BoxGeometry(3, 2.6, 3), stoneMat(c), pts, ([x, z, k]) => ({ x, y: 1.3, z, sx: 0.9 + k * 0.4, sy: 1, sz: 0.9 + k * 0.4, ry: Math.round(k * 4) * Math.PI / 2 })));
    root.add(instanced(new THREE.ConeGeometry(2.4, 1.6, 4), std('#9a4a2a', { roughness: 0.8, flatShading: true }), pts, ([x, z, k]) => ({ x, y: 3.4, z, sx: 0.9 + k * 0.4, sy: 1, sz: 0.9 + k * 0.4, ry: Math.PI / 4 + Math.round(k * 4) * Math.PI / 2 })));
  } else if (tipo === 'guglie') {
    const c = colore && !/^#3f7a3a$/i.test(colore) ? colore : '#ece6da'; const mm = std('#ffffff', { map: canvasTex(texCanvas('marmo', c, 6)), roughness: 0.35 }); const pts = rows[0].concat(rows[1]);
    const sp2 = perimeterPoints(W, D, 1.4, 3.4, r).filter(dry).concat(perimeterPoints(W, D, 5.5, 4.5, r).filter(dry)); pts.length = 0; pts.push(...sp2);
    root.add(instanced(new THREE.CylinderGeometry(0.22, 0.3, 1, 8), mm, pts, ([x, z, k]) => { const h = 6 + k * 5; return { x, y: h / 2, z, sx: 1, sy: h, sz: 1 }; }));
    root.add(instanced(new THREE.BoxGeometry(0.75, 1.2, 0.75), mm, pts, ([x, z, k]) => ({ x, y: 6 + k * 5 - 0.6, z, sx: 1, sy: 1, sz: 1, ry: 0.785 })));
    root.add(instanced(new THREE.ConeGeometry(0.28, 2.6, 8), mm, pts, ([x, z, k]) => ({ x, y: 6 + k * 5 + 1.3, z, sx: 1, sy: 1, sz: 1 })));
    root.add(instanced(new THREE.CapsuleGeometry(0.16, 0.55, 4, 8), mm, pts, ([x, z, k]) => ({ x, y: 6 + k * 5 + 3.0, z, sx: 1, sy: 1, sz: 1 })));
    for (let i = 0; i < pts.length; i += 2) { const [x, z, k] = pts[i]; const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 3.2), mm); b.position.set(x * 0.92, 3.5 + k * 3, z * 0.92); b.lookAt(0, 0, 0); b.rotateX(0.6); root.add(b); }
    root.add(instanced(new THREE.BoxGeometry(1.4, 0.9, 1.4), mm, rows[0], ([x, z]) => ({ x, y: 0.45, z, sx: 1, sy: 1, sz: 1 })));
  } else if (tipo === 'citta') {
    const st = (ctx.spec && ctx.spec.confine && ctx.spec.confine.stile) || 'borgo_italiano'; const pts = perimeterPoints(W, D, 6.2, 7.2, r).filter(dry);
    pts.forEach(([x, z, k], i) => { const b = buildEdificio({ edificio: { stile: st, piani: st === 'grattacielo' ? 8 + Math.round(k * 14) : 2 + Math.round(k * 3), larghezza: 6.6, profondita: 6, colore: colore && i % 3 === 0 ? colore : undefined }, x: i % 4, z: 0 }); b.position.set(x, 0, z); const ax = Math.abs(x) / (W / 2 + 5.2), az = Math.abs(z) / (D / 2 + 5.2); b.rotation.y = ax > az ? (x > 0 ? -Math.PI / 2 : Math.PI / 2) : (z > 0 ? Math.PI : 0); root.add(b); (ctx.cityRing = ctx.cityRing || []).push(b); });
  } else if (tipo === 'edifici') {
    const c = colore || '#c9a27a'; root.add(instanced(new THREE.BoxGeometry(3.2, 4, 3), stoneMat(c), rows[1].concat(rows[2]), ([x, z, k]) => { const s = 0.8 + k * 0.9; return { x, y: 2 * s, z, sx: s, sy: s, sz: s, ry: Math.round(k * 4) * Math.PI / 2 }; }));
  }
}

// ------------------------------------------------------------- GROTTA
function buildCave(ctx, spec) {
  const { W, D, H, root } = ctx; const pav = spec.pavimento || {}, par = spec.pareti || {};
  const fcol = /^#[0-9a-f]{6}$/i.test(pav.colore || '') ? pav.colore : '#5d5852', wcol = /^#[0-9a-f]{6}$/i.test(par.colore || '') ? par.colore : '#6a6258';
  const floor = mesh(new THREE.PlaneGeometry(W + 4, D + 4), surfaceMat(MATERIALI.includes(pav.materiale) ? pav.materiale : 'roccia', fcol, (W + 4) / 2.5, (D + 4) / 2.5, 1), 0, 0, 0, { rx: -Math.PI / 2, cast: false, surface: 1 });
  floor.userData.floor = true; root.add(floor); ctx.floor = floor; ctx.surfaces.push(floor);
  const r = rng(hashStr(wcol + W + D)); const pts = perimeterPoints(W, D, 1.2, 1.3, r).concat(perimeterPoints(W, D, 2.4, 1.8, r)).filter(dry);
  root.add(instanced(new THREE.IcosahedronGeometry(1, 1), rockMat(wcol), pts, ([x, z, k]) => { const s = 1.2 + k * 0.9; return { x, y: H * (0.3 + k * 0.4), z, sx: s * 1.1, sy: H * (0.55 + k * 0.35), sz: s * 1.1, ry: k * 8, rx: k * 0.4 }; }));
  const dome = mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', { map: canvasTex(texCanvas('roccia', wcol, 9), 4, 2), roughness: 1, side: THREE.BackSide, flatShading: true }), 0, H * 0.55, 0, { cast: false });
  dome.scale.set(W / 2 + 2.2, H * 0.55, D / 2 + 2.2); root.add(dome); ctx.ceiling = dome;
  for (let i = 0; i < 26; i++) { const x = (r() - 0.5) * W * 0.9, z = (r() - 0.5) * D * 0.9; const yTop = H * 0.55 + H * 0.55 * Math.sqrt(Math.max(0, 1 - (2 * x / (W + 4)) ** 2 - (2 * z / (D + 4)) ** 2)); const h = 0.4 + r() * 1.1; const st = mesh(new THREE.ConeGeometry(0.08 + r() * 0.12, h, 6), rockMat(wcol), x, yTop - h / 2 - 0.05, z, { rx: Math.PI }); dome.parent === root; root.add(st); }
  ctx.caveRing = true;
}

// ----------------------------------------------------- SLOT ENIGMI AUTO
function computeSlots(ctx) {
  ctx.slots = [];
  if (ctx.tipo === 'interno') { const ws = ['N', 'E', 'O', 'S']; for (let k = 0; k < 8; k++) { const w = ctx.wallMap[ws[k % 4]]; if (!w) continue; w.holder.updateMatrixWorld(true); ctx.slots.push(w.holder.localToWorld(new V3((k < 4 ? -0.22 : 0.22) * w.len, 1.55, 0.04))); } return; }
  if (ctx.tipo === 'grotta') { const dirs = [[0, -1], [1, 0], [-1, 0], [0.7, -0.7], [-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0, 1]]; dirs.forEach(([dx, dz]) => ctx.slots.push(new V3(dx * (ctx.W / 2 - 0.15), 1.5, dz * (ctx.D / 2 - 0.15)))); return; }
  const cand = ctx.furniture.filter(g => g.userData.tipo !== 'tappeto' && g.userData.tipo !== 'laghetto').map(g => { const b = new THREE.Box3().setFromObject(g); return { g, b }; });
  cand.forEach(({ g, b }) => {
    const hgt = b.max.y; const c = b.getCenter(new V3());
    if (hgt < 1.6) { const ray = new THREE.Raycaster(new V3(c.x, hgt + 0.2, c.z), new V3(0, -1, 0)); const hit = ray.intersectObject(g, true).find(h => h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).y > 0.6); if (hit) ctx.slots.push(hit.point.clone().add(new V3(0, 0.06, 0))); }
    else { const d = new V3(-c.x, 0, -c.z); if (d.lengthSq() < 0.01) d.set(0, 0, 1); d.normalize(); const ext = Math.abs(d.x) * (b.max.x - b.min.x) / 2 + Math.abs(d.z) * (b.max.z - b.min.z) / 2; const p = c.clone().addScaledVector(d, Math.min(ext, 0.6) + 0.06); p.y = 1.45; ctx.slots.push(p); }
  });
  if (ctx.inWater) ctx.slots = ctx.slots.filter(v => !ctx.inWater(v.x, v.z));
  for (let k = 0; ctx.slots.length < 6 && k < 60; k++) { const a = k / 6 * 6.28, f = 0.3 - Math.floor(k / 6) * 0.025; const v = new V3(Math.cos(a) * ctx.W * f, 0.05, Math.sin(a) * ctx.D * f); if (!ctx.inWater || !ctx.inWater(v.x, v.z)) ctx.slots.push(v); }
}

// ----------------------------------------------------------- PARTICELLE
let dotTex = null;
const PARTICELLE = ['nessuna', 'foglie', 'neve', 'pioggia', 'lucciole', 'polvere', 'bolle', 'braci', 'petali'];
function makeParticles(kind, ctx) {
  const conf = { foglie: ['#c2762a', 0.12, 160, -0.45, 1], neve: ['#ffffff', 0.08, 900, -0.7, 1], pioggia: ['#bcd7ff', 0.05, 1400, -7, 0], lucciole: ['#e8ff7a', 0.05, 140, 0, 2], polvere: ['#f3e6c4', 0.04, 400, 0.02, 2], bolle: ['#e0faff', 0.09, 260, 0.5, 1], braci: ['#ff8a3a', 0.07, 200, 0.7, 2], petali: ['#f9a8d4', 0.1, 220, -0.4, 1] }[kind];
  if (!conf) return null; const [color, size, n0, vy, sway] = conf; const n = Math.round(n0 * (ENGINE.light ? 0.35 : 1) * Math.min(2, ctx.W * ctx.D / 100));
  const hw = ctx.W / 2, hd = ctx.D / 2, top = kind === 'lucciole' ? 2.6 : ctx.tipo === 'esterno' ? 9 : ctx.H - 0.2; const pos = new Float32Array(n * 3), ph = new Float32Array(n), r = rng(31);
  for (let i = 0; i < n; i++) { pos.set([(r() * 2 - 1) * hw, r() * top, (r() * 2 - 1) * hd], i * 3); ph[i] = r() * 10; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (!dotTex) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'); const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); dotTex = new THREE.CanvasTexture(cv); }
  const mat = new THREE.PointsMaterial({ map: dotTex, alphaTest: 0.02, color, size: kind === 'pioggia' ? size : size * 1.6, transparent: true, opacity: kind === 'polvere' ? 0.5 : 0.9, depthWrite: false, blending: ['lucciole', 'braci'].includes(kind) ? THREE.AdditiveBlending : THREE.NormalBlending });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false;
  const update = (dt, t) => { const a = geo.attributes.position.array; for (let i = 0; i < n; i++) { const k = i * 3; a[k + 1] += vy * dt * (0.7 + (ph[i] % 1) * 0.6); if (sway === 1) { a[k] += Math.sin(t * 1.3 + ph[i]) * dt * 0.35; a[k + 2] += Math.cos(t * 1.1 + ph[i]) * dt * 0.25; } else if (sway === 2) { a[k] += Math.sin(t * 0.8 + ph[i] * 3) * dt * 0.4; a[k + 1] += Math.sin(t * 1.7 + ph[i]) * dt * 0.15; a[k + 2] += Math.cos(t * 0.7 + ph[i] * 2) * dt * 0.4; } if (a[k + 1] < 0) a[k + 1] = top; if (a[k + 1] > top) a[k + 1] = 0.05; if (a[k] > hw) a[k] = -hw; if (a[k] < -hw) a[k] = hw; if (a[k + 2] > hd) a[k + 2] = -hd; if (a[k + 2] < -hd) a[k + 2] = hd; } geo.attributes.position.needsUpdate = true; };
  return { points, update };
}

// ======================================================================
// FIGURE: persone e animali procedurali, animati (respiro, sguardo,
// passi, battito d'ali, nuoto). Parametri scelti dall'IA per ogni scena.
// ======================================================================
const FIG_V = (x, y, z) => new THREE.Vector3(x, y, z);
const figMat = (c, rough = 0.78, extra = {}) => cached('fg' + c + rough + JSON.stringify(extra), () => std(c, Object.assign({ roughness: rough }, extra)));
const hexOk = (c, d) => (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) ? c : d;
function capsule(r, len, mat) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, Math.max(0.001, len), 6, 12), mat); m.castShadow = true; return m; }
function ell(rx, ry, rz, mat, seg = 20) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, seg, Math.round(seg * 0.7)), mat); m.scale.set(rx, ry, rz); m.castShadow = true; return m; }
function lathe(pts, mat, seg = 24) { if (pts.length > 1 && pts[0][1] > pts[pts.length - 1][1]) pts = pts.slice().reverse(); const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), mat); m.castShadow = true; return m; }
function limb(len, r1, r2, mat) { // segmento che pende verso il basso dal pivot
  const g = G(); const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 12), mat); m.position.y = -len / 2; m.castShadow = true; g.add(m);
  const j = new THREE.Mesh(new THREE.SphereGeometry(r1, 12, 8), mat); g.add(j); return g;
}
function patternTex(kind, c1, c2) {
  return cached('pt' + kind + c1 + c2, () => {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d');
    x.fillStyle = c1; x.fillRect(0, 0, 256, 128); x.fillStyle = c2;
    if (kind === 'strisce') for (let i = 0; i < 18; i++) { x.beginPath(); const px = i * 14 + Math.random() * 4; x.moveTo(px, 0); x.bezierCurveTo(px + 8, 40, px - 6, 80, px + 4, 128); x.lineTo(px + 9, 128); x.bezierCurveTo(px, 80, px + 14, 40, px + 6, 0); x.fill(); }
    else if (kind === 'macchie' || kind === 'chiazze') { const n = kind === 'macchie' ? 70 : 14; for (let i = 0; i < n; i++) { x.beginPath(); const r = kind === 'macchie' ? 4 + Math.random() * 6 : 14 + Math.random() * 18; x.ellipse(Math.random() * 256, Math.random() * 128, r, r * (0.6 + Math.random() * 0.5), Math.random() * 3, 0, 6.3); x.fill(); } }
    else if (kind === 'reticolo') { x.strokeStyle = c2; x.lineWidth = 5; for (let i = 0; i < 60; i++) { x.beginPath(); const cx = Math.random() * 256, cy = Math.random() * 128; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; x.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); } x.closePath(); x.stroke(); } }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return std('#ffffff', { map: t, roughness: 0.85 });
  });
}

// ------------------------------------------------------------- PERSONE
const ABITI = ['moderno', 'camicia', 'tunica', 'toga', 'egizio', 'medievale', 'armatura', 'abito_lungo', 'vittoriano', 'camice', 'tuta_lavoro', 'uniforme', 'sportivo', 'mantello'];
const COPRICAPI = ['nessuno', 'elmo', 'elmo_romano', 'cappello', 'cilindro', 'corona', 'turbante', 'nemes', 'casco', 'cuffia', 'cappuccio', 'velo', 'berretto'];
const POSE = ['in_piedi', 'seduto', 'indica', 'braccia_conserte', 'lavora', 'saluta', 'legge', 'pensa'];
const ATTREZZI = ['nessuno', 'libro', 'pergamena', 'lancia', 'spada', 'bastone', 'chiave_inglese', 'martello', 'lanterna', 'cesto', 'tablet', 'ampolla', 'scudo', 'pennello'];
function buildPerson(p, ctx) {
  p = p || {}; const gen = String(p.genere || 'uomo'); const child = /bambin/.test(gen), old = /anzian/.test(gen), fem = /donna|bambina|anziana|ragazza/.test(gen);
  const H = child ? 1.22 : old ? 1.68 : fem ? 1.66 : 1.78; const s = H / 1.78;
  const skin = hexOk(p.pelle, '#d9a27e'), hairC = hexOk(p.capelli && p.capelli.colore, old ? '#c9c9c9' : '#3b2a1e');
  const ab = p.abiti || {}, stile = ABITI.includes(ab.stile) ? ab.stile : 'moderno';
  const c1 = hexOk(ab.colore, '#3f5f8f'), c2 = hexOk(ab.colore2, '#2b2b33');
  const SK = figMat(skin, 0.62), TOP = figMat(c1, stile === 'armatura' ? 0.35 : 0.85, stile === 'armatura' ? { metalness: 0.75 } : {}), BOT = figMat(c2, 0.85), HAIR = figMat(hairC, 0.7), SHOE = figMat(stile === 'egizio' || stile === 'toga' ? '#8a5a30' : '#2a201a', 0.6);
  const bareArms = ['egizio', 'toga', 'sportivo'].includes(stile) || (stile === 'tunica' && !fem), longRobe = ['abito_lungo', 'toga', 'vittoriano', 'mantello'].includes(stile) || (stile === 'tunica' && fem) || (stile === 'camice'), kilt = stile === 'egizio' || (stile === 'tunica' && !fem) || stile === 'medievale';
  const root = G(), body = G(); root.add(body);
  const legL = 0.88 * s, hipY = legL + 0.04 * s;
  const hips = G(); hips.position.y = hipY; body.add(hips);
  // gambe
  const legs = [-1, 1].map(side => {
    const thigh = limb(0.44 * s, 0.075 * s, 0.058 * s, longRobe || kilt ? (bareArms ? SK : BOT) : BOT); thigh.position.set(side * 0.095 * s, 0, 0); hips.add(thigh);
    const knee = G(); knee.position.y = -0.44 * s; thigh.add(knee);
    const shin = limb(0.42 * s, 0.056 * s, 0.042 * s, kilt && !longRobe ? SK : BOT); knee.add(shin);
    const foot = mesh(new THREE.BoxGeometry(0.1 * s, 0.07 * s, 0.24 * s), SHOE, 0, -0.44 * s, 0.05 * s); foot.castShadow = true; knee.add(foot);
    return { thigh, knee };
  });
  // busto (profilo ruotato): vita → spalle
  const torsoH = 0.58 * s;
  const prof = fem ? [[0.0, 0], [0.13, 0], [0.12, 0.12], [0.11, 0.22], [0.14, 0.36], [0.155, 0.48], [0.13, 0.56], [0.05, 0.6]] : [[0.0, 0], [0.14, 0], [0.135, 0.15], [0.15, 0.32], [0.175, 0.47], [0.16, 0.56], [0.05, 0.6]];
  const torso = lathe(prof.map(([r, y]) => [r * s * (child ? 1.05 : 1), y * s]), TOP); torso.scale.z = 0.68; hips.add(torso);
  const pelvis = ell(0.155 * s, 0.11 * s, 0.11 * s, longRobe || kilt ? TOP : BOT); pelvis.position.y = 0.01 * s; hips.add(pelvis);
  if (longRobe || kilt) { const len = longRobe ? hipY - 0.06 * s : 0.42 * s; const sk = lathe([[0.15 * s, 0], [0.2 * s, -len * 0.5], [longRobe ? 0.27 * s : 0.22 * s, -len], [0.0, -len]], kilt && !longRobe ? figMat(stile === 'egizio' ? '#f2ead8' : c2, 0.9) : (stile === 'camice' ? TOP : figMat(c2 === c1 ? c1 : c2, 0.9))); sk.scale.z = 0.85; hips.add(sk); }
  if (stile === 'toga') { const dr = new THREE.Mesh(new THREE.TorusGeometry(0.16 * s, 0.045 * s, 8, 20, Math.PI), figMat('#f4efe4', 0.9)); dr.position.set(0, 0.42 * s, 0); dr.rotation.set(0.3, 0, 0.8); hips.add(dr); }
  if (stile === 'mantello') { const m = lathe([[0.17 * s, 0.56 * s], [0.24 * s, 0.2 * s], [0.3 * s, -hipY + 0.1 * s], [0, -hipY + 0.1 * s]], figMat(c2, 0.9)); m.scale.z = 0.8; m.position.z = -0.03 * s; hips.add(m); }
  if (stile === 'egizio') { const col = new THREE.Mesh(new THREE.TorusGeometry(0.12 * s, 0.035 * s, 8, 24), figMat('#d4a017', 0.35, { metalness: 0.6 })); col.rotation.x = Math.PI / 2; col.position.y = 0.55 * s; hips.add(col); }
  if (stile === 'camice' || stile === 'uniforme') { for (let i = 0; i < 4; i++) hips.add(mesh(new THREE.SphereGeometry(0.012 * s, 6, 4), figMat('#e8e8e8', 0.4), 0, (0.18 + i * 0.1) * s, 0.105 * s)); }
  // collo e testa
  const chest = G(); chest.position.y = torsoH; hips.add(chest);
  chest.add(mesh(new THREE.CylinderGeometry(0.045 * s, 0.055 * s, 0.1 * s, 12), SK, 0, 0.02 * s, 0));
  const head = G(); head.position.y = 0.17 * s; chest.add(head);
  const hs = child ? 1.18 : 1; const skull = ell(0.092 * s * hs, 0.118 * s * hs, 0.105 * s * hs, SK, 24); head.add(skull);
  const eyeW = figMat('#f5f5f0', 0.3), eyeD = figMat('#2a1d14', 0.2);
  [-1, 1].forEach(sd => { const e = ell(0.017 * s * hs, 0.012 * s * hs, 0.01 * s * hs, eyeW, 10); e.position.set(sd * 0.036 * s * hs, 0.012 * s * hs, 0.092 * s * hs); head.add(e); const pu = ell(0.008 * s * hs, 0.008 * s * hs, 0.005 * s * hs, eyeD, 8); pu.position.set(sd * 0.036 * s * hs, 0.012 * s * hs, 0.1 * s * hs); head.add(pu);
    const br = mesh(new THREE.BoxGeometry(0.03 * s * hs, 0.006 * s, 0.006 * s), HAIR, sd * 0.037 * s * hs, 0.036 * s * hs, 0.098 * s * hs); br.rotation.z = -sd * 0.12; head.add(br);
    const ear = ell(0.014 * s * hs, 0.026 * s * hs, 0.01 * s * hs, SK, 8); ear.position.set(sd * 0.092 * s * hs, 0, 0); head.add(ear); });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.014 * s * hs, 0.04 * s * hs, 8), SK); nose.rotation.x = Math.PI / 2 - 0.25; nose.position.set(0, -0.006 * s, 0.112 * s * hs); head.add(nose);
  head.add(mesh(new THREE.BoxGeometry(0.035 * s * hs, 0.006 * s, 0.006 * s), figMat('#9a4a44', 0.5), 0, -0.05 * s * hs, 0.095 * s * hs));
  // capelli
  const hst = (p.capelli && p.capelli.stile) || (fem ? 'lunghi' : 'corti');
  if (!/calvo|rasato/.test(hst)) { const cap = new THREE.Mesh(new THREE.SphereGeometry(0.1 * s * hs, 20, 12, 0, 6.29, 0, /lunghi|raccolti/.test(hst) ? 1.75 : 1.45), HAIR); cap.scale.set(1, 1.12, 1.1); cap.position.set(0, 0.012 * s, -0.008 * s); cap.rotation.x = -0.25; cap.castShadow = true; head.add(cap);
    if (/lunghi/.test(hst)) { const back = lathe([[0.095 * s, 0], [0.105 * s, -0.12 * s], [0.08 * s, -0.24 * s], [0, -0.25 * s]], HAIR); back.scale.z = 0.55; back.position.set(0, 0.02 * s, -0.045 * s); head.add(back); }
    if (/raccolti/.test(hst)) head.add(mesh(new THREE.SphereGeometry(0.045 * s, 12, 8), HAIR, 0, 0.06 * s, -0.1 * s)); }
  if (/barba/.test(hst) || (p.capelli && p.capelli.barba)) { const b = ell(0.07 * s, 0.06 * s, 0.05 * s, HAIR, 14); b.position.set(0, -0.075 * s, 0.06 * s); head.add(b); }
  // copricapo
  const cp = COPRICAPI.includes(p.copricapo) ? p.copricapo : 'nessuno', cc = hexOk(p.coloreCopricapo, stile === 'egizio' ? '#1f4fa8' : '#5a3a22');
  const Mcp = figMat(cc, /elmo|corona|casco/.test(cp) ? 0.35 : 0.85, /elmo|corona/.test(cp) ? { metalness: 0.7 } : {});
  if (cp === 'elmo' || cp === 'elmo_romano' || cp === 'casco') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s * hs, 20, 12, 0, 6.29, 0, 1.7), Mcp); h.position.y = 0.01 * s; head.add(h); if (cp === 'elmo_romano') { const cr = mesh(new THREE.BoxGeometry(0.025 * s, 0.09 * s, 0.22 * s), figMat('#b91c1c', 0.9), 0, 0.14 * s, 0); head.add(cr); } }
  else if (cp === 'cappello' || cp === 'cilindro' || cp === 'berretto') { const tall = cp === 'cilindro' ? 0.18 : cp === 'berretto' ? 0.05 : 0.09; head.add(mesh(new THREE.CylinderGeometry(0.09 * s, 0.1 * s, tall * s, 18), Mcp, 0, (0.09 + tall / 2) * s, 0)); if (cp !== 'berretto') head.add(mesh(new THREE.CylinderGeometry(0.17 * s, 0.17 * s, 0.012 * s, 20), Mcp, 0, 0.09 * s, 0)); }
  else if (cp === 'corona') { const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.095 * s, 0.07 * s, 10, 1, true), figMat('#e0b020', 0.3, { metalness: 0.85, side: THREE.DoubleSide })); cr.position.y = 0.12 * s; head.add(cr); }
  else if (cp === 'turbante') { const t = new THREE.Mesh(new THREE.TorusGeometry(0.085 * s, 0.045 * s, 10, 20), Mcp); t.rotation.x = Math.PI / 2; t.position.y = 0.08 * s; head.add(t); head.add(mesh(new THREE.SphereGeometry(0.08 * s, 14, 10), Mcp, 0, 0.11 * s, 0)); }
  else if (cp === 'nemes') { const n = lathe([[0.11 * s, 0.1 * s], [0.12 * s, 0], [0.16 * s, -0.14 * s], [0.0, -0.14 * s]], patternTex('strisce', '#d4a017', '#1f4fa8')); n.scale.z = 0.8; n.position.y = 0.02 * s; head.add(n); }
  else if (cp === 'cuffia' || cp === 'cappuccio' || cp === 'velo') { const h = new THREE.Mesh(new THREE.SphereGeometry(0.118 * s * hs, 18, 12, 0, 6.29, 0, cp === 'cuffia' ? 1.6 : 2.0), Mcp); h.position.set(0, 0.01 * s, -0.01 * s); h.rotation.x = cp === 'cuffia' ? -0.3 : -0.55; head.add(h); }
  // braccia
  const arms = [-1, 1].map(side => {
    const sh = G(); sh.position.set(side * 0.19 * s, torsoH - 0.06 * s, 0); hips.add(sh);
    const up = limb(0.3 * s, 0.05 * s, 0.042 * s, bareArms ? SK : TOP); sh.add(up);
    const el = G(); el.position.y = -0.3 * s; up.add(el);
    const fo = limb(0.27 * s, 0.04 * s, 0.032 * s, bareArms || stile === 'egizio' ? SK : TOP); el.add(fo);
    const hand = ell(0.038 * s, 0.05 * s, 0.022 * s, SK, 10); hand.position.y = -0.3 * s; el.add(hand);
    up.rotation.z = side * 0.08; return { sh, up, el, hand };
  });
  // attrezzo nella mano destra
  const tool = ATTREZZI.includes(p.attrezzo) ? p.attrezzo : 'nessuno'; const RH = arms[1];
  const addTool = () => { const t = G(); t.position.y = -0.33 * s; RH.el.add(t);
    if (tool === 'libro') t.add(mesh(new THREE.BoxGeometry(0.16 * s, 0.22 * s, 0.04 * s), figMat('#7a2e1e', 0.7), 0, 0, 0.05 * s));
    else if (tool === 'pergamena') t.add(mesh(new THREE.CylinderGeometry(0.025 * s, 0.025 * s, 0.26 * s, 10), figMat('#efe3c2', 0.9), 0, 0, 0.03 * s, { rz: Math.PI / 2 }));
    else if (tool === 'lancia' || tool === 'bastone') { t.add(mesh(new THREE.CylinderGeometry(0.014 * s, 0.014 * s, 1.7 * s, 8), figMat('#6b4a2a', 0.8), 0, 0.35 * s, 0.03 * s)); if (tool === 'lancia') t.add(mesh(new THREE.ConeGeometry(0.03 * s, 0.16 * s, 8), figMat('#c0c4c8', 0.3, { metalness: 0.8 }), 0, 1.28 * s, 0.03 * s)); }
    else if (tool === 'spada') t.add(mesh(new THREE.BoxGeometry(0.035 * s, 0.75 * s, 0.01 * s), figMat('#d0d4d8', 0.25, { metalness: 0.9 }), 0, -0.3 * s, 0.03 * s));
    else if (tool === 'chiave_inglese' || tool === 'martello') { t.add(mesh(new THREE.BoxGeometry(0.03 * s, 0.26 * s, 0.02 * s), figMat('#9aa0a6', 0.35, { metalness: 0.8 }), 0, -0.05 * s, 0.03 * s)); t.add(mesh(new THREE.BoxGeometry(tool === 'martello' ? 0.12 * s : 0.07 * s, 0.05 * s, 0.04 * s), figMat('#6b7280', 0.35, { metalness: 0.8 }), 0, -0.19 * s, 0.03 * s)); }
    else if (tool === 'lanterna') { t.add(mesh(new THREE.BoxGeometry(0.1 * s, 0.16 * s, 0.1 * s), figMat('#ffcf7a', 0.4, { emissive: '#ffb35c', emissiveIntensity: 1.2 }), 0, -0.12 * s, 0.02 * s)); }
    else if (tool === 'cesto') t.add(mesh(new THREE.CylinderGeometry(0.13 * s, 0.1 * s, 0.14 * s, 14), figMat('#b08850', 0.95), 0, -0.1 * s, 0.05 * s));
    else if (tool === 'tablet') t.add(mesh(new THREE.BoxGeometry(0.2 * s, 0.28 * s, 0.015 * s), figMat('#1f2937', 0.3), 0, 0, 0.05 * s));
    else if (tool === 'ampolla') t.add(mesh(new THREE.SphereGeometry(0.05 * s, 12, 8), figMat('#22c55e', 0.1, { transparent: true, opacity: 0.75, emissive: '#16a34a', emissiveIntensity: 0.4 }), 0, -0.04 * s, 0.04 * s));
    else if (tool === 'scudo') { const sc = mesh(new THREE.CylinderGeometry(0.28 * s, 0.28 * s, 0.03 * s, 20), figMat(c1, 0.5, { metalness: 0.4 }), 0, 0, 0.1 * s, { rx: Math.PI / 2 }); t.add(sc); }
    else if (tool === 'pennello') t.add(mesh(new THREE.CylinderGeometry(0.008 * s, 0.012 * s, 0.22 * s, 8), figMat('#7a5a3a', 0.8), 0, 0, 0.03 * s));
  };
  if (tool !== 'nessuno') addTool();
  // posa
  const posa = POSE.includes(p.posa) ? p.posa : 'in_piedi'; const L = arms[0], R = arms[1];
  if (old) { hips.rotation.x = 0.06; head.rotation.x = 0.12; }
  if (posa === 'seduto') { hips.position.y = 0.48 * s; legs.forEach(l => { l.thigh.rotation.x = -Math.PI / 2 + 0.05; l.knee.rotation.x = Math.PI / 2 - 0.05; }); const st = mesh(new THREE.BoxGeometry(0.45 * s, 0.44 * s, 0.42 * s), figMat('#6b4a2a', 0.8), 0, 0.22 * s, -0.08 * s); body.add(st); }
  if (posa === 'indica') { R.up.rotation.x = -1.35; R.up.rotation.z = 0.15; R.el.rotation.x = -0.1; }
  if (posa === 'braccia_conserte') [L, R].forEach((a, i) => { a.up.rotation.x = -0.25; a.up.rotation.z = (i ? 1 : -1) * 0.25; a.el.rotation.x = -1.65; a.el.rotation.z = (i ? -1 : 1) * 1.0; });
  if (posa === 'lavora' || posa === 'legge') [L, R].forEach((a, i) => { a.up.rotation.x = -0.45; a.up.rotation.z = (i ? 1 : -1) * 0.08; a.el.rotation.x = posa === 'legge' ? -1.35 : -0.95; });
  if (posa === 'legge') { head.rotation.x = 0.35; }
  if (posa === 'lavora') { hips.rotation.x = 0.22; head.rotation.x = 0.2; }
  if (posa === 'pensa') { R.up.rotation.x = -0.7; R.el.rotation.x = -2.2; R.el.rotation.z = -0.35; head.rotation.z = 0.08; L.up.rotation.x = -0.2; L.el.rotation.x = -1.4; L.el.rotation.z = 1.2; }
  if (posa === 'saluta') { R.up.rotation.z = 2.5; R.el.rotation.z = 0.5; }
  // animazione: respiro, sguardo, saluto
  const ph = Math.random() * 6, baseHead = head.rotation.y, bx = R.el.rotation.z;
  if (ctx && ctx.updaters) ctx.updaters.push((dt, t) => {
    if (ENGINE.still) return; const k = t + ph;
    torso.scale.y = 1 + Math.sin(k * 1.6) * 0.012; chest.position.y = torsoH * torso.scale.y;
    head.rotation.y = baseHead + Math.sin(k * 0.35) * 0.35 * Math.max(0, Math.sin(k * 0.13));
    if (posa === 'saluta') R.el.rotation.z = bx + Math.sin(k * 6) * 0.35;
    if (posa === 'in_piedi') { L.up.rotation.x = Math.sin(k * 0.8) * 0.03; R.up.rotation.x = -Math.sin(k * 0.8) * 0.03; }
    if (posa === 'lavora') { R.el.rotation.x = -0.95 + Math.sin(k * 4) * 0.18; }
  });
  root.userData.figure = 'persona'; return root;
}

// ------------------------------------------------------------- ANIMALI
// L lunghezza corpo, H altezza al garrese (m), gamba/altezza, collo, testa, muso, orecchie, coda, extra
const SPECIE = {
  cane: { L: 0.75, H: 0.55, c: '#a0703c', ears: 'pendenti', tail: 'lunga' }, gatto: { L: 0.45, H: 0.27, c: '#8a7a6a', ears: 'punta', tail: 'lunga', head: 0.9 },
  cavallo: { L: 1.9, H: 1.6, c: '#6b4226', neck: 0.75, neckA: 0.95, head: 0.85, snout: 1.6, ears: 'punta', tail: 'folta', mane: true }, asino: { L: 1.4, H: 1.15, c: '#8a8278', neck: 0.55, neckA: 0.8, snout: 1.4, ears: 'lunghe', tail: 'ciuffo', mane: true },
  mucca: { L: 2.1, H: 1.4, c: '#f2efe8', c2: '#2a2a2a', pat: 'chiazze', neck: 0.4, neckA: 0.5, snout: 1.2, ears: 'tonde', tail: 'ciuffo', horns: 'bovine', bulk: 1.3 },
  pecora: { L: 1.1, H: 0.75, c: '#ece6da', bulk: 1.35, ears: 'pendenti', tail: 'corta', headC: '#2a2420' }, capra: { L: 1.0, H: 0.72, c: '#b8a58a', ears: 'pendenti', horns: 'capra', tail: 'corta' },
  maiale: { L: 1.15, H: 0.7, c: '#e9a7a0', bulk: 1.3, snout: 0.9, ears: 'tonde', tail: 'corta', legK: 0.75 }, cammello: { L: 2.4, H: 1.9, c: '#c69a5d', neck: 0.9, neckA: 0.45, snout: 1.3, hump: 1, ears: 'tonde', tail: 'ciuffo' },
  dromedario: { L: 2.4, H: 1.9, c: '#c69a5d', neck: 0.9, neckA: 0.45, snout: 1.3, hump: 1, ears: 'tonde', tail: 'ciuffo' },
  cervo: { L: 1.6, H: 1.25, c: '#8a5a32', neck: 0.55, neckA: 1.0, snout: 1.2, ears: 'punta', horns: 'ramificate', tail: 'corta' }, lupo: { L: 1.1, H: 0.78, c: '#7a7570', ears: 'punta', tail: 'folta' },
  volpe: { L: 0.7, H: 0.42, c: '#c4602a', ears: 'punta', tail: 'folta', snout: 1.3 }, orso: { L: 1.8, H: 1.1, c: '#4a3020', bulk: 1.5, ears: 'tonde', tail: 'corta', legK: 0.8 },
  coniglio: { L: 0.38, H: 0.24, c: '#b8a99a', ears: 'lunghissime', tail: 'pon', legK: 0.6 }, leone: { L: 1.9, H: 1.1, c: '#c79a52', ears: 'tonde', tail: 'ciuffo', mane: 'leone' },
  tigre: { L: 2.1, H: 1.0, c: '#d9822b', c2: '#1a1a1a', pat: 'strisce', ears: 'tonde', tail: 'lunga' }, leopardo: { L: 1.5, H: 0.75, c: '#d9b25a', c2: '#2a1e14', pat: 'macchie', ears: 'tonde', tail: 'lunga' },
  zebra: { L: 2.0, H: 1.35, c: '#f2f2f2', c2: '#111111', pat: 'strisce', neck: 0.65, neckA: 0.9, snout: 1.5, ears: 'punta', tail: 'ciuffo', mane: true },
  giraffa: { L: 2.0, H: 2.5, c: '#d9a55a', c2: '#7a4a20', pat: 'reticolo', neck: 2.1, neckA: 1.25, snout: 1.4, ears: 'punta', horns: 'ossiconi', tail: 'ciuffo', legK: 1.15 },
  elefante: { L: 3.6, H: 2.8, c: '#8a8a88', bulk: 1.45, neck: 0.2, neckA: 0.2, head: 1.3, ears: 'elefante', trunk: true, tusks: true, tail: 'ciuffo', legK: 0.95 },
  rinoceronte: { L: 3.2, H: 1.6, c: '#7a7672', bulk: 1.5, horns: 'naso', ears: 'punta', tail: 'corta', legK: 0.7 }, ippopotamo: { L: 3.2, H: 1.4, c: '#7d6a6f', bulk: 1.7, snout: 1.5, ears: 'tonde', tail: 'corta', legK: 0.55 },
  coccodrillo: { L: 3.0, H: 0.35, c: '#4a5a32', flat: true, snout: 2.4, ears: 'nessuna', tail: 'rettile', legK: 0.35 }, topo: { L: 0.14, H: 0.07, c: '#8a8a8a', ears: 'tonde', tail: 'lunga', snout: 1.2 },
  scimmia: { L: 0.6, H: 0.45, c: '#6b4a32', ears: 'tonde', tail: 'lunga', legK: 1.1 }, lama: { L: 1.3, H: 1.1, c: '#e8dcc6', neck: 0.8, neckA: 1.25, ears: 'lunghe', tail: 'corta', bulk: 1.2 }
};
const UCCELLI = { gallina: { L: 0.4, c: '#c9874a', comb: true }, gallo: { L: 0.45, c: '#a8452a', comb: true }, papera: { L: 0.4, c: '#f4f4f0', beakC: '#f59e0b' }, oca: { L: 0.7, c: '#f0f0ea', beakC: '#f59e0b', neck: 1.6 },
  gufo: { L: 0.4, c: '#8a6a4a', owl: true }, civetta: { L: 0.3, c: '#9a7a5a', owl: true }, pappagallo: { L: 0.45, c: '#16a34a', c2: '#dc2626', beakC: '#1f1f1f' }, aquila: { L: 0.85, c: '#5a3a22', headC: '#f4f4f0', beakC: '#f5c542' },
  falco: { L: 0.5, c: '#6b5a4a', beakC: '#2a2a2a' }, piccione: { L: 0.32, c: '#8a8f9a' }, corvo: { L: 0.45, c: '#1a1a1e', beakC: '#111111' }, ibis: { L: 0.65, c: '#f4f4f0', headC: '#1a1a1a', beakC: '#1a1a1a', legs: 1.8, beakL: 2.4 },
  fenicottero: { L: 0.8, c: '#f4a6b8', beakC: '#2a2a2a', neck: 2.2, legs: 2.6 }, cigno: { L: 0.9, c: '#fafafa', beakC: '#f97316', neck: 2 }, gabbiano: { L: 0.5, c: '#f4f4f4', c2: '#9ca3af', beakC: '#f5c542' }, pinguino: { L: 0.6, c: '#1a1a1e', c2: '#f4f4f4', upright: true } };
const PESCI = { pesce: { L: 0.35, c: '#f59e0b' }, pesce_rosso: { L: 0.15, c: '#f97316' }, delfino: { L: 2.2, c: '#7c8ba1', dolphin: true }, squalo: { L: 3, c: '#6b7b8c', shark: true }, tartaruga_marina: { L: 1, c: '#4a6a3a', turtle: true }, balena: { L: 9, c: '#3f4f63', dolphin: true } };
const ANIMALI_LIST = [...Object.keys(SPECIE), ...Object.keys(UCCELLI), ...Object.keys(PESCI), 'serpente', 'tartaruga', 'farfalla', 'rana'];

function buildQuadruped(sp, p, ctx) {
  const k = Object.assign({ neck: 0.3, neckA: 0.7, head: 1, snout: 1, bulk: 1, legK: 1 }, sp), sc = Math.max(0.2, Math.min(3, +p.scala || 1));
  const L = k.L * sc, H = k.H * sc; const legH = k.flat ? H * 0.55 : H * 0.55 * k.legK, bodyR = (H - legH) * 0.55 * k.bulk, bodyY = legH + bodyR * 0.75;
  const col = hexOk(p.colore, k.c), col2 = hexOk(p.colore2, k.c2 || '#2a2a2a');
  const FUR = k.pat ? patternTex(k.pat, col, col2) : figMat(col, 0.88), DARK = figMat(k.headC || col, 0.85), HOOF = figMat('#2a221c', 0.6), EYE = figMat('#111111', 0.15);
  const root = G(), body = G(); root.add(body); body.position.y = bodyY;
  const torso = ell(L * 0.5, k.flat ? bodyR * 0.55 : bodyR, bodyR * (k.flat ? 1.2 : 0.92), FUR, 26); body.add(torso);
  if (k.hump) { const h = ell(L * 0.16, bodyR * 0.75, bodyR * 0.55, FUR); h.position.set(0, bodyR * 0.85, 0); body.add(h); }
  // zampe
  const legs = [];
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([fx, side]) => {
    const pv = G(); pv.position.set(fx * L * 0.36, k.flat ? -bodyR * 0.2 : -bodyR * 0.45, side * bodyR * 0.55); body.add(pv);
    const len = pv.position.y + bodyY; const up = limb(len * 0.52, bodyR * 0.26 * (k.bulk > 1.3 ? 1.4 : 1), bodyR * 0.17, FUR); if (k.flat) up.rotation.z = side * 0.9; pv.add(up);
    const kn = G(); kn.position.y = -len * 0.52; up.add(kn); const lo = limb(len * 0.5, bodyR * 0.16, bodyR * 0.12 * (k.bulk > 1.3 ? 1.4 : 1), k.pat ? figMat(col, 0.88) : FUR); kn.add(lo);
    if (!k.flat) kn.add(mesh(new THREE.CylinderGeometry(bodyR * 0.13, bodyR * 0.15, len * 0.06, 10), k.trunk ? figMat('#6b6b69', 0.9) : HOOF, 0, -len * 0.5, 0));
    legs.push({ pv, fx, side });
  });
  // collo e testa
  const neckP = G(); neckP.position.set(L * 0.42, bodyR * 0.35, 0); body.add(neckP); neckP.rotation.z = -(Math.PI / 2 - k.neckA);
  const nl = Math.max(0.05, k.neck * L * 0.55); const neck = new THREE.Mesh(new THREE.CylinderGeometry(bodyR * 0.36, bodyR * 0.5, nl, 14), FUR); neck.position.y = nl / 2; neck.castShadow = true; neckP.add(neck);
  if (k.mane === true) { const mn = mesh(new THREE.BoxGeometry(bodyR * 0.12, nl * 0.95, bodyR * 0.5), figMat(col2 === '#2a2a2a' ? '#2a1d14' : col2, 0.95), -bodyR * 0.35, nl / 2, 0); neckP.add(mn); }
  const head = G(); head.position.y = nl; neckP.add(head); head.rotation.z = (Math.PI / 2 - k.neckA) - 0.15;
  const hr = bodyR * 0.48 * k.head; const skull = ell(hr * 1.1, hr * 0.92, hr * 0.85, DARK, 20); skull.position.x = hr * 0.3; head.add(skull);
  const sn = ell(hr * 0.75 * k.snout, hr * 0.55, hr * 0.55, DARK, 16); sn.position.set(hr * (0.95 + 0.4 * k.snout), -hr * 0.25, 0); head.add(sn);
  head.add(mesh(new THREE.SphereGeometry(hr * 0.16, 8, 6), figMat('#1a1414', 0.3), hr * (0.95 + 1.1 * k.snout), -hr * 0.2, 0));
  [-1, 1].forEach(sd => { head.add(mesh(new THREE.SphereGeometry(hr * 0.12, 8, 6), EYE, hr * 0.75, hr * 0.25, sd * hr * 0.62));
    const e = k.ears; if (e === 'nessuna') return; let ear;
    if (e === 'punta') { ear = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.28, hr * 0.7, 8), DARK); ear.position.set(hr * 0.05, hr * 0.95, sd * hr * 0.45); ear.rotation.x = sd * 0.25; }
    else if (e === 'lunghe' || e === 'lunghissime') { ear = ell(hr * 0.18, hr * (e === 'lunghe' ? 0.6 : 1.4), hr * 0.08, DARK, 10); ear.position.set(-hr * 0.05, hr * (e === 'lunghe' ? 1.1 : 1.8), sd * hr * 0.35); ear.rotation.x = sd * 0.15; }
    else if (e === 'pendenti') { ear = ell(hr * 0.22, hr * 0.5, hr * 0.08, DARK, 10); ear.position.set(hr * 0.1, hr * 0.15, sd * hr * 0.9); ear.rotation.x = sd * 0.5; }
    else if (e === 'elefante') { ear = ell(hr * 0.9, hr * 1.1, hr * 0.08, DARK, 14); ear.position.set(-hr * 0.1, hr * 0.1, sd * hr * 1.2); ear.rotation.y = sd * 0.5; }
    else { ear = ell(hr * 0.25, hr * 0.25, hr * 0.1, DARK, 10); ear.position.set(0, hr * 0.85, sd * hr * 0.55); }
    ear.castShadow = true; head.add(ear);
    if (k.horns === 'bovine' || k.horns === 'capra') { const h = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.12, hr * (k.horns === 'capra' ? 0.9 : 0.7), 8), figMat('#e8e0cc', 0.5)); h.position.set(0, hr * 1.05, sd * hr * 0.35); h.rotation.set(sd * (k.horns === 'capra' ? 0.2 : 0.9), 0, k.horns === 'capra' ? 0.5 : 0); head.add(h); }
    if (k.horns === 'ramificate') { const a = G(); a.position.set(0, hr * 0.9, sd * hr * 0.3); head.add(a); const M = figMat('#c8b08a', 0.7); const main = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.05, hr * 0.08, hr * 2.2, 6), M); main.position.y = hr * 1.1; main.rotation.x = sd * 0.35; a.add(main); for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(hr * 0.03, hr * 0.05, hr * 0.8, 6), M); b.position.set(hr * 0.25, hr * (0.7 + i * 0.5), sd * hr * (0.3 + i * 0.2)); b.rotation.z = -0.8; a.add(b); } }
    if (k.horns === 'ossiconi') head.add(mesh(new THREE.CylinderGeometry(hr * 0.08, hr * 0.1, hr * 0.6, 8), DARK, 0, hr * 1.1, sd * hr * 0.25));
    if (k.tusks) { const t = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.09, hr * 1.3, 8), figMat('#f2ead8', 0.4)); t.position.set(hr * 1.25, -hr * 0.9, sd * hr * 0.4); t.rotation.z = -Math.PI * 0.62; head.add(t); }
  });
  if (k.horns === 'naso') { const h = new THREE.Mesh(new THREE.ConeGeometry(hr * 0.2, hr * 0.9, 8), figMat('#b8b0a0', 0.6)); h.position.set(hr * 1.9, hr * 0.2, 0); h.rotation.z = -0.4; head.add(h); }
  if (k.trunk) { const pts = []; for (let i = 0; i <= 10; i++) { const u = i / 10; pts.push(FIG_V(hr * (1.2 + u * 0.5), -hr * (0.2 + u * 2.4), 0)); } const tr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, hr * 0.22, 10), DARK); tr.castShadow = true; head.add(tr); }
  if (k.mane === 'leone') { const mn = ell(hr * 1.2, hr * 1.5, hr * 1.5, figMat(hexOk(p.colore2, '#7a4a1e'), 0.95), 16); mn.position.x = -hr * 0.1; head.add(mn); }
  // coda
  const tailP = G(); tailP.position.set(-L * 0.48, bodyR * 0.3, 0); body.add(tailP);
  if (k.tail !== 'corta' && k.tail !== 'pon') { const tl = k.tail === 'rettile' ? L * 0.9 : L * 0.55; const pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; pts.push(FIG_V(-u * tl * (k.tail === 'rettile' ? 1 : 0.35), -u * tl * (k.tail === 'rettile' ? 0.25 : 0.85), 0)); }
    const r = k.tail === 'folta' ? bodyR * 0.22 : k.tail === 'rettile' ? bodyR * 0.45 : bodyR * 0.07; const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 8), k.pat === 'strisce' ? FUR : figMat(col, 0.9)); t.castShadow = true; tailP.add(t);
    if (k.tail === 'ciuffo') tailP.add(mesh(new THREE.SphereGeometry(bodyR * 0.14, 8, 6), figMat('#2a1d14', 0.95), pts[8].x, pts[8].y, 0)); }
  else tailP.add(mesh(new THREE.SphereGeometry(bodyR * (k.tail === 'pon' ? 0.3 : 0.12), 8, 6), figMat(k.tail === 'pon' ? '#f4f4f0' : col, 0.9), 0, 0, 0));
  // posa
  const posa = p.posa || 'in_piedi';
  if (posa === 'seduto' && !k.flat) { body.rotation.z = 0.5; body.position.y = bodyY * 0.8; legs.forEach(l => { if (l.fx < 0) { l.pv.rotation.z = -1.2; } else l.pv.rotation.z = -0.45; }); }
  if (posa === 'sdraiato') { body.position.y = bodyR * 0.9; legs.forEach(l => { l.pv.rotation.z = l.fx > 0 ? 1.4 : -1.4; }); }
  // animazione: respiro, coda, testa; "vaga" = cammina in cerchio
  const tsy = torso.scale.y; const ph = Math.random() * 6, wander = p.movimento === 'vaga' && posa === 'in_piedi', R0 = Math.min(2.2, 0.8 + L);
  if (ctx && ctx.updaters) ctx.updaters.push((dt, t) => {
    if (ENGINE.still) return; const q = t + ph;
    torso.scale.y = tsy * (1 + Math.sin(q * 2) * 0.015); tailP.rotation.y = Math.sin(q * 3.2) * 0.35; head.rotation.y = Math.sin(q * 0.4) * 0.3;
    if (wander) { const a = q * 0.25 * (2 / R0); body.position.x = Math.cos(a) * R0; body.position.z = Math.sin(a) * R0; body.rotation.y = -a - Math.PI; body.position.y = bodyY + Math.abs(Math.sin(q * 6)) * 0.02 * H; legs.forEach(l => { l.pv.rotation.z = Math.sin(q * 6 + (l.fx * l.side > 0 ? 0 : Math.PI)) * 0.4; }); }
  });
  root.userData.figure = 'animale'; return root;
}
function buildBird(sp, p, ctx) {
  const sc = Math.max(0.3, Math.min(3, +p.scala || 1)), L = sp.L * sc; const col = hexOk(p.colore, sp.c), M = figMat(col, 0.85), M2 = figMat(hexOk(p.colore2, sp.c2 || col), 0.85);
  const root = G(), body = G(); root.add(body); const legH = L * 0.35 * (sp.legs || 1); body.position.y = sp.upright ? L * 0.55 : legH + L * 0.22;
  const tor = ell(L * 0.42, L * 0.24, L * 0.22, M, 20); if (sp.upright) tor.rotation.z = Math.PI / 2 - 0.1; body.add(tor);
  if (sp.c2 && sp.upright) { const belly = ell(L * 0.3, L * 0.2, L * 0.2, M2, 16); belly.rotation.z = Math.PI / 2; belly.position.x = L * 0.07; body.add(belly); }
  const nk = (sp.neck || 1); const head = G(); head.position.set(sp.upright ? 0 : L * 0.32, sp.upright ? L * 0.42 : L * 0.12 + L * 0.12 * nk, 0); body.add(head);
  if (nk > 1.2) { const n = new THREE.Mesh(new THREE.CylinderGeometry(L * 0.05, L * 0.08, L * 0.25 * nk, 10), M); n.position.set(L * 0.3, L * 0.12 * nk, 0); n.rotation.z = -0.3; body.add(n); }
  head.add(ell(L * (sp.owl ? 0.2 : 0.13), L * (sp.owl ? 0.18 : 0.12), L * (sp.owl ? 0.2 : 0.12), figMat(hexOk(p.coloreTesta, sp.headC || col), 0.85), 16));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(L * 0.04, L * 0.14 * (sp.beakL || 1), 8), figMat(sp.beakC || '#e0a030', 0.4)); beak.rotation.z = -Math.PI / 2 - (sp.beakL > 2 ? 0.5 : 0); beak.position.set(L * (0.13 + 0.06 * (sp.beakL || 1)), -L * 0.02 * (sp.beakL || 1), 0); head.add(beak);
  [-1, 1].forEach(sd => head.add(mesh(new THREE.SphereGeometry(L * (sp.owl ? 0.05 : 0.025), 8, 6), sp.owl ? figMat('#f5c542', 0.2) : figMat('#111', 0.2), L * (sp.owl ? 0.14 : 0.08), L * 0.03, sd * L * (sp.owl ? 0.08 : 0.08))));
  if (sp.comb) head.add(mesh(new THREE.BoxGeometry(L * 0.12, L * 0.08, L * 0.02), figMat('#dc2626', 0.6), 0, L * 0.13, 0));
  const wings = [-1, 1].map(sd => { const w = G(); w.position.set(0, L * 0.06, sd * L * 0.18); body.add(w); const m = ell(L * 0.32, L * 0.05, L * 0.16, sp.c2 && !sp.upright ? M2 : M, 14); m.position.set(-L * 0.04, 0, sd * L * 0.12); w.add(m); return w; });
  const tail = mesh(new THREE.BoxGeometry(L * 0.22, L * 0.03, L * 0.14), M, -L * 0.45, L * 0.04, 0); tail.rotation.z = 0.3; body.add(tail);
  [-1, 1].forEach(sd => root.add(mesh(new THREE.CylinderGeometry(L * 0.012, L * 0.012, legH + 0.001, 6), figMat('#d08a30', 0.5), 0, legH / 2, sd * L * 0.07)));
  const fly = p.movimento === 'vola', ph = Math.random() * 6, R0 = 2 + Math.random() * 2, alt = 2.2 + Math.random() * 1.5;
  if (fly) { root.children.filter(c => c !== body).forEach(c => c.visible = false); }
  if (ctx && ctx.updaters) ctx.updaters.push((dt, t) => {
    if (ENGINE.still) return; const q = t + ph;
    if (fly) { const a = q * 0.5; body.position.set(Math.cos(a) * R0, alt + Math.sin(q * 0.7) * 0.3, Math.sin(a) * R0); body.rotation.y = -a - Math.PI / 2 * 2; wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * Math.sin(q * 10) * 0.7; }); }
    else { head.rotation.z = Math.sin(q * 2.5) > 0.7 ? 0.5 : 0; head.rotation.y = Math.sin(q * 0.8) * 0.4; wings.forEach((w, i) => { w.rotation.x = (i ? 1 : -1) * (Math.sin(q * 0.5) > 0.97 ? 0.6 : 0); }); }
  });
  root.userData.figure = 'animale'; return root;
}
function buildFish(sp, p, ctx) {
  const sc = Math.max(0.2, Math.min(3, +p.scala || 1)), L = sp.L * sc, M = figMat(hexOk(p.colore, sp.c), 0.45), root = G(), body = G(); root.add(body);
  if (sp.turtle) { body.add(ell(L * 0.45, L * 0.15, L * 0.38, patternTex('reticolo', hexOk(p.colore, sp.c), '#2a3a1a'))); [-1, 1].forEach(sd => [-1, 1].forEach(fx => { const f = ell(L * 0.2, L * 0.03, L * 0.08, figMat('#8a9a6a', 0.8)); f.position.set(fx * L * 0.25, 0, sd * L * 0.38); f.rotation.y = sd * fx * 0.6; body.add(f); })); body.add(mesh(new THREE.SphereGeometry(L * 0.1, 12, 8), figMat('#8a9a6a', 0.8), L * 0.5, 0.02, 0)); }
  else { const b = lathe([[0, -L * 0.5], [L * 0.09, -L * 0.3], [L * 0.13, 0], [L * 0.1, L * 0.3], [0.001, L * 0.5]], M, 18); b.rotation.z = -Math.PI / 2; b.scale.z = sp.dolphin || sp.shark ? 0.85 : 0.45; body.add(b);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(L * 0.14, L * 0.18, 3), M); tail.rotation.z = Math.PI / 2; tail.position.x = -L * 0.56; tail.scale.z = 0.15; if (sp.dolphin) { tail.rotation.x = Math.PI / 2; } body.add(tail);
    const dor = new THREE.Mesh(new THREE.ConeGeometry(L * 0.06, L * (sp.shark ? 0.2 : 0.12), 3), M); dor.position.set(-L * 0.02, L * 0.14, 0); dor.rotation.z = 0.3; dor.scale.z = 0.2; body.add(dor);
    [-1, 1].forEach(sd => body.add(mesh(new THREE.SphereGeometry(L * 0.018, 8, 6), figMat('#111', 0.2), L * 0.36, L * 0.03, sd * L * 0.07))); }
  const ph = Math.random() * 6, R0 = 1.5 + Math.random() * 2, y0 = (+p.altezza || (sp.dolphin ? 0.3 : 0.6));
  body.position.y = y0;
  if (ctx && ctx.updaters) ctx.updaters.push((dt, t) => { if (ENGINE.still) return; const q = t + ph; if (p.movimento !== 'fermo') { const a = q * 0.35; body.position.set(Math.cos(a) * R0, y0 + Math.sin(q) * 0.15, Math.sin(a) * R0); body.rotation.y = -a - Math.PI; } body.rotation.x = Math.sin(q * 5) * 0.08; });
  root.userData.figure = 'animale'; return root;
}
function buildSmall(kind, p, ctx) {
  const root = G(), col = hexOk(p.colore, kind === 'serpente' ? '#4a6a2a' : kind === 'rana' ? '#4ade80' : kind === 'farfalla' ? '#f59e0b' : '#5a6a3a');
  if (kind === 'serpente') { const pts = []; for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push(FIG_V(u * 1.6 - 0.8, 0.04, Math.sin(u * 9) * 0.18)); } const s = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.04, 8), patternTex('macchie', col, '#2a3a1a')); s.castShadow = true; root.add(s); root.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), figMat(col, 0.6), 0.82, 0.05, Math.sin(9) * 0.18)); }
  else if (kind === 'tartaruga') { root.add(mesh(new THREE.SphereGeometry(0.2, 16, 10, 0, 6.29, 0, 1.4), patternTex('reticolo', col, '#2a2010'), 0, 0, 0)); root.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), figMat('#8a9a6a', 0.8), 0.24, 0.05, 0)); }
  else if (kind === 'rana') { const b = ell(0.07, 0.05, 0.06, figMat(col, 0.4)); b.position.y = 0.05; root.add(b); [-1, 1].forEach(sd => root.add(mesh(new THREE.SphereGeometry(0.02, 8, 6), figMat('#111', 0.2), 0.05, 0.1, sd * 0.03))); }
  else if (kind === 'farfalla') { const b = G(); b.position.y = 1.2; root.add(b); const w = [-1, 1].map(sd => { const g = G(); b.add(g); const m = ell(0.05, 0.005, 0.04, figMat(col, 0.6, { side: THREE.DoubleSide }), 10); m.position.z = sd * 0.04; g.add(m); return g; }); const ph = Math.random() * 6; if (ctx) ctx.updaters.push((dt, t) => { if (ENGINE.still) return; const q = t + ph; w.forEach((g, i) => g.rotation.x = (i ? 1 : -1) * Math.sin(q * 18) * 0.9); b.position.set(Math.cos(q * 0.6) * 1.2, 1.1 + Math.sin(q * 1.3) * 0.3, Math.sin(q * 0.8) * 1.2); }); }
  root.userData.figure = 'animale'; return root;
}
function buildAnimal(a, ctx) {
  const p = Object.assign({}, a.animale || {}, a); delete p.scala; const sp = String(p.specie || 'cane').toLowerCase().replace(/\s+/g, '_');
  if (SPECIE[sp]) return buildQuadruped(SPECIE[sp], p, ctx);
  if (UCCELLI[sp]) return buildBird(UCCELLI[sp], p, ctx);
  if (PESCI[sp]) return buildFish(PESCI[sp], p, ctx);
  if (['serpente', 'tartaruga', 'farfalla', 'rana'].includes(sp)) return buildSmall(sp, p, ctx);
  return buildQuadruped(SPECIE.cane, p, ctx);
}
addFurn({
  persona: (c, ctx, a) => buildPerson(Object.assign({}, (a && a.persona) || {}), ctx),
  animale: (c, ctx, a) => buildAnimal(a || {}, ctx)
});
Object.assign(FURN_NAMES.Italiano, { persona: 'Persona', animale: 'Animale' });
Object.assign(FURN_NAMES.Inglese, { persona: 'Person', animale: 'Animal' });

// ======================================================================
// CITTÀ: edifici parametrici con facciate disegnate per stile ed epoca,
// monumenti riconoscibili, arredo urbano, monumenti di sfondo.
// ======================================================================
const CITY_STYLES = {
  borgo_italiano: { muro: 'intonaco', c: '#e3b77a', fin: 'rett', pers: '#3f6b3a', tetto: 'falde', ct: '#b5562f', terra: 'porta', h: 3.0 },
  palazzo_rinascimentale: { muro: 'pietra', c: '#d9cbb0', fin: 'arco', tetto: 'cornicione', ct: '#a8553a', terra: 'bugnato', h: 4.2 },
  medievale: { muro: 'pietra', c: '#a89a86', fin: 'bifora', tetto: 'merli', terra: 'arco', h: 3.4 },
  romana: { muro: 'intonaco', c: '#efe4cf', fin: 'piccola', tetto: 'falde_basse', ct: '#b5562f', terra: 'portico', h: 3.4 },
  insula: { muro: 'mattoni', c: '#a8553a', fin: 'rett', tetto: 'falde_basse', ct: '#9a4a2a', terra: 'botteghe', h: 3.0 },
  egizia: { muro: 'intonaco', c: '#d9b98a', fin: 'piccola', tetto: 'piano', terra: 'porta', h: 3.0 },
  greca: { muro: 'intonaco', c: '#f6f4ee', fin: 'rett', pers: '#2563eb', tetto: 'piano', terra: 'porta', h: 3.0 },
  tudor: { muro: 'graticcio', c: '#f0ead8', fin: 'rett', tetto: 'ripido', ct: '#5a4a3a', terra: 'porta', h: 2.8 },
  parigina: { muro: 'pietra', c: '#e8dfca', fin: 'balcone', tetto: 'mansarda', ct: '#5b6573', terra: 'botteghe', h: 3.3 },
  londinese: { muro: 'mattoni', c: '#8a3a2a', fin: 'bianche', tetto: 'cornicione', ct: '#4b5563', terra: 'porta', h: 3.2 },
  veneziana: { muro: 'intonaco', c: '#d98a6a', fin: 'arco', pers: '#3f6b3a', tetto: 'falde_basse', ct: '#b5562f', terra: 'arco', h: 3.2 },
  moderna: { muro: 'intonaco', c: '#e5e7eb', fin: 'grande', tetto: 'piano', terra: 'vetrina', h: 3.0 },
  grattacielo: { muro: 'vetro', c: '#5b7a99', fin: 'vetro', tetto: 'piano', terra: 'vetrina', h: 3.5 },
  nordica: { muro: 'legno', c: '#b91c1c', fin: 'bianche', tetto: 'ripido', ct: '#2a2a2a', terra: 'porta', h: 2.8 },
  giapponese: { muro: 'legno', c: '#5a3a22', fin: 'shoji', tetto: 'pagoda', ct: '#2f3a40', terra: 'porta', h: 3.0 },
  araba: { muro: 'intonaco', c: '#f1e9da', fin: 'arco', tetto: 'piano', terra: 'arco', h: 3.2 },
  industriale: { muro: 'mattoni', c: '#7a3a2a', fin: 'grande', tetto: 'shed', ct: '#4b5563', terra: 'porta', h: 4.0 },
  western: { muro: 'legno', c: '#a0703c', fin: 'rett', tetto: 'falsa_facciata', terra: 'veranda', h: 3.0 }
};
const STILI_EDIFICI = Object.keys(CITY_STYLES);

// ---- facciata disegnata: muro, finestre per piano, piano terra, cornici
function facadeCanvas(st, col, floors, bays, pers, sign, seed) {
  return cached('fc' + JSON.stringify([st, col, floors, bays, pers, sign, seed]), () => {
    const S = CITY_STYLES[st] || CITY_STYLES.borgo_italiano, BW = 96, FH = 120, W = Math.max(1, bays) * BW, H = Math.max(1, floors) * FH;
    const cv = document.createElement('canvas'); cv.width = Math.min(2048, W); cv.height = Math.min(2048, H); const g = cv.getContext('2d'); g.scale(cv.width / W, cv.height / H);
    const base = new THREE.Color(col), sh = f => '#' + base.clone().offsetHSL(0, 0, f).getHexString(); const r = rng(seed || 7);
    g.fillStyle = col; g.fillRect(0, 0, W, H);
    // trama del muro
    if (S.muro === 'mattoni') { g.strokeStyle = sh(-0.12); g.lineWidth = 1.5; for (let y = 0; y < H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / 8 % 2) * 12; x < W; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.stroke(); } } }
    else if (S.muro === 'pietra') { g.strokeStyle = sh(-0.1); g.lineWidth = 1.2; for (let y = 0; y < H; y += 20) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); for (let x = (y / 20 % 2) * 22 + r() * 6; x < W; x += 40 + r() * 10) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 20); g.stroke(); } } }
    else if (S.muro === 'legno') { g.strokeStyle = sh(-0.15); g.lineWidth = 2; for (let y = 0; y < H; y += 10) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } }
    else if (S.muro === 'vetro') { const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, sh(0.12)); gr.addColorStop(1, sh(-0.12)); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    else { for (let i = 0; i < 260; i++) { g.fillStyle = r() < 0.5 ? sh(-0.04) : sh(0.04); g.globalAlpha = 0.4; g.beginPath(); g.arc(r() * W, r() * H, 6 + r() * 26, 0, 6.3); g.fill(); } g.globalAlpha = 1; }
    // graticcio tudor
    if (S.muro === 'graticcio') { g.strokeStyle = '#2a1d14'; g.lineWidth = 9; for (let f = 0; f < floors; f++) { const y = H - (f + 1) * FH; g.strokeRect(4, y + 4, W - 8, FH - 8); for (let b = 0; b <= bays; b++) { g.beginPath(); g.moveTo(b * BW, y); g.lineTo(b * BW, y + FH); g.stroke(); } for (let b = 0; b < bays; b += 2) { g.beginPath(); g.moveTo(b * BW, y + FH); g.lineTo(b * BW + BW, y); g.stroke(); } } }
    // cornici marcapiano
    if (['pietra', 'intonaco', 'mattoni'].includes(S.muro) && st !== 'moderna') { g.fillStyle = sh(0.12); for (let f = 1; f < floors; f++) g.fillRect(0, H - f * FH - 4, W, 6); g.fillStyle = sh(-0.15); g.fillRect(0, 0, W, 10); }
    const dark = '#1f2630', frame = st === 'londinese' || S.fin === 'bianche' ? '#f4f4f4' : sh(0.18);
    const win = (x, y, w, h, shape) => {
      g.fillStyle = frame; if (shape === 'arco' || shape === 'bifora') { g.beginPath(); g.moveTo(x - 4, y + h + 4); g.lineTo(x - 4, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + 4, Math.PI, 0); g.lineTo(x + w + 4, y + h + 4); g.fill(); }
      else g.fillRect(x - 4, y - 4, w + 8, h + 8);
      g.fillStyle = S.muro === 'vetro' ? '#9fc3d9' : dark; const lit = r() < 0.25 ? '#ffe2a0' : null;
      if (shape === 'arco') { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill(); }
      else if (shape === 'bifora') { [0, 1].forEach(k => { const xx = x + k * (w / 2 + 2), ww = w / 2 - 2; g.beginPath(); g.moveTo(xx, y + h); g.lineTo(xx, y + ww / 2); g.arc(xx + ww / 2, y + ww / 2, ww / 2, Math.PI, 0); g.lineTo(xx + ww, y + h); g.fill(); }); }
      else g.fillRect(x, y, w, h);
      if (lit) { g.fillStyle = lit; g.globalAlpha = 0.55; g.fillRect(x + 3, y + 3, w - 6, h - 6); g.globalAlpha = 1; }
      if (shape === 'rett' || shape === 'bianche') { g.strokeStyle = frame; g.lineWidth = 3; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); }
      if (pers && (shape === 'rett' || shape === 'arco')) { g.fillStyle = pers; g.fillRect(x - 16, y - 2, 12, h + 4); g.fillRect(x + w + 4, y - 2, 12, h + 4); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1; for (let k = 0; k < h; k += 6) { g.beginPath(); g.moveTo(x - 16, y + k); g.lineTo(x - 4, y + k); g.moveTo(x + w + 4, y + k); g.lineTo(x + w + 16, y + k); g.stroke(); } }
    };
    for (let f = 0; f < floors; f++) {
      const y0 = H - (f + 1) * FH, ground = f === 0;
      for (let b = 0; b < bays; b++) {
        const cx = b * BW + BW / 2;
        if (ground) {
          const t = S.terra; const door = b === Math.floor(bays / 2);
          if (t === 'bugnato') { g.fillStyle = sh(-0.06); for (let yy = y0 + 10; yy < H; yy += 22) { g.fillRect(b * BW, yy, BW, 18); } }
          if (t === 'botteghe' || t === 'vetrina') { g.fillStyle = '#2a2f36'; g.fillRect(b * BW + 8, y0 + 30, BW - 16, FH - 30); g.fillStyle = S.muro === 'vetro' || t === 'vetrina' ? '#a9c9dc' : '#c9a24a'; g.globalAlpha = 0.6; g.fillRect(b * BW + 14, y0 + 40, BW - 28, FH - 50); g.globalAlpha = 1; g.fillStyle = ['#7a2e2e', '#2e4a7a', '#2f6a45', '#8a6a2a'][b % 4]; g.fillRect(b * BW + 6, y0 + 18, BW - 12, 12); continue; }
          if (t === 'arco' || t === 'portico') { g.fillStyle = '#2a2420'; g.beginPath(); g.moveTo(cx - 30, H); g.lineTo(cx - 30, y0 + 52); g.arc(cx, y0 + 52, 30, Math.PI, 0); g.lineTo(cx + 30, H); g.fill(); continue; }
          if (door) { g.fillStyle = '#5a3820'; g.fillRect(cx - 18, y0 + 34, 36, FH - 34); g.fillStyle = '#3a2414'; g.fillRect(cx - 1, y0 + 34, 2, FH - 34); g.fillStyle = '#d4a017'; g.fillRect(cx + 8, y0 + 80, 4, 4); continue; }
          if (S.fin !== 'vetro') win(cx - 16, y0 + 36, 32, 44, S.fin === 'arco' ? 'arco' : 'rett'); else win(cx - 40, y0 + 10, 80, 100, 'vetro');
          continue;
        }
        const fin = S.fin;
        if (fin === 'vetro') win(b * BW + 4, y0 + 6, BW - 8, FH - 12, 'vetro');
        else if (fin === 'grande') win(cx - 34, y0 + 28, 68, 62, 'rett');
        else if (fin === 'piccola') win(cx - 10, y0 + 40, 20, 26, 'rett');
        else if (fin === 'shoji') { g.fillStyle = '#efe6d0'; g.fillRect(b * BW + 10, y0 + 20, BW - 20, 80); g.strokeStyle = '#3a2414'; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(b * BW + 10 + k * (BW - 20) / 4, y0 + 20); g.lineTo(b * BW + 10 + k * (BW - 20) / 4, y0 + 100); g.stroke(); } for (let k = 0; k <= 5; k++) { g.beginPath(); g.moveTo(b * BW + 10, y0 + 20 + k * 16); g.lineTo(b * BW + BW - 10, y0 + 20 + k * 16); g.stroke(); } }
        else if (fin === 'balcone') { win(cx - 15, y0 + 22, 30, 70, 'rett'); g.strokeStyle = '#1f1f1f'; g.lineWidth = 2; g.strokeRect(cx - 26, y0 + 70, 52, 22); for (let k = -24; k <= 24; k += 6) { g.beginPath(); g.moveTo(cx + k, y0 + 70); g.lineTo(cx + k, y0 + 92); g.stroke(); } }
        else win(cx - 16, y0 + 30, 32, 52, fin === 'bifora' ? 'bifora' : fin === 'arco' ? 'arco' : fin);
        if (st === 'palazzo_rinascimentale' && f === 1) { g.fillStyle = sh(0.15); g.beginPath(); g.moveTo(cx - 26, y0 + 26); g.lineTo(cx, y0 + 10); g.lineTo(cx + 26, y0 + 26); g.fill(); }
      }
    }
    if (sign) { g.fillStyle = '#1f2937'; g.fillRect(W / 2 - 120, H - FH + 2, 240, 22); g.fillStyle = '#fde68a'; g.font = 'bold 16px Georgia, serif'; g.textAlign = 'center'; g.fillText(String(sign).slice(0, 26), W / 2, H - FH + 18); }
    return cv;
  });
}
function facadeMat(st, col, floors, bays, pers, sign, seed) { return cached('fm' + JSON.stringify([st, col, floors, bays, pers, sign, seed]), () => std('#ffffff', { map: canvasTex(facadeCanvas(st, col, floors, bays, pers, sign, seed)), roughness: CITY_STYLES[st] && CITY_STYLES[st].muro === 'vetro' ? 0.2 : 0.85, metalness: CITY_STYLES[st] && CITY_STYLES[st].muro === 'vetro' ? 0.4 : 0 })); }
function roofMat(c) { return cached('rf' + c, () => std('#ffffff', { map: canvasTex(texCanvas('mattoni', c, 9), 2, 2), roughness: 0.85 })); }
function prism(w, h, d, mat) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.lineTo(-w / 2, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); geo.translate(0, 0, -d / 2); const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; return m; }

function buildEdificio(a) {
  const e = Object.assign({}, a.edificio || {}); const st = CITY_STYLES[e.stile] ? e.stile : 'borgo_italiano', S = CITY_STYLES[st];
  const floors = Math.round(clamp(+e.piani || (st === 'grattacielo' ? 10 : 3), 1, 14)), w = clamp(+e.larghezza || 7, 3, 24), d = clamp(+e.profondita || 6, 3, 18), fh = S.h, h = floors * fh;
  const col = (typeof e.colore === 'string' && /^#[0-9a-f]{6}$/i.test(e.colore)) ? e.colore : S.c, ct = (typeof e.coloreTetto === 'string' && /^#[0-9a-f]{6}$/i.test(e.coloreTetto)) ? e.coloreTetto : (S.ct || '#8a4a2a');
  const pers = e.colorePersiane === 'nessuna' ? null : (typeof e.colorePersiane === 'string' && /^#[0-9a-f]{6}$/i.test(e.colorePersiane)) ? e.colorePersiane : S.pers || null;
  const seed = Math.round((+a.x || 0) * 13 + (+a.z || 0) * 7) + 3;
  const front = facadeMat(st, col, floors, Math.max(1, Math.round(w / 2.6)), pers, e.insegna || '', seed), side = facadeMat(st, col, floors, Math.max(1, Math.round(d / 2.6)), pers, '', seed + 1);
  const top = plain(st === 'grattacielo' ? '#3a4450' : '#8a8478');
  const g = G(); const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, top, front, front]); body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  const R = roofMat(ct), tetto = e.tetto || S.tetto;
  if (tetto === 'falde' || tetto === 'falde_basse' || tetto === 'ripido') { const rh = tetto === 'ripido' ? w * 0.55 : tetto === 'falde' ? w * 0.28 : w * 0.18; const p = prism(w + 0.5, rh, d + 0.5, R); p.position.y = h; g.add(p); }
  else if (tetto === 'mansarda') { const m = new THREE.Mesh(new THREE.CylinderGeometry(Math.SQRT1_2 * 0.82, Math.SQRT1_2, 1, 4, 1), plain(ct, 0.6)); m.rotation.y = Math.PI / 4; m.scale.set(w * 1.0, fh * 0.9, d * 1.0); m.position.y = h + fh * 0.45; m.castShadow = true; g.add(m); for (let i = 0; i < Math.max(1, Math.round(w / 2.6)); i++) { const x = -w / 2 + (i + 0.5) * w / Math.max(1, Math.round(w / 2.6)); g.add(mesh(new THREE.BoxGeometry(0.7, 0.9, 0.4), plain('#e8dfca'), x, h + 0.6, d * 0.42)); g.add(mesh(new THREE.BoxGeometry(0.45, 0.6, 0.02), plain('#1f2630', 0.3), x, h + 0.6, d * 0.42 + 0.21)); } }
  else if (tetto === 'cornicione') g.add(mesh(new THREE.BoxGeometry(w + 0.6, 0.35, d + 0.6), plain(ct === S.ct ? '#d9cbb0' : ct), 0, h + 0.17, 0));
  else if (tetto === 'merli') { const n = Math.max(3, Math.round(w / 0.9)); for (let i = 0; i < n; i++) { if (i % 2) continue; const x = -w / 2 + (i + 0.5) * w / n; [d / 2 - 0.15, -d / 2 + 0.15].forEach(z => g.add(mesh(new THREE.BoxGeometry(w / n, 0.7, 0.3), stoneMat(col), x, h + 0.35, z))); } }
  else if (tetto === 'pagoda') { for (let k = 0; k < 2; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1, 1, 4, 1), plain(ct, 0.6)); r.rotation.y = Math.PI / 4; r.scale.set((w + 1.6 - k * 1.6) * 0.75, 1.1, (d + 1.6 - k * 1.6) * 0.75); r.position.y = h + 0.55 + k * 1.2; r.castShadow = true; g.add(r); } }
  else if (tetto === 'shed') { const n = Math.max(2, Math.round(w / 3)); for (let i = 0; i < n; i++) { const p = prism(d, 1.4, w / n, R); p.rotation.y = Math.PI / 2; p.position.set(-w / 2 + (i + 0.5) * w / n, h, 0); g.add(p); } }
  else if (tetto === 'falsa_facciata') g.add(mesh(new THREE.BoxGeometry(w, 1.4, 0.15), woodMat(col), 0, h + 0.7, d / 2));
  else if (tetto === 'cupola') { const c = new THREE.Mesh(new THREE.SphereGeometry(Math.min(w, d) * 0.4, 24, 12, 0, 6.29, 0, Math.PI / 2), plain(ct, 0.5)); c.position.y = h; c.castShadow = true; g.add(c); }
  else if (tetto === 'piano' || tetto === 'terrazza') g.add(mesh(new THREE.BoxGeometry(w + 0.1, 0.5, d + 0.1), plain(col), 0, h + 0.25, 0));
  if (S.terra === 'portico' || e.portico) { const n = Math.max(2, Math.round(w / 2)); for (let i = 0; i <= n; i++) g.add(C(0.14, 0.16, fh * 0.95, plain('#efe8da'), -w / 2 + i * w / n, 0, d / 2 + 1.2, 14)); g.add(mesh(new THREE.BoxGeometry(w + 0.3, 0.25, 1.6), R, 0, fh * 0.95 + 0.12, d / 2 + 0.75)); }
  if (S.terra === 'veranda') { const n = Math.max(2, Math.round(w / 2.2)); for (let i = 0; i <= n; i++) g.add(C(0.06, 0.06, 2.6, woodMat('#6b4a2a'), -w / 2 + i * w / n, 0, d / 2 + 1.4, 8)); g.add(mesh(new THREE.BoxGeometry(w + 0.3, 0.12, 1.6), woodMat('#6b4a2a'), 0, 2.65, d / 2 + 0.75)); }
  return g;
}

// ------------------------------------------------------------ MONUMENTI
const MONUMENTI = ['duomo_milano', 'colosseo', 'pantheon', 'tempio_greco', 'torre_eiffel', 'torre_pisa', 'big_ben', 'piramide_giza', 'sfinge', 'arco_trionfo', 'colonna_traiana', 'duomo_cupola', 'cattedrale_gotica', 'stonehenge', 'faro', 'mulino_vento', 'acquedotto', 'ponte_romano', 'fontana', 'statua_equestre', 'castello', 'torre_medievale', 'pagoda', 'moschea', 'piramide_maya', 'campanile', 'statua_liberta'];
function archTex(cols, rows, col, opening) {
  return cached('arch' + cols + rows + col + opening, () => {
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, 1024, 512);
    const base = new THREE.Color(col), sh = f => '#' + base.clone().offsetHSL(0, 0, f).getHexString(); const cw = 1024 / cols, rh = 512 / rows;
    for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < 0.5 ? sh(-0.05) : sh(0.05); g.fillRect(Math.random() * 1024, Math.random() * 512, 3, 3); }
    g.globalCompositeOperation = 'destination-out';
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = c * cw + cw * 0.18, w = cw * 0.64, y = r * rh + rh * 0.22, h = rh * 0.7; if (opening === 'finestre' && r === 0) { g.fillRect(c * cw + cw * 0.4, y + h * 0.3, cw * 0.2, h * 0.3); continue; } g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = sh(0.1); for (let r = 1; r < rows; r++) g.fillRect(0, r * rh - 6, 1024, 10);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
  });
}
function colonnade(g, n, rx, rz, h, r, mat, y = 0, ellipse = false) { if (ellipse) { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.add(C(r * 0.9, r, h, mat, Math.cos(a) * rx, y, Math.sin(a) * rz, 12)); } return; } }
function clockTex() { return cached('clocktex', () => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#f4efe0'; g.beginPath(); g.arc(128, 128, 120, 0, 6.3); g.fill(); g.strokeStyle = '#1f1f1f'; g.lineWidth = 8; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.lineWidth = 6; g.beginPath(); g.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke(); } g.lineWidth = 8; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 52); g.moveTo(128, 128); g.lineTo(180, 150); g.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return std('#ffffff', { map: t, roughness: 0.5 }); }); }
function buildMonumento(a, ctx) {
  const m = a.monumento || a.nomeMonumento || 'colosseo', col = (typeof a.colore === 'string' && /^#[0-9a-f]{6}$/i.test(a.colore) && a.colore !== '#6b4329') ? a.colore : null;
  if (m === 'duomo_milano') return buildDuomoMilano();
  const g = G(); const STONE = stoneMat(col || '#d8cbb2'), MARB = marbleMat(col || '#efe9de'), TRAV = stoneMat(col || '#cfc0a0');
  if (m === 'colosseo') {
    const R = 9, Z = 7.5, H = 9; const mat = std('#ffffff', { map: archTex(40, 4, col || '#cdb896', 'archi'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 });
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 80, 1, true, 0, Math.PI * 1.45), mat); outer.scale.z = Z / R; outer.position.y = H / 2; outer.castShadow = true; g.add(outer);
    const low = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H * 0.55, 40, 1, true, Math.PI * 1.45, Math.PI * 0.55), std('#ffffff', { map: archTex(14, 2, col || '#cdb896', 'archi'), alphaTest: 0.5, side: THREE.DoubleSide })); low.scale.z = Z / R; low.position.y = H * 0.275; g.add(low);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.82, R * 0.82, H * 0.8, 60, 1, true), std('#ffffff', { map: archTex(30, 3, '#bfa984', 'archi'), alphaTest: 0.5, side: THREE.DoubleSide })); inner.scale.z = Z / R; inner.position.y = H * 0.4; g.add(inner);
    const arena = new THREE.Mesh(new THREE.CircleGeometry(R * 0.6, 40), plain('#c9b48a', 1)); arena.rotation.x = -Math.PI / 2; arena.scale.y = Z / R; arena.position.y = 0.6; g.add(arena);
  } else if (m === 'pantheon') {
    const rot = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 7, 40), stoneMat(col || '#c9b48a')); rot.position.y = 3.5; rot.castShadow = true; g.add(rot);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.1, 40, 16, 0, 6.29, 0, Math.PI / 2), plain('#9aa0a6', 0.6)); dome.scale.y = 0.6; dome.position.y = 7; g.add(dome);
    for (let i = 0; i < 8; i++) g.add(C(0.38, 0.42, 6.2, MARB, -4.2 + i * 1.2, 0, 7.2, 16));
    g.add(mesh(new THREE.BoxGeometry(9.8, 0.9, 3.6), MARB, 0, 6.65, 7)); const p = prism(10.2, 2.0, 3.6, MARB); p.position.set(0, 7.1, 7); g.add(p);
    g.add(mesh(new THREE.BoxGeometry(9.6, 6.2, 2), stoneMat('#c9b48a'), 0, 3.1, 5.4)); g.add(mesh(new THREE.BoxGeometry(2.4, 4.2, 0.1), plain('#3a2a1e'), 0, 2.1, 6.45));
  } else if (m === 'tempio_greco') {
    for (let k = 0; k < 3; k++) g.add(mesh(new THREE.BoxGeometry(10 - k * 0.6, 0.3, 18 - k * 0.6), MARB, 0, 0.15 + k * 0.3, 0));
    const cy = 0.9, ch = 6; for (let i = 0; i < 6; i++) [-8, 8].forEach(z => g.add(C(0.38, 0.45, ch, MARB, -3.75 + i * 1.5, cy, z, 16))); for (let j = 1; j < 10; j++) [-3.75, 3.75].forEach(x => g.add(C(0.38, 0.45, ch, MARB, x, cy, -8 + j * 1.6, 16)));
    g.add(mesh(new THREE.BoxGeometry(9.2, 1.1, 17.4), MARB, 0, cy + ch + 0.55, 0)); const p = prism(9.6, 1.9, 17.8, MARB); p.position.y = cy + ch + 1.1; g.add(p);
    g.add(mesh(new THREE.BoxGeometry(5.2, 5.5, 11), stoneMat('#d9cdb4'), 0, cy + 2.75, 0));
  } else if (m === 'torre_eiffel') {
    const IR = metalMat(col || '#6b5440'); const H = 30;
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12; const r = 7 * Math.pow(1 - u, 1.8) + 0.6; pts.push(new THREE.Vector3(sx * r * 0.7, u * H * 0.62, sz * r * 0.7)); } g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.55, 6), IR)); });
    [[5.2, 0.5, 10.5], [9.5, 0.35, 5.6]].forEach(([y, t, s]) => g.add(mesh(new THREE.BoxGeometry(s, t, s), IR, 0, y, 0)));
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.25, 6, 24, Math.PI), IR); arch.position.set(0, 1.5, 4.6); g.add(arch); const arch2 = arch.clone(); arch2.rotation.y = Math.PI / 2; arch2.position.set(4.6, 1.5, 0); g.add(arch2);
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.6, H * 0.4, 4, 1), IR); spire.rotation.y = Math.PI / 4; spire.position.y = H * 0.62 + H * 0.2 - 0.5; g.add(spire);
    g.add(mesh(new THREE.BoxGeometry(1.6, 1, 1.6), IR, 0, H * 0.82, 0)); g.add(C(0.06, 0.1, 3, IR, 0, H * 0.84, 0, 6));
  } else if (m === 'torre_pisa' || m === 'campanile') {
    const pisa = m === 'torre_pisa'; const t = G(); const H = pisa ? 18 : 22, R = pisa ? 2.6 : 2.2;
    if (pisa) { const mat = std('#ffffff', { map: archTex(14, 6, col || '#efe9de', 'archi'), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 }); const sh = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 40, 1, true), mat); sh.position.y = H / 2; t.add(sh); t.add(C(R * 0.8, R * 0.8, H, MARB, 0, 0, 0, 30)); for (let k = 0; k <= 6; k++) t.add(C(R + 0.15, R + 0.15, 0.25, MARB, 0, k * H / 6, 0, 40)); t.add(C(R * 0.7, R * 0.7, 2.4, MARB, 0, H, 0, 30)); t.rotation.z = -0.07; }
    else { t.add(mesh(new THREE.BoxGeometry(R * 2, H, R * 2), stoneMat(col || '#a8553a'), 0, H / 2, 0)); [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(([x, z]) => { for (let k = 0; k < 3; k++) t.add(mesh(new THREE.BoxGeometry(x ? 0.1 : 0.7, 1.6, z ? 0.1 : 0.7), plain('#1f2630'), x * (R + 0.02) + (z ? (k - 1) * 0.9 : 0), H - 2.2, z * (R + 0.02) + (x ? (k - 1) * 0.9 : 0))); }); const sp = new THREE.Mesh(new THREE.ConeGeometry(R * 1.5, 5, 4), plain('#7a3a2a')); sp.rotation.y = Math.PI / 4; sp.position.y = H + 2.5; t.add(sp); }
    g.add(t);
  } else if (m === 'big_ben') {
    const H = 26; g.add(mesh(new THREE.BoxGeometry(4, H, 4), stoneMat(col || '#c9b07a'), 0, H / 2, 0));
    for (let k = 0; k < 9; k++) [[0, 2.02], [0, -2.02], [2.02, 0], [-2.02, 0]].forEach(([x, z]) => g.add(mesh(new THREE.BoxGeometry(x ? 0.05 : 0.18, H * 0.75, z ? 0.05 : 0.18), plain('#a88a5a'), x + (z ? (k - 4) * 0.45 : 0), H * 0.4, z + (x ? (k - 4) * 0.45 : 0))));
    g.add(mesh(new THREE.BoxGeometry(5, 5, 5), stoneMat(col || '#c9b07a'), 0, H + 2.5, 0));
    [[0, 2.53, 0], [0, -2.53, Math.PI], [2.53, 0, Math.PI / 2], [-2.53, 0, -Math.PI / 2]].forEach(([x, z, ry]) => { const c = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), clockTex()); c.position.set(x, H + 2.6, z); c.rotation.y = ry; g.add(c); });
    g.add(mesh(new THREE.BoxGeometry(4.2, 3, 4.2), plain('#3a3f45', 0.5), 0, H + 6.5, 0)); const sp = new THREE.Mesh(new THREE.ConeGeometry(3, 8, 4), plain('#3a3f45', 0.5)); sp.rotation.y = Math.PI / 4; sp.position.y = H + 12; g.add(sp); g.add(C(0.08, 0.12, 2, metalMat('#d4a017'), 0, H + 16, 0, 6));
  } else if (m === 'piramide_giza' || m === 'piramide') {
    const p = new THREE.Mesh(new THREE.ConeGeometry(16, 20, 4, 1), std('#ffffff', { map: canvasTex(texCanvas('pietra', col || '#d9c08a', 12), 6, 6), roughness: 1, flatShading: true })); p.rotation.y = Math.PI / 4; p.position.y = 10; p.castShadow = true; g.add(p);
  } else if (m === 'sfinge') {
    const S2 = stoneMat(col || '#d4b483'); const body = new THREE.Mesh(new THREE.BoxGeometry(14, 3.4, 4.4), S2); body.position.set(-2, 1.7, 0); g.add(body); const back = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 10), S2); back.scale.set(1.3, 1, 1); back.position.set(-8, 2, 0); g.add(back);
    [-1.4, 1.4].forEach(z => g.add(mesh(new THREE.BoxGeometry(6, 1.1, 1.3), S2, 6, 0.55, z)));
    const chest = mesh(new THREE.BoxGeometry(3, 5, 4.2), S2, 4, 3, 0); g.add(chest); const head = new THREE.Mesh(new THREE.SphereGeometry(1.5, 20, 14), S2); head.scale.set(1, 1.2, 0.9); head.position.set(4.6, 6.6, 0); g.add(head);
    const nem = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.6, 4, 1, true), S2); nem.rotation.y = Math.PI / 4; nem.position.set(4.1, 6.2, 0); g.add(nem);
  } else if (m === 'arco_trionfo') {
    const W = 10, H = 12, D = 4; const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0);
    const hole = new THREE.Path(); hole.moveTo(-1.8, 0); hole.lineTo(-1.8, 5.5); hole.absarc(0, 5.5, 1.8, Math.PI, 0, true); hole.lineTo(1.8, 0); hole.lineTo(-1.8, 0); s.holes.push(hole);
    [-3.6, 3.6].forEach(x => { const h2 = new THREE.Path(); h2.moveTo(x - 0.8, 0); h2.lineTo(x - 0.8, 3.2); h2.absarc(x, 3.2, 0.8, Math.PI, 0, true); h2.lineTo(x + 0.8, 0); h2.lineTo(x - 0.8, 0); s.holes.push(h2); });
    const geo = new THREE.ExtrudeGeometry(s, { depth: D, bevelEnabled: false }); geo.translate(0, 0, -D / 2); const ar = new THREE.Mesh(geo, MARB); ar.castShadow = true; g.add(ar);
    g.add(mesh(new THREE.BoxGeometry(W + 0.4, 0.5, D + 0.4), MARB, 0, H - 2.6, 0)); [-4.2, -2.7, 2.7, 4.2].forEach(x => [D / 2 + 0.3, -D / 2 - 0.3].forEach(z => g.add(C(0.3, 0.32, H - 3, MARB, x, 0, z, 14))));
  } else if (m === 'colonna_traiana') {
    const t = cached('spiral', () => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const x = cv.getContext('2d'); x.fillStyle = col || '#efe9de'; x.fillRect(0, 0, 256, 1024); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 3; for (let y = -256; y < 1024; y += 40) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y + 64); x.stroke(); } for (let i = 0; i < 600; i++) { x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(Math.random() * 256, Math.random() * 1024, 6, 10); } const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return std('#ffffff', { map: tx, roughness: 0.5 }); });
    g.add(mesh(new THREE.BoxGeometry(4, 4, 4), MARB, 0, 2, 0)); g.add(C(1.6, 1.8, 26, t, 0, 4, 0, 32)); g.add(mesh(new THREE.BoxGeometry(3.6, 0.8, 3.6), MARB, 0, 30.4, 0));
    const st = buildPerson({ genere: 'uomo', abiti: { stile: 'toga', colore: '#8a7a5a' }, pelle: '#8a7a5a' }, null); st.scale.setScalar(2); st.position.y = 30.8; g.add(st);
  } else if (m === 'duomo_cupola') {
    const oct = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 6, 8), MARB); oct.position.y = 3; g.add(oct); const drum = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 3, 8), MARB); drum.position.y = 7.5; g.add(drum);
    const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16; pts.push(new THREE.Vector2(6 * Math.cos(u * Math.PI / 2.1) + 0.001, 9 * Math.sin(u * Math.PI / 2.1))); } const dome = new THREE.Mesh(new THREE.LatheGeometry(pts, 8), roofMat('#b5562f')); dome.position.y = 9; dome.castShadow = true; g.add(dome);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; const rib = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(Math.cos(a) * p.x * 1.02, p.y + 9, Math.sin(a) * p.x * 1.02))), 16, 0.18, 6), plain('#f4f1ea')); g.add(rib); }
    g.add(C(0.9, 1.1, 2.6, MARB, 0, 17.6, 0, 8)); g.add(mesh(new THREE.SphereGeometry(0.45, 12, 8), metalMat('#d4a017'), 0, 20.7, 0));
  } else if (m === 'cattedrale_gotica') {
    const S2 = stoneMat(col || '#b8b0a0'); g.add(mesh(new THREE.BoxGeometry(10, 12, 20), S2, 0, 6, -6)); const roof = prism(10.5, 6, 20, plain('#4b5563', 0.6)); roof.position.set(0, 12, -6); g.add(roof);
    [-4, 4].forEach(x => { g.add(mesh(new THREE.BoxGeometry(4.4, 22, 4.4), S2, x, 11, 4.6)); for (let k = 0; k < 2; k++) g.add(mesh(new THREE.BoxGeometry(1, 4.2, 0.1), plain('#1f2630'), x, 15 + k * 0, 6.85)); });
    g.add(mesh(new THREE.BoxGeometry(4, 18, 4.2), S2, 0, 9, 4.6));
    const rose = cached('rose', () => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); for (let i = 0; i < 16; i++) { x.fillStyle = ['#1e3a8a', '#b91c1c', '#ca8a04', '#15803d'][i % 4]; x.beginPath(); x.moveTo(128, 128); x.arc(128, 128, 120, i / 16 * 6.28, (i + 1) / 16 * 6.28); x.fill(); } x.strokeStyle = '#2a2a2a'; x.lineWidth = 6; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + Math.cos(i / 16 * 6.28) * 120, 128 + Math.sin(i / 16 * 6.28) * 120); x.stroke(); } x.beginPath(); x.arc(128, 128, 40, 0, 6.3); x.stroke(); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return std('#ffffff', { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 0.25 }); });
    const rw = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), rose); rw.position.set(0, 12, 6.72); g.add(rw);
    const portal = new THREE.Shape(); portal.moveTo(-1.4, 0); portal.lineTo(-1.4, 3); portal.quadraticCurveTo(-1.4, 5.5, 0, 6); portal.quadraticCurveTo(1.4, 5.5, 1.4, 3); portal.lineTo(1.4, 0); const pm = new THREE.Mesh(new THREE.ShapeGeometry(portal), plain('#3a2a1e')); pm.position.set(0, 0, 6.72); g.add(pm);
    [-4, 4].forEach(x => { const sp = new THREE.Mesh(new THREE.ConeGeometry(2.4, 7, 8), plain('#5b6573', 0.6)); sp.position.set(x, 25.5, 4.6); g.add(sp); });
  } else if (m === 'stonehenge') {
    const S2 = rockMat(col || '#8a8478'); const n = 14; for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2; const st = mesh(new THREE.BoxGeometry(1.1, 4.2, 2), S2, Math.cos(an) * 7, 2.1, Math.sin(an) * 7); st.rotation.y = -an; g.add(st); if (i % 2 === 0) { const l = mesh(new THREE.BoxGeometry(1, 0.8, 3.4), S2, Math.cos(an + Math.PI / n) * 7, 4.6, Math.sin(an + Math.PI / n) * 7); l.rotation.y = -an - Math.PI / n; g.add(l); } }
    for (let i = 0; i < 5; i++) { const an = Math.PI * (0.2 + i * 0.3); g.add(mesh(new THREE.BoxGeometry(1.2, 5.5, 2.2), S2, Math.cos(an) * 3.5, 2.75, Math.sin(an) * 3.5)); }
  } else if (m === 'faro') {
    const n = 6; for (let k = 0; k < n; k++) g.add(C(2.2 - k * 0.2, 2.4 - k * 0.2, 3, plain(k % 2 ? '#b91c1c' : '#f4f4f4'), 0, k * 3, 0, 24));
    g.add(C(1.2, 1.2, 2, std('#fff6c0', { emissive: '#ffe680', emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }), 0, n * 3, 0, 16)); g.add(mesh(new THREE.ConeGeometry(1.6, 1.6, 16), plain('#1f2937'), 0, n * 3 + 2.8, 0));
  } else if (m === 'mulino_vento') {
    g.add(C(1.6, 2.6, 8, stoneMat(col || '#e8e0cc'), 0, 0, 0, 16)); g.add(mesh(new THREE.ConeGeometry(2, 2.2, 16), plain('#6b4a2a'), 0, 9.1, 0));
    const hub = G(); hub.position.set(0, 8, 1.9); g.add(hub); for (let i = 0; i < 4; i++) { const b = mesh(new THREE.BoxGeometry(0.9, 6, 0.08), woodMat('#d9c4a0'), 0, 3.2, 0); const arm = G(); arm.rotation.z = i * Math.PI / 2; arm.add(b); hub.add(arm); }
    if (ctx && ctx.updaters) ctx.updaters.push(dt => { if (!ENGINE.still) hub.rotation.z += dt * 0.6; });
  } else if (m === 'acquedotto' || m === 'ponte_romano') {
    const n = m === 'acquedotto' ? 7 : 4, tiers = m === 'acquedotto' ? 2 : 1, sp = 5, H = 7; const S2 = stoneMat(col || '#c9a27a');
    for (let t = 0; t < tiers; t++) { const s = new THREE.Shape(); const W = n * sp; s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); s.lineTo(W / 2, H); s.lineTo(-W / 2, H); s.lineTo(-W / 2, 0); for (let i = 0; i < n; i++) { const cx = -W / 2 + (i + 0.5) * sp; const hp = new THREE.Path(); hp.moveTo(cx - sp * 0.36, 0); hp.lineTo(cx - sp * 0.36, H * 0.55); hp.absarc(cx, H * 0.55, sp * 0.36, Math.PI, 0, true); hp.lineTo(cx + sp * 0.36, 0); hp.lineTo(cx - sp * 0.36, 0); s.holes.push(hp); } const geo = new THREE.ExtrudeGeometry(s, { depth: 2.2, bevelEnabled: false }); geo.translate(0, t * H, -1.1); const ms = new THREE.Mesh(geo, S2); ms.castShadow = true; g.add(ms); }
    if (m === 'ponte_romano') { const w = new THREE.Mesh(new THREE.PlaneGeometry(n * sp + 10, 10), std('#2f6f8a', { roughness: 0.1, transparent: true, opacity: 0.85 })); w.rotation.x = -Math.PI / 2; w.position.y = 0.4; g.add(w); }
  } else if (m === 'fontana') {
    const S2 = marbleMat(col || '#efe9de'); const basin = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.8, 8), S2); basin.position.y = 0.4; g.add(basin);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 2.8, 0.05, 8), std('#3b82c4', { roughness: 0.05, transparent: true, opacity: 0.8 })); water.position.y = 0.72; g.add(water);
    g.add(C(0.4, 0.6, 2, S2, 0, 0.7, 0, 16)); g.add(C(1.2, 0.5, 0.4, S2, 0, 2.6, 0, 16)); g.add(C(0.15, 0.25, 1, S2, 0, 3, 0, 12));
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.4, 16, 1, true), std('#bfe3ff', { transparent: true, opacity: 0.5, side: THREE.DoubleSide })); jet.rotation.x = Math.PI; jet.position.y = 3.6; g.add(jet);
    if (ctx && ctx.updaters) ctx.updaters.push((dt, t) => { if (!ENGINE.still) jet.scale.y = 1 + Math.sin(t * 6) * 0.06; });
  } else if (m === 'statua_equestre') {
    g.add(mesh(new THREE.BoxGeometry(2.4, 2.6, 4), MARB, 0, 1.3, 0)); const hs = buildQuadruped(SPECIE.cavallo, { colore: col || '#5a6a5a' }, null); hs.position.y = 2.6; hs.rotation.y = -Math.PI / 2; g.add(hs);
    const rider = buildPerson({ genere: 'uomo', abiti: { stile: 'armatura', colore: col || '#5a6a5a', colore2: col || '#5a6a5a' }, pelle: col || '#5a6a5a', posa: 'indica', capelli: { colore: col || '#5a6a5a' } }, null); rider.position.set(0, 3.6, 0.1); rider.rotation.y = -Math.PI / 2; rider.scale.setScalar(0.95); g.add(rider);
  } else if (m === 'castello' || m === 'torre_medievale') {
    const S2 = stoneMat(col || '#9a9080'); const crenel = (x, z, w, y, rot) => { for (let i = 0; i < Math.round(w / 0.8); i += 2) { const b = mesh(new THREE.BoxGeometry(0.5, 0.6, 0.5), S2, 0, y, 0); const off = -w / 2 + i * 0.8 + 0.25; if (rot) { b.position.set(x, y, z + off); } else b.position.set(x + off, y, z); g.add(b); } };
    if (m === 'castello') { const W = 18, Hh = 5; [[0, -W / 2, W, 0], [0, W / 2, W, 0], [-W / 2, 0, W, 1], [W / 2, 0, W, 1]].forEach(([x, z, w, rot]) => { g.add(mesh(new THREE.BoxGeometry(rot ? 1 : w, Hh, rot ? w : 1), S2, x, Hh / 2, z)); crenel(x, z, w, Hh + 0.3, rot); }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { g.add(C(1.8, 2, 8, S2, sx * W / 2, 0, sz * W / 2, 16)); g.add(mesh(new THREE.ConeGeometry(2.3, 3, 16), plain('#5b6573'), sx * W / 2, 9.5, sz * W / 2)); }); g.add(mesh(new THREE.BoxGeometry(6, 12, 6), S2, 0, 6, 0)); crenel(0, 3, 6, 12.3, 0); crenel(0, -3, 6, 12.3, 0); g.add(mesh(new THREE.BoxGeometry(2.6, 3.6, 0.2), woodMat('#4a3220'), 0, 1.8, W / 2 + 0.52)); }
    else { g.add(mesh(new THREE.BoxGeometry(4, 16, 4), S2, 0, 8, 0)); crenel(0, 2, 4, 16.3, 0); crenel(0, -2, 4, 16.3, 0); crenel(2, 0, 4, 16.3, 1); crenel(-2, 0, 4, 16.3, 1); for (let k = 1; k < 4; k++) g.add(mesh(new THREE.BoxGeometry(0.4, 1.2, 0.05), plain('#1f2630'), 0, k * 4, 2.03)); }
  } else if (m === 'pagoda') {
    for (let k = 0; k < 5; k++) { const s = 6 - k * 0.9; g.add(mesh(new THREE.BoxGeometry(s * 0.7, 2, s * 0.7), plain(col || '#b91c1c', 0.7), 0, k * 2.6 + 1, 0)); const r = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.3, s * 0.78, 0.8, 4), plain('#2f3a40', 0.6)); r.rotation.y = Math.PI / 4; r.position.y = k * 2.6 + 2.4; g.add(r); }
    g.add(C(0.06, 0.12, 3, metalMat('#d4a017'), 0, 13.5, 0, 6));
  } else if (m === 'moschea') {
    const W2 = plain(col || '#f1e9da'); g.add(mesh(new THREE.BoxGeometry(10, 6, 10), W2, 0, 3, 0)); g.add(C(3.6, 3.6, 1.5, W2, 0, 6, 0, 24)); const d = new THREE.Mesh(new THREE.SphereGeometry(3.8, 32, 16, 0, 6.29, 0, Math.PI / 2), plain('#2f7a8a', 0.4)); d.scale.y = 1.2; d.position.y = 7.5; g.add(d);
    [[-6, -6], [6, -6]].forEach(([x, z]) => { g.add(C(0.6, 0.7, 16, W2, x, 0, z, 16)); g.add(C(0.9, 0.9, 0.5, W2, x, 12, z, 16)); g.add(mesh(new THREE.ConeGeometry(0.7, 2, 16), plain('#2f7a8a'), x, 17, z)); });
  } else if (m === 'piramide_maya') {
    const S2 = stoneMat(col || '#b8a88a'); for (let k = 0; k < 6; k++) g.add(mesh(new THREE.BoxGeometry(18 - k * 2.6, 2, 18 - k * 2.6), S2, 0, k * 2 + 1, 0)); g.add(mesh(new THREE.BoxGeometry(4, 1, 18), S2, 0, 6, 0)); g.add(mesh(new THREE.BoxGeometry(4, 3.2, 4), S2, 0, 13.6, 0)); g.add(mesh(new THREE.BoxGeometry(1, 2, 0.1), plain('#1f1a14'), 0, 13, 2.05));
  } else if (m === 'statua_liberta') {
    g.add(mesh(new THREE.BoxGeometry(5, 8, 5), stoneMat('#c9c0a8'), 0, 4, 0)); const p = buildPerson({ genere: 'donna', abiti: { stile: 'abito_lungo', colore: '#6fa58e', colore2: '#6fa58e' }, pelle: '#6fa58e', capelli: { colore: '#6fa58e', stile: 'raccolti' }, copricapo: 'corona', coloreCopricapo: '#6fa58e', posa: 'saluta', attrezzo: 'libro' }, null); p.scale.setScalar(5); p.position.y = 8; g.add(p);
  }
  return g;
}


// ---- Duomo di Milano, a grandezza reale (m): facciata a capanna, selva di guglie, tiburio e Madonnina
function duomoFacadeTex() {
  return cached('duomoFac', () => {
    const W = 1024, H = 860, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = '#efe5dd'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(210,190,180,.35)' : 'rgba(255,255,255,.35)'; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    const sx = W / 67, sy = H / 56, X = x => (x + 33.5) * sx, Y = y => H - y * sy;
    // portali (5) con timpano barocco
    [[-26, 3.6, 9], [-13, 3.6, 9], [0, 5.2, 12.5], [13, 3.6, 9], [26, 3.6, 9]].forEach(([x, w, h]) => {
      g.fillStyle = '#e4d6ca'; g.fillRect(X(x - w / 2 - 1.4), Y(h + 2.2), (w + 2.8) * sx, (h + 2.2) * sy);
      g.fillStyle = '#5a4630'; g.fillRect(X(x - w / 2), Y(h), w * sx, h * sy); g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(X(x - w / 2), Y(h * k / 4)); g.lineTo(X(x + w / 2), Y(h * k / 4)); g.stroke(); }
      g.fillStyle = '#e8dccf'; g.beginPath(); g.moveTo(X(x - w / 2 - 1.8), Y(h + 2.2)); g.lineTo(X(x), Y(h + 5.5)); g.lineTo(X(x + w / 2 + 1.8), Y(h + 2.2)); g.fill(); g.strokeStyle = '#c9b8a8'; g.stroke();
    });
    // finestre barocche sopra i portali e finestre gotiche più in alto
    [-26, -13, 0, 13, 26].forEach(x => { g.fillStyle = '#4a5a6a'; g.fillRect(X(x - 1.6), Y(21), 3.2 * sx, 5 * sy); g.fillStyle = '#e8dccf'; g.beginPath(); g.moveTo(X(x - 2.4), Y(21)); g.lineTo(X(x), Y(23.5)); g.lineTo(X(x + 2.4), Y(21)); g.fill(); });
    [-13, 0, 13].forEach(x => { const w = x ? 3.2 : 4.4, h = x ? 9 : 12; g.fillStyle = '#3a4a5c'; g.beginPath(); g.moveTo(X(x - w / 2), Y(26)); g.lineTo(X(x - w / 2), Y(26 + h)); g.quadraticCurveTo(X(x - w / 2), Y(26 + h + w * 0.8), X(x), Y(26 + h + w)); g.quadraticCurveTo(X(x + w / 2), Y(26 + h + w * 0.8), X(x + w / 2), Y(26 + h)); g.lineTo(X(x + w / 2), Y(26)); g.fill(); g.strokeStyle = '#cdbcae'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(x), Y(26)); g.lineTo(X(x), Y(26 + h + w * 0.7)); g.stroke(); });
    // trafori gotici sui bordi inclinati
    g.strokeStyle = '#d8c8ba'; g.lineWidth = 2; for (let k = 0; k < 40; k++) { const x = -33 + k * 1.65; g.beginPath(); g.arc(X(x), Y(30.5), 0.6 * sx, Math.PI, 0); g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}
function duomoSideTex(nWin, hgt) {
  return cached('duomoSide' + nWin + hgt, () => {
    const W = 1024, H = 256, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#ece2da'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4000; i++) { g.fillStyle = 'rgba(205,185,175,.3)'; g.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    const bw = W / nWin; for (let i = 0; i < nWin; i++) { const x = i * bw; g.fillStyle = '#dccfc3'; g.fillRect(x, 0, bw * 0.12, H); const wx = x + bw * 0.32, ww = bw * 0.36; g.fillStyle = '#3a4a5c'; g.beginPath(); g.moveTo(wx, H * 0.92); g.lineTo(wx, H * 0.35); g.quadraticCurveTo(wx, H * 0.15, wx + ww / 2, H * 0.1); g.quadraticCurveTo(wx + ww, H * 0.15, wx + ww, H * 0.35); g.lineTo(wx + ww, H * 0.92); g.fill(); g.strokeStyle = '#cdbcae'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ww / 2, H * 0.92); g.lineTo(wx + ww / 2, H * 0.2); g.stroke(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
  });
}
function buildDuomoMilano() {
  const g = G(); const M = cached('duoM', () => std('#ffffff', { map: canvasTex(texCanvas('marmo', '#efe5dd', 10), 4, 4), roughness: 0.45 })), ROOF = plain('#d9cdc2', 0.6), GOLD = metalMat('#e0b020');
  const L = 150, zF = 60; // facciata a z = +60, abside a z = -90
  const box = (w, h, d, x, y, z, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || M); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const sideMat = (n, h) => std('#ffffff', { map: duomoSideTex(n, h), roughness: 0.5 });
  // navate: esterne 25 m, intermedie 35 m, centrale 45 m; transetto
  const sm = sideMat(18, 25); box(67, 25, L, 0, 0, zF - L / 2, [sm, sm, ROOF, ROOF, M, M]);
  box(42, 35, L - 6, 0, 0, zF - 3 - (L - 6) / 2, [sideMat(16, 10), sideMat(16, 10), ROOF, ROOF, M, M]);
  box(17, 45, L - 10, 0, 0, zF - 5 - (L - 10) / 2, [sideMat(14, 10), sideMat(14, 10), ROOF, ROOF, M, M]);
  box(93, 30, 34, 0, 0, -40, [sideMat(6, 30), sideMat(6, 30), ROOF, ROOF, sideMat(10, 30), sideMat(10, 30)]);
  const aps = new THREE.Mesh(new THREE.CylinderGeometry(33, 33, 30, 10, 1, false, Math.PI / 2, Math.PI), M); aps.position.set(0, 15, -90); g.add(aps);
  // tetti a terrazza leggermente inclinati
  const roofC = prism(17.5, 4, L - 10, ROOF); roofC.position.set(0, 45, zF - 5 - (L - 10) / 2); g.add(roofC);
  // facciata a capanna
  const s = new THREE.Shape(); [[-33.5, 0], [33.5, 0], [33.5, 30], [21, 30], [21, 38], [8.5, 38], [0, 56], [-8.5, 38], [-21, 38], [-21, 30], [-33.5, 30]].forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
  const fg = new THREE.ShapeGeometry(s); const pos = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 33.5) / 67, pos.getY(i) / 56);
  const fac = new THREE.Mesh(fg, std('#ffffff', { map: duomoFacadeTex(), roughness: 0.5 })); fac.position.z = zF + 0.6; g.add(fac);
  const back = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }), M); back.position.z = zF - 0.6; g.add(back);
  // contrafforti della facciata con guglie (6) che superano il profilo
  const spireAt = (x, y, z, h, r) => { const sh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, h, 8), M); sh.position.set(x, y + h / 2, z); g.add(sh); const cn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.8, h * 0.55, 8), M); cn.position.set(x, y + h + h * 0.27, z); g.add(cn); const st = new THREE.Mesh(new THREE.CapsuleGeometry(r * 0.28, r * 0.8, 4, 8), M); st.position.set(x, y + h + h * 0.55 + r * 0.6, z); g.add(st); };
  [-33.5, -21, -8.5, 8.5, 21, 33.5].forEach((x, i) => { const top = Math.abs(x) > 30 ? 30 : Math.abs(x) > 15 ? 38 : 44; box(2.6, top, 2.2, x, 0, zF + 1.4); spireAt(x, top, zF + 1.4, 9, 1.2); });
  // selva di guglie lungo i bordi dei tetti (istanziate)
  const pts = []; const edge = (xs, y, z0, z1, step) => xs.forEach(x => { for (let z = z0; z >= z1; z -= step) pts.push([x, y, z]); });
  edge([-33, 33], 25, zF - 6, zF - L + 6, 7.5); edge([-21, 21], 35, zF - 8, zF - L + 10, 7.5); edge([-46, 46], 30, -24, -56, 8); edge([-8.5, 8.5], 45, zF - 10, zF - L + 14, 10);
  for (let a = 0; a < 7; a++) { const an = Math.PI * (a / 6); pts.push([Math.cos(an) * 33, 30, -90 - Math.sin(an) * 33]); }
  const shaftG = new THREE.CylinderGeometry(0.7, 0.9, 1, 8), coneG = new THREE.ConeGeometry(0.75, 1, 8), statG = new THREE.CapsuleGeometry(0.28, 0.7, 4, 8);
  g.add(instanced(shaftG, M, pts, ([x, y, z]) => ({ x, y: y + 4.5, z, sx: 1, sy: 9, sz: 1 }))); g.add(instanced(coneG, M, pts, ([x, y, z]) => ({ x, y: y + 11, z, sx: 1, sy: 4, sz: 1 }))); g.add(instanced(statG, M, pts, ([x, y, z]) => ({ x, y: y + 13.6, z, sx: 1, sy: 1, sz: 1 })));
  // archi rampanti
  [[-27, 25], [27, 25], [-14, 35], [14, 35]].forEach(([x, y]) => { for (let z = zF - 10; z > zF - L + 10; z -= 15) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 9), M); b.position.set(x, y + 4, z); b.rotation.set(0, Math.PI / 2, x < 0 ? 0.6 : -0.6); g.add(b); } });
  // tiburio ottagonale e guglia maggiore con la Madonnina
  const tib = new THREE.Mesh(new THREE.CylinderGeometry(10, 11, 20, 8), std('#ffffff', { map: duomoSideTex(8, 20), roughness: 0.5 })); tib.position.set(0, 55, -40); g.add(tib);
  for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; spireAt(Math.cos(an) * 11, 63, -40 + Math.sin(an) * 11, 8, 0.9); }
  const sp = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 4.5, 34, 8), M); sp.position.set(0, 82, -40); g.add(sp);
  const sp2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 6, 8), M); sp2.position.set(0, 102, -40); g.add(sp2);
  const mad = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.4, 6, 10), GOLD); mad.position.set(0, 106.5, -40); g.add(mad);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.12, 6, 16), GOLD); halo.position.set(0, 108.4, -40); g.add(halo);
  g.userData.realScale = true; return g;
}

// ---- arredo urbano e catalogo città
addFurn({
  edificio: (c, ctx, a) => buildEdificio(a || {}),
  monumento: (c, ctx, a) => buildMonumento(a || {}, ctx),
  bancarella: c => { const g = G(); [[-0.9, -0.5], [0.9, -0.5], [-0.9, 0.5], [0.9, 0.5]].forEach(([x, z]) => g.add(C(0.04, 0.04, 2.2, woodMat('#6b4a2a'), x, 0, z, 6))); g.add(mesh(new THREE.BoxGeometry(2, 0.08, 1.1), woodMat('#8a6a3a'), 0, 0.9, 0, { surface: 1 })); const tl = prism(2.3, 0.5, 1.4, plain(c === '#6b4329' ? '#c2410c' : c, 0.9)); tl.position.y = 2.2; g.add(tl); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.SphereGeometry(0.09, 8, 6), plain(['#dc2626', '#f59e0b', '#16a34a'][i % 3]), -0.7 + i * 0.28, 1.0, (i % 2 - 0.5) * 0.4)); return g; },
  fontanella: c => { const g = G(); g.add(C(0.15, 0.18, 1, metalMat('#2f5a3a'), 0, 0, 0, 10)); g.add(mesh(new THREE.BoxGeometry(0.3, 0.05, 0.4), metalMat('#2f5a3a'), 0, 0.05, 0.2)); return g; },
  semaforo: c => { const g = G(); g.add(C(0.06, 0.06, 3, metalMat('#3a3f45'), 0, 0, 0, 8)); g.add(mesh(new THREE.BoxGeometry(0.3, 0.8, 0.25), plain('#1f2329'), 0, 3.1, 0)); ['#ef4444', '#f59e0b', '#22c55e'].forEach((cc, i) => g.add(mesh(new THREE.SphereGeometry(0.08, 10, 8), std(cc, { emissive: cc, emissiveIntensity: i === 2 ? 1 : 0.1 }), 0, 3.35 - i * 0.24, 0.13))); return g; },
  automobile: c => { const col = c === '#6b4329' ? '#b91c1c' : c; const g = G(); g.add(mesh(new THREE.BoxGeometry(4, 0.7, 1.8), std(col, { roughness: 0.3, metalness: 0.5 }), 0, 0.6, 0)); g.add(mesh(new THREE.BoxGeometry(2.2, 0.6, 1.6), glassMat('#9fb8c8'), -0.2, 1.2, 0)); [[-1.3, 0.9], [1.3, 0.9], [-1.3, -0.9], [1.3, -0.9]].forEach(([x, z]) => g.add(mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.25, 16), plain('#1a1a1a'), x, 0.33, z, { rx: Math.PI / 2 }))); return g; },
  carrozza: c => { const g = G(); g.add(mesh(new THREE.BoxGeometry(2, 1.4, 1.3), woodMat(c === '#6b4329' ? '#2a1d14' : c), 0, 1.3, 0)); [[-0.8, 0.7], [0.8, 0.7], [-0.8, -0.7], [0.8, -0.7]].forEach(([x, z]) => g.add(mesh(new THREE.TorusGeometry(0.5, 0.05, 6, 16), woodMat('#6b4a2a'), x, 0.5, z))); g.add(mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), woodMat('#6b4a2a'), 1.7, 0.7, 0.3)); g.add(mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), woodMat('#6b4a2a'), 1.7, 0.7, -0.3)); return g; },
  gondola: c => { const g = G(); const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 10), plain('#111111', 0.3)); b.scale.set(5, 0.35, 0.7); b.position.y = 0.3; g.add(b); g.add(mesh(new THREE.BoxGeometry(0.1, 0.6, 0.4), metalMat('#d9d9d9'), 4.8, 0.7, 0)); return g; },
  cabina_telefonica: c => { const g = G(); g.add(mesh(new THREE.BoxGeometry(1, 2.5, 1), plain('#c1121f', 0.5), 0, 1.25, 0)); g.add(mesh(new THREE.BoxGeometry(0.8, 1.6, 1.02), glassMat(), 0, 1.3, 0)); g.add(mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), plain('#c1121f', 0.5), 0, 2.6, 0)); return g; },
  albero_viale: c => { const g = G(); g.add(C(0.12, 0.16, 2.6, barkMat('#4a3220'), 0, 0, 0, 7)); g.add(mesh(new THREE.SphereGeometry(1.3, 12, 10), leafMat('#3f7a3a'), 0, 3.3, 0)); g.add(mesh(new THREE.BoxGeometry(1.2, 0.1, 1.2), plain('#6b6b6b'), 0, 0.05, 0)); return g; },
  marciapiede: c => { const g = G(); g.add(mesh(new THREE.BoxGeometry(6, 0.15, 2), std('#ffffff', { map: canvasTex(texCanvas('piastrelle', '#b8b4ac', 3), 3, 1) }), 0, 0.075, 0, { surface: 1 })); return g; }
});
Object.assign(FURN_NAMES.Italiano, { edificio: 'Edificio', monumento: 'Monumento', bancarella: 'Bancarella', fontanella: 'Fontanella', semaforo: 'Semaforo', automobile: 'Automobile', carrozza: 'Carrozza', gondola: 'Gondola', cabina_telefonica: 'Cabina telefonica', albero_viale: 'Albero del viale', marciapiede: 'Marciapiede' });
Object.assign(FURN_NAMES.Inglese, { edificio: 'Building', monumento: 'Monument', bancarella: 'Market stall', fontanella: 'Drinking fountain', semaforo: 'Traffic light', automobile: 'Car', carrozza: 'Carriage', gondola: 'Gondola', cabina_telefonica: 'Phone box', albero_viale: 'Street tree', marciapiede: 'Pavement' });
const MON_NAMES = { duomo_milano: 'Duomo di Milano', colosseo: 'Colosseo', pantheon: 'Pantheon', tempio_greco: 'Tempio greco', torre_eiffel: 'Torre Eiffel', torre_pisa: 'Torre di Pisa', big_ben: 'Big Ben', piramide_giza: 'Piramide di Giza', sfinge: 'Sfinge', arco_trionfo: 'Arco di trionfo', colonna_traiana: 'Colonna Traiana', duomo_cupola: 'Cupola del Duomo', cattedrale_gotica: 'Cattedrale gotica', stonehenge: 'Stonehenge', faro: 'Faro', mulino_vento: 'Mulino a vento', acquedotto: 'Acquedotto romano', ponte_romano: 'Ponte romano', fontana: 'Fontana', statua_equestre: 'Statua equestre', castello: 'Castello', torre_medievale: 'Torre medievale', pagoda: 'Pagoda', moschea: 'Moschea', piramide_maya: 'Piramide maya', campanile: 'Campanile', statua_liberta: 'Statua della Libertà' };

// ---- monumenti ed edifici di sfondo, fuori dall'area di gioco
// fattore per portare ogni monumento alle dimensioni reali quando sta sullo sfondo
const MON_REAL = { colosseo: 9, pantheon: 3.4, tempio_greco: 3.4, torre_eiffel: 10.5, torre_pisa: 3.1, big_ben: 2.3, piramide_giza: 7, piramide: 7, sfinge: 5, arco_trionfo: 3.5, colonna_traiana: 1.1, duomo_cupola: 5.3, cattedrale_gotica: 2.5, stonehenge: 1.3, faro: 1.6, mulino_vento: 1.2, acquedotto: 2.5, ponte_romano: 2, fontana: 1, statua_equestre: 1.3, castello: 2.5, torre_medievale: 2.5, pagoda: 2.2, moschea: 3, piramide_maya: 2, campanile: 2.2, statua_liberta: 5.4, duomo_milano: 1 };
function buildSfondo(ctx, list) {
  const { W, D, root } = ctx; const dirs = { N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0], NE: [0.7, -0.7], NO: [-0.7, -0.7], SE: [0.7, 0.7], SO: [-0.7, 0.7] };
  (Array.isArray(list) ? list : []).slice(0, 8).forEach((it, i) => {
    const dv = dirs[it.direzione] || dirs.N;
    const g = it.monumento ? buildMonumento({ monumento: it.monumento, colore: it.colore }, ctx) : buildEdificio({ edificio: it.edificio || it, x: i, z: i });
    g.rotation.y = Math.atan2(-dv[0], -dv[1]) + (+it.rotazioneY || 0); g.scale.setScalar((it.monumento ? (MON_REAL[it.monumento] || 1) : 1) * clamp(+it.scala || 1, 0.5, 1.6));
    g.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(g); const rad = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2;
    const dist = Math.max(+it.distanza || 0, Math.max(W, D) / 2 + 14 + rad);
    g.position.set(dv[0] * dist + (+it.spostamento || 0) * -dv[1], 0, dv[1] * dist + (+it.spostamento || 0) * dv[0]);
    if (ctx.floor) { const rc = new THREE.Raycaster(new V3(g.position.x, 200, g.position.z), new V3(0, -1, 0)); const h = rc.intersectObject(ctx.floor)[0]; if (h) g.position.y = Math.min(h.point.y, 2); }
    root.add(g);
  });
}

// ======================================================================
// NATURA: mare, lago e fiume dentro la scena (con spiaggia, onde,
// riva opposta), montagna e campagna: elementi dedicati.
// ======================================================================
const WATER_OK = new Set(['barca', 'barca_vela', 'canoa', 'boa', 'molo', 'scoglio', 'gondola', 'animale', 'rete_pesca']);
const ACQUA_TIPI = ['mare', 'lago', 'fiume'];
function setupWater(ctx, spec) {
  const aq = spec.acqua; ctx.water = null; ctx.inWater = null; ctx.wetZone = null; ctx.waterY = null; ctx.toShore = null; ctx.staticColliders = [];
  if (!aq || !ACQUA_TIPI.includes(aq.tipo)) return;
  const { W, D } = ctx; const lato = ['N', 'S', 'E', 'O'].includes(aq.lato) ? aq.lato : 'N';
  const along = lato === 'N' || lato === 'S'; const edge = along ? D / 2 : W / 2; const span = along ? W : D;
  const wIn = clamp(+aq.larghezza || 5, 2, edge); const s0 = edge - wIn;
  const s1 = aq.tipo === 'fiume' ? edge + clamp(+aq.larghezzaFiume || 6, 3, 14) : aq.tipo === 'lago' ? edge + 34 : Infinity;
  const sOf = (x, z) => lato === 'N' ? -z : lato === 'S' ? z : lato === 'E' ? x : -x;
  const W2 = { tipo: aq.tipo, lato, s0, s1, edge, along, span, colore: /^#[0-9a-f]{6}$/i.test(aq.colore || '') ? aq.colore : aq.tipo === 'mare' ? '#1f6f9a' : aq.tipo === 'lago' ? '#2f6a7a' : '#3a7a8a' };
  ctx.water = W2;
  ctx.inWater = (x, z) => { const s = sOf(x, z); return s > s0 + 0.15 && s < s1 - 0.15; };
  ctx.wetZone = (x, z) => { const s = sOf(x, z); return s > s0 - 0.6 && s < s1 + 0.6; };
  ctx.waterY = (x, z, y) => { const s = sOf(x, z); if (s < s0 - 1.2) return y; if (s < s1) { const k = smooth01((s - (s0 - 1.2)) / 2.4); return y * (1 - k) - 1.1 * k; } const k = smooth01((s - s1) / 3); return -1.1 * (1 - k) + (y + 0.25) * k; };
  // collisione: non si cammina in acqua
  const lo = s0 + 0.35, hi = Math.min(s1, edge + 0.5); const B = new THREE.Box3();
  if (lato === 'N') B.set(new V3(-W, 0, -hi), new V3(W, 3, -lo)); else if (lato === 'S') B.set(new V3(-W, 0, lo), new V3(W, 3, hi)); else if (lato === 'E') B.set(new V3(lo, 0, -D), new V3(hi, 3, D)); else B.set(new V3(-hi, 0, -D), new V3(-lo, 3, D));
  ctx.staticColliders.push(B);
  // gli elementi finiti in acqua tornano a riva (tranne barche, moli, boe…)
  ctx.toShore = g => { if (WATER_OK.has(g.userData.tipo)) return; const b = boxXZ(g); const c = b.getCenter(new V3()); if (!ctx.wetZone(c.x, c.z)) return; const half = along ? (b.max.z - b.min.z) / 2 : (b.max.x - b.min.x) / 2; const target = s0 - 0.8 - half; const cur = sOf(g.position.x, g.position.z); const dlt = target - cur; if (lato === 'N') g.position.z -= dlt; else if (lato === 'S') g.position.z += dlt; else if (lato === 'E') g.position.x += dlt; else g.position.x -= dlt; };
}
function waterNormalTex() {
  return cached('waterNrm', () => {
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); const img = g.createImageData(N, N); const h = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N * Math.PI * 2, v = y / N * Math.PI * 2; h[y * N + x] = Math.sin(u * 3 + Math.sin(v * 2)) * 0.5 + Math.sin(v * 5 + u) * 0.3 + Math.sin((u + v) * 7) * 0.15; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; const l = Math.hypot(dx, dy, 0.6); const i = (y * N + x) * 4; img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (0.6 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0); const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  });
}
function buildWater(ctx, spec) {
  const w = ctx.water, { W, D, root } = ctx; const far = w.s1 === Infinity ? w.edge + 140 : w.s1 + 0.8; const len = far - (w.s0 - 0.4), mid = (far + w.s0 - 0.4) / 2, wide = w.span + 200;
  const nrm = waterNormalTex().clone(); nrm.needsUpdate = true; nrm.repeat.set(wide / 6, len / 6);
  const mat = std(w.colore, { roughness: 0.12, metalness: 0.15, transparent: true, opacity: w.tipo === 'mare' ? 0.92 : 0.88, normalMap: nrm, normalScale: new THREE.Vector2(0.6, 0.6) });
  const geo = new THREE.PlaneGeometry(w.along ? wide : len, w.along ? len : wide, w.tipo === 'mare' && !ENGINE.light ? 80 : 1, w.tipo === 'mare' && !ENGINE.light ? 40 : 1); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; const y0 = 0.08;
  if (w.lato === 'N') m.position.set(0, y0, -mid); else if (w.lato === 'S') m.position.set(0, y0, mid); else if (w.lato === 'E') m.position.set(mid, y0, 0); else m.position.set(-mid, y0, 0);
  root.add(m);
  // spiaggia o riva
  const sandK = w.tipo === 'mare' ? 'sabbia' : 'terra', sandC = w.tipo === 'mare' ? '#e2cd98' : '#8a7a5a';
  const bw = w.tipo === 'mare' ? 3.4 : 1.4; const sg = new THREE.PlaneGeometry(w.along ? W + 90 : bw, w.along ? bw : D + 90); sg.rotateX(-Math.PI / 2);
  const sand = new THREE.Mesh(sg, std('#ffffff', { map: canvasTex(texCanvas(sandK, sandC, 4), (W + 90) / 3, 1), roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); sand.receiveShadow = true; sand.userData.surface = true;
  const sc = w.s0 - bw / 2 + 0.6; if (w.lato === 'N') sand.position.set(0, 0.012, -sc); else if (w.lato === 'S') sand.position.set(0, 0.012, sc); else if (w.lato === 'E') sand.position.set(sc, 0.012, 0); else sand.position.set(-sc, 0.012, 0);
  root.add(sand); ctx.surfaces.push(sand);
  // schiuma e onde
  let foam = null;
  if (w.tipo === 'mare') { const fg = new THREE.PlaneGeometry(w.along ? W + 90 : 0.5, w.along ? 0.5 : D + 90); fg.rotateX(-Math.PI / 2); foam = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); const fc = w.s0 + 0.15; if (w.lato === 'N') foam.position.set(0, 0.1, -fc); else if (w.lato === 'S') foam.position.set(0, 0.1, fc); else if (w.lato === 'E') foam.position.set(fc, 0.1, 0); else foam.position.set(-fc, 0.1, 0); root.add(foam); }
  const P = geo.attributes.position, base = w.tipo === 'mare' && P.count > 4 ? Float32Array.from(P.array) : null;
  ctx.updaters.push((dt, t) => {
    if (ENGINE.still) return; nrm.offset.x = t * 0.012; nrm.offset.y = t * (w.tipo === 'fiume' ? 0.12 : 0.02);
    if (foam) { foam.material.opacity = 0.35 + Math.sin(t * 1.4) * 0.25; const k = Math.sin(t * 1.4) * 0.25; if (w.along) foam.position.z += 0; foam.scale.set(1, 1, 1 + k * 0.4); }
    if (base) { for (let i = 0; i < P.count; i++) { const x = base[i * 3], z = base[i * 3 + 2]; P.array[i * 3 + 1] = Math.sin(x * 0.35 + t * 1.3) * 0.05 + Math.sin(z * 0.5 + t * 0.9) * 0.04; } P.needsUpdate = true; }
  });
}

// ------------------------------------------------------------ ELEMENTI
const sailMat = c => cached('sail' + c, () => std(c, { roughness: 0.9, side: THREE.DoubleSide }));
function hull(L, Wd, H, mat) { const s = new THREE.Shape(); s.moveTo(-L / 2, 0); s.quadraticCurveTo(-L / 2, -Wd / 2, 0, -Wd / 2); s.quadraticCurveTo(L / 2 * 0.8, -Wd / 2, L / 2, 0); s.quadraticCurveTo(L / 2 * 0.8, Wd / 2, 0, Wd / 2); s.quadraticCurveTo(-L / 2, Wd / 2, -L / 2, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: H, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.castShadow = true; return m; }
function bob(ctx, g, amp = 0.05) { const ph = Math.random() * 6; ctx && ctx.updaters && ctx.updaters.push((dt, t) => { if (ENGINE.still) return; g.position.y = 0.06 + Math.sin(t * 1.3 + ph) * amp; g.rotation.z = Math.sin(t * 1.1 + ph) * 0.04; }); }
addFurn({
  barca: (c, ctx) => { const g = G(), b = G(); g.add(b); const col = c === '#6b4329' ? '#2f5a8a' : c; b.add(hull(3, 1.2, 0.55, woodMat(col))); b.add(mesh(new THREE.BoxGeometry(0.25, 0.06, 1.0), woodMat('#d9c4a0'), 0.3, 0.45, 0)); b.add(mesh(new THREE.BoxGeometry(0.25, 0.06, 0.8), woodMat('#d9c4a0'), -0.7, 0.45, 0)); [-1, 1].forEach(sd => { const o = mesh(new THREE.BoxGeometry(2, 0.04, 0.08), woodMat('#b08850'), 0.2, 0.55, sd * 0.75); o.rotation.y = sd * 0.25; b.add(o); }); bob(ctx, b); return g; },
  barca_vela: (c, ctx) => { const g = G(), b = G(); g.add(b); b.add(hull(4.2, 1.6, 0.7, plain(c === '#6b4329' ? '#f4f4f0' : c, 0.5))); b.add(C(0.05, 0.06, 5, woodMat('#8a6a42'), 0.3, 0.6, 0, 8)); const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 4.2); s.lineTo(-2, 0.2); const sl = new THREE.Mesh(new THREE.ShapeGeometry(s), sailMat('#fbfaf4')); sl.position.set(0.25, 1.0, 0); b.add(sl); bob(ctx, b, 0.07); return g; },
  canoa: (c, ctx) => { const g = G(), b = G(); g.add(b); b.add(hull(3.6, 0.7, 0.35, plain(c === '#6b4329' ? '#d9541e' : c, 0.5))); bob(ctx, b, 0.04); return g; },
  boa: (c, ctx) => { const g = G(), b = G(); g.add(b); b.add(mesh(new THREE.SphereGeometry(0.35, 14, 10), plain('#dc2626', 0.5), 0, 0.15, 0)); b.add(mesh(new THREE.ConeGeometry(0.18, 0.6, 10), plain('#f4f4f4', 0.5), 0, 0.65, 0)); bob(ctx, b, 0.08); return g; },
  molo: c => { const g = G(); const n = 8; for (let i = 0; i < n; i++) g.add(mesh(new THREE.BoxGeometry(1.8, 0.08, 0.32), woodMat('#8a6a42'), 0, 0.5, -i * 0.38 - 0.2, { surface: 1 })); [[-0.8, -0.4], [0.8, -0.4], [-0.8, -2.8], [0.8, -2.8]].forEach(([x, z]) => g.add(C(0.08, 0.08, 1.4, woodMat('#5a4026'), x, -0.6, z, 8))); return g; },
  scoglio: c => { const g = G(); for (let i = 0; i < 4; i++) g.add(ICO(0.5 + Math.random() * 0.6, rockMat(c === '#6b4329' ? '#6f6a64' : c), (Math.random() - 0.5) * 1.6, 0.25, (Math.random() - 0.5) * 1.6, 0)); return g; },
  ombrellone: c => { const g = G(); g.add(C(0.03, 0.03, 2.3, plain('#e5e7eb'), 0, 0, 0, 8)); const tex = cached('umb' + c, () => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 32; const x = cv.getContext('2d'); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff' : (c === '#6b4329' ? '#e11d48' : c); x.fillRect(i * 32, 0, 32, 32); } const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return std('#ffffff', { map: t, side: THREE.DoubleSide, roughness: 0.9 }); }); const top = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.55, 16, 1, true), tex); top.position.y = 2.2; top.castShadow = true; g.add(top); return g; },
  sdraio: c => { const g = G(); const f = mesh(new THREE.BoxGeometry(0.6, 0.04, 1.6), fabricMat(c === '#6b4329' ? '#2563eb' : c), 0, 0.35, 0); f.rotation.x = -0.35; g.add(f); [[-0.3, 0.6], [0.3, 0.6], [-0.3, -0.6], [0.3, -0.6]].forEach(([x, z]) => g.add(C(0.02, 0.02, 0.5, woodMat('#b08850'), x, 0, z, 6))); return g; },
  rete_pesca: c => { const g = G(); [-1, 1].forEach(x => g.add(C(0.05, 0.05, 1.8, woodMat('#6b4a2a'), x, 0, 0, 8))); const t = cached('net', () => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'); x.strokeStyle = '#d9c4a0'; x.lineWidth = 2; for (let i = 0; i < 128; i += 12) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } const tt = new THREE.CanvasTexture(cv); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(3, 2); return std('#ffffff', { map: tt, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }); }); const n = mesh(new THREE.PlaneGeometry(2, 1.4), t, 0, 1, 0); g.add(n); return g; },
  cascata: (c, ctx) => { const g = G(); const rk = rockMat('#6f6a64'); g.add(mesh(new THREE.BoxGeometry(5, 5, 1.6), rk, 0, 2.5, -0.6)); for (let i = 0; i < 6; i++) g.add(ICO(0.6 + Math.random() * 0.7, rk, (Math.random() - 0.5) * 5, 4.8 + Math.random() * 0.4, -0.4 + (Math.random() - 0.5), 1));
    const ft = cached('fall', () => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const x = cv.getContext('2d'); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${0.3 + Math.random() * 0.6})`; x.fillRect(Math.random() * 64, Math.random() * 256, 2, 10 + Math.random() * 30); } const tt = new THREE.CanvasTexture(cv); tt.wrapS = tt.wrapT = THREE.RepeatWrapping; return tt; });
    const fm = std('#bfe3ff', { map: ft, transparent: true, opacity: 0.85, emissive: '#7fb8d8', emissiveIntensity: 0.2 }); const fall = mesh(new THREE.PlaneGeometry(1.6, 4.8), fm, 0, 2.5, 0.24); g.add(fall);
    const pool = mesh(new THREE.CylinderGeometry(1.8, 1.8, 0.1, 24), std('#3a7a9a', { roughness: 0.1, transparent: true, opacity: 0.85 }), 0, 0.05, 1.4); g.add(pool); if (ctx && ctx.updaters) ctx.updaters.push((dt, t) => { if (!ENGINE.still) ft.offset.y = t * 0.9; }); return g; },
  croce_vetta: c => { const g = G(); for (let i = 0; i < 6; i++) g.add(ICO(0.35, rockMat('#7a756c'), Math.cos(i) * 0.4, 0.2, Math.sin(i) * 0.4, 0)); g.add(mesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), metalMat('#9aa0a6'), 0, 1.6, 0)); g.add(mesh(new THREE.BoxGeometry(1.1, 0.14, 0.14), metalMat('#9aa0a6'), 0, 2.3, 0)); return g; },
  ometto: c => { const g = G(); for (let i = 0; i < 5; i++) g.add(mesh(new THREE.CylinderGeometry(0.3 - i * 0.05, 0.34 - i * 0.05, 0.18, 8), rockMat('#8a8478'), 0, 0.09 + i * 0.18, 0)); return g; },
  fienile: c => { const g = G(); const col = c === '#6b4329' ? '#9b2c2c' : c; g.add(mesh(new THREE.BoxGeometry(6, 4, 8), woodMat(col), 0, 2, 0)); const s = new THREE.Shape(); s.moveTo(-3.2, 0); s.lineTo(-2.4, 1.6); s.lineTo(0, 2.6); s.lineTo(2.4, 1.6); s.lineTo(3.2, 0); s.lineTo(-3.2, 0); const geo = new THREE.ExtrudeGeometry(s, { depth: 8.4, bevelEnabled: false }); geo.translate(0, 0, -4.2); const r = new THREE.Mesh(geo, plain('#4b5563', 0.7)); r.position.y = 4; r.castShadow = true; g.add(r); g.add(mesh(new THREE.BoxGeometry(2.6, 3, 0.1), woodMat('#e8e0cc'), 0, 1.5, 4.03)); const x1 = mesh(new THREE.BoxGeometry(0.12, 3.6, 0.12), plain('#f4f4f4'), 0, 1.5, 4.1); x1.rotation.z = 0.7; g.add(x1); const x2 = x1.clone(); x2.rotation.z = -0.7; g.add(x2); return g; },
  trattore: c => { const g = G(); const col = c === '#6b4329' ? '#15803d' : c; g.add(mesh(new THREE.BoxGeometry(2.2, 0.9, 1.1), plain(col, 0.5), 0.2, 1.0, 0)); g.add(mesh(new THREE.BoxGeometry(0.9, 1.0, 1.1), glassMat('#a9c9dc'), -0.4, 1.9, 0)); g.add(mesh(new THREE.BoxGeometry(1.0, 0.08, 1.2), plain(col, 0.5), -0.4, 2.45, 0)); [[-0.7, 1, 0.75], [1.0, 0.55, 0.45]].forEach(([x, r, z]) => [-1, 1].forEach(sd => g.add(mesh(new THREE.CylinderGeometry(r, r, 0.4, 20), plain('#1a1a1a'), x, r, sd * (z + 0.2), { rx: Math.PI / 2 })))); g.add(C(0.06, 0.06, 0.8, metalMat('#3a3a3a'), 0.9, 1.4, 0.3, 8)); return g; },
  balla_fieno: c => { const g = G(); g.add(mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 20), std('#ffffff', { map: canvasTex(texCanvas('sottobosco', '#d9b54a', 3)), roughness: 1 }), 0, 0.75, 0, { rx: Math.PI / 2, surface: 1 })); return g; },
  covone: c => { const g = G(); g.add(mesh(new THREE.ConeGeometry(0.7, 1.8, 10), std('#d9b54a', { roughness: 1, flatShading: true }), 0, 0.9, 0)); return g; },
  filare_vite: c => { const g = G(); const L = 6; for (let i = 0; i <= 4; i++) g.add(C(0.04, 0.04, 1.6, woodMat('#6b4a2a'), -L / 2 + i * L / 4, 0, 0, 6)); g.add(mesh(new THREE.BoxGeometry(L, 0.02, 0.02), metalMat('#9aa0a6'), 0, 1.4, 0)); for (let i = 0; i < 14; i++) { const x = -L / 2 + 0.2 + i * (L - 0.4) / 13; g.add(mesh(new THREE.IcosahedronGeometry(0.32, 0), leafMat('#4f8a2a'), x, 1.25, (Math.random() - 0.5) * 0.15)); if (i % 2) g.add(mesh(new THREE.SphereGeometry(0.11, 8, 6), plain(c === '#6b4329' ? '#4c1d95' : c, 0.4), x, 0.95, 0.12)); } return g; },
  campo: (c, ctx, a) => { const g = G(); const k = (a && a.coltura) || 'grano'; const W2 = clamp(+(a && a.larghezza) || 6, 2, 16), D2 = clamp(+(a && a.profondita) || 4, 2, 16);
    const soil = mesh(new THREE.BoxGeometry(W2, 0.06, D2), std('#ffffff', { map: canvasTex(texCanvas('terra', '#6b4a2a', 7), W2 / 2, D2 / 2), roughness: 1 }), 0, 0.03, 0, { cast: false }); g.add(soil);
    const spec = { grano: ['#d9b54a', 0.9, 0.05, 0.12], mais: ['#4f8a2a', 2.0, 0.06, 0.35], lavanda: ['#8b5cf6', 0.55, 0.22, 0.4], girasoli: ['#4f8a2a', 1.7, 0.04, 0.45], ortaggi: ['#3f9a3a', 0.3, 0.18, 0.4], riso: ['#7cb342', 0.5, 0.03, 0.18] }[k] || ['#d9b54a', 0.9, 0.05, 0.12];
    const pts = []; for (let x = -W2 / 2 + spec[3] / 2; x < W2 / 2; x += spec[3]) for (let z = -D2 / 2 + 0.25; z < D2 / 2; z += k === 'grano' || k === 'riso' ? 0.18 : 0.6) pts.push([x, z, Math.random()]);
    const geo = k === 'lavanda' || k === 'ortaggi' ? new THREE.SphereGeometry(spec[2], 6, 4) : new THREE.CylinderGeometry(spec[2] * 0.6, spec[2], spec[1], 5);
    g.add(instanced(geo, std(spec[0], { roughness: 0.9 }), pts.slice(0, 1600), ([x, z, r]) => ({ x: x + (r - 0.5) * 0.06, y: k === 'lavanda' || k === 'ortaggi' ? spec[2] : spec[1] / 2, z, sx: 1, sy: 0.8 + r * 0.4, sz: 1 })));
    if (k === 'girasoli') g.add(instanced(new THREE.CylinderGeometry(0.18, 0.18, 0.06, 10), std('#facc15', { roughness: 0.8 }), pts.slice(0, 600), ([x, z, r]) => ({ x, y: spec[1] * (0.8 + r * 0.4), z: z + 0.05, sx: 1, sy: 1, sz: 1, rx: Math.PI / 2 - 0.3 })));
    if (k === 'riso') { const w = mesh(new THREE.PlaneGeometry(W2, D2), std('#5a8aa0', { transparent: true, opacity: 0.6, roughness: 0.1 }), 0, 0.08, 0, { rx: -Math.PI / 2, cast: false }); g.add(w); }
    return g; },
  spaventapasseri: c => { const g = G(); g.add(C(0.04, 0.04, 2.2, woodMat('#6b4a2a'), 0, 0, 0, 6)); g.add(mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), woodMat('#6b4a2a'), 0, 1.7, 0)); g.add(mesh(new THREE.BoxGeometry(0.5, 0.7, 0.25), fabricMat(c === '#6b4329' ? '#2563eb' : c), 0, 1.45, 0)); g.add(mesh(new THREE.SphereGeometry(0.2, 12, 8), fabricMat('#d9c4a0'), 0, 2.05, 0)); g.add(mesh(new THREE.CylinderGeometry(0.12, 0.32, 0.25, 12), fabricMat('#a0703c'), 0, 2.25, 0)); return g; },
  abbeveratoio: c => { const g = G(); g.add(mesh(new THREE.BoxGeometry(2, 0.6, 0.7), stoneMat('#9a9080'), 0, 0.3, 0)); g.add(mesh(new THREE.BoxGeometry(1.8, 0.02, 0.5), std('#3a7a9a', { roughness: 0.1 }), 0, 0.55, 0)); return g; },
  arnia: c => { const g = G(); for (let i = 0; i < 3; i++) g.add(mesh(new THREE.BoxGeometry(0.5, 0.22, 0.5), woodMat(['#facc15', '#f4f4f0', '#60a5fa'][i]), 0, 0.3 + i * 0.23, 0)); g.add(mesh(new THREE.BoxGeometry(0.6, 0.06, 0.6), woodMat('#6b4a2a'), 0, 1.0, 0)); g.add(mesh(new THREE.BoxGeometry(0.5, 0.2, 0.5), woodMat('#6b4a2a'), 0, 0.1, 0)); return g; },
  carriola: c => { const g = G(); g.add(mesh(new THREE.BoxGeometry(1, 0.35, 0.6), metalMat(c === '#6b4329' ? '#15803d' : c), 0, 0.55, 0, { surface: 1 })); g.add(mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), plain('#1a1a1a'), 0.6, 0.25, 0)); [-1, 1].forEach(sd => g.add(mesh(new THREE.BoxGeometry(1.1, 0.04, 0.04), woodMat('#6b4a2a'), -0.4, 0.55, sd * 0.25))); return g; },
  ponte_legno: c => { const g = G(); for (let i = 0; i < 12; i++) g.add(mesh(new THREE.BoxGeometry(0.3, 0.06, 1.5), woodMat('#8a6a42'), -1.8 + i * 0.32, 0.4 + Math.sin(i / 11 * Math.PI) * 0.5, 0, { surface: 1 })); [-0.72, 0.72].forEach(z => { const pts = []; for (let i = 0; i <= 10; i++) pts.push(new V3(-1.9 + i * 0.38, 1.3 + Math.sin(i / 10 * Math.PI) * 0.5, z)); g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.04, 6), woodMat('#6b4a2a'))); }); return g; }
});
Object.assign(FURN_NAMES.Italiano, { barca: 'Barca', barca_vela: 'Barca a vela', canoa: 'Canoa', boa: 'Boa', molo: 'Pontile', scoglio: 'Scoglio', ombrellone: 'Ombrellone', sdraio: 'Sdraio', rete_pesca: 'Rete da pesca', cascata: 'Cascata', croce_vetta: 'Croce di vetta', ometto: 'Ometto di pietre', fienile: 'Fienile', trattore: 'Trattore', balla_fieno: 'Balla di fieno', covone: 'Covone', filare_vite: 'Filare di vite', campo: 'Campo coltivato', spaventapasseri: 'Spaventapasseri', abbeveratoio: 'Abbeveratoio', arnia: 'Arnia', carriola: 'Carriola', ponte_legno: 'Ponticello' });
Object.assign(FURN_NAMES.Inglese, { barca: 'Boat', barca_vela: 'Sailing boat', canoa: 'Canoe', boa: 'Buoy', molo: 'Jetty', scoglio: 'Rock', ombrellone: 'Beach umbrella', sdraio: 'Deckchair', rete_pesca: 'Fishing net', cascata: 'Waterfall', croce_vetta: 'Summit cross', ometto: 'Cairn', fienile: 'Barn', trattore: 'Tractor', balla_fieno: 'Hay bale', covone: 'Haystack', filare_vite: 'Vineyard row', campo: 'Field', spaventapasseri: 'Scarecrow', abbeveratoio: 'Water trough', arnia: 'Beehive', carriola: 'Wheelbarrow', ponte_legno: 'Little bridge' });
Object.assign(CITY_STYLES, {
  baita: { muro: 'legno', c: '#8a5a32', fin: 'rett', pers: '#2f5a3a', tetto: 'ripido', ct: '#4a4a4a', terra: 'porta', h: 2.8 },
  cascina: { muro: 'intonaco', c: '#e8d2a6', fin: 'rett', pers: '#6b4a2a', tetto: 'falde', ct: '#b5562f', terra: 'arco', h: 3.2 },
  casa_pescatori: { muro: 'intonaco', c: '#f2c14e', fin: 'rett', pers: '#1d4ed8', tetto: 'falde_basse', ct: '#b5562f', terra: 'porta', h: 2.8 }
});
STILI_EDIFICI.push('baita', 'cascina', 'casa_pescatori');

// ============================================================ ACCESSIBILITÀ E LETTURA
const A11Y_KEY = 'er3d_a11y_v1';
const A11Y = Object.assign({ autoread: false, rate: 1, voice: '', size: 1, legible: false, contrast: false, still: false, bigmarks: false }, (() => { try { return JSON.parse(localStorage.getItem(A11Y_KEY) || '{}'); } catch (e) { return {}; } })());
const A11Y_L = {
  it: { title: 'Accessibilità', read: 'Lettura ad alta voce', auto: 'Leggi automaticamente i testi che si aprono', rate: 'Velocità della voce', voice: 'Voce', test: '▶ Prova la voce', size: 'Dimensione del testo', legible: 'Carattere ad alta leggibilità (spaziatura ampia)', contrast: 'Alto contrasto', still: 'Riduci movimenti e animazioni', bigmarks: 'Segnaposto degli enigmi più grandi', reset: 'Ripristina', close: 'Chiudi', readPage: '🔊 Leggi', stop: '⏹ Ferma', noTts: 'La lettura ad alta voce non è disponibile in questo browser.', def: 'Predefinita', sample: 'Questa è la voce che leggerà i testi.' , audioOk:'Audio attivo.',audioBlocked:'Il browser blocca l’audio in questa finestra di anteprima. Esporta l’escape e apri il file HTML in Chrome, Safari o Edge: lì musica e lettura funzionano.',noVoices:'Su questo dispositivo, in questa finestra, non ci sono voci per la lettura. Apri il file HTML esportato in Chrome o Safari.',testAudio:'🔈 Prova l’audio',diag:'Diagnostica'},
  en: { title: 'Accessibility', read: 'Read aloud', auto: 'Automatically read texts when they open', rate: 'Voice speed', voice: 'Voice', test: '▶ Test the voice', size: 'Text size', legible: 'Easy-to-read font (wide spacing)', contrast: 'High contrast', still: 'Reduce motion and animations', bigmarks: 'Bigger riddle markers', reset: 'Reset', close: 'Close', readPage: '🔊 Read', stop: '⏹ Stop', noTts: 'Read aloud is not available in this browser.', def: 'Default', sample: 'This is the voice that will read the texts.' , audioOk:'Audio is on.',audioBlocked:'The browser is blocking audio in this preview window. Open the exported HTML file in Chrome, Safari or Edge: music and read aloud work there.',noVoices:'No reading voices are available in this window on this device. Open the exported HTML file in Chrome or Safari.',testAudio:'🔈 Test audio',diag:'Diagnostics'},
  fr: { title: 'Accessibilité', read: 'Lecture à voix haute', auto: 'Lire automatiquement les textes qui s’ouvrent', rate: 'Vitesse de la voix', voice: 'Voix', test: '▶ Tester la voix', size: 'Taille du texte', legible: 'Police très lisible (espacement large)', contrast: 'Contraste élevé', still: 'Réduire les mouvements et animations', bigmarks: 'Repères des énigmes plus grands', reset: 'Réinitialiser', close: 'Fermer', readPage: '🔊 Lire', stop: '⏹ Arrêter', noTts: 'La lecture à voix haute n’est pas disponible dans ce navigateur.', def: 'Par défaut', sample: 'Voici la voix qui lira les textes.' , audioOk:'Audio actif.',audioBlocked:'Le navigateur bloque l’audio dans cette fenêtre d’aperçu. Ouvrez le fichier HTML exporté dans Chrome, Safari ou Edge.',noVoices:'Aucune voix de lecture disponible dans cette fenêtre. Ouvrez le fichier HTML exporté dans Chrome ou Safari.',testAudio:'🔈 Tester l’audio',diag:'Diagnostic'},
  es: { title: 'Accesibilidad', read: 'Lectura en voz alta', auto: 'Leer automáticamente los textos que se abren', rate: 'Velocidad de la voz', voice: 'Voz', test: '▶ Probar la voz', size: 'Tamaño del texto', legible: 'Letra de fácil lectura (espaciado amplio)', contrast: 'Alto contraste', still: 'Reducir movimientos y animaciones', bigmarks: 'Marcadores de enigmas más grandes', reset: 'Restablecer', close: 'Cerrar', readPage: '🔊 Leer', stop: '⏹ Parar', noTts: 'La lectura en voz alta no está disponible en este navegador.', def: 'Predeterminada', sample: 'Esta es la voz que leerá los textos.' , audioOk:'Audio activo.',audioBlocked:'El navegador bloquea el audio en esta ventana de vista previa. Abre el archivo HTML exportado en Chrome, Safari o Edge.',noVoices:'No hay voces de lectura disponibles en esta ventana. Abre el archivo HTML exportado en Chrome o Safari.',testAudio:'🔈 Probar el audio',diag:'Diagnóstico'},
  de: { title: 'Barrierefreiheit', read: 'Vorlesen', auto: 'Texte beim Öffnen automatisch vorlesen', rate: 'Sprechgeschwindigkeit', voice: 'Stimme', test: '▶ Stimme testen', size: 'Textgröße', legible: 'Gut lesbare Schrift (weite Abstände)', contrast: 'Hoher Kontrast', still: 'Bewegungen und Animationen reduzieren', bigmarks: 'Größere Rätsel-Markierungen', reset: 'Zurücksetzen', close: 'Schließen', readPage: '🔊 Vorlesen', stop: '⏹ Stopp', noTts: 'Vorlesen ist in diesem Browser nicht verfügbar.', def: 'Standard', sample: 'Dies ist die Stimme, die die Texte vorliest.' , audioOk:'Audio ist aktiv.',audioBlocked:'Der Browser blockiert Audio in diesem Vorschaufenster. Öffne die exportierte HTML-Datei in Chrome, Safari oder Edge.',noVoices:'In diesem Fenster sind keine Vorlesestimmen verfügbar. Öffne die exportierte HTML-Datei in Chrome oder Safari.',testAudio:'🔈 Audio testen',diag:'Diagnose'}
};
const AL = () => A11Y_L[(DATA.langTag || 'en').slice(0, 2).toLowerCase()] || A11Y_L.en;
const TTS = 'speechSynthesis' in window;
function saveA11y() { try { localStorage.setItem(A11Y_KEY, JSON.stringify(A11Y)); } catch (e) { } }
function voicesFor(lang) { if (!TTS) return []; const l2 = (lang || 'en').slice(0, 2).toLowerCase(); return speechSynthesis.getVoices().filter(v => (v.lang || '').toLowerCase().startsWith(l2)); }
function bestVoice(lang) {
  const vs = voicesFor(lang); if (!vs.length) return null;
  if (A11Y.voice) { const v = vs.find(x => x.name === A11Y.voice); if (v) return v; }
  const exact = vs.filter(v => (v.lang || '').toLowerCase() === (lang || '').toLowerCase());
  const pool = exact.length ? exact : vs;
  return pool.find(v => /natural|neural|online|premium|enhanced/i.test(v.name)) || pool.find(v => /google/i.test(v.name)) || pool[0];
}
let speaking = false, ttsWorks = null, ttsWarned = false;
function ttsVoicesCount() { return TTS ? speechSynthesis.getVoices().length : 0; }
// parla subito, dentro il gesto dell'utente (Android e iPhone lo richiedono)
function speak(txt, lang) {
  if (!txt) return;
  if (!TTS) { warnTts(); return; }
  try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); speechSynthesis.resume(); } catch (e) { }
  const chunks = String(txt).replace(/\s+/g, ' ').match(/[^.!?;:]+[.!?;:]*\s*/g) || [txt];
  const lg = lang || DATA.langTag || 'en-US'; const v = bestVoice(lg); let started = false;
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c.trim()); u.lang = v ? v.lang : lg; if (v) u.voice = v; u.rate = A11Y.rate;
    u.onstart = () => { started = true; ttsWorks = true; };
    if (i === chunks.length - 1) u.onend = () => { speaking = false; syncSpeakBtns(); };
    u.onerror = ev => { if (ev && ev.error === 'interrupted' || ev && ev.error === 'canceled') return; speaking = false; syncSpeakBtns(); if (!started) warnTts(); };
    speechSynthesis.speak(u);
  });
  speaking = true; syncSpeakBtns();
  setTimeout(() => { if (!started && speaking && ttsWorks !== true) { speaking = false; syncSpeakBtns(); ttsWorks = false; warnTts(); } }, 2500);
}
function warnTts() { ttsWorks = false; if (ttsWarned) return; ttsWarned = true; const m = AL().noVoices; if (typeof toast === 'function') toast(m); }
function stopSpeak() { if (TTS && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); speaking = false; syncSpeakBtns(); }
function syncSpeakBtns() { document.querySelectorAll('[data-m="speakCard"]').forEach(b => { b.textContent = speaking ? '⏹' : '🔊'; b.setAttribute('aria-label', speaking ? AL().stop : AL().readPage); }); }
// testo leggibile di una finestra: titoli, paragrafi, domande, opzioni numerate, suggerimenti aperti
function cardText(card) {
  if (!card) return ''; const out = [];
  card.querySelectorAll('.chead .badge, h2, h3, p, .q, .opt, details[open] p, .note, label:not(.sr), .stats div, .pw').forEach(el => {
    if (el.closest('details:not([open])') && !el.matches('summary')) return; if (el.closest('.sr')) return;
    let t = (el.innerText || el.textContent || '').trim(); if (!t) return;
    if (el.classList.contains('opt')) t = (Array.from(card.querySelectorAll('.opt')).indexOf(el) + 1) + '. ' + t;
    if (!out.includes(t)) out.push(t);
  });
  return out.join('. ').replace(/\.\s*\./g, '.');
}
function readCurrentCard() { const c = document.querySelector('#modalArea .card'); if (speaking) { stopSpeak(); return; } speak(cardText(c)); }
function applyA11y() {
  const B = document.body.classList;
  B.toggle('a-legible', A11Y.legible); B.toggle('a-contrast', A11Y.contrast); B.toggle('a-still', A11Y.still); B.toggle('a-bigmarks', A11Y.bigmarks);
  document.documentElement.style.setProperty('--a-zoom', A11Y.size);
  if (ENGINE.still !== A11Y.still) { ENGINE.still = A11Y.still; if (typeof loadScene === 'function' && room) loadScene(); }
}
function renderA11yPanel() {
  const L = AL(); const vs = voicesFor(DATA.langTag); const sizes = [[1, 'A'], [1.15, 'A+'], [1.3, 'A++'], [1.5, 'A+++']];
  const chk = (k, lbl) => `<label class="a-row"><input type="checkbox" data-a11y="${k}" ${A11Y[k] ? 'checked' : ''}><span>${esc(lbl)}</span></label>`;
  return card(head('♿ ' + esc(L.title), '#2563eb') +
    `<fieldset class="a-set"><legend>🔊 ${esc(L.read)}</legend>${TTS ? `${chk('autoread', L.auto)}
     <label class="a-row col"><span>${esc(L.rate)}: <output>${A11Y.rate.toFixed(1)}×</output></span><input type="range" min="0.6" max="1.4" step="0.1" value="${A11Y.rate}" data-a11y="rate"></label>
     <label class="a-row col"><span>${esc(L.voice)}</span><select class="field" data-a11y="voice"><option value="">${esc(L.def)}</option>${vs.map(v => `<option value="${esc(v.name)}" ${A11Y.voice === v.name ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('')}</select></label>
     <button class="main ghost" data-m="a11ytest">${esc(L.test)}</button>` : `<p class="muted">${esc(L.noTts)}</p>`}</fieldset>
    <fieldset class="a-set"><legend>👁 ${esc(L.size)}</legend><div class="row" role="group">${sizes.map(([v, l]) => `<button class="pill ${A11Y.size === v ? 'on' : ''}" data-m="a11ysize" data-v="${v}" aria-pressed="${A11Y.size === v}" style="font-size:${12 * v}px">${l}</button>`).join('')}</div>
    ${chk('legible', L.legible)}${chk('contrast', L.contrast)}${chk('still', L.still)}${chk('bigmarks', L.bigmarks)}</fieldset>
    <fieldset class="a-set"><legend>🛠 ${esc(L.diag)}</legend><button class="main ghost" data-m="audiotest">${esc(L.testAudio)}</button>
     <p class="muted" id="a11yDiag">${esc(audioDiag())}</p></fieldset>
    <div class="row"><button class="main ghost" data-m="a11yreset">${esc(L.reset)}</button><button class="main" data-m="close" style="background:#2563eb">${esc(L.close)}</button></div>`);
}
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.a11y; if (!k) return;
  if (e.target.type === 'checkbox') A11Y[k] = e.target.checked; else if (k === 'rate') A11Y.rate = +e.target.value; else A11Y[k] = e.target.value;
  saveA11y(); applyA11y(); if (k === 'autoread' && A11Y.autoread) speak(AL().auto);
});
document.addEventListener('input', e => { if (e.target.dataset && e.target.dataset.a11y === 'rate') { A11Y.rate = +e.target.value; const o = e.target.parentElement.querySelector('output'); if (o) o.textContent = A11Y.rate.toFixed(1) + '×'; saveA11y(); } });
if (TTS) speechSynthesis.onvoiceschanged = () => { if (modalState && modalState.type === 'a11y') renderModal(); };

function audioBlockedNow() { return audioUnlocked && music.state() !== 'running'; }
function audioDiag() { const L = AL(); const parts = [audioBlockedNow() ? '🔇 ' + L.audioBlocked : (audioUnlocked ? '🔊 ' + L.audioOk : '')]; if (TTS && ttsVoicesCount() === 0 || ttsWorks === false || !TTS) parts.push('🗣 ' + L.noVoices); return parts.filter(Boolean).join(' '); }
let audioWarned = false;
function checkAudioSoon() { setTimeout(() => { if (!audioWarned && audioBlockedNow() && !musicMuted && activeAudio()) { audioWarned = true; toast(AL().audioBlocked); } const d = document.getElementById('a11yDiag'); if (d) d.textContent = audioDiag(); }, 900); }

// ======================================================================
// ESCAPE ROOM 3D — PLAYER (logica di gioco portata dall'originale 360°)
// ======================================================================

const $ = id => document.getElementById(id);
const DATA = JSON.parse($('game-data').textContent);
const L3D = {
  Italiano: {
    fpMode: 'Prima persona', dioramaMode: 'Vista diorama', lightGfx: 'Grafica leggera', fullGfx: 'Grafica completa',
    dragTip3D: 'Trascina per guardarti intorno • Clicca il pavimento per camminare (WASD, frecce, rotellina o joystick) • Trascina gli oggetti per spostarli • Clicca un mobile per selezionarlo, poi trascinalo • Doppio clic per ispezionare • C per abbassarti',
    inspectBtn: 'Ispeziona', inspectTip: 'Trascina (o usa le frecce) per ruotare l’oggetto. Guarda anche sotto!', underClueTitle: 'Indizio trovato sotto l’oggetto!',
    closeBtn: 'Chiudi', tryMove: 'Prova a spostare «{name}»: potrebbe nascondere qualcosa!', nothingUnder: 'Sotto «{name}» non c’è niente. Cerca altrove!',
    openedMsg: 'Hai aperto «{name}»!', foundUnder: 'Hai spostato «{name}» e hai scoperto qualcosa!', toExplore: 'Da esplorare',
    keysMissing: 'Enigmi risolti! Ora trova la serratura nascosta (🔑) e inserisci il codice chiave: {codes}',
    kbdHint: 'Invio: prendi o posa • Frecce: sposta • R: ruota • F: avvicinati • Spazio: interagisci • I: ispeziona', heldMsg: '«{name}» in mano: usa le frecce, Invio per posarlo', droppedMsg: '«{name}» posato',
    loading: 'Costruzione della stanza 3D…', webglError: 'Il browser non supporta WebGL: impossibile mostrare la stanza 3D.', alreadyOpen: '«{name}» è già aperto.',
    approachBtn: 'Avvicinati', rotateBtn: 'Ruota', crouchBtn: 'Abbassati', standBtn: 'Alzati', zoomIn: 'Ingrandisci', zoomOut: 'Rimpicciolisci',
    furnSelected: '«{name}» selezionato: trascinalo per spostarlo, R per ruotarlo, F per avvicinarti', fixedFurn: '«{name}» è fisso: puoi solo ispezionarlo.'
  },
  Inglese: {
    fpMode: 'First person', dioramaMode: 'Diorama view', lightGfx: 'Light graphics', fullGfx: 'Full graphics',
    dragTip3D: 'Drag to look around • Click the floor to walk (WASD, arrows, mouse wheel or joystick) • Drag objects to move them • Click a piece of furniture to select it, then drag it • Double-click to inspect • C to crouch',
    inspectBtn: 'Inspect', inspectTip: 'Drag (or use the arrows) to rotate the object. Look underneath too!', underClueTitle: 'Clue found underneath!',
    closeBtn: 'Close', tryMove: 'Try moving “{name}”: it might hide something!', nothingUnder: 'Nothing under “{name}”. Look somewhere else!',
    openedMsg: 'You opened “{name}”!', foundUnder: 'You moved “{name}” and found something!', toExplore: 'To explore',
    keysMissing: 'All riddles solved! Now find the hidden lock (🔑) and enter the key code: {codes}',
    kbdHint: 'Enter: pick up or drop • Arrows: move • R: rotate • F: get closer • Space: interact • I: inspect', heldMsg: '“{name}” picked up: use the arrows, Enter to drop it', droppedMsg: '“{name}” dropped',
    loading: 'Building the 3D room…', webglError: 'Your browser does not support WebGL: the 3D room cannot be shown.', alreadyOpen: '“{name}” is already open.',
    approachBtn: 'Get closer', rotateBtn: 'Rotate', crouchBtn: 'Crouch', standBtn: 'Stand up', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
    furnSelected: '“{name}” selected: drag it to move it, R to rotate it, F to get closer', fixedFurn: '“{name}” is fixed: you can only inspect it.'
  }
};
const HS2 = {
  Italiano: { tapAgain: '«{name}» nasconde una domanda: toccalo di nuovo per rispondere.', answerNow: '❓ Rispondi alla domanda', whereBtn: 'Dove cercare?', whereHint: 'Ciò che brilla nasconde qualcosa: toccalo o trascinalo per spostarlo.', nothingLeft: 'In questa stanza non c’è più niente di nascosto.', openLockBtn: 'Apri la serratura', showMeBtn: 'Mostrami dove' },
  Inglese: { tapAgain: '“{name}” hides a question: tap it again to answer.', answerNow: '❓ Answer the question', whereBtn: 'Where to look?', whereHint: 'Whatever glows is hiding something: tap or drag it to move it.', nothingLeft: 'Nothing else is hidden in this room.', openLockBtn: 'Open the lock', showMeBtn: 'Show me where' },
  Francese: { tapAgain: '« {name} » cache une question : touche-le encore pour répondre.', answerNow: '❓ Répondre à la question', whereBtn: 'Où chercher ?', whereHint: 'Ce qui brille cache quelque chose : touche-le ou fais-le glisser pour le déplacer.', nothingLeft: 'Plus rien n’est caché dans cette salle.', openLockBtn: 'Ouvrir la serrure', showMeBtn: 'Montre-moi où', keysMissing: 'Énigmes résolues ! Trouve maintenant la serrure cachée (🔑) et saisis le code : {codes}' },
  Spagnolo: { tapAgain: '«{name}» esconde una pregunta: tócalo otra vez para responder.', answerNow: '❓ Responder a la pregunta', whereBtn: '¿Dónde buscar?', whereHint: 'Lo que brilla esconde algo: tócalo o arrástralo para moverlo.', nothingLeft: 'Ya no hay nada escondido en esta sala.', openLockBtn: 'Abrir la cerradura', showMeBtn: 'Muéstrame dónde', keysMissing: '¡Enigmas resueltos! Ahora encuentra la cerradura escondida (🔑) e introduce el código: {codes}' },
  Tedesco: { tapAgain: '„{name}“ verbirgt eine Frage: Tippe noch einmal darauf, um zu antworten.', answerNow: '❓ Frage beantworten', whereBtn: 'Wo suchen?', whereHint: 'Was leuchtet, versteckt etwas: Tippe darauf oder ziehe es, um es zu verschieben.', nothingLeft: 'In diesem Raum ist nichts mehr versteckt.', openLockBtn: 'Schloss öffnen', showMeBtn: 'Zeig mir, wo', keysMissing: 'Rätsel gelöst! Finde jetzt das versteckte Schloss (🔑) und gib den Code ein: {codes}' }
};
const T = Object.assign({}, getLocaleStrings(DATA.lingua), L3D[DATA.lingua] || L3D.Inglese, HS2[DATA.lingua] || HS2.Inglese);
T.dragTip = T.dragTip3D;
function tr(k, v) { let s = T[k] || k; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; }
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let LANG_LABEL = (l => { const m = l && l.label.match(/\(([^)]+)\)/); return m ? m[1] : DATA.lingua; })(LINGUE_GOOGLE.find(x => x.code === DATA.lingua));
const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?;:]+$/, '');

// --------------------------------------------------------------- STATO
const prefs = { light: false };
try { prefs.light = localStorage.getItem('er3d_light') === '1'; } catch (e) { }
ENGINE.light = prefs.light;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const coarse = matchMedia('(pointer: coarse)').matches;
let sceneMode = 'intro', roomIdx = 0, viewMode = 'fp', modalState = { type: 'intro' };
let activeQIdx = 0, activeKeyIdx = 0, activeClueIdx = 0, transitionTimer = null;
let teacherUnlocked = false, escapeCompleted = false, gameStartTime = Date.now(), elapsedSeconds = 0, musicMuted = false;
let selectedFurn = -1, heldFurn = -1, selectedObj = -1, held = -1, focusedObj = -1, hoverObj = -1, inspectOpen = false, toastTimer = null;
DATA.stanze.forEach(s => {
  s.quesiti = s.quesiti || []; s.oggetti = s.oggetti || [];
  s.quesiti.forEach(q => { if (q.tipo === 'scelta_multipla' && Array.isArray(q.opzioni)) { const sh = shuffleQuestionOptions(q.opzioni, q.rispostaCorretta); q.opzioni = sh.opzioni; q.rispostaCorretta = sh.rispostaCorretta; } });
});
const freshProgress = () => DATA.stanze.map(() => ({ solvedQ: {}, unlockedQ: { 0: true }, movedObj: {}, unlockedKeys: {}, opened: {}, underFound: {}, movedFurn: {} }));
function resetRunState(d) {
  d = d || DATA; [d.scenaIntro3D, d.scenaFinale3D].concat((d.stanze || []).map(s => s.scena3D)).forEach(sp => sp && (sp.arredi || []).forEach(a => { delete a._runPos; delete a._runRot; }));
  (d.stanze || []).forEach(s => { (s.oggetti || []).forEach(o => { if (o._base) { o._init = Object.assign({}, o._base); o._pos = Object.assign({}, o._base); } }); (s.quesiti || []).forEach(q => { delete q._runPos; }); });
  return d;
}
const HS_ROLES = o => o.ruolo === 'copre_hotspot' || o.ruolo === 'oggetto_hotspot' || (o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'hotspot');
let progress = freshProgress();

// ------------------------------------------------------------ RENDERER
const canvas = $('gl'); const stage = $('stage');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: !prefs.light, powerPreference: 'high-performance' }); }
catch (e) { $('loaderText').textContent = T.webglError; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
ENGINE.maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function applyPrefs() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, prefs.light ? 1 : 1.5)); renderer.shadowMap.enabled = !prefs.light; ENGINE.light = prefs.light; }
applyPrefs();
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 1200); camera.rotation.order = 'YXZ';
const controls = new OrbitControls(camera, canvas);
controls.enabled = false; controls.enableDamping = true; controls.dampingFactor = 0.08; controls.enablePan = false; controls.maxPolarAngle = 1.32; controls.minPolarAngle = 0.15;
function resize() { const w = stage.clientWidth || innerWidth, h = stage.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / Math.max(1, h); const asp = w / Math.max(1, h); camera.fov = asp < 1 ? Math.min(95, 2 * Math.atan(Math.tan(36 * Math.PI / 180) / asp) * 180 / Math.PI) : w < 640 ? 78 : 70; camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(stage); resize();

// -------------------------------------------------------------- TWEEN
const tweens = [];
function tween(dur, fn, done) { if (reduceMotion || dur <= 0) { fn(1); if (done) done(); return; } tweens.push({ t: 0, dur, fn, done }); }
function updateTweens(dt) { for (let i = tweens.length - 1; i >= 0; i--) { const tw = tweens[i]; tw.t += dt; const k = Math.min(1, tw.t / tw.dur); tw.fn(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2); if (k >= 1) { tweens.splice(i, 1); if (tw.done) tw.done(); } } }

// --------------------------------------------------------------- SCENA
let room = null, objRoot = null, objs = [], hsPos = [];
const fp = { pos: new V3(), yaw: 0, pitch: 0, walk: null, eye: 1.6 };
const FN = FURN_NAMES[DATA.lingua] || FURN_NAMES.Inglese;
const furnName = g => (g.userData.spec && g.userData.spec.nome) || FN[g.userData.tipo] || g.userData.tipo;
const furnMovable = fi => !!(room && room.furniture[fi] && !FIXED_FURN.has(room.furniture[fi].userData.tipo) && (!(room.furniture[fi].userData.spec || {}).bloccato || (room.furniture[fi].userData.spec || {}).enigma != null));
const selBox = new THREE.Box3Helper(new THREE.Box3(), 0xfde047); selBox.visible = false;
const keys = new Set(); const joy = { x: 0, y: 0, id: null };
const st = () => DATA.stanze[roomIdx];
const ps = () => progress[roomIdx];
const accent = () => (sceneMode === 'room' ? (st().paletteColori || [])[0] : ((DATA.stanze[0] && DATA.stanze[0].paletteColori) || [])[0]) || '#4f46e5';

function currentSpec() {
  if (sceneMode === 'intro') return DATA.scenaIntro3D || defaultSpec(1);
  if (sceneMode === 'finale') return DATA.scenaFinale3D || defaultSpec(2);
  return st().scena3D || defaultSpec(roomIdx + 3);
}

async function loadScene(opts) {
  const keep = opts && opts.keepCam ? { p: camera.position.clone(), t: controls.target.clone() } : null;
  $('loader').hidden = false;
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  tweens.length = 0; held = -1; heldFurn = -1; selectedFurn = -1; selectedObj = -1; focusedObj = -1; hoverObj = -1; fp.walk = null;
  if (room) { scene.remove(room.root); disposeTree(room.root); }
  if (objRoot) { scene.remove(objRoot); disposeTree(objRoot); }
  resetMaterialCache();
  const pal = sceneMode === 'room' ? st().paletteColori : (DATA.stanze[0] && DATA.stanze[0].paletteColori);
  room = buildRoom(currentSpec(), { palette: pal, boardText: sceneMode === 'room' ? st().regolaDidattica : '' });
  scene.add(room.root); if (!selBox.parent) scene.add(selBox); scene.background = new THREE.Color(room.bg); scene.fog = room.fog; renderer.toneMappingExposure = room.exposure;
  objRoot = new THREE.Group(); scene.add(objRoot); objs = [];
  if (sceneMode === 'room') spawnObjects();
  resolveHotspots();
  resetCamera(); if (keep) { camera.position.copy(keep.p); controls.target.copy(keep.t); controls.update(); }
  if (editMode) edAfterLoad();
  renderUI(); syncMusic();
  $('loader').hidden = true;
}

function spawnObjects() {
  st().oggetti.forEach((o, i) => {
    const g = makeObject(o); const p3 = o.posizione3D || {};
    g.scale.setScalar(clamp(+p3.scala || 1, 0.4, 3) * 1.35); g.rotation.y = o._rotY != null ? o._rotY : (+p3.rotazioneY || 0);
    if (!o._init && o.suArredo != null && o.suArredo >= 0) { const pp = placeOnFurniture(o, i); if (pp) { o._init = { x: pp.x, y: pp.y, z: pp.z }; o._pos = { x: pp.x, y: pp.y, z: pp.z }; } }
    if (!o._init) {
      const fb = { x: -1.5 + (i % 4), z: 0.5 + Math.floor(i / 4) * 0.6 };
      const p = dropPoint(room, p3.x == null ? fb.x : +p3.x, p3.z == null ? fb.z : +p3.z, p3.y == null ? null : +p3.y + 0.2);
      o._init = { x: p.x, y: p.y, z: p.z }; o._pos = { x: p.x, y: p.y, z: p.z };
    }
    if (!o._base) o._base = Object.assign({}, o._init);
    g.position.set(o._pos.x, o._pos.y, o._pos.z);
    g.traverse(m => { m.userData.objIdx = i; });
    if (ps().opened[i] && g.userData.lid) g.userData.lid.rotation.x = -1.9;
    objRoot.add(g);
    const h = new THREE.Box3().setFromObject(g); objs.push({ idx: i, group: g, data: o, h: h.max.y - h.min.y });
  });
}
const objOf = i => objs.find(x => x.idx === i);

function resolveHotspots() {
  hsPos = [];
  if (sceneMode !== 'room') return;
  const s = st(); let slot = 0; const walls = ['N', 'E', 'O', 'S'];
  s.quesiti.forEach((q, qi) => {
    // se l'enigma è nascosto da un mobile, da un oggetto o da un contenitore, la sua posizione è sempre quella del nascondiglio
    const fg0 = linkedFurn(qi); if (fg0) { hsPos[qi] = furnHidePoint(fg0); return; }
    const h0 = objHider(qi), cov0 = h0 >= 0 && s.oggetti[h0].ruolo === 'copre_hotspot' ? h0 : -1;
    if (cov0 >= 0 && s.oggetti[cov0]._init) { hsPos[qi] = objHidePoint(cov0); return; }
    if (q._runPos && !editMode) { hsPos[qi] = new V3(q._runPos.x, q._runPos.y, q._runPos.z); return; }
    if (q._pos) { hsPos[qi] = new V3(q._pos.x, q._pos.y, q._pos.z); return; }
    if (q.posizione3D && q.posizione3D.y != null) { hsPos[qi] = new V3(+q.posizione3D.x, +q.posizione3D.y, +q.posizione3D.z); return; }
    const fg = linkedFurn(qi); if (fg) { hsPos[qi] = furnHidePoint(fg); return; }
    const cov = s.oggetti.findIndex(o => o.ruolo === 'copre_hotspot' && o.targetHotspotIndex === qi);
    if (cov >= 0 && s.oggetti[cov]._init) { hsPos[qi] = objHidePoint(cov); return; }
    const cont = s.oggetti.findIndex(o => o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'hotspot' && o.targetHotspotIndex === qi);
    if (cont >= 0 && objOf(cont)) { const o = objOf(cont); hsPos[qi] = o.group.position.clone().add(new V3(0, o.h * 0.8, 0)); return; }
    if (s.oggetti.some(o => o.ruolo === 'oggetto_hotspot' && o.targetHotspotIndex === qi)) return;
    const sl = room.slots.length ? room.slots[slot % room.slots.length] : new V3(0, 1.5, -room.D / 2 + 0.05); slot++; void walls;
    hsPos[qi] = sl.clone();
  });
}

function objHider(qi) { return sceneMode === 'room' ? st().oggetti.findIndex(o => HS_ROLES(o) && o.targetHotspotIndex === qi) : -1; }
function linkedFurn(qi) { if (!room || objHider(qi) >= 0) return null; return room.furniture.find(f => f.userData.spec && f.userData.spec.enigma === qi && !FIXED_FURN.has(f.userData.tipo)) || null; }
function furnHidePoint(g) {
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new V3()), hx = (b.max.x - b.min.x) / 2, hz = (b.max.z - b.min.z) / 2;
  if ((g.userData.spec || {}).posizioneEnigma !== 'dietro') return new V3(c.x, g.userData.tipo === 'tappeto' ? 0.02 : 0.03, c.z);
  const r = g.rotation.y, dir = new V3(-Math.sin(r), 0, -Math.cos(r)), ext = Math.abs(dir.x) * hx + Math.abs(dir.z) * hz;
  return new V3(clamp(c.x + dir.x * (ext + 0.05), -room.W / 2 + 0.05, room.W / 2 - 0.05), clamp(b.max.y * 0.5, 0.25, 1.4), clamp(c.z + dir.z * (ext + 0.05), -room.D / 2 + 0.05, room.D / 2 - 0.05));
}
function objHidePoint(oi) {
  const o = st().oggetti[oi], ini = new V3(o._init.x, o._init.y, o._init.z);
  if (o.posizioneEnigma !== 'dietro') return ini.add(new V3(0, 0.04, 0));
  const ob = objOf(oi); let ext = 0.12; if (ob) { const b = new THREE.Box3().setFromObject(ob.group); ext = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2; }
  const dir = new V3(ini.x, 0, ini.z); if (dir.lengthSq() < 0.01) dir.set(0, 0, -1); dir.normalize();
  for (const k of [1, 0.7, 0.4]) { const p = new V3(ini.x + dir.x * (ext * k + 0.05), 0, ini.z + dir.z * (ext * k + 0.05)); const d = dropPoint(room, p.x, p.z, ini.y + 0.1); if (Math.abs(d.y - ini.y) < 0.06) return new V3(d.x, ini.y + 0.05, d.z); }
  return ini.add(new V3(0, 0.04, 0));
}
function checkFurnReveal(g) {
  if (editMode || sceneMode !== 'room' || !g) return; const sp = g.userData.spec; if (!sp || sp.enigma == null || !st().quesiti[sp.enigma]) return;
  if (linkedFurn(sp.enigma) !== g) return; const p = ps(), idx = g.userData.idx; if (p.movedFurn[idx]) return; const b = g.userData.base || { x: g.position.x, z: g.position.z, rot: g.rotation.y };
  const dr = Math.abs(Math.atan2(Math.sin(g.rotation.y - b.rot), Math.cos(g.rotation.y - b.rot)));
  if (Math.hypot(g.position.x - b.x, g.position.z - b.z) < 0.25 && dr < 0.35) return;
  p.movedFurn[idx] = true; const qi = sp.enigma; const h = hsPos[qi]; if (h) st().quesiti[qi]._runPos = { x: h.x, y: h.y, z: h.z };
  announce(tr('foundUnder', { name: furnName(g) })); openHotspot(qi); renderUI();
}
function resetCamera() {
  if (viewMode === 'fp') {
    controls.enabled = false; room.ceiling.visible = true;
    fp.eye = 1.6; fp.pos.set(0, 1.6, room.D / 2 - 1.1); fp.yaw = 0; fp.pitch = -0.08; resolveCollision(fp.pos); applyFP();
  } else enterDiorama();
}
function enterDiorama() {
  const W = room.W, D = room.D; controls.target.set(0, 0.7, 0);
  camera.position.set(W * 0.42, Math.max(W, D) * 0.95 + room.H * 0.3, D * 0.85);
  controls.minDistance = 2.5; controls.maxDistance = Math.max(W, D) * 2.1; controls.enabled = true; controls.update();
}
function applyFP() { camera.position.copy(fp.pos); camera.rotation.set(fp.pitch, fp.yaw, 0); }
function resolveCollision(p) {
  const m = 0.32; p.x = clamp(p.x, -room.W / 2 + m, room.W / 2 - m); p.z = clamp(p.z, -room.D / 2 + m, room.D / 2 - m);
  for (const b of room.colliders) {
    if (p.x > b.min.x - m && p.x < b.max.x + m && p.z > b.min.z - m && p.z < b.max.z + m) {
      const dl = p.x - (b.min.x - m), dr = b.max.x + m - p.x, dn = p.z - (b.min.z - m), ds = b.max.z + m - p.z, mn = Math.min(dl, dr, dn, ds);
      if (mn === dl) p.x = b.min.x - m; else if (mn === dr) p.x = b.max.x + m; else if (mn === dn) p.z = b.min.z - m; else p.z = b.max.z + m;
    }
  }
}

// ------------------------------------------------------------- PUNTATORE
const ray = new THREE.Raycaster(); const ndc = new THREE.Vector2();
function setRay(cx, cy) { const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function pickObject(cx, cy) {
  if (sceneMode !== 'room' || !objs.length) return -1;
  setRay(cx, cy); const hits = ray.intersectObjects([objRoot, room.root], true).filter(h => h.object.visible && !(h.object.material && h.object.material.depthWrite === false && h.object.userData.objIdx == null));
  return hits.length && hits[0].object.userData.objIdx != null ? hits[0].object.userData.objIdx : -1;
}
function pickFurniture(cx, cy) {
  if (!room) return -1; setRay(cx, cy);
  const hits = ray.intersectObjects([objRoot, room.root], true).filter(h => h.object.visible && !(h.object.material && h.object.material.depthWrite === false && h.object.userData.furnIdx == null));
  return hits.length && hits[0].object.userData.furnIdx != null && hits[0].object.userData.objIdx == null ? hits[0].object.userData.furnIdx : -1;
}
function selectObj(i) { selectedObj = i; selectedFurn = -1; }
function selectFurn(fi) { selectedFurn = fi; selectedObj = -1; }
const floorPlane = new THREE.Plane(new V3(0, 1, 0), 0);
function floorHit(cx, cy) { setRay(cx, cy); const p = new V3(); return ray.ray.intersectPlane(floorPlane, p) ? p : null; }
function inBox(p, b) { return p && p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z && p.y > 0.05 && p.y <= b.max.y + 0.06; }
function collectCarry(fi) {
  const g = room.furniture[fi]; const b = new THREE.Box3().setFromObject(g).expandByScalar(0.03); const c = { g, rot0: g.rotation.y, pos0: g.position.clone(), objs: [], hs: [] };
  b.min.y = Math.max(b.min.y, 0.05);
  objs.forEach(o => { const p = o.group.position, ini = o.data._init ? new V3(o.data._init.x, o.data._init.y, o.data._init.z) : null; const pIn = inBox(p, b), iIn = inBox(ini, b); if (pIn || iIn) c.objs.push({ o, rel: pIn ? p.clone().sub(g.position) : null, irel: iIn ? ini.clone().sub(g.position) : null, r0: o.group.rotation.y }); });
  hsPos.forEach((h, qi) => { if (!linkedFurn(qi) && inBox(h, b)) c.hs.push({ qi, rel: h.clone().sub(g.position) }); });
  const bb = new THREE.Box3().setFromObject(g); c.ext = { minX: bb.min.x - g.position.x, maxX: bb.max.x - g.position.x, minZ: bb.min.z - g.position.z, maxZ: bb.max.z - g.position.z };
  return c;
}
function clampFurn(c) { const g = c.g; g.position.x = clamp(g.position.x, -room.W / 2 - c.ext.minX + 0.02, room.W / 2 - c.ext.maxX - 0.02); g.position.z = clamp(g.position.z, -room.D / 2 - c.ext.minZ + 0.02, room.D / 2 - c.ext.maxZ - 0.02); }
function applyCarry(c) {
  const g = c.g, d = g.rotation.y - c.rot0, Y = new V3(0, 1, 0);
  c.objs.forEach(e => { if (e.rel) { e.o.group.position.copy(e.rel.clone().applyAxisAngle(Y, d).add(g.position)); e.o.group.rotation.y = e.r0 + d; } });
  c.hs.forEach(e => { if (hsPos[e.qi]) hsPos[e.qi].copy(e.rel.clone().applyAxisAngle(Y, d).add(g.position)); });
}
function finalizeFurn(c) {
  const g = c.g, d = g.rotation.y - c.rot0, Y = new V3(0, 1, 0); g.updateMatrixWorld(true);
  const sp = g.userData.spec; if (sp) { if (editMode) { sp._moved = true; sp._pos = { x: g.position.x, z: g.position.z }; sp._rot = g.rotation.y; delete sp._runPos; delete sp._runRot; g.userData.base = { x: g.position.x, z: g.position.z, rot: g.rotation.y }; } else { sp._runPos = { x: g.position.x, z: g.position.z }; sp._runRot = g.rotation.y; } }
  c.objs.forEach(e => { const p = e.o.group.position; if (e.rel) { e.o.data._pos = { x: p.x, y: p.y, z: p.z }; e.o.data._rotY = e.o.group.rotation.y; } if (e.irel) { const n = e.irel.clone().applyAxisAngle(Y, d).add(g.position); e.o.data._init = { x: n.x, y: n.y, z: n.z }; } });
  c.hs.forEach(e => { const h = hsPos[e.qi]; if (h) st().quesiti[e.qi][editMode ? '_pos' : '_runPos'] = { x: h.x, y: h.y, z: h.z }; });
  recomputeColliders(room); if (viewMode === 'fp') resolveCollision(fp.pos); buildMarkers(); checkFurnReveal(g);
}
// ---- tocco su ciò che nasconde qualcosa: si sposta da solo di lato
function furnHidesSomething(fi) { const g = room && room.furniture[fi]; const sp = g && g.userData.spec; return !!(sp && sp.enigma != null && st().quesiti[sp.enigma] && linkedFurn(sp.enigma) === g && !ps().movedFurn[g.userData.idx]); }
function asideDir(x, z, step) {
  const toC = new V3(-x, 0, -z); if (toC.lengthSq() < 0.01) toC.set(0, 0, 1); toC.normalize();
  const camSide = new V3(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));
  const cands = [toC, camSide, camSide.clone().negate(), toC.clone().negate()];
  for (const d of cands) { const tx = x + d.x * step, tz = z + d.z * step; if (Math.abs(tx) < room.W / 2 - 0.3 && Math.abs(tz) < room.D / 2 - 0.3) return d; }
  return toC;
}
function slideFurnAside(fi) {
  if (!furnMovable(fi)) return; const c = collectCarry(fi), g = c.g; const ext = Math.max(c.ext.maxX - c.ext.minX, c.ext.maxZ - c.ext.minZ);
  const step = clamp(ext * 0.75, 0.6, 1.6); const d = asideDir(g.position.x, g.position.z, step); const x0 = g.position.x, z0 = g.position.z;
  tween(0.55, k => { const e = 1 - Math.pow(1 - k, 3); g.position.x = x0 + d.x * step * e; g.position.z = z0 + d.z * step * e; clampFurn(c); applyCarry(c); }, () => {
    if (Math.hypot(g.position.x - x0, g.position.z - z0) < 0.3) { g.rotation.y += 0.6; applyCarry(c); }
    finalizeFurn(c);
  });
}
function slideObjAside(oi) {
  const o = objOf(oi); if (!o) return; const g = o.group; const step = 0.4; const d = asideDir(g.position.x, g.position.z, step); const x0 = g.position.x, z0 = g.position.z, y0 = g.position.y;
  tween(0.4, k => { const e = 1 - Math.pow(1 - k, 3); g.position.x = x0 + d.x * step * e; g.position.z = z0 + d.z * step * e; g.position.y = y0 + Math.sin(Math.PI * k) * 0.15; }, () => dropObject(oi));
}
// ---- aiuto: fa brillare per qualche secondo ciò che nasconde ancora qualcosa
function glow(g, on) { g.traverse(m => { if (!m.isMesh || !m.material || !m.material.emissive) return; if (!m.userData.baseEm) m.userData.baseEm = m.material.emissive.clone(); m.material.emissive.copy(on ? new THREE.Color('#8a6a00') : m.userData.baseEm); }); }
let glowTimer = null;
function flashHiders() {
  if (sceneMode !== 'room' || !room) return; const p = ps(); const list = [];
  st().oggetti.forEach((o, i) => { const ob = objOf(i); if (!ob) return; if ((o.ruolo === 'contenitore_apribile' && !p.opened[i]) || (o.ruolo.startsWith('copre_') && !p.movedObj[i])) list.push(ob.group); });
  room.furniture.forEach((g, fi) => { if (furnHidesSomething(fi)) list.push(g); });
  if (!list.length) { toast(T.nothingLeft); return; }
  clearInterval(glowTimer); let n = 0; glowTimer = setInterval(() => { n++; list.forEach(g => glow(g, n % 2 === 1)); if (n >= 8) { clearInterval(glowTimer); list.forEach(g => glow(g, false)); } }, 380);
  toast(T.whereHint);
}
function moveFurnBy(fi, dx, dz) { if (!furnMovable(fi)) return; const c = collectCarry(fi); c.g.position.x += dx; c.g.position.z += dz; clampFurn(c); applyCarry(c); finalizeFurn(c); }
function rotateSelected() {
  if (selectedObj >= 0) { const o = objOf(selectedObj); if (!o) return; const r0 = o.group.rotation.y; tween(0.25, k => { o.group.rotation.y = r0 + k * Math.PI / 4; }, () => { o.data._rotY = o.group.rotation.y; }); return; }
  if (selectedFurn >= 0) {
    if (!furnMovable(selectedFurn)) { toast(tr('fixedFurn', { name: furnName(room.furniture[selectedFurn]) })); return; }
    const c = collectCarry(selectedFurn); const r0 = c.g.rotation.y;
    tween(0.3, k => { c.g.rotation.y = r0 + k * Math.PI / 4; applyCarry(c); }, () => { const c2 = collectCarry(selectedFurn); Object.assign(c2, { objs: c.objs, hs: c.hs, rot0: c.rot0 }); clampFurn(c2); applyCarry(c2); finalizeFurn(c2); });
  }
}
function selectedTarget() { if (selectedObj >= 0) { const o = objOf(selectedObj); return o ? { g: o.group, d: 0.95, y: o.group.position.y + o.h * 0.5 } : null; } if (selectedFurn >= 0 && room.furniture[selectedFurn]) { const g = room.furniture[selectedFurn]; const b = new THREE.Box3().setFromObject(g); const sz = b.getSize(new V3()); return { g, d: 1.1 + Math.max(sz.x, sz.z) * 0.55, y: b.min.y + sz.y * 0.6 }; } return null; }
function approach() {
  const t = selectedTarget(); if (!t) return; if (viewMode !== 'fp') setViewMode('fp');
  const p = t.g.position; const dir = new V3(fp.pos.x - p.x, 0, fp.pos.z - p.z); if (dir.lengthSq() < 1e-4) dir.set(0, 0, 1); dir.normalize();
  const to = new V3(p.x + dir.x * t.d, fp.eye, p.z + dir.z * t.d); resolveCollision(to);
  const dx = p.x - to.x, dz = p.z - to.z; const yaw = Math.atan2(-dx, -dz); const pitch = clamp(Math.atan2(t.y - fp.eye, Math.hypot(dx, dz)), -1.1, 0.9);
  fp.walk = { from: fp.pos.clone(), to, t: 0, dur: reduceMotion ? 0.001 : Math.max(0.5, Math.min(2.2, to.distanceTo(fp.pos) / 2.2)), y0: fp.yaw, y1: fp.yaw + Math.atan2(Math.sin(yaw - fp.yaw), Math.cos(yaw - fp.yaw)), p0: fp.pitch, p1: pitch };
}
function toggleCrouch() { if (viewMode !== 'fp') return; const to = fp.eye > 1.2 ? 0.95 : 1.6; const from = fp.eye; tween(0.35, k => { fp.eye = lerp(from, to, k); fp.pos.y = fp.eye; }); setTimeout(renderBottom, 400); }
let ptr = null;
stage.addEventListener('pointerdown', e => {
  if (e.target !== canvas) return;
  if (editMode) { if (!ptr) edDown(e); return; }
  if (modalState || inspectOpen || ptr) return;
  unlockAudio(); hideToastSoon();
  const oi = pickObject(e.clientX, e.clientY);
  const base = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
  if (oi >= 0) { controls.enabled = false; ptr = Object.assign(base, { kind: 'obj', oi }); e.preventDefault(); }
  else {
    const fi = pickFurniture(e.clientX, e.clientY);
    if (fi >= 0 && fi === selectedFurn && furnMovable(fi)) { controls.enabled = false; const c = collectCarry(fi); const h = floorHit(e.clientX, e.clientY); ptr = Object.assign(base, { kind: 'furn', fi, carry: c, off: h ? c.g.position.clone().sub(h) : new V3() }); e.preventDefault(); }
    else ptr = Object.assign(base, { kind: viewMode === 'fp' ? 'look' : 'orbit', clickFurn: fi });
  }
  try { canvas.setPointerCapture(e.pointerId); } catch (er) { }
}, true);
window.addEventListener('pointermove', e => {
  if (editMode) { edMove(e); return; }
  if (!ptr) { hover(e); return; }
  if (e.pointerId !== ptr.id) return;
  if (Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) > 6) ptr.moved = true;
  const dx = e.clientX - ptr.lx, dy = e.clientY - ptr.ly; ptr.lx = e.clientX; ptr.ly = e.clientY;
  if (ptr.kind === 'obj' && ptr.moved) dragObjectTo(ptr.oi, e.clientX, e.clientY);
  else if (ptr.kind === 'furn' && ptr.moved) { const h = floorHit(e.clientX, e.clientY); if (h) { const g = ptr.carry.g; g.position.x = h.x + ptr.off.x; g.position.z = h.z + ptr.off.z; clampFurn(ptr.carry); applyCarry(ptr.carry); } }
  else if (ptr.kind === 'look') { fp.yaw += dx * 0.0045; fp.pitch = clamp(fp.pitch + dy * 0.0038, -1.2, 1.1); if (gyro.on) gyro.off += dx * 0.0045; fp.walk = null; }
});
window.addEventListener('pointerup', e => {
  if (editMode) { edUp(e); return; }
  if (!ptr || e.pointerId !== ptr.id) return;
  const p = ptr; ptr = null; controls.enabled = viewMode === 'diorama';
  if (p.kind === 'obj') { if (p.moved) dropObject(p.oi); else interactObject(p.oi); }
  else if (p.kind === 'furn') { if (p.moved) finalizeFurn(p.carry); renderBottom(); }
  else if (!p.moved && p.clickFurn >= 0 && furnHidesSomething(p.clickFurn)) { selectFurn(p.clickFurn); slideFurnAside(p.clickFurn); renderBottom(); }
  else if (!p.moved && p.clickFurn >= 0) { selectFurn(p.clickFurn); const g = room.furniture[p.clickFurn]; toast(furnMovable(p.clickFurn) ? tr('furnSelected', { name: furnName(g) }) : tr('fixedFurn', { name: furnName(g) })); renderBottom(); }
  else if (p.kind === 'look' && !p.moved) { if (selectedFurn >= 0 || selectedObj >= 0) { selectedFurn = -1; selectedObj = -1; renderBottom(); } clickWalk(e.clientX, e.clientY); }
});
window.addEventListener('pointercancel', () => { if (ptr && ptr.kind === 'obj' && ptr.moved) dropObject(ptr.oi); if (ptr && ptr.kind === 'furn' && ptr.moved) finalizeFurn(ptr.carry); ptr = null; controls.enabled = viewMode === 'diorama'; });
canvas.addEventListener('dblclick', e => { if (editMode || modalState || inspectOpen) return; const oi = pickObject(e.clientX, e.clientY); if (oi >= 0) { openInspect(oi); return; } const fi = pickFurniture(e.clientX, e.clientY); if (fi >= 0) { selectFurn(fi); openInspectFurn(fi); } });
canvas.addEventListener('wheel', e => { if (editMode || viewMode !== 'fp' || modalState || inspectOpen || !room) return; e.preventDefault(); const f = new V3(-Math.sin(fp.yaw), 0, -Math.cos(fp.yaw)); fp.walk = null; fp.pos.addScaledVector(f, clamp(-e.deltaY * 0.004, -0.6, 0.6)); resolveCollision(fp.pos); }, { passive: false });
function hover(e) {
  if (e.target !== canvas || modalState) { if (hoverObj >= 0) { setHighlight(hoverObj, false); hoverObj = -1; } return; }
  const oi = pickObject(e.clientX, e.clientY); const fi = oi < 0 ? pickFurniture(e.clientX, e.clientY) : -1;
  if (oi !== hoverObj) { if (hoverObj >= 0 && hoverObj !== focusedObj) setHighlight(hoverObj, false); hoverObj = oi; if (oi >= 0) setHighlight(oi, true); }
  canvas.style.cursor = oi >= 0 || (fi >= 0 && fi === selectedFurn && furnMovable(fi)) ? 'grab' : fi >= 0 ? 'pointer' : viewMode === 'fp' ? 'crosshair' : 'move';
}
function setHighlight(oi, on) {
  const o = objOf(oi); if (!o) return;
  o.group.traverse(m => { if (!m.isMesh || !m.material || !m.material.emissive) return; if (!m.userData.baseEm) m.userData.baseEm = m.material.emissive.clone(); m.material.emissive.copy(on ? new THREE.Color('#6b5410') : m.userData.baseEm); });
}
function surfaceHit(cx, cy) {
  setRay(cx, cy); const hits = ray.intersectObjects(room.surfaces, false);
  for (const h of hits) { const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.y > 0.6) return h.point; }
  return null;
}
function dragObjectTo(oi, cx, cy) {
  const o = objOf(oi); if (!o) return; const p = surfaceHit(cx, cy); if (!p) return;
  if (selectedObj !== oi) { selectObj(oi); renderBottom(); }
  o.group.position.set(clamp(p.x, -room.W / 2 + 0.15, room.W / 2 - 0.15), p.y + 0.08, clamp(p.z, -room.D / 2 + 0.15, room.D / 2 - 0.15));
}
function dropObject(oi) {
  const o = objOf(oi); if (!o) return; const g = o.group;
  const target = dropPoint(room, g.position.x, g.position.z, g.position.y + 0.12);
  const y0 = g.position.y; tween(0.18, k => { g.position.y = lerp(y0, target.y, k); });
  o.data._pos = { x: target.x, y: target.y, z: target.z };
  const init = o.data._init; if (init && (Math.hypot(target.x - init.x, target.z - init.z) > 0.12 || Math.abs(target.y - init.y) > 0.1)) markMoved(oi);
  buildMarkers();
}
function clickWalk(cx, cy) {
  if (viewMode !== 'fp' || !room) return; setRay(cx, cy);
  const hits = ray.intersectObjects(room.root.children, true); if (!hits.length || !hits[0].object.userData.floor) return;
  const to = hits[0].point.clone(); to.y = fp.eye; resolveCollision(to);
  const d = to.distanceTo(fp.pos); if (d < 0.2) return;
  if (reduceMotion) { fp.pos.copy(to); return; }
  fp.walk = { from: fp.pos.clone(), to, t: 0, dur: Math.min(2.5, d / 2.4) };
}

// -------------------------------------------------------- INTERAZIONI
function markMoved(oi) {
  const p = ps(); if (p.movedObj[oi]) return; p.movedObj[oi] = true;
  const o = st().oggetti[oi]; const name = o.nome;
  if (o.ruolo !== 'copre_hotspot' && o._init && sceneMode === 'room') {
    hsPos.forEach((hp, qi) => { if (hp && Math.hypot(o._init.x - hp.x, o._init.z - hp.z) < 0.2 && Math.abs(o._init.y - hp.y) < 0.3) { (p.revealedQ = p.revealedQ || {})[qi] = true; announce(tr('foundUnder', { name })); } });
  }
  if (o.ruolo === 'copre_hotspot') { announce(tr('foundUnder', { name })); openHotspot(o.targetHotspotIndex); }
  else if (o.ruolo === 'copre_chiave') { announce(tr('foundUnder', { name })); openKey(oi); }
  else if (o.ruolo === 'copre_suggerimento') { announce(tr('foundUnder', { name })); openClue(oi); }
  renderUI();
}
function interactObject(oi) {
  const o = st().oggetti[oi]; if (!o) return; selectObj(oi); const name = o.nome; const p = ps();
  if (o.ruolo === 'oggetto_hotspot') {
    p.tapped = p.tapped || {};
    if (!p.tapped[oi]) { p.tapped[oi] = true; openInspect(oi, true); toast(tr('tapAgain', { name })); }
    else openHotspot(o.targetHotspotIndex);
    renderBottom(); return;
  }
  if (o.ruolo === 'contenitore_apribile') {
    if (!p.opened[oi]) {
      p.opened[oi] = true; const ob = objOf(oi);
      if (ob && ob.group.userData.lid) { const lid = ob.group.userData.lid; tween(0.6, k => { lid.rotation.x = -1.9 * k; }); }
      announce(tr('openedMsg', { name }));
      setTimeout(() => { const r = o.contenutoRivelato; if (r === 'hotspot') openHotspot(o.targetHotspotIndex); else if (r === 'chiave') openKey(oi); else openClue(oi); renderUI(); }, reduceMotion ? 0 : 650);
    } else { const r = o.contenutoRivelato; if (r === 'hotspot') openHotspot(o.targetHotspotIndex); else if (r === 'chiave') openKey(oi); else openClue(oi); }
    renderBottom(); return;
  }
  if (p.movedObj[oi]) { const r = o.ruolo; if (r === 'copre_hotspot') openHotspot(o.targetHotspotIndex); else if (r === 'copre_chiave') openKey(oi); else if (r === 'copre_suggerimento') openClue(oi); else toast(tr('nothingUnder', { name })); }
  else if (o.ruolo.startsWith('copre_')) slideObjAside(oi);
  else toast(tr('tryMove', { name }));
  renderBottom();
}
function revealedKind(oi) {
  const o = st().oggetti[oi], p = ps();
  if (o.ruolo === 'copre_chiave' && p.movedObj[oi]) return 'key';
  if (o.ruolo === 'copre_suggerimento' && p.movedObj[oi]) return 'clue';
  if (o.ruolo === 'contenitore_apribile' && p.opened[oi]) return o.contenutoRivelato === 'chiave' ? 'key' : o.contenutoRivelato === 'suggerimento' ? 'clue' : null;
  return null;
}
function revealPos(oi) {
  const o = st().oggetti[oi];
  if (o.ruolo === 'contenitore_apribile') { const ob = objOf(oi); return ob ? ob.group.position.clone().add(new V3(0, ob.h * 0.75, 0)) : null; }
  return new V3(o._init.x, o._init.y + 0.06, o._init.z);
}
// enigma che era nascosto da un oggetto, un contenitore o un elemento della scena
function wasHidden(qi) {
  if (linkedFurn(qi) || (ps().revealedQ || {})[qi]) return true;
  return st().oggetti.some(o => (o.ruolo === 'copre_hotspot' || (o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'hotspot')) && o.targetHotspotIndex === qi);
}
function isCovered(qi) {
  const s = st(), p = ps(); const hp = hsPos[qi];
  const fg = linkedFurn(qi); if (fg && !p.movedFurn[fg.userData.idx]) return true;
  return s.oggetti.some((o, oi) => {
    if (oi === objHider(qi)) { if (o.ruolo === 'copre_hotspot') return !p.movedObj[oi]; if (o.ruolo === 'contenitore_apribile') return !p.opened[oi]; return false; }
    if (p.movedObj[oi] || o.ruolo === 'contenitore_apribile' || o.ruolo === 'oggetto_hotspot' || !o._pos || !hp) return false;
    return Math.hypot(o._pos.x - hp.x, o._pos.z - hp.z) < 0.16 && Math.abs(o._pos.y - hp.y) < 0.25;
  });
}
// niente serrature: i vecchi ruoli «chiave» diventano indizi, la stanza si completa con gli enigmi
(DATA.stanze || []).forEach(s => (s.oggetti || []).forEach(o => { if (o.ruolo === 'copre_chiave') { o.ruolo = 'copre_suggerimento'; if (!o.contenutoNascosto) o.contenutoNascosto = o.passwordChiave || ''; } if (o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'chiave') { o.contenutoRivelato = 'suggerimento'; if (!o.contenutoNascosto) o.contenutoNascosto = o.passwordChiave || ''; } o.passwordChiave = ''; }));
const keyObjs = r => [];
const allQ = r => DATA.stanze[r].quesiti.every((_, i) => !!progress[r].solvedQ[i]);
const isRoomSolved = r => allQ(r) && keyObjs(r).every(([, i]) => !!progress[r].unlockedKeys[i]);
const isRoomUnlocked = r => { if (r <= 0 || escapeCompleted || teacherUnlocked) return true; for (let i = 0; i < r; i++) if (!isRoomSolved(i)) return false; return true; };
const isFinalUnlocked = () => escapeCompleted || teacherUnlocked || DATA.stanze.every((_, i) => isRoomSolved(i));
const toExploreCount = () => sceneMode !== 'room' ? 0 : st().oggetti.filter((o, i) => (o.ruolo === 'contenitore_apribile' && !ps().opened[i]) || (o.ruolo.startsWith('copre_') && !ps().movedObj[i])).length + (room ? room.furniture.filter(f => f.userData.spec && f.userData.spec.enigma != null && st().quesiti[f.userData.spec.enigma] && linkedFurn(f.userData.spec.enigma) === f && !ps().movedFurn[f.userData.idx]).length : 0);

// --------------------------------------------------------- MARCATORI
let markerDefs = [];
function buildMarkers() {
  const ov = $('markers'); let html = ''; markerDefs = [];
  if (editMode && sceneMode === 'room') {
    const s = st();
    s.quesiti.forEach((q, qi) => {
      const sel = edSel && edSel.k === 'hs' && edSel.qi === qi; const aria = esc('Enigma ' + (qi + 1) + ': ' + (q.titolo || ''));
      const follow = s.oggetti.findIndex(o => o.ruolo === 'oggetto_hotspot' && o.targetHotspotIndex === qi);
      if (follow >= 0) { html += `<button class="hs-node small ed" id="mk-hs-${qi}" data-hs="${qi}" style="--c:#7c3aed" aria-label="${aria}">${qi + 1}</button>`; markerDefs.push({ id: 'mk-hs-' + qi, follow }); return; }
      if (!hsPos[qi]) return;
      html += `<button class="hs-node ed ${sel ? 'sel' : ''}" id="mk-hs-${qi}" data-hs="${qi}" style="--c:${sel ? '#ca8a04' : '#7c3aed'}" aria-label="${aria}">${qi + 1}</button>`; markerDefs.push({ id: 'mk-hs-' + qi, pos: hsPos[qi], noOcc: true });
    });
  } else if (sceneMode === 'room') {
    const s = st(), p = ps(), c1 = accent();
    s.quesiti.forEach((q, qi) => {
      const sol = !!p.solvedQ[qi], unl = qi === 0 || !!p.solvedQ[qi - 1];
      const col = sol ? '#16a34a' : unl ? c1 : '#334155'; const lbl = sol ? '✓' : unl ? qi + 1 : '🔒';
      const aria = esc(T.questionDefault + ' ' + (qi + 1) + ': ' + (q.titolo || ''));
      const follow = s.oggetti.findIndex(o => o.ruolo === 'oggetto_hotspot' && o.targetHotspotIndex === qi);
      if (follow >= 0) { html += `<button class="hs-node small" id="mk-hs-${qi}" data-hs="${qi}" style="--c:${col}" aria-label="${aria}">${lbl}</button>`; markerDefs.push({ id: 'mk-hs-' + qi, follow, sceneOnly: true }); return; }
      if (!hsPos[qi] || isCovered(qi)) return;
      const rev = wasHidden(qi);
      html += `<button class="hs-node ${rev ? 'revealed' : ''}" id="mk-hs-${qi}" data-hs="${qi}" style="--c:${col}" aria-label="${aria}">${lbl}</button>`;
      markerDefs.push(rev ? { id: 'mk-hs-' + qi, pos: hsPos[qi].clone().add(new V3(0, 0.14, 0)), noOcc: true } : { id: 'mk-hs-' + qi, pos: hsPos[qi], sceneOnly: true });
    });
    s.oggetti.forEach((o, oi) => {
      const k = revealedKind(oi); if (!k) return; const pos = revealPos(oi); if (!pos) return;
      const col = k === 'key' ? (p.unlockedKeys[oi] ? '#16a34a' : '#d97706') : '#0284c7';
      html += `<button class="hs-node" id="mk-rv-${oi}" data-${k}="${oi}" style="--c:${col}" aria-label="${esc(k === 'key' ? T.keyModalTitle : T.clueModalTitle)}">${k === 'key' ? '🔑' : '💡'}</button>`; markerDefs.push({ id: 'mk-rv-' + oi, pos });
    });
  }
  html += '<div class="kbd-label" id="kbdLabel" hidden></div>';
  ov.innerHTML = html; markerDefs.forEach(m => { m.el = $(m.id); m.occ = false; });
}
$('markers').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; unlockAudio();
  if (editMode) { if (b.dataset.hs != null) { const qi = +b.dataset.hs; if (st().oggetti.some(o => o.ruolo === 'oggetto_hotspot' && o.targetHotspotIndex === qi)) { const oi = st().oggetti.findIndex(o => o.ruolo === 'oggetto_hotspot' && o.targetHotspotIndex === qi); edSelect({ k: 'obj', i: oi }); } else edSelect({ k: 'hs', qi }); } return; }
  if (b.dataset.hs != null) { const qi = +b.dataset.hs, fo = st().oggetti.findIndex(o => o.ruolo === 'oggetto_hotspot' && o.targetHotspotIndex === qi); if (fo >= 0 && sceneMode === 'room') interactObject(fo); else openHotspot(qi); } else if (b.dataset.key != null) openKey(+b.dataset.key); else if (b.dataset.clue != null) openClue(+b.dataset.clue);
});
const tmpV = new V3(), tmpC = new V3();
function updateMarkers(doOcc) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  for (const m of markerDefs) {
    if (!m.el) continue;
    let world = m.pos; if (m.follow != null) { const o = objOf(m.follow); if (!o) continue; world = tmpC.copy(o.group.position).add(new V3(0, o.h + 0.1, 0)); }
    tmpV.copy(world).applyMatrix4(camera.matrixWorldInverse);
    if (tmpV.z > -0.1) { m.el.style.display = 'none'; continue; }
    if (m.noOcc) m.occ = false; else if (doOcc) {
      const dir = world.clone().sub(camera.position); const dist = dir.length(); ray.set(camera.position, dir.normalize()); ray.far = Math.max(0.01, dist - 0.14);
      m.occ = ray.intersectObjects(m.sceneOnly ? [room.root] : [room.root, objRoot], true).some(hh => hh.object.visible && hh.object.material && hh.object.material.depthWrite !== false); ray.far = Infinity;
    }
    if (m.occ) { m.el.style.display = 'none'; continue; }
    tmpV.copy(world).project(camera);
    m.el.style.display = 'flex'; m.el.style.transform = `translate3d(${(tmpV.x * 0.5 + 0.5) * w}px,${(-tmpV.y * 0.5 + 0.5) * h}px,0) translate(-50%,-50%)`;
  }
  const kl = $('kbdLabel');
  if (kl) {
    const o = focusedObj >= 0 ? objOf(focusedObj) : null;
    if (!o) kl.hidden = true;
    else { tmpV.copy(o.group.position).add(new V3(0, o.h + 0.05, 0)).project(camera); kl.hidden = false; kl.textContent = (held === focusedObj ? '✋ ' : '⌨ ') + o.data.nome; kl.style.transform = `translate3d(${(tmpV.x * 0.5 + 0.5) * w}px,${(-tmpV.y * 0.5 + 0.5) * h}px,0) translate(-50%,-140%)`; }
  }
}

// ------------------------------------------------------------- LOOP
let last = performance.now(), frame = 0;
renderer.setAnimationLoop(now => {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; frame++;
  if (!room) return;
  updateTweens(dt);
  if (editMode) { controls.update(); room.walls.forEach(w => { tmpV.copy(camera.position).sub(w.center); w.decor.visible = tmpV.dot(w.normal) > 0; }); if (edSel && edSel.k === 'hs' && hsPos[edSel.qi] && !(tc && tc.dragging)) hsProxy.position.copy(hsPos[edSel.qi]); }
  else if (viewMode === 'fp') { if (!modalState && !inspectOpen) updateFP(dt); applyFP(); }
  else { controls.update(); room.walls.forEach(w => { tmpV.copy(camera.position).sub(w.center); w.decor.visible = tmpV.dot(w.normal) > 0; }); }
  const t = now / 1000;
  room.flames.forEach((f, i) => { const s = 0.85 + Math.sin(t * 11 + i * 1.7) * 0.12 + Math.sin(t * 23 + i) * 0.06; f.scale.set(1, s, 1); });
  room.flickerLights.forEach(f => { f.l.intensity = f.base * (0.82 + Math.sin(t * 9 + f.ph) * 0.1 + Math.sin(t * 21 + f.ph) * 0.08); });
  room.spinners.forEach(s => { s.rotation.z -= dt * 0.6; });
  room.updaters.forEach(u => u(dt, t));
  if (room.cityRing) { const dio = viewMode === 'diorama', cx = camera.position.x, cz = camera.position.z, L = Math.hypot(cx, cz) || 1; room.cityRing.forEach(b => { b.visible = !dio || (b.position.x * cx + b.position.z * cz) / L < 3; }); }
  const sg = selectedFurn >= 0 && room.furniture[selectedFurn] ? room.furniture[selectedFurn] : selectedObj >= 0 && objOf(selectedObj) ? objOf(selectedObj).group : null;
  if (sg) { selBox.box.setFromObject(sg); selBox.box.expandByScalar(0.02); selBox.visible = true; } else selBox.visible = false;
  if (!inspectOpen) { updateMarkers(frame % 8 === 0); renderer.render(scene, camera); }
});
function updateFP(dt) {
  const f = new V3(-Math.sin(fp.yaw), 0, -Math.cos(fp.yaw)), r = new V3(Math.cos(fp.yaw), 0, -Math.sin(fp.yaw));
  const mv = new V3(); const k = keys; let turn = 0;
  if (held < 0 && heldFurn < 0) {
    if (k.has('w') || k.has('arrowup')) mv.add(f); if (k.has('s') || k.has('arrowdown')) mv.sub(f);
    if (k.has('d')) mv.add(r); if (k.has('a')) mv.sub(r);
    if (k.has('arrowleft') || k.has('q')) turn += 1.8; if (k.has('arrowright') || k.has('e')) turn -= 1.8;
    if (mv.lengthSq() > 1) mv.normalize();
  }
  // joystick: avanti/indietro proporzionale all'inclinazione, sinistra/destra = girarsi
  if (joy.x || joy.y) { mv.addScaledVector(f, -joy.y); turn -= joy.x * 1.9; }
  const SPEED = 2.2, kv = 1 - Math.exp(-dt * 9), kt = 1 - Math.exp(-dt * 11);
  if (mv.lengthSq() > 1) mv.normalize();
  if (mv.lengthSq() > 0) fp.walk = null;
  fp.vel = fp.vel || new V3(); fp.vel.lerp(mv.multiplyScalar(SPEED), kv); if (fp.vel.lengthSq() < 1e-5 && mv.lengthSq() === 0) fp.vel.set(0, 0, 0);
  fp.yawV = (fp.yawV || 0) + (turn - (fp.yawV || 0)) * kt; if (Math.abs(fp.yawV) < 1e-3 && !turn) fp.yawV = 0; fp.yaw += fp.yawV * dt;
  if (fp.vel.lengthSq() > 0) { const before = fp.pos.clone(); fp.pos.addScaledVector(fp.vel, dt); resolveCollision(fp.pos); const moved = fp.pos.clone().sub(before); if (dt > 0) fp.vel.set(moved.x / dt, 0, moved.z / dt).clampLength(0, SPEED); }
  fp.pos.y = fp.eye;
  if (fp.walk) { const w = fp.walk; w.t += dt; const kk = Math.min(1, w.t / w.dur); const e = kk < 0.5 ? 2 * kk * kk : 1 - Math.pow(-2 * kk + 2, 2) / 2; fp.pos.lerpVectors(w.from, w.to, e); fp.pos.y = fp.eye; resolveCollision(fp.pos); if (w.y1 != null) { fp.yaw = lerp(w.y0, w.y1, e); fp.pitch = lerp(w.p0, w.p1, e); } if (kk >= 1) fp.walk = null; }
  if (gyro.on && gyro.locked && !ptr) { const ty = gyro.fy + gyro.off; const d = Math.atan2(Math.sin(ty - fp.yaw), Math.cos(ty - fp.yaw)); const b = 1 - Math.exp(-dt * 12); fp.yaw += d * b; fp.pitch += (clamp(gyro.fp, -1.1, 1) - fp.pitch) * b; }
}

// ---------------------------------------------------------- JOYSTICK
const joyEl = $('joy'), knob = $('joyKnob');
joyEl.addEventListener('pointerdown', e => { e.preventDefault(); knob.classList.remove('rel'); joy.id = e.pointerId; try { joyEl.setPointerCapture(e.pointerId); } catch (er) { } moveJoy(e); e.stopPropagation(); });
joyEl.addEventListener('pointermove', e => { if (e.pointerId === joy.id) moveJoy(e); });
const endJoy = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.classList.add('rel'); knob.style.transform = 'translate(-50%,-50%)'; };
joyEl.addEventListener('pointerup', endJoy); joyEl.addEventListener('pointercancel', endJoy);
function moveJoy(e) {
  const r = joyEl.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
  let l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; l = 1; }
  // zona morta circolare e risposta progressiva: piccoli spostamenti = movimenti lenti e precisi
  const DZ = 0.1; const m = l < DZ ? 0 : Math.pow((l - DZ) / (1 - DZ), 1.6);
  joy.x = l ? x / l * m : 0; joy.y = l ? y / l * m : 0;
  const travel = R - knob.offsetWidth / 2 + 4; knob.style.transform = `translate(calc(-50% + ${x * travel}px),calc(-50% + ${y * travel}px))`;
}

// ---------------------------------------------------------- GIROSCOPIO
const gyro = { on: false, locked: false, off: 0, fy: 0, fp: 0 };
function onOrient(e) {
  if (e.beta == null) return; const r = computeGyroYawPitch(e.alpha || 0, e.beta, e.gamma); const y = r.yaw * Math.PI / 180, p = r.pitch * Math.PI / 180;
  if (!gyro.locked) { gyro.locked = true; gyro.fy = y; gyro.fp = p; gyro.off = fp.yaw - y; return; }
  gyro.fy += Math.atan2(Math.sin(y - gyro.fy), Math.cos(y - gyro.fy)) * 0.35; gyro.fp += (p - gyro.fp) * 0.35;
}
async function toggleGyro() {
  if (gyro.on) { gyro.on = false; removeEventListener('deviceorientation', onOrient, true); renderBottom(); return; }
  try { if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') { const p = await DeviceOrientationEvent.requestPermission(); if (p !== 'granted') throw new Error('denied'); } }
  catch (e) { toast(T.gyroUnavailableMsg); return; }
  if (viewMode !== 'fp') setViewMode('fp');
  Object.assign(gyro, { on: true, locked: false, off: 0 }); addEventListener('deviceorientation', onOrient, true); toast(T.gyroActiveToast); renderBottom();
  setTimeout(() => { if (gyro.on && !gyro.locked) { gyro.on = false; removeEventListener('deviceorientation', onOrient, true); toast(location.protocol === 'file:' ? T.gyroLocalFileMsg : T.gyroUnavailableMsg); renderBottom(); } }, 1400);
}

// -------------------------------------------------------- AUDIO / TTS
const music = createSceneMusicController(); let audioUnlocked = false;
const activeAudio = () => sceneMode === 'intro' ? DATA.introAudio : sceneMode === 'finale' ? DATA.finaleAudio : st().audio;
// nessuna musica mentre il docente crea (builder o editor)
let edPending = false;
function syncMusic() { if (!audioUnlocked) return; const creating = bOpen || editMode || edPending; music.play(creating ? null : (activeAudio() || null), musicMuted); }
function unlockAudio() { const first = !audioUnlocked; if (first) music.unlock(); audioUnlocked = true; syncMusic(); if (first) checkAudioSoon(); }
['pointerdown', 'touchend', 'keydown'].forEach(ev => window.addEventListener(ev, () => { if (!audioUnlocked) unlockAudio(); }, { capture: true, passive: true }));

function announce(msg) { const l = $('live'); l.textContent = ''; setTimeout(() => { l.textContent = msg; }, 40); }
function toast(msg) { const el = $('toast'); el.textContent = msg; el.hidden = false; announce(msg); if (A11Y.autoread && !modalState && !editMode) speak(msg); clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 3600); }
function hideToastSoon() { clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 1600); }

// ------------------------------------------------------------- NAV
function setScene(mode, idx) {
  if (transitionTimer) { clearTimeout(transitionTimer); transitionTimer = null; }
  sceneMode = mode; if (idx != null) roomIdx = idx; loadScene();
}
function setViewMode(m) {
  if (m === viewMode || !room) return; viewMode = m;
  if (m === 'diorama') { room.ceiling.visible = false; enterDiorama(); if (gyro.on) toggleGyro(); }
  else { controls.enabled = false; room.ceiling.visible = true; room.walls.forEach(w => { w.decor.visible = true; }); applyFP(); }
  renderUI();
}
function lookDir(yaw) { if (viewMode !== 'fp') setViewMode('fp'); fp.yaw = yaw; fp.pitch = 0; if (gyro.on) gyro.off = yaw - gyro.fy; }
function startGame() { gameStartTime = Date.now(); modalState = null; resetRunState(); progress = freshProgress(); setScene('room', 0); }
function goRoom(i) { if (!isRoomUnlocked(i) && i === roomIdx + 1 && sceneMode === 'room' && allQ(roomIdx) && pendingKeys(roomIdx).length) { showKeysPending(); return; } if (!isRoomUnlocked(i)) { modalState = { type: 'room_locked', targetIdx: i }; renderModal(); return; } modalState = null; setScene('room', i); }
function openFinal() { if (!isFinalUnlocked()) { modalState = { type: 'final_locked' }; renderModal(); return; } modalState = { type: escapeCompleted ? 'victory' : 'final', feedback: '' }; if (sceneMode !== 'finale') setScene('finale'); else renderUI(); }
function goIntro() { modalState = { type: 'intro' }; if (sceneMode !== 'intro') setScene('intro'); else renderUI(); }
function advanceFrom(r) { if (r + 1 < DATA.stanze.length) { modalState = null; setScene('room', r + 1); } else { modalState = { type: 'final', feedback: '' }; setScene('finale'); } }
function roomCompleted(r) { modalState = { type: 'room_complete', completedRoomIdx: r, isLast: r + 1 >= DATA.stanze.length }; renderUI(); if (transitionTimer) clearTimeout(transitionTimer); transitionTimer = setTimeout(() => advanceFrom(r), 3200); }
function closeModal() { modalState = null; stopSpeak(); renderUI(); }
function replay() {
  if (transitionTimer) clearTimeout(transitionTimer); escapeCompleted = false; elapsedSeconds = 0; progress = freshProgress();
  resetRunState();
  modalState = { type: 'intro' }; setScene('intro');
}

// ------------------------------------------------------------- ENIGMI
function openHotspot(qi) {
  const p = ps(), s = st(); if (qi == null || !s.quesiti[qi]) return;
  activeQIdx = qi;
  if (qi > 0 && !p.solvedQ[qi - 1]) { modalState = { type: 'locked_hs' }; renderModal(); return; }
  const pq = qi > 0 ? s.quesiti[qi - 1] : null;
  const needPass = pq && pq.tipo === 'esterno' && (pq.passwordSbloccoSuccessivo || '').trim() && !p.unlockedQ[qi];
  modalState = { type: needPass ? 'unlock_hs' : 'hotspot', feedback: '' }; renderModal();
}
// tutti gli enigmi risolti ma manca la serratura: finestra chiara con il codice e l'aiuto per trovarla
function pendingKeys(r) { return keyObjs(r).filter(([, i]) => !progress[r].unlockedKeys[i]); }
function showKeysPending() { modalState = { type: 'keys_pending' }; announce(tr('keysMissing', { codes: pendingKeys(roomIdx).map(([o]) => o.passwordChiave).join(' • ') })); renderUI(); }
function flashKeys() {
  if (sceneMode !== 'room' || !room) return; const list = pendingKeys(roomIdx).map(([, i]) => objOf(i)).filter(Boolean).map(o => o.group);
  if (!list.length) return; clearInterval(glowTimer); let n = 0; glowTimer = setInterval(() => { n++; list.forEach(g => glow(g, n % 2 === 1)); if (n >= 10) { clearInterval(glowTimer); list.forEach(g => glow(g, false)); } }, 380);
}
function openKey(oi) { activeKeyIdx = oi; modalState = { type: 'key', feedback: '' }; renderModal(); }
function openClue(oi) { activeClueIdx = oi; modalState = { type: 'clue' }; renderModal(); }
function afterSolved(qi) {
  const p = ps(), s = st(); p.solvedQ[qi] = true; p.unlockedQ[qi + 1] = true;
  if (isRoomSolved(roomIdx)) { roomCompleted(roomIdx); return; }
  if (allQ(roomIdx)) { showKeysPending(); return; }
  else modalState.feedback = '✅ ' + (qi + 1 < s.quesiti.length ? tr('solvedSearchNextMsg', { next: qi + 2 }) : T.correctMsg);
  modalState.ok = true; announce(modalState.feedback); renderUI();
}
function checkAnswer(val) {
  const q = st().quesiti[activeQIdx];
  if (norm(val) && norm(val) === norm(q.rispostaCorretta)) afterSolved(activeQIdx);
  else { modalState.feedback = '❌ ' + (q.feedbackErrore || T.wrongMsg); modalState.ok = false; announce(modalState.feedback); renderModal(); }
}
function completeExternal() {
  const q = st().quesiti[activeQIdx], ec = norm(q.passwordSbloccoSuccessivo); const v = $('iframeCodeInput') ? $('iframeCodeInput').value : '';
  if (ec && norm(v) !== ec) { modalState.feedback = '❌ ' + T.wrongPassMsg; modalState.ok = false; renderModal(); return; }
  afterSolved(activeQIdx);
}
function verifyExtPass() { const pq = st().quesiti[activeQIdx - 1]; if (norm($('extPassInput').value) === norm(pq.passwordSbloccoSuccessivo)) { ps().unlockedQ[activeQIdx] = true; modalState = { type: 'hotspot', feedback: '' }; renderModal(); } else { modalState.feedback = '❌ ' + T.wrongPassMsg; modalState.ok = false; renderModal(); } }
function verifyKey() {
  const o = st().oggetti[activeKeyIdx];
  if (norm($('keyPassInput').value) === norm(o.passwordChiave)) {
    ps().unlockedKeys[activeKeyIdx] = true;
    if (isRoomSolved(roomIdx)) { roomCompleted(roomIdx); return; }
    modalState.feedback = '✅ ' + T.keyUnlockedMsg + ' ' + st().letteraFinale; modalState.ok = true; renderUI();
  } else { modalState.feedback = '❌ ' + T.wrongPassMsg; modalState.ok = false; renderModal(); }
}
function verifyFinal() {
  const exp = DATA.stanze.map(s => (s.letteraFinale || '').toUpperCase()).join('');
  if (($('finalPassInput').value || '').trim().toUpperCase() === exp) { elapsedSeconds = Math.max(1, Math.round((Date.now() - gameStartTime) / 1000)); escapeCompleted = true; modalState = { type: 'victory' }; renderUI(); }
  else { modalState.feedback = '❌ ' + T.wrongPassMsg; modalState.ok = false; renderModal(); }
}
function verifyPin() { if (($('pinInput').value || '').trim() === String(DATA.pinDocente || '1234').trim()) { teacherUnlocked = true; renderUI(); } else { modalState.feedback = '❌ ' + T.wrongPassMsg; renderModal(); } }

// ------------------------------------------------------------------ UI
function renderUI() { if (editMode) { renderEditorUI(); return; } renderTop(); renderBottom(); buildMarkers(); renderObjList(); renderModal(); }
function renderTop() {
  const c1 = accent();
  let letters = ''; DATA.stanze.forEach((s, i) => { const d = isRoomSolved(i) || escapeCompleted; letters += `<span class="slot ${d ? 'done' : ''}">${d ? esc(s.letteraFinale) : '?'}</span>`; });
  const sub = sceneMode === 'intro' ? T.introSceneBadge.replace('360°', '3D') : sceneMode === 'finale' ? T.finalSceneBadge.replace('360°', '3D') : `${T.roomLabel} ${roomIdx + 1}/${DATA.stanze.length}`;
  const tit = sceneMode === 'intro' ? DATA.titolo : sceneMode === 'finale' ? (escapeCompleted ? T.recapTitle : T.finalTitle) : st().nome;
  let extra = '';
  if (sceneMode === 'room') {
    const p = ps(); const pend = keyObjs(roomIdx).filter(([, i]) => !p.unlockedKeys[i]);
    if (allQ(roomIdx) && pend.length) extra += `<span class="chip warn">🔑 ${esc(T.earnedCodeBadge)}: ${esc(pend.map(([o]) => o.passwordChiave).join(' • '))}</span>`;
    if (DATA.mostraContatore !== false) { const n = toExploreCount(); extra += `<span class="chip">${esc(T.toExplore)}: <b>${n}</b></span>`; if (n > 0) extra += `<button class="pill" data-a="where">💡 ${esc(T.whereBtn)}</button>`; }
  }
  const fOpen = isFinalUnlocked();
  $('hudTop').innerHTML = `<div class="glass titlebox"><div><div class="sub">${esc(sub)} • ${esc(LANG_LABEL)} (${esc(DATA.livello)})</div><div class="ttl">${esc(tit)}</div></div><div class="letters" aria-label="${esc(T.collectedLettersLabel)}">${letters}</div>${extra}</div>
  <div class="tbtns"><button class="glass btn" id="btnFinal" style="background:${escapeCompleted ? '#16a34a' : fOpen ? c1 : 'rgba(30,41,59,.85)'}">${fOpen ? '🔑' : '🔒'} ${esc(escapeCompleted ? T.viewRecapBtn : T.finalBtn)}</button>${!IS_EXPORT && DATA.modalita !== 'studente' ? '<button class="glass btn" id="btnBuilder" style="background:#7c3aed">🛠 Builder</button>' : ''}<button class="glass btn" id="btnA11y" aria-label="${esc(AL().title)}" title="${esc(AL().title)}">♿</button><button class="glass btn ${teacherUnlocked ? 'on' : ''}" id="btnTeacher">${teacherUnlocked ? '🔓 ' + esc(T.teacherModeBadge) : '⚙️ ' + esc(T.teacherPinBtn)}</button></div>`;
  $('btnFinal').onclick = openFinal; if ($('btnBuilder')) $('btnBuilder').onclick = () => openBuilder(DATA.stanze.length ? 4 : 1); $('btnA11y').onclick = () => { unlockAudio(); modalState = { type: 'a11y', feedback: '' }; renderModal(); }; $('btnTeacher').onclick = () => { modalState = { type: 'teacher', feedback: '' }; renderModal(); };
}
function renderBottom() {
  const c1 = accent(); const hasMus = !!activeAudio();
  let tools = '';
  if (hasMus) tools += `<button class="pill ${!musicMuted ? 'on' : ''}" data-a="music">🎵 ${esc(T.musicBtn)}</button>`;
  tools += `<button class="pill ${viewMode === 'fp' ? 'on' : ''}" data-a="fp" aria-pressed="${viewMode === 'fp'}">🚶 ${esc(T.fpMode)}</button><button class="pill ${viewMode === 'diorama' ? 'on' : ''}" data-a="dio" aria-pressed="${viewMode === 'diorama'}">🏠 ${esc(T.dioramaMode)}</button>`;
  tools += `<button class="pill ${prefs.light ? 'on' : ''}" data-a="light" aria-pressed="${prefs.light}">⚡ ${esc(T.lightGfx)}</button>`;
  if ('DeviceOrientationEvent' in window && coarse) tools += `<button class="pill ${gyro.on ? 'on' : ''}" data-a="gyro">📱 ${esc(T.gyroBtn)}</button>`;
  if (viewMode === 'fp') tools += `<span class="sep dir"></span><button class="pill dir" data-a="dir" data-y="0">${esc(T.north)}</button><button class="pill dir" data-a="dir" data-y="${-Math.PI / 2}">${esc(T.east)}</button><button class="pill dir" data-a="dir" data-y="${Math.PI}">${esc(T.south)}</button><button class="pill dir" data-a="dir" data-y="${Math.PI / 2}">${esc(T.west)}</button>`;
  if (viewMode === 'fp') tools += `<button class="pill ${fp.eye < 1.2 ? 'on' : ''}" data-a="crouch">🧎 ${esc(fp.eye < 1.2 ? T.standBtn : T.crouchBtn)}</button>`;
  const selName = selectedObj >= 0 && sceneMode === 'room' && st().oggetti[selectedObj] ? st().oggetti[selectedObj].nome : selectedFurn >= 0 && room && room.furniture[selectedFurn] ? furnName(room.furniture[selectedFurn]) : '';
  if (selName) tools += `<span class="sep"></span><span class="chip sel">${esc(selName)}</span><button class="pill accent" data-a="inspect" style="background:${c1}">🔍 ${esc(T.inspectBtn)}</button><button class="pill" data-a="approach">🚶 ${esc(T.approachBtn)}</button>${selectedObj >= 0 || furnMovable(selectedFurn) ? `<button class="pill" data-a="rotate">⟳ ${esc(T.rotateBtn)}</button>` : ''}`;
  if (sceneMode === 'intro' && !modalState) tools += `<span class="sep"></span><button class="pill" data-a="brief">📖 ${esc(T.openSceneCardBtn)}</button><button class="pill accent" data-a="start" style="background:${c1}">▶ ${esc(T.startMission)}</button>`;
  let nav = `<button class="pill ${sceneMode === 'intro' ? 'cur' : ''}" data-a="intro" style="${sceneMode === 'intro' ? '--c:' + c1 : ''}">0. ${esc(T.introTitle)}</button>`;
  DATA.stanze.forEach((s, i) => { const u = isRoomUnlocked(i), sol = isRoomSolved(i) || escapeCompleted, act = sceneMode === 'room' && i === roomIdx; nav += `<button class="pill ${act ? 'cur' : ''} ${!u ? 'lock' : ''}" data-a="room" data-i="${i}" style="${act ? '--c:' + c1 : ''}">${!u ? '🔒 ' : ''}${i + 1}. ${esc(s.nome)}${sol ? ' ✓' : ''}</button>`; });
  nav += `<button class="pill ${sceneMode === 'finale' ? 'cur' : ''} ${!isFinalUnlocked() ? 'lock' : ''}" data-a="final" style="${sceneMode === 'finale' ? '--c:' + (escapeCompleted ? '#16a34a' : c1) : ''}">${isFinalUnlocked() ? '🏆' : '🔒'} ${esc(escapeCompleted ? T.viewRecapBtn : T.finalBtn)}</button>`;
  $('hudBottom').innerHTML = `<div class="bar glass">${tools}</div><div class="bar glass nav">${nav}</div>`;
  $('joy').hidden = !(viewMode === 'fp'); $('joy').style.bottom = ($('hudBottom').offsetHeight + 28) + 'px'; $('toast').style.bottom = ($('hudBottom').offsetHeight + 24) + 'px';
}
$('hudBottom').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; unlockAudio(); const a = b.dataset.a;
  if (a === 'music') { musicMuted = !musicMuted; syncMusic(); renderBottom(); }
  else if (a === 'fp') setViewMode('fp'); else if (a === 'dio') setViewMode('diorama');
  else if (a === 'light') { prefs.light = !prefs.light; try { localStorage.setItem('er3d_light', prefs.light ? '1' : '0'); } catch (er) { } applyPrefs(); loadScene(); }
  else if (a === 'gyro') toggleGyro();
  else if (a === 'dir') lookDir(+b.dataset.y);
  else if (a === 'inspect') { if (selectedObj >= 0) openInspect(selectedObj); else if (selectedFurn >= 0) openInspectFurn(selectedFurn); }
  else if (a === 'approach') approach(); else if (a === 'rotate') rotateSelected(); else if (a === 'crouch') toggleCrouch();
  else if (a === 'where') flashHiders();
  else if (a === 'brief') { modalState = { type: 'intro' }; renderUI(); }
  else if (a === 'start') startGame();
  else if (a === 'intro') goIntro();
  else if (a === 'room') goRoom(+b.dataset.i);
  else if (a === 'final') openFinal();
});

// lista oggetti accessibile da tastiera
function renderObjList() {
  const box = $('objList');
  if (!room) { box.innerHTML = ''; return; }
  if (sceneMode !== 'room') { box.innerHTML = `<p id="kbdHelp" class="sr">${esc(T.kbdHint)}</p>` + room.furniture.map((g, fi) => `<button class="obj-btn" data-furn="${fi}" aria-describedby="kbdHelp">${esc(furnName(g))}</button>`).join(''); return; }
  box.innerHTML = `<p id="kbdHelp" class="sr">${esc(T.kbdHint)}</p>` + st().oggetti.map((o, i) => `<button class="obj-btn" data-obj="${i}" aria-describedby="kbdHelp">${esc(o.nome)}</button>`).join('') + room.furniture.map((g, fi) => `<button class="obj-btn" data-furn="${fi}" aria-describedby="kbdHelp">${esc(furnName(g))}</button>`).join('');
}
$('objList').addEventListener('focusin', e => { const f = e.target.closest('[data-furn]'); if (f) { selectFurn(+f.dataset.furn); renderBottom(); return; } const b = e.target.closest('[data-obj]'); if (!b) return; focusedObj = +b.dataset.obj; selectObj(focusedObj); setHighlight(focusedObj, true); renderBottom(); });
$('objList').addEventListener('keydown', e => {
  const f = e.target.closest('[data-furn]'); if (!f) return; const fi = +f.dataset.furn;
  if (e.key === 'Enter') { e.preventDefault(); if (!furnMovable(fi)) { toast(tr('fixedFurn', { name: furnName(room.furniture[fi]) })); return; } heldFurn = heldFurn === fi ? -1 : fi; announce(heldFurn === fi ? tr('heldMsg', { name: furnName(room.furniture[fi]) }) : tr('droppedMsg', { name: furnName(room.furniture[fi]) })); }
  else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); rotateSelected(); }
  else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); approach(); }
  else if (e.key === 'i' || e.key === 'I') { e.preventDefault(); openInspectFurn(fi); }
  else if (heldFurn === fi && e.key.startsWith('Arrow')) { e.preventDefault(); const yaw = viewMode === 'fp' ? fp.yaw : Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z); const fw = new V3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new V3(Math.cos(yaw), 0, -Math.sin(yaw)); const d = new V3(); if (e.key === 'ArrowUp') d.add(fw); if (e.key === 'ArrowDown') d.sub(fw); if (e.key === 'ArrowRight') d.add(r); if (e.key === 'ArrowLeft') d.sub(r); moveFurnBy(fi, d.x * 0.15, d.z * 0.15); }
});
$('objList').addEventListener('focusout', e => { const f = e.target.closest('[data-furn]'); if (f) heldFurn = -1; });
$('objList').addEventListener('focusout', e => { const b = e.target.closest('[data-obj]'); if (!b) return; const i = +b.dataset.obj; if (held === i) dropHeld(); if (i !== hoverObj) setHighlight(i, false); focusedObj = -1; });
$('objList').addEventListener('keydown', e => {
  const b = e.target.closest('[data-obj]'); if (!b) return; const i = +b.dataset.obj; const o = objOf(i); if (!o) return;
  if (e.key === 'Enter') { e.preventDefault(); if (held === i) dropHeld(); else { held = i; o.group.position.y += 0.08; announce(tr('heldMsg', { name: o.data.nome })); } }
  else if (e.key === ' ') { e.preventDefault(); interactObject(i); }
  else if (e.key === 'i' || e.key === 'I') { e.preventDefault(); openInspect(i); }
  else if (e.key === 'r' || e.key === 'R') { e.preventDefault(); rotateSelected(); }
  else if (e.key === 'f' || e.key === 'F') { e.preventDefault(); approach(); }
  else if (held === i && e.key.startsWith('Arrow')) {
    e.preventDefault(); const step = 0.12; const yaw = viewMode === 'fp' ? fp.yaw : Math.atan2(camera.position.x - controls.target.x, camera.position.z - controls.target.z);
    const f = new V3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = new V3(Math.cos(yaw), 0, -Math.sin(yaw)); const d = new V3();
    if (e.key === 'ArrowUp') d.add(f); if (e.key === 'ArrowDown') d.sub(f); if (e.key === 'ArrowRight') d.add(r); if (e.key === 'ArrowLeft') d.sub(r);
    const g = o.group; const nx = clamp(g.position.x + d.x * step, -room.W / 2 + 0.15, room.W / 2 - 0.15), nz = clamp(g.position.z + d.z * step, -room.D / 2 + 0.15, room.D / 2 - 0.15);
    const p = dropPoint(room, nx, nz, g.position.y + 0.3); g.position.set(p.x, p.y + 0.08, p.z);
  }
});
function dropHeld() { const i = held; held = -1; const o = objOf(i); if (!o) return; dropObject(i); announce(tr('droppedMsg', { name: o.data.nome })); }

// tastiera globale
addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (editMode) { if (tag === 'input' || tag === 'textarea' || tag === 'select') return; edKey(e); return; }
  if (e.key === 'Escape') { if (inspectOpen) closeInspect(); else if (modalState && modalState.type !== 'room_complete') closeModal(); else if (held >= 0) dropHeld(); return; }
  if (tag === 'input' || tag === 'textarea' || modalState || inspectOpen) return;
  if (e.target.closest && e.target.closest('[data-obj],[data-furn]')) return;
  const k = e.key.toLowerCase();
  if (k === 'r') { rotateSelected(); return; } if (k === 'f') { approach(); return; } if (k === 'c') { toggleCrouch(); return; } if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { keys.add(k); if (k.startsWith('arrow')) e.preventDefault(); }
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());

// -------------------------------------------------------------- MODALI
function card(body, wide) { return `<div class="backdrop"><div class="card ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${body}</div></div>`; }
function head(badge, color, extra) { return `<div class="chead"><span class="badge" style="background:${color}">${badge}</span><div class="row">${extra || ''}${TTS ? `<button class="icon" data-m="speakCard" aria-label="${esc(speaking ? AL().stop : AL().readPage)}">${speaking ? '⏹' : '🔊'}</button>` : ''}<button class="icon" data-m="close" aria-label="${esc(T.closeBtn)}">✕</button></div></div>`; }
const fb = () => modalState && modalState.feedback ? `<p class="fb ${modalState.ok ? 'ok' : 'ko'}" role="status">${esc(modalState.feedback)}</p>` : '';
let lastReadKey = '';
function renderModal() {
  const area = $('modalArea'); if (!modalState) { area.innerHTML = ''; lastReadKey = ''; renderBottom(); return; }
  const c1 = accent(); const s = sceneMode === 'room' ? st() : DATA.stanze[0]; const t = modalState.type; let h = '';
  if (t === 'intro') h = card(head(esc(T.introTitle), c1) + `<h2>${esc(DATA.titolo)}</h2><p>${esc(DATA.introduzione)}</p><p class="muted">${esc(T.dragTip3D)}</p><button class="main" data-m="start" style="background:${c1}">${esc(T.startMission)} →</button>`);
  else if (t === 'keys_pending') { const pk = pendingKeys(roomIdx); const rev = pk.find(([, i]) => ps().movedObj[i] || ps().opened[i]);
    h = card(head('🔑 ' + esc(T.earnedCodeBadge || T.keyModalTitle), '#d97706') + `<p>${esc(tr('keysMissing', { codes: '' }).replace(/[:：]\s*$/, ''))}</p><div class="keycode">${esc(pk.map(([o]) => o.passwordChiave).join(' • '))}</div>
      <div class="row">${rev ? `<button class="main" data-m="openlock" data-k="${rev[1]}" style="background:#d97706">🔑 ${esc(T.openLockBtn)}</button>` : ''}<button class="main ghost" data-m="showkeys">💡 ${esc(T.showMeBtn)}</button><button class="main" data-m="close" style="background:${c1}">${esc(T.closeBtn || 'OK')}</button></div>`); }
  else if (t === 'locked_hs') h = card(head('🔒 #' + (activeQIdx + 1) + ' • ' + esc(T.lockedModalTitle), '#d97706') + `<p>${esc(activeQIdx === 1 ? T.lockedFirstMsg : tr('lockedPrevMsg', { prev: activeQIdx }))}</p><button class="main" data-m="close" style="background:${c1}">${esc(T.exploreRoomBtn)}</button>`);
  else if (t === 'room_locked' || t === 'final_locked') h = card(head('🔒 ' + esc(T.roomLockedTitle), '#d97706') + `<p>${esc(t === 'final_locked' ? T.finalLockedMsg : tr('roomLockedMsg', { num: modalState.targetIdx + 1, prev: modalState.targetIdx }))}</p><button class="main" data-m="close" style="background:${c1}">${esc(T.exploreRoomBtn)}</button>`);
  else if (t === 'clue') { const o = s.oggetti[activeClueIdx]; h = card(head('💡 ' + esc(T.clueModalTitle), '#0284c7') + `<p class="note">${esc(o ? o.contenutoNascosto : '')}</p><button class="main" data-m="close" style="background:${c1}">${esc(T.gotItBtn)}</button>`); }
  else if (t === 'room_complete') { const d = DATA.stanze[modalState.completedRoomIdx]; h = card(`<div class="center"><div class="bigletter">${esc(d.letteraFinale)}</div><h2 class="okc">${esc(T.roomCompletedTitle)}</h2><p>${esc(tr(modalState.isLast ? 'movingToFinalDesc' : 'roomCompletedDesc', { letter: d.letteraFinale }))}</p><button class="main" data-m="advance" style="background:#16a34a">${esc(T.continueNextSceneBtn)}</button></div>`); }
  else if (t === 'hotspot') {
    const q = s.quesiti[activeQIdx], sol = !!ps().solvedQ[activeQIdx]; let body = '';
    if (q.tipo === 'esterno') { const url = extractIframeUrl(q.urlEsterno); const safe = /^https:\/\//i.test(url) ? url : ''; const hp = (q.passwordSbloccoSuccessivo || '').trim() !== ''; body = `<p class="muted">${esc(T.externalIntro)}</p>${safe ? `<iframe class="ext" src="${esc(safe)}" allowfullscreen title="${esc(q.titolo)}"></iframe><a class="link" href="${esc(safe)}" target="_blank" rel="noreferrer">${esc(T.openExternalNewTab)} ↗</a>` : ''}${hp ? `<label for="iframeCodeInput">${esc(T.iframeCodeLabel)}</label><div class="row"><input id="iframeCodeInput" class="field" type="text" placeholder="${esc(T.iframeCodePlaceholder)}" data-enter="ext"/><button class="main" data-m="ext" style="background:${c1}">${esc(T.iframeVerifyBtn)}</button></div>` : `<button class="main" data-m="ext" style="background:${c1}">${esc(T.externalDoneBtn)}</button>`}`; }
    else if (q.tipo === 'scelta_multipla' && q.opzioni && q.opzioni.length) body = `<p class="q">${esc(q.domanda)}</p><div class="opts">${q.opzioni.map((o, i) => `<button class="opt" data-m="choice" data-i="${i}" ${sol ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
    else body = `<p class="q">${esc(q.domanda)}</p><div class="row"><label class="sr" for="ansInput">${esc(q.domanda)}</label><input id="ansInput" class="field" type="text" autocomplete="off" data-enter="ans" ${sol ? 'disabled' : ''}/><button class="main" data-m="ans" style="background:${c1}" ${sol ? 'disabled' : ''}>${esc(T.verifyBtn)}</button></div>`;
    h = card(head('#' + (activeQIdx + 1) + ' • ' + esc(q.titolo), sol ? '#16a34a' : c1) + body +
      (q.suggerimento ? `<details class="hint"><summary>💡 ${esc(T.hintLabel)}</summary><p>${esc(q.suggerimento)}</p></details>` : '') +
      (s.regolaDidattica ? `<details class="rule"><summary>📘 ${esc(T.ruleLabel)}</summary><p>${esc(s.regolaDidattica)}</p></details>` : '') + fb() +
      (sol ? `<button class="main" data-m="close" style="background:#16a34a">${esc(T.exploreRoomBtn)} →</button>` : ''));
  }
  else if (t === 'unlock_hs') h = card(head('🔒 ' + esc(tr('unlockNextTitle', { num: activeQIdx + 1 })), '#d97706') + `<p class="muted">${esc(T.unlockNextDesc)}</p><div class="row"><input id="extPassInput" class="field" type="text" data-enter="extpass"/><button class="main" data-m="extpass" style="background:${c1}">${esc(T.unlockBtn)}</button></div>` + fb());
  else if (t === 'key') { const o = s.oggetti[activeKeyIdx]; const done = !!ps().unlockedKeys[activeKeyIdx]; h = card(head('🔑 ' + esc(T.keyModalTitle), '#d97706') + (o && o.contenutoNascosto ? `<p class="note">${esc(o.contenutoNascosto)}</p>` : '') + `<p class="muted">${esc(T.keyModalDesc)}</p><div class="row"><input id="keyPassInput" class="field" type="text" data-enter="key" ${done ? 'disabled' : ''}/><button class="main" data-m="key" style="background:${c1}" ${done ? 'disabled' : ''}>${esc(T.unlockBtn)}</button></div>` + fb()); }
  else if (t === 'final') { let sl = ''; DATA.stanze.forEach((r, i) => { const d = isRoomSolved(i); sl += `<span class="slot ${d ? 'done' : ''}">${d ? esc(r.letteraFinale) : '?'}</span>`; }); h = card(head('🏆 ' + esc(T.finalTitle), c1) + (DATA.testoFinale ? `<p class="note">${esc(DATA.testoFinale)}</p>` : '') + `<p class="muted">${esc(T.finalDesc)}</p><div class="letters big">${sl}</div><div class="row"><input id="finalPassInput" class="field upper" type="text" data-enter="final" aria-label="${esc(T.finalBtn)}"/><button class="main" data-m="final" style="background:${c1}">${esc(T.unlockBtn)}</button></div>` + fb()); }
  else if (t === 'victory') {
    const exp = DATA.stanze.map(r => r.letteraFinale).join(''); const mm = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0'), ss = String(elapsedSeconds % 60).padStart(2, '0');
    const totQ = DATA.stanze.reduce((a, r) => a + r.quesiti.length, 0), solQ = DATA.stanze.reduce((a, r, i) => a + r.quesiti.filter((_, q) => progress[i].solvedQ[q]).length, 0);
    const disc = DATA.stanze.reduce((a, r) => a + r.oggetti.filter(o => o.ruolo !== 'oggetto_hotspot' && o.ruolo !== 'decorativo').length, 0), found = DATA.stanze.reduce((a, r, i) => a + r.oggetti.filter((o, oi) => o.ruolo !== 'oggetto_hotspot' && o.ruolo !== 'decorativo' && (progress[i].movedObj[oi] || progress[i].opened[oi])).length, 0);
    const stats = [[T.recapStatsTime, mm + ':' + ss], [T.recapStatsRooms, DATA.stanze.length + '/' + DATA.stanze.length], [T.recapStatsRiddles, solQ + '/' + totQ], [T.recapStatsClues, found + '/' + disc]];
    h = card(head('🎉 ' + esc(T.victoryTitle), '#16a34a') + `<h2>${esc(T.recapTitle)}</h2><div class="pass"><div><div class="sub">${esc(T.recapPasswordLabel)}</div><div class="pw">${esc(exp)}</div></div></div><div class="stats">${stats.map(([l, v]) => `<div><span>${esc(l)}</span><b>${esc(v)}</b></div>`).join('')}</div><div class="row"><button class="main ghost" data-m="close">${esc(T.exploreRoomBtn)}</button><button class="main" data-m="replay" style="background:${c1}">↻ ${esc(T.replayBtn)}</button></div>`, true);
  }
  else if (t === 'teacher') {
    if (!teacherUnlocked) h = card(head('⚙️ ' + esc(T.teacherTitle), '#334155') + `<label for="pinInput">${esc(T.teacherPinPrompt)}</label><div class="row"><input id="pinInput" class="field" type="password" data-enter="pin"/><button class="main" data-m="pin" style="background:${c1}">PIN</button></div>` + fb());
    else h = card(head('🔓 ' + esc(T.solutionsTitle), '#16a34a') + DATA.stanze.map((r, i) => `<div class="sol"><b>${i + 1}. ${esc(r.nome)} [${esc(r.letteraFinale)}]</b><ul>${r.quesiti.map((q, qi) => `<li>#${qi + 1} ${esc(q.titolo)}: <b>${esc(q.rispostaCorretta || q.passwordSbloccoSuccessivo)}</b></li>`).join('')}${r.oggetti.filter(o => o.passwordChiave && (o.ruolo === 'copre_chiave' || o.contenutoRivelato === 'chiave')).map(o => `<li>🔑 ${esc(o.nome)}: <b>${esc(o.passwordChiave)}</b></li>`).join('')}</ul></div>`).join('') + (!IS_EXPORT ? '<button class="main" data-m="builder" style="background:#7c3aed">🛠 Apri il builder</button>' : ''), true);
  }
  if (t === 'a11y') h = renderA11yPanel();
  area.innerHTML = h; renderBottom();
  const rk = t + ':' + activeQIdx + ':' + (modalState.feedback || '');
  if (A11Y.autoread && t !== 'a11y' && rk !== lastReadKey) { const prevT = lastReadKey.split(':')[0]; lastReadKey = rk; if (prevT === t && modalState.feedback) speak(modalState.feedback); else speak(cardText(area.querySelector('.card'))); }
  const first = area.querySelector('input:not([disabled]), .opt:not([disabled]), .main'); if (first) setTimeout(() => first.focus({ preventScroll: true }), 30);
}
$('modalArea').addEventListener('click', e => {
  if (e.target.classList.contains('backdrop') && modalState && modalState.type !== 'room_complete') { closeModal(); return; }
  const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m; unlockAudio();
  const q = sceneMode === 'room' ? st().quesiti[activeQIdx] : null;
  if (m === 'close') closeModal(); else if (m === 'start') startGame(); else if (m === 'advance') advanceFrom(modalState.completedRoomIdx);
  else if (m === 'showkeys') { closeModal(); flashKeys(); toast(T.whereHint); } else if (m === 'openlock') openKey(+b.dataset.k);
  else if (m === 'speakCard') readCurrentCard(); else if (m === 'audiotest') { music.beep(); speak(AL().sample); checkAudioSoon(); } else if (m === 'a11ytest') speak(AL().sample); else if (m === 'a11ysize') { A11Y.size = +b.dataset.v; saveA11y(); applyA11y(); renderModal(); } else if (m === 'a11yreset') { Object.assign(A11Y, { autoread: false, rate: 1, voice: '', size: 1, legible: false, contrast: false, still: false, bigmarks: false }); saveA11y(); applyA11y(); renderModal(); }
  else if (m === 'choice') checkAnswer(q.opzioni[+b.dataset.i]); else if (m === 'ans') checkAnswer($('ansInput').value);
  else if (m === 'ext') completeExternal(); else if (m === 'extpass') verifyExtPass(); else if (m === 'key') verifyKey();
  else if (m === 'builder') { modalState = null; openBuilder(4); }
  else if (m === 'final') verifyFinal(); else if (m === 'pin') verifyPin(); else if (m === 'replay') replay();
});
$('modalArea').addEventListener('keydown', e => {
  if (e.key !== 'Enter') return; const i = e.target.closest('[data-enter]'); if (!i) return; e.preventDefault(); const k = i.dataset.enter;
  ({ ans: () => checkAnswer(i.value), ext: completeExternal, extpass: verifyExtPass, key: verifyKey, final: verifyFinal, pin: verifyPin })[k]();
});

// ------------------------------------------------------------ ISPEZIONA
let insp = null;
function openInspect(oi, ask) {
  const o = objOf(oi); if (!o) return; setHighlight(oi, false); inspectGroup(o.group, o.data.nome, o.data.indizioSottostante, oi);
  const isQ = o.data.ruolo === 'oggetto_hotspot'; const box = $('inspAsk'); if (!box) return;
  box.hidden = !isQ; if (isQ) { $('inspAskTxt').textContent = tr('tapAgain', { name: o.data.nome }); $('inspAskBtn').textContent = T.answerNow; $('inspAskBtn').onclick = () => { closeInspect(); const p = ps(); (p.tapped = p.tapped || {})[oi] = true; openHotspot(o.data.targetHotspotIndex); renderBottom(); }; if (ask) setTimeout(() => $('inspAskBtn').focus(), 50); }
}
function openInspectFurn(fi) { const g = room && room.furniture[fi]; if (g) { inspectGroup(g, furnName(g), null, -1); const b = $('inspAsk'); if (b) b.hidden = true; } }
function inspectGroup(srcGroup, title, under, oi) {
  const o = { group: srcGroup, data: { nome: title, indizioSottostante: under } };
  inspectOpen = true; $('inspect').hidden = false; $('inspTitle').textContent = o.data.nome; $('inspTip').textContent = T.inspectTip; $('inspClue').hidden = true; $('inspClose').textContent = '✕';
  if (!insp) {
    const cv = $('inspCanvas'); const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#ffffff', '#3b3f55', 1.5)); const dl = new THREE.DirectionalLight('#ffffff', 2.2); dl.position.set(2, 3, 4); sc.add(dl); const dl2 = new THREE.DirectionalLight('#ffd8a8', 0.8); dl2.position.set(-3, -2, -2); sc.add(dl2);
    const cam = new THREE.PerspectiveCamera(35, 1, 0.01, 50); cam.position.set(0, 0, 4.2);
    insp = { r, sc, cam, holder: null, drag: null };
    cv.addEventListener('pointerdown', e => { insp.drag = { x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (er) { } });
    cv.addEventListener('pointermove', e => { if (!insp.drag || !insp.holder) return; insp.holder.rotation.y += (e.clientX - insp.drag.x) * 0.012; insp.holder.rotation.x = clamp(insp.holder.rotation.x + (e.clientY - insp.drag.y) * 0.012, -3.1, 3.1); insp.drag = { x: e.clientX, y: e.clientY }; });
    cv.addEventListener('pointerup', () => { insp.drag = null; });
    $('inspect').addEventListener('keydown', e => { if (!insp.holder) return; const k = e.key; if (k === 'ArrowLeft') insp.holder.rotation.y -= 0.25; else if (k === 'ArrowRight') insp.holder.rotation.y += 0.25; else if (k === 'ArrowUp') insp.holder.rotation.x -= 0.25; else if (k === 'ArrowDown') insp.holder.rotation.x += 0.25; else return; e.preventDefault(); });
    $('inspClose').addEventListener('click', closeInspect);
    cv.addEventListener('wheel', e => { e.preventDefault(); insp.cam.position.z = clamp(insp.cam.position.z + e.deltaY * 0.004, 1.6, 8); }, { passive: false });
    $('inspZoomIn').addEventListener('click', () => { insp.cam.position.z = clamp(insp.cam.position.z - 0.6, 1.6, 8); });
    $('inspZoomOut').addEventListener('click', () => { insp.cam.position.z = clamp(insp.cam.position.z + 0.6, 1.6, 8); });
  }
  if (insp.holder) { insp.sc.remove(insp.holder); insp.holder.traverse(m => { if (m.userData.decal) { m.geometry.dispose(); m.material.map.dispose(); m.material.dispose(); } }); }
  insp.cam.position.set(0, 0, 4.2); $('inspZoomIn').setAttribute('aria-label', T.zoomIn); $('inspZoomOut').setAttribute('aria-label', T.zoomOut);
  const clone = o.group.clone(true); clone.traverse(m => { if (m.isLight) m.visible = false; }); clone.position.set(0, 0, 0); clone.rotation.set(0, 0, 0); clone.scale.set(1, 1, 1);
  const box = new THREE.Box3().setFromObject(clone), size = box.getSize(new V3()), ctr = box.getCenter(new V3());
  const inner = new THREE.Group(); clone.position.sub(ctr); inner.add(clone); inner.scale.setScalar(1.7 / Math.max(size.x, size.y, size.z, 0.01));
  let decal = null;
  if (o.data.indizioSottostante) { decal = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(size.x, 0.12) * 0.9, Math.max(size.z, 0.12) * 0.9), new THREE.MeshBasicMaterial({ map: noteTexture(o.data.indizioSottostante), side: THREE.FrontSide })); decal.rotation.x = Math.PI / 2; decal.position.set(0, box.min.y - ctr.y - 0.003, 0); decal.userData.decal = true; inner.add(decal); }
  const holder = new THREE.Group(); holder.add(inner); holder.rotation.set(0.35, 0.6, 0); insp.sc.add(holder); insp.holder = holder;
  const v = $('inspView'); const w = v.clientWidth, hh = v.clientHeight; insp.r.setSize(w, hh, false); insp.cam.aspect = w / Math.max(1, hh); insp.cam.updateProjectionMatrix();
  const nWorld = new V3(), dp = new V3();
  insp.r.setAnimationLoop(() => {
    if (decal && oi >= 0 && !ps().underFound[oi]) { nWorld.set(0, 0, 1).transformDirection(decal.matrixWorld); decal.getWorldPosition(dp); if (nWorld.dot(insp.cam.position.clone().sub(dp).normalize()) > 0.45) { ps().underFound[oi] = true; const c = $('inspClue'); c.hidden = false; c.innerHTML = `<b>${esc(T.underClueTitle)}</b> ${esc(o.data.indizioSottostante)}`; announce(T.underClueTitle + ' ' + o.data.indizioSottostante); } }
    insp.r.render(insp.sc, insp.cam);
  });
  if (o.data.indizioSottostante && oi >= 0 && ps().underFound[oi]) { const c = $('inspClue'); c.hidden = false; c.innerHTML = `<b>${esc(T.underClueTitle)}</b> ${esc(o.data.indizioSottostante)}`; }
  setTimeout(() => $('inspClose').focus(), 30);
}
function closeInspect() { inspectOpen = false; $('inspect').hidden = true; if (insp) insp.r.setAnimationLoop(null); if (selectedObj >= 0) { const b = document.querySelector(`[data-obj="${selectedObj}"]`); if (b && focusedObj >= 0) b.focus(); } }

// --------------------------------------------------------------- AVVIO
$('loaderText').textContent = T.loading;
$('brand').textContent = 'Made by ' + (DATA.brand || '');
if (/^https:\/\//.test(DATA.linkCanale || '')) $('brand').href = DATA.linkCanale;
document.documentElement.lang = (DATA.langTag || 'en').slice(0, 2);
document.title = DATA.titolo || 'Escape Room 3D';
(async () => {
  try { await Promise.race([document.fonts.load('700 46px Caveat'), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  ENGINE.still = A11Y.still; applyA11y();
  await loadScene();
  if (!IS_EXPORT && DATA.modalita !== 'studente') { modalState = null; openBuilder(DATA.config ? 4 : 1); }
})();
window.__er3dMusicState = () => music.state();
window.__er3d = { regen0: () => regenRoomLayout(0), rayHit() { const rc = new THREE.Raycaster(); rc.setFromCamera({ x: 0, y: 0 }, camera); const h = rc.intersectObjects(scene.children, true)[0]; if (!h) return null; let o = h.object; while (o.parent && !o.userData.tipo) o = o.parent; return [o.userData.tipo || o.type, +h.distance.toFixed(2), camera.position.toArray().map(v => +v.toFixed(2))]; }, setFP(x, z, yaw, pitch) { fp.pos.x = x; fp.pos.z = z; fp.yaw = yaw; if (pitch != null) fp.pitch = pitch; }, solveAll() { st().quesiti.forEach((q, i) => { if (!ps().solvedQ[i]) { activeQIdx = i; modalState = { type: 'hotspot' }; afterSolved(i); } }); }, get roomIdx() { return roomIdx; }, furnTap(fi) { if (furnHidesSomething(fi)) slideFurnAside(fi); return furnHidesSomething(fi); }, flashHiders, get explore() { return toExploreCount(); }, objMoveTest(i, dx, dz) { const o = objOf(i); o.group.position.x += dx; o.group.position.z += dz; dropObject(i); }, objClick: i => interactObject(i), get modal() { return modalState && modalState.type; }, get inspOpen() { return inspectOpen; }, closeAll() { if (inspectOpen) closeInspect(); closeModal(); }, get fpState() { return [+fp.pos.x.toFixed(2), +fp.pos.z.toFixed(2), +fp.yaw.toFixed(2)]; }, DATA, loadScene, setHide: (...a) => setHide(...a), hideOf: (q) => hideOf(q), get hsAll() { return hsPos.map(h => h && h.toArray()); }, get cov() { return st().quesiti.map((q, i) => isCovered(i)); }, furnDragTest(fi, dx, dz) { const c = collectCarry(fi); c.g.position.x += dx; c.g.position.z += dz; clampFurn(c); applyCarry(c); finalizeFurn(c); }, get ed() { return { editMode, edSel, edTool, undo: undoStack.length, hs: hsPos.map(h => h && h.toArray()) }; }, enterEditor, exitEditor, edSelect, addFurniture, addObject, undo, redo, topView, specNow: () => specNow(), pickF: (x, y) => pickFurniture(x, y), pickO: (x, y) => pickObject(x, y), furnScreen(fi) { const g = room.furniture[fi]; const b = new THREE.Box3().setFromObject(g); const v = b.getCenter(new V3()).project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height, tipo: g.userData.tipo }; }, get furn() { return room.furniture.map(g => g.userData.tipo); }, get sel() { return { selectedFurn, selectedObj }; }, approach, rotateSelected, selectFurn, objPos(i) { const o = objOf(i); return o && o.group.position.toArray(); }, screenOf(i) { const o = objOf(i); if (!o) return null; const v = o.group.position.clone().add(new V3(0, o.h * 0.5, 0)).project(camera); const r = canvas.getBoundingClientRect(); return { x: r.left + (v.x * 0.5 + 0.5) * r.width, y: r.top + (-v.y * 0.5 + 0.5) * r.height }; }, get state() { return { sceneMode, roomIdx, viewMode, modal: modalState && modalState.type, objs: objs.length, markers: markerDefs.length, progress }; }, setScene, setViewMode, interactObject, openInspect, closeInspect, markMoved, startGame, renderer, camera, fp };

// ======================================================================
// ESCAPE ROOM 3D — EDITOR DOCENTE
// ======================================================================
let edMin = window.matchMedia && matchMedia('(max-width:700px)').matches;
let editMode = false, edTab = 'stanza', edTool = 'move', edSnap = true, edLocked = false, edSel = null, placingHs = -1, edCarry = null;
const undoStack = [], redoStack = [];
let tc = null, hsProxy = null;
const pretty = s => String(s || '').replace(/_/g, ' ').replace(/^./, c => c.toUpperCase());
const LUCI = { giorno: 'Giorno', tramonto: 'Tramonto', notte_lanterne: 'Notte con lanterne', candele: 'Candele', neon: 'Neon', laboratorio: 'Laboratorio', sotterraneo: 'Sotterraneo', nuvoloso: 'Luce diffusa', spazio: 'Spazio', subacqueo: 'Sott’acqua' };
const RUOLI = { copre_hotspot: 'Nasconde un enigma', copre_suggerimento: 'Nasconde un indizio', oggetto_hotspot: 'È esso stesso un enigma', contenitore_apribile: 'Contenitore apribile', decorativo: 'Decorativo (nessun ruolo)' };
const DECOR = { finestra: 'Finestra', porta: 'Porta', quadro: 'Quadro', arazzo: 'Arazzo', mappa_parete: 'Mappa', orologio_parete: 'Orologio' };
const PARETI = { N: 'Nord', E: 'Est', S: 'Sud', O: 'Ovest' };
const NASC = { superficie: 'In vista, su una superficie', sotto_oggetto: 'Sotto un oggetto da spostare', dietro_oggetto: 'Dietro un oggetto da spostare', oggetto: 'È l’oggetto stesso (si clicca)', contenitore: 'Dentro un contenitore da aprire', sotto_arredo: 'Sotto un mobile da spostare', dietro_arredo: 'Dietro un mobile da spostare' };
function hideOf(qi) {
  const arr = specNow().arredi || []; const f = arr.findIndex(a => a.enigma === qi && !FIXED_FURN.has(a.tipo));
  if (f >= 0) return { t: arr[f].posizioneEnigma === 'dietro' ? 'dietro_arredo' : 'sotto_arredo', target: f };
  const oi = st().oggetti.findIndex(o => o.targetHotspotIndex === qi && HS_ROLES(o));
  if (oi >= 0) { const o = st().oggetti[oi]; return { t: o.ruolo === 'oggetto_hotspot' ? 'oggetto' : o.ruolo === 'contenitore_apribile' ? 'contenitore' : o.posizioneEnigma === 'dietro' ? 'dietro_oggetto' : 'sotto_oggetto', target: oi }; }
  return { t: 'superficie', target: -1 };
}
function setHide(qi, t, target) {
  pushUndo(); const s = st(), q = s.quesiti[qi]; delete q._pos; delete q._manual; delete q.posizione3D; delete q._runPos;
  (specNow().arredi || []).forEach(a => { if (a.enigma === qi) { delete a.enigma; delete a.posizioneEnigma; } });
  s.oggetti.forEach(o => { if (o.targetHotspotIndex === qi && HS_ROLES(o)) { if (o.ruolo === 'contenitore_apribile') o.contenutoRivelato = 'suggerimento'; else o.ruolo = 'decorativo'; } });
  if (t.endsWith('_arredo')) {
    const arr = specNow().arredi || []; if (!(target >= 0 && arr[target] && !FIXED_FURN.has(arr[target].tipo))) target = arr.findIndex(a => !FIXED_FURN.has(a.tipo) && a.enigma == null);
    if (target < 0) { toast('Non ci sono mobili spostabili in questa stanza.'); }
    else { const a = arr[target]; if (a.enigma != null && a.enigma !== qi) { const other = s.quesiti[a.enigma]; if (other) { delete other._pos; delete other._manual; } } a.enigma = qi; a.posizioneEnigma = t === 'dietro_arredo' ? 'dietro' : 'sotto'; a.bloccato = false; }
  } else if (t !== 'superficie') {
    if (!(target >= 0 && s.oggetti[target])) { target = s.oggetti.findIndex(o => o.ruolo === 'decorativo'); if (target < 0) target = 0; }
    const o = s.oggetti[target];
    if (o) {
      if (t === 'oggetto') o.ruolo = 'oggetto_hotspot';
      else if (t === 'contenitore') { o.ruolo = 'contenitore_apribile'; o.contenutoRivelato = 'hotspot'; if (!CONTAINER_TYPES.has((o.modello3D || {}).tipo)) o.modello3D = Object.assign({}, o.modello3D, { tipo: 'scrigno' }); }
      else { o.ruolo = 'copre_hotspot'; o.posizioneEnigma = t === 'dietro_oggetto' ? 'dietro' : 'sotto'; }
      o.targetHotspotIndex = qi;
    }
  }
  progress = freshProgress(); edSel = { k: 'hs', qi }; rebuild();
}
const FN_IT = FURN_NAMES.Italiano;
const fLabel = a => (a && (a.nome || FN_IT[a.tipo] || pretty(a.tipo))) || 'Arredo';
const CATS = [['Mare, lago e montagna', ['barca', 'barca_vela', 'canoa', 'boa', 'molo', 'scoglio', 'ombrellone', 'sdraio', 'rete_pesca', 'cascata', 'ponte_legno', 'croce_vetta', 'ometto']], ['Campagna', ['campo', 'fienile', 'trattore', 'balla_fieno', 'covone', 'filare_vite', 'spaventapasseri', 'abbeveratoio', 'arnia', 'carriola']], ['Città e monumenti', ['edificio', 'monumento', 'bancarella', 'fontanella', 'semaforo', 'automobile', 'carrozza', 'gondola', 'cabina_telefonica', 'albero_viale', 'marciapiede']], ['Persone e animali', ['persona', 'animale']], ['Interni', ['tavolo', 'scrivania', 'tavolino', 'sedia', 'sgabello', 'divano', 'letto', 'libreria', 'scaffale', 'armadio', 'cassettiera', 'baule', 'cassa', 'barile', 'banco_laboratorio', 'lavagna', 'piedistallo', 'colonna', 'camino', 'tappeto', 'pianta_vaso', 'lampada_terra', 'candelabro', 'globo_su_supporto', 'telescopio', 'statua', 'console_scifi', 'pannello_controllo', 'portale', 'scala_a_pioli']], ['Natura', ['albero', 'pino', 'palma', 'albero_morto', 'cespuglio', 'fiori', 'roccia', 'masso', 'fungo_gigante', 'tronco_caduto', 'ceppo', 'laghetto', 'falo', 'cristalli', 'stalagmite']], ['Storia e mondi', ['tenda', 'capanna', 'staccionata', 'pozzo', 'carro', 'arco_rovina', 'obelisco', 'piramide', 'sarcofago', 'altare', 'trono', 'torcia', 'cartello', 'lampione', 'panchina', 'razzo', 'antenna', 'vela_relitto']]];
const TIPI_AMB = { interno: 'Interno (edificio, stanza)', esterno: 'All’aperto', grotta: 'Grotta o sotterraneo' };
const CIELI = { giorno: 'Giorno', alba: 'Alba', tramonto: 'Tramonto', notte: 'Notte stellata', nuvoloso: 'Nuvoloso', nebbia: 'Nebbia', tempesta: 'Tempesta', aurora: 'Aurora boreale', deserto: 'Cielo del deserto', crepuscolo: 'Crepuscolo', spazio: 'Spazio', subacqueo: 'Sott’acqua' };
const CONFINI = { citta: 'Isolati di case (città)', guglie: 'Guglie gotiche (tetti del Duomo)', alberi: 'Bosco', pini: 'Pineta', palme: 'Palme', giungla: 'Giungla', bosco_morto: 'Alberi spogli', rocce: 'Rocce', montagne: 'Montagne', dune: 'Dune', mare: 'Mare', lago: 'Lago', canneto: 'Canneto', campi: 'Campi di grano', villaggio: 'Villaggio', grattacieli: 'Grattacieli', ghiaccio: 'Ghiacci', mura: 'Mura di pietra', palizzata: 'Palizzata', siepe: 'Siepe', recinzione: 'Recinzione', edifici: 'Edifici', cristalli: 'Cristalli', nessuno: 'Nessuno' };
const PART_LBL = { nessuna: 'Nessuna', foglie: 'Foglie che cadono', neve: 'Neve', pioggia: 'Pioggia', lucciole: 'Lucciole', polvere: 'Pulviscolo', bolle: 'Bolle', braci: 'Braci', petali: 'Petali' };
const sceneLabel = () => sceneMode === 'intro' ? 'Scena introduttiva' : sceneMode === 'finale' ? 'Scena finale' : `Stanza ${roomIdx + 1}: ${st().nome}`;
const specNow = () => { const s = currentSpec(); if (sceneMode === 'intro' && !DATA.scenaIntro3D) DATA.scenaIntro3D = s; if (sceneMode === 'finale' && !DATA.scenaFinale3D) DATA.scenaFinale3D = s; if (sceneMode === 'room' && !st().scena3D) st().scena3D = s; return s; };
const furnIndexOf = idx => room ? room.furniture.findIndex(g => g.userData.idx === idx) : -1;
const objOnly = () => sceneMode === 'room';
const r2 = v => Math.round(v * 100) / 100;

// ------------------------------------------------------------ UNDO
function snapshot() { return JSON.stringify({ i: DATA.scenaIntro3D || null, f: DATA.scenaFinale3D || null, s: DATA.stanze.map(s => ({ scena3D: s.scena3D || null, oggetti: s.oggetti, quesiti: s.quesiti })) }); }
function restore(js) { const d = JSON.parse(js); DATA.scenaIntro3D = d.i; DATA.scenaFinale3D = d.f; d.s.forEach((x, i) => { Object.assign(DATA.stanze[i], x); }); }
function pushUndo() { undoStack.push(snapshot()); if (undoStack.length > 40) undoStack.shift(); redoStack.length = 0; }
function undo() { if (!undoStack.length) return; redoStack.push(snapshot()); restore(undoStack.pop()); edSel = null; rebuild(); toast('↶ Annullato'); }
function redo() { if (!redoStack.length) return; undoStack.push(snapshot()); restore(redoStack.pop()); edSel = null; rebuild(); toast('↷ Ripristinato'); }

// ------------------------------------------------------- STRUMENTI
function initEditorTools() {
  if (tc) return;
  tc = new TransformControls(camera, canvas); tc.setSpace('world'); tc.setSize(0.85); scene.add(tc.getHelper());
  tc.addEventListener('dragging-changed', e => { controls.enabled = !e.value; });
  tc.addEventListener('mouseDown', () => { pushUndo(); edCarry = null; if (edSel && edSel.k === 'furn') { const fi = furnIndexOf(edSel.idx); if (fi >= 0) edCarry = collectCarry(fi); } });
  tc.addEventListener('objectChange', onTcChange);
  tc.addEventListener('mouseUp', () => edCommit());
  hsProxy = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: '#fde047', depthTest: false })); hsProxy.renderOrder = 999; hsProxy.visible = false; scene.add(hsProxy);
}
function selGroup() {
  if (!edSel || !room) return null;
  if (edSel.k === 'furn') { const fi = furnIndexOf(edSel.idx); return fi >= 0 ? room.furniture[fi] : null; }
  if (edSel.k === 'obj') { const o = objOf(edSel.i); return o ? o.group : null; }
  if (edSel.k === 'hs') return hsPos[edSel.qi] ? hsProxy : null;
  return null;
}
function attachGizmo() {
  if (!tc) return; tc.detach(); hsProxy.visible = false;
  if (edSel && edSel.k === 'hs' && hsPos[edSel.qi]) { hsProxy.position.copy(hsPos[edSel.qi]); hsProxy.visible = true; }
  const g = selGroup(); if (!g || edLocked) return;
  const isHs = edSel.k === 'hs';
  if (edTool === 'move') { if (isHs || (edSel.k === 'obj' && !edSnap)) { tc.setMode('translate'); tc.showX = tc.showY = tc.showZ = true; tc.attach(g); } else if (edSel.k === 'furn' && !edSnap) { tc.setMode('translate'); tc.showX = tc.showZ = true; tc.showY = false; tc.attach(g); } }
  else if (edTool === 'rotate' && !isHs) { tc.setMode('rotate'); tc.showX = tc.showZ = false; tc.showY = true; tc.attach(g); }
  else if (edTool === 'scale' && !isHs) { tc.setMode('scale'); tc.showX = tc.showY = tc.showZ = true; tc.attach(g); }
}
function onTcChange() {
  const g = selGroup(); if (!g || !edSel) return;
  if (edTool === 'scale') {
    const a = tc.axis || 'X'; let s = a === 'Y' ? g.scale.y : a === 'Z' ? g.scale.z : g.scale.x;
    s = edSel.k === 'furn' ? clamp(s, 0.5, 2.2) : clamp(s, 0.4 * 1.35, 3 * 1.35); g.scale.setScalar(s);
  }
  if (edSel.k === 'furn' && edCarry) { if (edTool === 'move') clampFurn(edCarry); applyCarry(edCarry); }
  if (edSel.k === 'hs') { hsPos[edSel.qi].copy(hsProxy.position); }
}
function edCommit() {
  if (!edSel || !room) return;
  if (edSel.k === 'furn') {
    const fi = furnIndexOf(edSel.idx); if (fi < 0) return; const c = edCarry || collectCarry(fi);
    finalizeFurn(c); const sp = room.furniture[fi].userData.spec; if (sp) sp.scala = r2(room.furniture[fi].scale.x);
    c.objs.forEach(e => syncObjData(e.o));
  } else if (edSel.k === 'obj') { const o = objOf(edSel.i); if (o) syncObjData(o); }
  else if (edSel.k === 'hs') { const q = st().quesiti[edSel.qi]; const p = hsPos[edSel.qi]; q._pos = { x: p.x, y: p.y, z: p.z }; q.posizione3D = { x: r2(p.x), y: r2(p.y), z: r2(p.z) }; q._manual = true; }
  edCarry = null; refreshAutoHotspots(); buildMarkers(); renderEditorPanel();
}
function syncObjData(o) {
  const g = o.group, p = g.position; o.data._pos = { x: p.x, y: p.y, z: p.z }; o.data._init = { x: p.x, y: p.y, z: p.z }; o.data._base = { x: p.x, y: p.y, z: p.z }; o.data._rotY = g.rotation.y;
  o.data.posizione3D = { x: r2(p.x), y: r2(p.y), z: r2(p.z), rotazioneY: r2(g.rotation.y), scala: r2(g.scale.x / 1.35) };
}
function refreshAutoHotspots() {
  if (sceneMode !== 'room') return;
  st().quesiti.forEach((q, qi) => { if (!q._manual && (linkedFurn(qi) || st().oggetti.some(o => (o.ruolo === 'copre_hotspot' || (o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'hotspot')) && o.targetHotspotIndex === qi))) { delete q._pos; if (q.posizione3D) delete q.posizione3D; } });
  resolveHotspots();
}
function settleObjects() {
  if (sceneMode !== 'room') return;
  objs.forEach(o => { const p = o.group.position; const d = dropPoint(room, p.x, p.z, p.y + 0.15); if (Math.abs(d.y - p.y) > 0.015) { o.group.position.y = d.y; syncObjData(o); } });
}

// ------------------------------------------------------ PUNTATORE
function edDown(e) {
  if (tc && tc.axis) return true;
  const base = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false };
  const oi = objOnly() ? pickObject(e.clientX, e.clientY) : -1; const fi = oi < 0 ? pickFurniture(e.clientX, e.clientY) : -1;
  const canDrag = !edLocked && edTool === 'move' && edSnap && placingHs < 0;
  if (canDrag && oi >= 0 && edSel && edSel.k === 'obj' && edSel.i === oi) { controls.enabled = false; ptr = Object.assign(base, { kind: 'eobj', oi }); e.preventDefault(); return true; }
  if (canDrag && fi >= 0 && edSel && edSel.k === 'furn' && room.furniture[fi].userData.idx === edSel.idx) { controls.enabled = false; const c = collectCarry(fi); const h = floorHit(e.clientX, e.clientY); ptr = Object.assign(base, { kind: 'efurn', fi, carry: c, off: h ? c.g.position.clone().sub(h) : new V3() }); e.preventDefault(); return true; }
  ptr = Object.assign(base, { kind: 'eorbit', oi, fi }); return true;
}
function edMove(e) {
  if (!ptr || e.pointerId !== ptr.id) return;
  if (Math.hypot(e.clientX - ptr.sx, e.clientY - ptr.sy) > 5) { if (!ptr.moved && (ptr.kind === 'eobj' || ptr.kind === 'efurn')) pushUndo(); ptr.moved = true; }
  if (!ptr.moved) return;
  if (ptr.kind === 'eobj') { const o = objOf(ptr.oi); const p = surfaceHit(e.clientX, e.clientY); if (o && p) o.group.position.set(clamp(p.x, -room.W / 2 + 0.12, room.W / 2 - 0.12), p.y, clamp(p.z, -room.D / 2 + 0.12, room.D / 2 - 0.12)); }
  else if (ptr.kind === 'efurn') { const h = floorHit(e.clientX, e.clientY); if (h) { const g = ptr.carry.g; g.position.x = h.x + ptr.off.x; g.position.z = h.z + ptr.off.z; clampFurn(ptr.carry); applyCarry(ptr.carry); } }
}
function edUp(e) {
  if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; controls.enabled = true;
  if (p.kind === 'eobj' && p.moved) { const o = objOf(p.oi); if (o) syncObjData(o); edCommit(); return; }
  if (p.kind === 'efurn' && p.moved) { edCarry = p.carry; edCommit(); return; }
  if (p.moved) return;
  if (placingHs >= 0) { placeHotspotAt(e.clientX, e.clientY); return; }
  if (p.oi >= 0) edSelect({ k: 'obj', i: p.oi });
  else if (p.fi >= 0) edSelect({ k: 'furn', idx: room.furniture[p.fi].userData.idx });
  else edSelect(null);
}
function placeHotspotAt(cx, cy) {
  setRay(cx, cy); const hits = ray.intersectObjects([room.root, objRoot], true).filter(h => h.object.visible && h.face);
  if (!hits.length) return; const h = hits[0]; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
  pushUndo(); const qi = placingHs; const pt = h.point.clone().addScaledVector(n, 0.05);
  const q = st().quesiti[qi]; q._pos = { x: pt.x, y: pt.y, z: pt.z }; q.posizione3D = { x: r2(pt.x), y: r2(pt.y), z: r2(pt.z) }; q._manual = true; hsPos[qi] = pt;
  placingHs = -1; canvas.style.cursor = ''; edSelect({ k: 'hs', qi }); toast(`Enigma #${qi + 1} posizionato`);
}
function edSelect(sel) {
  edSel = sel; selectedFurn = -1; selectedObj = -1;
  if (sel && sel.k === 'furn') { selectedFurn = furnIndexOf(sel.idx); edTab = 'arredi'; }
  if (sel && sel.k === 'obj') { selectedObj = sel.i; edTab = 'oggetti'; }
  if (sel && sel.k === 'hs') { edTab = 'enigmi'; edTool = 'move'; }
  attachGizmo(); buildMarkers(); renderEditorPanel(); renderEditorBottom();
}

// -------------------------------------------------------- AZIONI
async function rebuild() { if (tc) tc.detach(); await loadScene({ keepCam: true }); }
function edAfterLoad() {
  settleObjects(); refreshAutoHotspots();
  if (edSel && edSel.k === 'furn' && furnIndexOf(edSel.idx) < 0) edSel = null;
  if (edSel && edSel.k === 'obj' && !objOf(edSel.i)) edSel = null;
  edSelect(edSel);
}
function cityPanel(a) {
  const sel = (f, opts, v, lbl, names) => `<label class="ed-f"><span>${lbl}</span><select data-e="city" data-f="${f}">${opts.map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc((names && names[o]) || pretty(o))}</option>`).join('')}</select></label>`;
  if (a.tipo === 'monumento') return `<div class="ed-card sel"><h3>🏛 Monumento</h3>${sel('monumento', MONUMENTI, a.monumento, 'Quale', MON_NAMES)}</div>`;
  const e = a.edificio || {}; const n = (f, v, mn, mx, lbl) => `<label class="ed-f"><span>${lbl}: ${v}</span><input type="range" min="${mn}" max="${mx}" step="1" value="${v}" data-e="city" data-f="${f}" data-num="1"></label>`;
  return `<div class="ed-card sel"><h3>🏠 Edificio</h3>${sel('stile', STILI_EDIFICI, e.stile, 'Stile')}${n('piani', e.piani || 3, 1, 14, 'Piani')}${n('larghezza', e.larghezza || 7, 3, 24, 'Larghezza (m)')}${n('profondita', e.profondita || 6, 3, 18, 'Profondità (m)')}
    <div class="ed-row"><b>Facciata</b><input type="color" data-e="city" data-f="colore" value="${esc(e.colore || CITY_STYLES[e.stile || 'borgo_italiano'].c)}"></div><div class="ed-row"><b>Tetto</b><input type="color" data-e="city" data-f="coloreTetto" value="${esc(e.coloreTetto || CITY_STYLES[e.stile || 'borgo_italiano'].ct || '#8a4a2a')}"></div>
    <label class="ed-f"><span>Insegna (facoltativa)</span><input type="text" maxlength="26" data-e="city" data-f="insegna" value="${esc(e.insegna || '')}"></label></div>`;
}
function figPanel(a) {
  const sel = (f, opts, v, lbl) => `<label class="ed-f"><span>${lbl}</span><select data-e="fig" data-f="${f}">${opts.map(o => `<option value="${esc(o)}" ${o === v ? 'selected' : ''}>${esc(pretty(o))}</option>`).join('')}</select></label>`;
  const colr = (f, v, lbl) => `<div class="ed-row"><b>${lbl}</b><input type="color" data-e="fig" data-f="${f}" value="${esc(v)}"></div>`;
  let h = `<div class="ed-card sel"><h3>${a.tipo === 'persona' ? '🧍 Persona' : '🐾 Animale'}</h3><label class="ed-f"><span>Nome (facoltativo)</span><input type="text" data-e="fig" data-f="nome" value="${esc(a.nome || '')}"></label>`;
  if (a.tipo === 'animale') h += sel('specie', ANIMALI_LIST, a.specie, 'Specie') + sel('posa', ['in_piedi', 'seduto', 'sdraiato'], a.posa || 'in_piedi', 'Posa') + sel('movimento', ['fermo', 'vaga', 'vola', 'nuota'], a.movimento || 'fermo', 'Movimento') + colr('colore', a.colore || '#a0703c', 'Colore') + colr('colore2', a.colore2 || '#2a2a2a', 'Secondo colore');
  else { const p = a.persona || {}, ab = p.abiti || {}, ca = p.capelli || {};
    h += sel('genere', ['uomo', 'donna', 'bambino', 'bambina', 'anziano', 'anziana'], p.genere, 'Chi è') + sel('abiti.stile', ABITI, ab.stile, 'Abiti') + colr('abiti.colore', ab.colore || '#3f5f8f', 'Colore abiti') + colr('abiti.colore2', ab.colore2 || '#2b2b33', 'Secondo colore') + colr('pelle', p.pelle || '#d9a27e', 'Pelle')
      + sel('capelli.stile', ['corti', 'lunghi', 'raccolti', 'calvo', 'barba', 'corti_barba', 'lunghi_barba'], ca.stile, 'Capelli') + colr('capelli.colore', ca.colore || '#3b2a1e', 'Colore capelli') + sel('copricapo', COPRICAPI, p.copricapo || 'nessuno', 'Copricapo') + sel('posa', POSE, p.posa || 'in_piedi', 'Posa') + sel('attrezzo', ATTREZZI, p.attrezzo || 'nessuno', 'In mano'); }
  return h + '</div>';
}
function addFurniture(tipo) {
  pushUndo(); const sp = specNow(); sp.arredi = sp.arredi || [];
  const t = controls.target; const it = { tipo, x: r2(clamp(t.x, -sp.larghezza / 2 + 1, sp.larghezza / 2 - 1)), z: r2(clamp(t.z, -sp.profondita / 2 + 1, sp.profondita / 2 - 1)), colore: tipo === 'tappeto' ? '#7a2e2e' : tipo === 'pianta_vaso' ? '#3f7a3a' : ['candelabro', 'lampada_terra'].includes(tipo) ? '#b08a3c' : ['colonna', 'statua', 'piedistallo'].includes(tipo) ? '#d8d0c2' : '#6b4329' };
  if (tipo === 'campo') { it.coltura = 'grano'; it.larghezza = 6; it.profondita = 4; }
  if (tipo === 'edificio') it.edificio = { stile: 'borgo_italiano', piani: 3, larghezza: 7, profondita: 6 };
  if (tipo === 'monumento') { it.monumento = 'fontana'; delete it.colore; }
  if (tipo === 'persona') it.persona = { genere: 'donna', pelle: '#d9a27e', capelli: { colore: '#3b2a1e', stile: 'lunghi' }, abiti: { stile: 'moderno', colore: '#3f5f8f', colore2: '#2b2b33' }, copricapo: 'nessuno', posa: 'in_piedi', attrezzo: 'nessuno' };
  if (tipo === 'animale') { it.specie = 'cane'; it.colore = '#a0703c'; it.posa = 'in_piedi'; it.movimento = 'fermo'; }
  sp.arredi.push(it); edSel = { k: 'furn', idx: sp.arredi.length - 1 }; rebuild(); toast(`${FN_IT[tipo] || pretty(tipo)} aggiunto: trascinalo dove vuoi`);
}
async function regenFromEditor() {
  if (!capSample) { toast('La generazione non è disponibile in questa vista.'); return; }
  const p = sceneMode === 'room' ? regenRoomLayout(roomIdx) : regenIntroFinale(); renderEditorPanel(); await p; edSel = null; if (editMode) { setTimeout(() => { renderEditorPanel(); }, 300); }
}
// ---- elementi e oggetti creati al momento con Claude
let aiBusy = false; const aiDraft = { furn: '', obj: '' };
async function aiCreate(kind) {
  const ta = document.getElementById('aiTxt_' + kind); const desc = (ta && ta.value || '').trim(); aiDraft[kind] = desc;
  if (!desc) { toast('Scrivi prima che cosa vuoi creare.'); return; }
  if (kind === 'obj' && !objOnly()) return;
  if (!capSample) { toast('La creazione con l’IA non è disponibile in questa vista.'); return; }
  if (aiBusy) return; aiBusy = true; renderEditorPanel();
  const sp = specNow(); const small = kind === 'obj';
  const luogo = sceneMode === 'room' ? (st().ambientazione || st().nome || '') : (sceneMode === 'intro' ? DATA.ambientazioneIntro : DATA.ambientazioneFinale) || '';
  const prompt = `Progetta UN ${small ? 'oggetto piccolo da appoggiare e spostare (nessuna dimensione oltre 0,6 m)' : 'elemento di scena 3D a grandezza reale (dimensioni realistiche in metri)'} per un'escape room didattica in stile low-poly.
Richiesta del docente: "${desc}"
Luogo della scena: ${luogo || 'non specificato'}; tipo di scena: ${sp.tipo || 'interno'}.
Costruiscilo con ${small ? 'da 3 a 12' : 'da 6 a 24'} forme geometriche ben proporzionate che lo rendano riconoscibile, con colori realistici.
Formato compatto di ogni parte: ["forma", dim, pos, rot, "#rrggbb", "materiale"] e, solo per un piano su cui appoggiare oggetti, un settimo valore true.
- forma: box|cilindro|cono|sfera|toro|piramide|capsula
- dim in metri: box [larghezza, altezza, profondità]; cilindro [raggio sopra, raggio sotto, altezza]; cono e piramide [raggio, altezza]; sfera [raggio]; toro [raggio, spessore]; capsula [raggio, lunghezza]
- pos [x, y, z]: centro della parte rispetto alla base (y = altezza dal suolo); rot [gradi attorno a x, y, z]
- materiale: opaco|lucido|metallo|vetro|luce|legno|pietra|tessuto ("luce" = parte luminosa)
"nome": nome breve in ${small ? (DATA.lingua || 'Inglese') + ' (la lingua del gioco)' : 'italiano'}.
Rispondi SOLO con JSON: {"nome":"…","parti":[[…],[…]]}`;
  try {
    const r = await capSample.json(prompt, { cache: false });
    const parti = sanitizeParts(r && r.parti, small ? 14 : 24, small ? 0.6 : 8);
    if (!parti.length) throw new Error('vuoto');
    const nome = String((r && r.nome) || desc).slice(0, 60);
    pushUndo(); const t = controls.target;
    if (small) {
      const p = dropPoint(room, t.x, t.z, null);
      st().oggetti.push({ nome, ruolo: 'decorativo', targetHotspotIndex: 0, contenutoNascosto: '', passwordChiave: '', modello3D: { tipo: 'custom', parti, coloreBase: '#888888', coloreAccento: '#cccccc' }, posizione3D: { x: r2(p.x), y: r2(p.y), z: r2(p.z) }, _pos: { x: p.x, y: p.y, z: p.z }, _init: { x: p.x, y: p.y, z: p.z } });
      progress = freshProgress(); edSel = { k: 'obj', i: st().oggetti.length - 1 };
    } else {
      sp.arredi = sp.arredi || [];
      sp.arredi.push({ tipo: 'custom', nome, parti, x: r2(clamp(t.x, -sp.larghezza / 2 + 1, sp.larghezza / 2 - 1)), z: r2(clamp(t.z, -sp.profondita / 2 + 1, sp.profondita / 2 - 1)), rotazioneY: 0 });
      edSel = { k: 'furn', idx: sp.arredi.length - 1 };
    }
    aiDraft[kind] = ''; aiBusy = false; rebuild(); toast(`«${nome}» creato: trascinalo dove vuoi`);
  } catch (err) { aiBusy = false; renderEditorPanel(); toast('Non sono riuscito a crearlo: riprova o descrivilo in modo più preciso.'); }
}
function addObject() {
  if (!objOnly()) return; pushUndo(); const t = controls.target; const p = dropPoint(room, t.x, t.z, null);
  st().oggetti.push({ nome: 'Oggetto ' + (st().oggetti.length + 1), ruolo: 'decorativo', targetHotspotIndex: 0, contenutoNascosto: '', passwordChiave: '', modello3D: { tipo: 'libro', coloreBase: '#7a2e2e', coloreAccento: '#d4a017' }, posizione3D: { x: r2(p.x), y: r2(p.y), z: r2(p.z) }, _pos: { x: p.x, y: p.y, z: p.z }, _init: { x: p.x, y: p.y, z: p.z } });
  progress = freshProgress(); edSel = { k: 'obj', i: st().oggetti.length - 1 }; rebuild();
}
function duplicateSel() {
  if (!edSel) return;
  if (edSel.k === 'furn') { const sp = specNow(); const src = sp.arredi[edSel.idx]; if (!src) return; pushUndo(); const g = room.furniture[furnIndexOf(edSel.idx)]; const c = JSON.parse(JSON.stringify(src)); c._moved = true; c._pos = { x: g.position.x + 0.8, z: g.position.z + 0.4 }; c._rot = g.rotation.y; sp.arredi.push(c); edSel = { k: 'furn', idx: sp.arredi.length - 1 }; rebuild(); }
  else if (edSel.k === 'obj') { const src = st().oggetti[edSel.i]; if (!src) return; pushUndo(); const c = JSON.parse(JSON.stringify(src)); c.ruolo = 'decorativo'; c.nome = src.nome + ' (copia)'; c.indizioSottostante = ''; const p = c._pos || c._init; if (p) { const d = dropPoint(room, p.x + 0.2, p.z + 0.1, p.y + 0.15); c._pos = { x: d.x, y: d.y, z: d.z }; c._init = Object.assign({}, c._pos); c.posizione3D = Object.assign({}, c.posizione3D, { x: r2(d.x), y: r2(d.y), z: r2(d.z) }); } st().oggetti.push(c); progress = freshProgress(); edSel = { k: 'obj', i: st().oggetti.length - 1 }; rebuild(); }
}
function deleteSel() {
  if (!edSel) return;
  if (edSel.k === 'furn') { pushUndo(); specNow().arredi.splice(edSel.idx, 1); edSel = null; rebuild(); toast('Arredo eliminato (Ctrl+Z per annullare)'); }
  else if (edSel.k === 'obj') { pushUndo(); const i = edSel.i; st().oggetti.splice(i, 1); progress = freshProgress(); edSel = null; rebuild(); toast('Oggetto eliminato (Ctrl+Z per annullare)'); }
}
function topView() { const m = Math.max(room.W, room.D); controls.target.set(0, 0, 0); camera.position.set(0.01, m * 1.35 + room.H, 0.02); controls.update(); }
function setSpecPath(path, val) { const sp = specNow(); const ks = path.split('.'); let o = sp; for (let i = 0; i < ks.length - 1; i++) { o[ks[i]] = o[ks[i]] || {}; o = o[ks[i]]; } o[ks[ks.length - 1]] = val; }
function getSpecPath(path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), specNow()); }

function enterEditor() {
  if (editMode) return; editMode = true; modalState = null; initEditorTools();
  if (DATA.stanze.some(s => s.quesiti.some(q => q._runPos)) || [DATA.scenaIntro3D, DATA.scenaFinale3D].concat(DATA.stanze.map(s => s.scena3D)).some(sp => sp && (sp.arredi || []).some(a => a._runPos))) { resetRunState(); progress = freshProgress(); edSel = null; loadScene({ keepCam: false }).then(() => { if (viewMode !== 'diorama') { viewMode = 'diorama'; room.ceiling.visible = false; enterDiorama(); } renderUI(); }); }
  if (viewMode !== 'diorama') { viewMode = 'diorama'; room.ceiling.visible = false; enterDiorama(); }
  controls.minPolarAngle = 0; edSel = null; placingHs = -1; $('edPanel').hidden = false; document.body.classList.add('editing');
  refreshAutoHotspots(); renderUI(); toast('Editor attivo: clicca un elemento per selezionarlo');
  syncMusic();
}
function exitEditor(play) {
  editMode = false; if (tc) tc.detach(); hsProxy.visible = false; controls.minPolarAngle = 0.15; edSel = null; placingHs = -1;
  $('edPanel').hidden = true; document.body.classList.remove('editing'); selectedFurn = -1; selectedObj = -1;
  DATA.stanze.forEach(s => s.oggetti.forEach(o => { if (o._pos) { o._init = Object.assign({}, o._pos); o._base = Object.assign({}, o._pos); } }));
  progress = freshProgress(); escapeCompleted = false; gameStartTime = Date.now(); modalState = null;
  if (play) { viewMode = 'fp'; } loadScene();
  syncMusic();
}
function edGoScene(mode, idx) { edSel = null; placingHs = -1; sceneMode = mode; if (idx != null) roomIdx = idx; if (tc) tc.detach(); loadScene(); }

// --------------------------------------------------------- INTERFACCIA
function renderEditorUI() { renderEditorTop(); renderEditorBottom(); buildMarkers(); $('objList').innerHTML = ''; $('modalArea').innerHTML = ''; $('joy').hidden = true; renderEditorPanel(); }
function renderEditorTop() {
  let sc = `<button class="pill ${sceneMode === 'intro' ? 'cur' : ''}" data-e="scene" data-m="intro" style="--c:#7c3aed">0. Intro</button>`;
  DATA.stanze.forEach((s, i) => { sc += `<button class="pill ${sceneMode === 'room' && roomIdx === i ? 'cur' : ''}" data-e="scene" data-m="room" data-i="${i}" style="--c:#7c3aed">${i + 1}. ${esc(s.nome)}</button>`; });
  sc += `<button class="pill ${sceneMode === 'finale' ? 'cur' : ''}" data-e="scene" data-m="finale" style="--c:#7c3aed">🏆 Finale</button>`;
  $('hudTop').innerHTML = `<div class="glass titlebox"><div><div class="sub">✏️ Editor 3D del docente</div><div class="ttl">${esc(sceneLabel())}</div></div><div class="row">${sc}</div></div><div class="tbtns"><button class="glass btn" data-e="builder" style="background:#4f46e5">🛠 Builder</button><button class="glass btn" data-e="play" style="background:#16a34a">▶ Prova come studente</button><button class="glass btn" data-e="exit">✓ Esci dall'editor</button></div>`;
}
function renderEditorBottom() {
  const t = (id, ico, lbl, key) => `<button class="pill ${edTool === id ? 'on' : ''}" data-e="tool" data-v="${id}" aria-pressed="${edTool === id}" title="${lbl} (${key})">${ico} ${lbl}</button>`;
  const selName = !edSel ? '' : edSel.k === 'furn' ? fLabel(specNow().arredi[edSel.idx]) : edSel.k === 'obj' ? (st().oggetti[edSel.i] || {}).nome : 'Enigma #' + (edSel.qi + 1);
  $('hudBottom').innerHTML = `<div class="bar glass">${t('move', '✋', 'Sposta', 'G')}${t('rotate', '⟳', 'Ruota', 'R')}${t('scale', '⤢', 'Scala', 'S')}<span class="sep"></span>
  <button class="pill ${edSnap ? 'on' : ''}" data-e="snap" aria-pressed="${edSnap}" title="Gli oggetti si appoggiano alle superfici">🧲 Aggancia alle superfici</button><button class="pill ${edLocked ? 'on' : ''}" data-e="lock" aria-pressed="${edLocked}">🔒 Blocca posizioni</button><button class="pill" data-e="top" title="Vista dall'alto (T)">⬇ Dall'alto</button><span class="sep"></span>
  <button class="pill" data-e="undo" ${undoStack.length ? '' : 'disabled'} title="Ctrl+Z">↶ Annulla</button><button class="pill" data-e="redo" ${redoStack.length ? '' : 'disabled'} title="Ctrl+Y">↷ Ripeti</button>
  ${selName ? `<span class="sep"></span><span class="chip sel">${esc(selName)}</span>${edSel.k !== 'hs' ? '<button class="pill" data-e="dup" title="Ctrl+D">⧉ Duplica</button><button class="pill" data-e="del" title="Canc">🗑 Elimina</button>' : ''}` : ''}</div>`;
}
const opt = (obj, cur) => Object.entries(obj).map(([k, v]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
const optList = (arr, cur, lab) => arr.map(k => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(lab ? lab(k) : pretty(k))}</option>`).join('');
function range(label, attrs, val, min, max, step, unit) { return `<label class="ed-f"><span>${label} <output>${val}${unit || ''}</output></span><input type="range" min="${min}" max="${max}" step="${step}" value="${val}" ${attrs}></label>`; }
function renderEditorPanel() {
  const P = $('edPanel'); document.body.classList.toggle('ed-on', !!editMode); document.body.classList.toggle('ed-min', !!edMin); if (!editMode) { P.hidden = true; return; } P.hidden = false;
  const tabs = [['stanza', 'Stanza'], ['arredi', 'Arredi'], ['oggetti', 'Oggetti'], ['enigmi', 'Enigmi']];
  let body = '';
  const sp = specNow();
  if (edTab === 'stanza') {
    const surf = (k, lbl) => `<div class="ed-row"><b>${lbl}</b><select data-e="spec" data-p="${k}.materiale">${optList(MATERIALI, (sp[k] || {}).materiale)}</select><input type="color" data-e="spec" data-p="${k}.colore" value="${esc((sp[k] || {}).colore || '#888888')}" aria-label="Colore ${lbl}"></div>`;
    const tp = sp.tipo || 'interno'; const L = { interno: [5, 16], esterno: [8, 30], grotta: [6, 18] }[tp] || [5, 16];
    body = `<div class="ed-ai"><h3>🎲 Un'altra ambientazione</h3><p class="ed-hint" style="margin:0">${AI_NAME} ricostruisce questa scena da capo, diversa dalla versione attuale. Enigmi e oggetti restano.</p><button class="ed-add" data-e="regenscene" ${genBusy ? 'disabled' : ''}>${genBusy ? '⏳ Sto ricostruendo…' : '🎲 Genera un ambiente diverso'}</button></div>
    <label class="ed-f"><span>Tipo di ambiente</span><select data-e="spec" data-p="tipo">${opt(TIPI_AMB, tp)}</select></label>
    <h3>Dimensioni</h3>${range('Larghezza', 'data-e="spec" data-p="larghezza" data-num="1"', clamp(sp.larghezza || 8, L[0], L[1]), L[0], L[1], 0.5, ' m')}${range('Profondità', 'data-e="spec" data-p="profondita" data-num="1"', clamp(sp.profondita || 8, L[0], L[1]), L[0], L[1], 0.5, ' m')}${tp !== 'esterno' ? range('Altezza', 'data-e="spec" data-p="altezza" data-num="1"', sp.altezza || 4, 2.8, tp === 'grotta' ? 9 : 7, 0.1, ' m') : ''}
    ${tp === 'esterno' ? `<h3>Paesaggio</h3><label class="ed-f"><span>Cielo</span><select data-e="spec" data-p="cielo">${opt(CIELI, sp.cielo || 'giorno')}</select></label>${surf('terreno', 'Terreno')}${range('Colline intorno', 'data-e="spec" data-p="terreno.rilievo" data-num="1"', (sp.terreno || {}).rilievo == null ? 0.5 : sp.terreno.rilievo, 0, 1, 0.05, '')}<div class="ed-row"><b>Confine</b><select data-e="spec" data-p="confine.tipo">${opt(CONFINI, (sp.confine || {}).tipo || 'alberi')}</select><input type="color" data-e="spec" data-p="confine.colore" value="${esc((sp.confine || {}).colore || '#3f7a3a')}" aria-label="Colore del confine"></div><h3>Acqua</h3><label class="ed-f"><span>Mare, lago o fiume nella scena</span><select data-e="spec" data-p="acqua.tipo">${['nessuna', 'mare', 'lago', 'fiume'].map(o => `<option value="${o}" ${((sp.acqua || {}).tipo || 'nessuna') === o ? 'selected' : ''}>${pretty(o)}</option>`).join('')}</select></label>${sp.acqua ? `<label class="ed-f"><span>Da che lato</span><select data-e="spec" data-p="acqua.lato">${[['N', 'Fondo (nord)'], ['E', 'Destra (est)'], ['O', 'Sinistra (ovest)'], ['S', 'Ingresso (sud)']].map(([v, l]) => `<option value="${v}" ${sp.acqua.lato === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${range('Quanta acqua', 'data-e="spec" data-p="acqua.larghezza" data-num="1"', sp.acqua.larghezza || 5, 2, 12, 0.5, ' m')}<div class="ed-row"><b>Colore dell'acqua</b><input type="color" data-e="spec" data-p="acqua.colore" value="${esc(sp.acqua.colore || '#1f6f9a')}"></div>` : ''}${(sp.confine || {}).tipo === 'citta' ? `<label class="ed-f"><span>Stile delle case</span><select data-e="spec" data-p="confine.stile">${STILI_EDIFICI.map(s => `<option value="${s}" ${(sp.confine.stile || 'borgo_italiano') === s ? 'selected' : ''}>${pretty(s)}</option>`).join('')}</select></label>` : ''}`
      : tp === 'grotta' ? `<h3>Materiali</h3>${surf('pavimento', 'Pavimento')}<div class="ed-row"><b>Roccia</b><input type="color" data-e="spec" data-p="pareti.colore" value="${esc((sp.pareti || {}).colore || '#6a6258')}" aria-label="Colore della roccia"></div>`
      : `<h3>Materiali</h3>${surf('pavimento', 'Pavimento')}${surf('pareti', 'Pareti')}${surf('soffitto', 'Soffitto')}`}
    <h3>Atmosfera</h3><label class="ed-f"><span>Illuminazione</span><select data-e="spec" data-p="illuminazione">${opt(LUCI, sp.illuminazione)}</select></label>${range('Nebbia', 'data-e="spec" data-p="nebbia" data-num="1"', sp.nebbia || 0, 0, 1, 0.05, '')}<label class="ed-f"><span>Particelle</span><select data-e="spec" data-p="particelle">${opt(PART_LBL, sp.particelle || 'nessuna')}</select></label>
    ${tp !== 'interno' ? '' : `<h3>Decorazioni alle pareti</h3>${(sp.decorazioni || []).map((d, i) => `<div class="ed-card"><div class="ed-row"><select data-e="dec" data-i="${i}" data-f="tipo">${opt(DECOR, d.tipo)}</select><select data-e="dec" data-i="${i}" data-f="parete">${opt(PARETI, d.parete)}</select><button class="mini" data-e="decdel" data-i="${i}" aria-label="Elimina decorazione">🗑</button></div>${range('Posizione sulla parete', `data-e="dec" data-i="${i}" data-f="posizione" data-num="1"`, d.posizione == null ? 0.5 : d.posizione, 0.08, 0.92, 0.01, '')}</div>`).join('')}<button class="ed-add" data-e="decadd">＋ Aggiungi decorazione</button>`}`;
  } else if (edTab === 'arredi') {
    const fi = edSel && edSel.k === 'furn' ? edSel.idx : -1; const a = fi >= 0 ? sp.arredi[fi] : null; const g = fi >= 0 && room ? room.furniture[furnIndexOf(fi)] : null;
    if (a && g && (a.tipo === 'persona' || a.tipo === 'animale')) body += figPanel(a);
    if (a && g && (a.tipo === 'edificio' || a.tipo === 'monumento')) body += cityPanel(a);
    if (a && g && a.tipo === 'campo') body += `<div class="ed-card sel"><h3>🌾 Campo</h3><label class="ed-f"><span>Coltura</span><select data-e="furn" data-f="coltura">${['grano', 'mais', 'lavanda', 'girasoli', 'ortaggi', 'riso'].map(o => `<option ${a.coltura === o ? 'selected' : ''} value="${o}">${pretty(o)}</option>`).join('')}</select></label></div>`;
    if (a && g) body += `<div class="ed-card sel"><h3>${esc(fLabel(a))}</h3><div class="ed-row"><b>Colore</b><input type="color" data-e="furn" data-f="colore" value="${esc(a.colore || '#6b4329')}"></div>${range('Scala', 'data-e="furn" data-f="scala" data-num="1"', r2(g.scale.x), 0.5, 2.2, 0.05, '×')}${range('Rotazione', 'data-e="furn" data-f="rot" data-num="1"', Math.round(((g.rotation.y * 180 / Math.PI) % 360 + 360) % 360), 0, 345, 15, '°')}${a.enigma != null && st().quesiti && sceneMode === 'room' && st().quesiti[a.enigma] ? `<p class="ed-note">🔎 Nasconde l’enigma #${a.enigma + 1} (${a.posizioneEnigma === 'dietro' ? 'dietro' : 'sotto'} il mobile). Si cambia dalla scheda «Enigmi».</p>` : ''}<label class="ed-check"><input type="checkbox" data-e="furn" data-f="bloccato" ${a.bloccato || FIXED_FURN.has(a.tipo) ? 'checked' : ''} ${FIXED_FURN.has(a.tipo) ? 'disabled' : ''}> Gli studenti non possono spostarlo</label><div class="ed-row"><button class="mini wide" data-e="dup">⧉ Duplica</button><button class="mini wide danger" data-e="del">🗑 Elimina</button></div></div>`;
    body += `<h3>Nella scena (${(sp.arredi || []).length})</h3><div class="ed-list">${(sp.arredi || []).map((x, i) => `<button class="ed-item ${i === fi ? 'on' : ''}" data-e="pickfurn" data-i="${i}">${esc(fLabel(x))}</button>`).join('')}</div>
    <div class="ed-ai"><h3>✨ Crea con l'IA</h3><textarea class="ed-aitxt" id="aiTxt_furn" rows="2" placeholder="Descrivi l'elemento: es. telaio tessile del Settecento, banco prova per motori, altare egizio con offerte…">${esc(aiDraft.furn || '')}</textarea><button class="ed-add" data-e="aicreate" data-k="furn" ${aiBusy ? 'disabled' : ''}>${aiBusy ? '⏳ Sto creando…' : '✨ Crea e aggiungi alla scena'}</button></div>
    <h3>Aggiungi dal catalogo</h3>${CATS.map(([cat, ks]) => `<details class="ed-catgrp" ${cat === ((sp.tipo || 'interno') === 'interno' ? 'Interni' : 'Natura') ? 'open' : ''}><summary>${cat}</summary><div class="ed-grid">${ks.map(k => `<button class="ed-cat" data-e="addfurn" data-t="${k}">${esc(FN_IT[k] || pretty(k))}</button>`).join('')}</div></details>`).join('')}`;
  } else if (edTab === 'oggetti') {
    if (!objOnly()) body = `<p class="ed-note">Le scene introduttiva e finale non contengono oggetti di gioco. Puoi arredarle dalla scheda «Arredi».</p>`;
    else {
      const oi = edSel && edSel.k === 'obj' ? edSel.i : -1; const o = oi >= 0 ? st().oggetti[oi] : null; const g = oi >= 0 ? objOf(oi) : null;
      if (o && g) {
        const m = o.modello3D || {}; const qs = st().quesiti.map((q, i) => `<option value="${i}" ${i === o.targetHotspotIndex ? 'selected' : ''}>#${i + 1} ${esc(q.titolo)}</option>`).join('');
        body += `<div class="ed-card sel"><label class="ed-f"><span>Nome (visibile agli studenti)</span><input type="text" data-e="obj" data-f="nome" value="${esc(o.nome)}"></label>
        <label class="ed-f"><span>Modello 3D</span><select data-e="obj" data-f="tipo">${m.tipo === 'custom' ? '<option value="custom" selected>Creato dall’IA</option>' : ''}${optList(OBJ_TYPES.filter(k => k !== 'custom'), m.tipo)}</select></label>
        <div class="ed-row"><b>Colori</b><input type="color" data-e="obj" data-f="coloreBase" value="${esc(m.coloreBase || '#8b5a2b')}" aria-label="Colore principale"><input type="color" data-e="obj" data-f="coloreAccento" value="${esc(m.coloreAccento || '#d4a017')}" aria-label="Colore secondario"></div>
        ${range('Scala', 'data-e="obj" data-f="scala" data-num="1"', r2(g.group.scale.x / 1.35), 0.4, 3, 0.05, '×')}${range('Rotazione', 'data-e="obj" data-f="rot" data-num="1"', Math.round(((g.group.rotation.y * 180 / Math.PI) % 360 + 360) % 360), 0, 345, 15, '°')}
        <label class="ed-f"><span>Ruolo nel gioco</span><select data-e="obj" data-f="ruolo">${opt(RUOLI, o.ruolo)}</select></label>
        ${o.ruolo === 'copre_hotspot' ? `<label class="ed-f"><span>L’enigma è</span><select data-e="obj" data-f="posizioneEnigma">${opt({ sotto: 'Sotto l’oggetto', dietro: 'Dietro l’oggetto' }, o.posizioneEnigma || 'sotto')}</select></label>` : ''}
        ${['copre_hotspot', 'oggetto_hotspot'].includes(o.ruolo) || (o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'hotspot') ? `<label class="ed-f"><span>Enigma collegato</span><select data-e="obj" data-f="targetHotspotIndex" data-num="1">${qs}</select></label>` : ''}
        ${o.ruolo === 'contenitore_apribile' ? `<label class="ed-f"><span>Contiene</span><select data-e="obj" data-f="contenutoRivelato">${opt({ hotspot: 'Un enigma', suggerimento: 'Un indizio' }, o.contenutoRivelato || 'suggerimento')}</select></label>` : ''}
        ${o.ruolo === 'copre_chiave' || (o.ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'chiave') ? `<label class="ed-f"><span>Codice della serratura</span><input type="text" data-e="obj" data-f="passwordChiave" value="${esc(o.passwordChiave || '')}"></label>` : ''}
        ${['copre_suggerimento', 'contenitore_apribile'].includes(o.ruolo) ? `<label class="ed-f"><span>Testo nascosto</span><textarea rows="2" data-e="obj" data-f="contenutoNascosto">${esc(o.contenutoNascosto || '')}</textarea></label>` : ''}
        <label class="ed-f"><span>Biglietto sotto l'oggetto (si legge con «Ispeziona»)</span><input type="text" data-e="obj" data-f="indizioSottostante" value="${esc(o.indizioSottostante || '')}" placeholder="Facoltativo"></label>
        <div class="ed-row"><button class="mini wide" data-e="dup">⧉ Duplica</button><button class="mini wide danger" data-e="del">🗑 Elimina</button></div></div>`;
      }
      body += `<h3>Oggetti nella stanza (${st().oggetti.length})</h3><div class="ed-list">${st().oggetti.map((x, i) => `<button class="ed-item ${i === oi ? 'on' : ''}" data-e="pickobj" data-i="${i}">${esc(x.nome)}<small>${esc(RUOLI[x.ruolo] || x.ruolo)}</small></button>`).join('')}</div><button class="ed-add" data-e="addobj">＋ Aggiungi oggetto (anche come distrattore)</button><div class="ed-ai"><h3>✨ Crea con l'IA</h3><textarea class="ed-aitxt" id="aiTxt_obj" rows="2" placeholder="Descrivi l'oggetto: es. rocchetto di filo, multimetro, scarabeo d'oro, ampolla con liquido verde…">${esc(aiDraft.obj || '')}</textarea><button class="ed-add" data-e="aicreate" data-k="obj" ${aiBusy ? 'disabled' : ''}>${aiBusy ? '⏳ Sto creando…' : '✨ Crea e aggiungi alla scena'}</button></div>`;
    }
  } else if (edTab === 'enigmi') {
    if (!objOnly()) body = `<p class="ed-note">Gli enigmi si trovano nelle stanze di gioco.</p>`;
    else body = `<p class="ed-note">Per ogni enigma scegli dove si nasconde. Gli studenti lo scoprono spostando l’oggetto o il mobile, aprendo il contenitore o cliccando l’oggetto stesso.</p>` + st().quesiti.map((q, qi) => {
      const h = hideOf(qi); const isObj = ['sotto_oggetto', 'dietro_oggetto', 'oggetto', 'contenitore'].includes(h.t), isFurn = h.t.endsWith('_arredo');
      const objOpts = st().oggetti.map((o, i) => `<option value="${i}" ${isObj && h.target === i ? 'selected' : ''}>${esc(o.nome)}${o.ruolo !== 'decorativo' && !(isObj && h.target === i) ? ' (già usato)' : ''}</option>`).join('');
      const furnOpts = (specNow().arredi || []).map((a, i) => [a, i]).filter(([a]) => !FIXED_FURN.has(a.tipo)).map(([a, i]) => `<option value="${i}" ${isFurn && h.target === i ? 'selected' : ''}>${i + 1}. ${esc(fLabel(a))}${a.enigma != null && a.enigma !== qi ? ' (già usato)' : ''}</option>`).join('');
      return `<div class="ed-card ${edSel && edSel.k === 'hs' && edSel.qi === qi ? 'sel' : ''}"><b>#${qi + 1} ${esc(q.titolo)}</b>
      <label class="ed-f"><span>Dove si trova</span><select data-e="hide" data-i="${qi}">${opt(NASC, h.t)}</select></label>
      ${isObj ? `<label class="ed-f"><span>${h.t === 'contenitore' ? 'Contenitore' : 'Oggetto'}</span><select data-e="hidet" data-i="${qi}">${objOpts}</select></label>` : ''}
      ${isFurn ? `<label class="ed-f"><span>Mobile</span><select data-e="hidet" data-i="${qi}">${furnOpts}</select></label>` : ''}
      ${h.t === 'superficie' ? `<small class="ed-state">${q._manual ? 'Posizione scelta da te' : 'Posizione automatica su una parete'}</small><div class="ed-row"><button class="mini wide ${placingHs === qi ? 'on' : ''}" data-e="place" data-i="${qi}">📍 Posiziona</button><button class="mini wide" data-e="pickhs" data-i="${qi}">🎯 Seleziona</button>${q._manual ? `<button class="mini wide" data-e="autohs" data-i="${qi}">↺ Automatica</button>` : ''}</div>` : ''}</div>`;
    }).join('');
  }
  P.innerHTML = `<div class="ed-tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${edTab === k}" class="${edTab === k ? 'on' : ''}" data-e="tab" data-v="${k}">${l}</button>`).join('')}<button class="ed-minbtn" data-e="edmin" aria-label="${edMin ? 'Apri pannello' : 'Riduci pannello'}" aria-expanded="${!edMin}">${edMin ? '▴' : '▾'}</button></div><div class="ed-body">${body}</div><p class="ed-keys">G sposta • R ruota • S scala • T dall'alto • Canc elimina • Ctrl+Z annulla • Ctrl+D duplica</p>`;
}

// eventi del pannello e delle barre
function onEdClick(e) {
  const b = e.target.closest('[data-e]'); if (!b || !editMode) return; const a = b.dataset.e; const i = b.dataset.i != null ? +b.dataset.i : -1;
  if (['spec', 'dec', 'furn', 'obj'].includes(a) && b.tagName !== 'BUTTON') return;
  if (a === 'tab') { edTab = b.dataset.v; edMin = false; renderEditorPanel(); }
  if (a === 'edmin') { edMin = !edMin; renderEditorPanel(); }
  else if (a === 'scene') edGoScene(b.dataset.m, b.dataset.i != null ? +b.dataset.i : null);
  else if (a === 'builder') openBuilder(4);
  else if (a === 'play') exitEditor(true); else if (a === 'exit') exitEditor(false);
  else if (a === 'tool') { edTool = b.dataset.v; attachGizmo(); renderEditorBottom(); }
  else if (a === 'snap') { edSnap = !edSnap; attachGizmo(); renderEditorBottom(); } else if (a === 'lock') { edLocked = !edLocked; attachGizmo(); renderEditorBottom(); }
  else if (a === 'top') topView(); else if (a === 'undo') undo(); else if (a === 'redo') redo();
  else if (a === 'dup') duplicateSel(); else if (a === 'del') deleteSel();
  else if (a === 'addfurn') addFurniture(b.dataset.t); else if (a === 'addobj') addObject(); else if (a === 'aicreate') aiCreate(b.dataset.k); else if (a === 'regenscene') regenFromEditor();
  else if (a === 'pickfurn') edSelect({ k: 'furn', idx: i }); else if (a === 'pickobj') edSelect({ k: 'obj', i });
  else if (a === 'pickhs') { if (!hsPos[i]) resolveHotspots(); edSelect({ k: 'hs', qi: i }); }
  else if (a === 'place') { placingHs = placingHs === i ? -1 : i; canvas.style.cursor = placingHs >= 0 ? 'copy' : ''; renderEditorPanel(); if (placingHs >= 0) toast(`Clicca una superficie per posizionare l'enigma #${i + 1}`); }
  else if (a === 'autohs') { pushUndo(); const q = st().quesiti[i]; delete q._pos; delete q._manual; delete q.posizione3D; resolveHotspots(); edSelect({ k: 'hs', qi: i }); }
  else if (a === 'decadd') { pushUndo(); const sp = specNow(); sp.decorazioni = sp.decorazioni || []; sp.decorazioni.push({ tipo: 'quadro', parete: 'N', posizione: 0.5 }); rebuild(); }
  else if (a === 'decdel') { pushUndo(); specNow().decorazioni.splice(i, 1); rebuild(); }
}
function onEdInput(e) {
  const el = e.target; if (!el.dataset || !el.dataset.e || !editMode) return; const a = el.dataset.e; const live = e.type === 'input';
  if (el.type === 'range') { const out = el.parentElement.querySelector('output'); if (out) out.textContent = el.value + (out.textContent.match(/[^\d.\-]+$/) || [''])[0]; }
  const val = el.type === 'checkbox' ? el.checked : el.dataset.num ? +el.value : el.value;
  if ((a === 'hide' || a === 'hidet') && !live) { const qi = +el.dataset.i; if (a === 'hide') setHide(qi, el.value, -1); else setHide(qi, hideOf(qi).t, +el.value); return; }
  if (a === 'spec') { if (live) return; pushUndo(); setSpecPath(el.dataset.p, val);
    if (el.dataset.p === 'tipo') { const sp = specNow(); if (val === 'esterno') { sp.terreno = sp.terreno || { materiale: 'erba', colore: '#4a7a3a', rilievo: 0.5 }; sp.cielo = sp.cielo || 'giorno'; sp.confine = sp.confine || { tipo: 'alberi' }; sp.larghezza = Math.max(sp.larghezza || 8, 14); sp.profondita = Math.max(sp.profondita || 8, 12); if (['laboratorio', 'candele', 'neon', 'sotterraneo'].includes(sp.illuminazione)) sp.illuminazione = 'giorno'; } if (val === 'grotta') { sp.pavimento = { materiale: 'roccia', colore: '#4a4540' }; sp.pareti = { materiale: 'roccia', colore: '#6a6258' }; sp.illuminazione = 'sotterraneo'; sp.altezza = Math.max(sp.altezza || 4, 4.5); } }
    if (el.dataset.p === 'acqua.tipo') { const sp = specNow(); if (val === 'nessuna') delete sp.acqua; else { sp.acqua.lato = sp.acqua.lato || 'N'; sp.acqua.larghezza = sp.acqua.larghezza || 5; } }
    rebuild(); return; }
  if (a === 'dec') { if (live && el.type === 'range') return; if (live) return; pushUndo(); specNow().decorazioni[+el.dataset.i][el.dataset.f] = val; rebuild(); return; }
  if (a === 'city' && edSel && edSel.k === 'furn' && !live) {
    const sp = specNow().arredi[edSel.idx]; if (!sp) return; pushUndo(); const f = el.dataset.f;
    if (sp.tipo === 'monumento') sp.monumento = val; else { sp.edificio = sp.edificio || {}; if (f === 'stile') { delete sp.edificio.colore; delete sp.edificio.coloreTetto; } sp.edificio[f] = val; }
    rebuild(); return;
  }
  if (a === 'fig' && edSel && edSel.k === 'furn' && !live) {
    const sp = specNow().arredi[edSel.idx]; if (!sp) return; pushUndo(); const f = el.dataset.f;
    if (sp.tipo === 'animale' || f === 'nome') sp[f] = val;
    else { const p = sp.persona = sp.persona || {}; const [k1, k2] = f.split('.'); if (k2) { p[k1] = p[k1] || {}; p[k1][k2] = val; } else p[k1] = val; }
    rebuild(); return;
  }
  if (a === 'furn' && edSel && edSel.k === 'furn') {
    const sp = specNow().arredi[edSel.idx]; const fi = furnIndexOf(edSel.idx); const g = room.furniture[fi]; if (!sp || !g) return; const f = el.dataset.f;
    if (f === 'scala' || f === 'rot') {
      if (live) { if (!edCarry) { pushUndo(); edCarry = collectCarry(fi); } if (f === 'scala') g.scale.setScalar(val); else g.rotation.y = val * Math.PI / 180; applyCarry(edCarry); if (f === 'rot') clampFurn(edCarry); return; }
      if (!edCarry) { pushUndo(); edCarry = collectCarry(fi); if (f === 'scala') g.scale.setScalar(val); else g.rotation.y = val * Math.PI / 180; applyCarry(edCarry); } edCommit(); return;
    }
    if (live) return; pushUndo(); if (f === 'bloccato') { sp.bloccato = val; return; } sp[f] = val; rebuild(); return;
  }
  if (a === 'obj' && edSel && edSel.k === 'obj') {
    const o = st().oggetti[edSel.i]; const g = objOf(edSel.i); if (!o || !g) return; const f = el.dataset.f;
    if (f === 'scala' || f === 'rot') { if (live) { if (f === 'scala') g.group.scale.setScalar(val * 1.35); else g.group.rotation.y = val * Math.PI / 180; return; } pushUndo(); if (f === 'scala') g.group.scale.setScalar(val * 1.35); else g.group.rotation.y = val * Math.PI / 180; syncObjData(g); renderEditorPanel(); return; }
    if (live) return; pushUndo();
    if (['tipo', 'coloreBase', 'coloreAccento'].includes(f)) { o.modello3D = Object.assign({}, o.modello3D, { [f]: val }); rebuild(); return; }
    o[f] = val; if (f === 'posizioneEnigma') { refreshAutoHotspots(); buildMarkers(); return; } if (f === 'ruolo' || f === 'targetHotspotIndex' || f === 'contenutoRivelato') { if (f === 'ruolo' && val === 'contenitore_apribile') { o.modello3D = Object.assign({}, o.modello3D, { tipo: CONTAINER_TYPES.has((o.modello3D || {}).tipo) ? o.modello3D.tipo : 'scrigno' }); progress = freshProgress(); rebuild(); return; } progress = freshProgress(); refreshAutoHotspots(); buildMarkers(); renderEditorPanel(); renderEditorBottom(); }
    else if (f === 'nome') { renderEditorBottom(); }
  }
}
$('edPanel').addEventListener('click', onEdClick); $('hudTop').addEventListener('click', onEdClick); $('hudBottom').addEventListener('click', onEdClick);
$('edPanel').addEventListener('input', onEdInput); $('edPanel').addEventListener('change', onEdInput);
function edKey(e) {
  const k = e.key.toLowerCase(); const mod = e.ctrlKey || e.metaKey;
  if (mod && k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
  if (mod && k === 'y') { e.preventDefault(); redo(); return; }
  if (mod && k === 'd') { e.preventDefault(); duplicateSel(); return; }
  if (k === 'delete' || k === 'backspace') { e.preventDefault(); deleteSel(); return; }
  if (k === 'escape') { if (placingHs >= 0) { placingHs = -1; canvas.style.cursor = ''; renderEditorPanel(); } else edSelect(null); return; }
  if (k === 'g') { edTool = 'move'; attachGizmo(); renderEditorBottom(); } else if (k === 'r') { edTool = 'rotate'; attachGizmo(); renderEditorBottom(); } else if (k === 's') { edTool = 'scale'; attachGizmo(); renderEditorBottom(); } else if (k === 't') topView();
}

// ======================================================================
// ESCAPE ROOM 3D — BUILDER (setup, generazione con Claude, struttura,
// salvataggio, export)
// ======================================================================
const IS_EXPORT = DATA.esportato === true;
let bStep = 1, bOpen = false, genCtl = null, genLog = [], genBusy = false, matFile = null;
// documentazione sui luoghi: testi (file o incollati) e foto; le foto restano solo in memoria
let luoghiDocs = [], luoghiFoto = [];
const MOODS = ['mistero', 'avventura', 'storico', 'scifi', 'natura', 'tensione', 'rilassante'];
const MOOD_LBL = { mistero: 'Mistero e indagine', avventura: 'Avventura', storico: 'Storico', scifi: 'Fantascienza', natura: 'Natura e magia', tensione: 'Suspense', rilassante: 'Studio e concentrazione' };
const PALETTES = [['#b45309', '#d97706', '#78350f'], ['#0d9488', '#10b981', '#f97316'], ['#4f46e5', '#0ea5e9', '#f59e0b'], ['#7c3aed', '#ec4899', '#38bdf8'], ['#be123c', '#e11d48', '#fbbf24'], ['#15803d', '#22c55e', '#a855f7'], ['#1d4ed8', '#3b82f6', '#eab308'], ['#334155', '#0284c7', '#f43f5e']];
const SURFACE_FURN = ['tavolo', 'scrivania', 'tavolino', 'cassettiera', 'banco_laboratorio', 'piedistallo', 'baule', 'cassa', 'barile', 'console_scifi', 'scaffale', 'libreria', 'divano', 'letto'];
const DEC_TYPES = ['finestra', 'porta', 'quadro', 'arazzo', 'mappa_parete', 'orologio_parete'];
const MARK_D = '/*__' + 'DATA__*/', MARK_S = '/*__' + 'SELF__*/';

function defaultConfig() {
  return Object.assign({ tema: '', storia: '', argomenti: '', lingua: DATA.lingua || 'Italiano', livello: DATA.livello || 'B1', numStanze: 3, numQuesiti: 3, numOggetti: 4, atmosfera: 'mistero', autore: DATA.autore || '', brand: DATA.brand || '', linkCanale: DATA.linkCanale || '', pinDocente: DATA.pinDocente || '1234' }, DATA.config || {});
}
let cfg = defaultConfig();
function refreshLocale() {
  Object.assign(T, getLocaleStrings(DATA.lingua), L3D[DATA.lingua] || L3D.Inglese); T.dragTip = T.dragTip3D;
  Object.assign(FN, FURN_NAMES[DATA.lingua] || FURN_NAMES.Inglese);
  const l = LINGUE_GOOGLE.find(x => x.code === DATA.lingua); LANG_LABEL = l ? ((l.label.match(/\(([^)]+)\)/) || [])[1] || l.label) : DATA.lingua;
  document.documentElement.lang = (DATA.langTag || 'it').slice(0, 2); document.title = DATA.titolo || 'Escape Room 3D';
}

// ---------------------------------------------------------- CAPACITÀ
let capSample = null, capDl = null, capArt = null;
if (window.claude && typeof window.claude.use === 'function' && !IS_EXPORT) {
  claude.use('sample').then(async s => { capSample = s; try { const l = s && s.limits ? await s.limits() : null; capImages = !!(l && l.images); } catch (e) { } if (bOpen) renderBuilder(); }).catch(() => { });
  claude.use('downloads').then(d => { capDl = d; if (bOpen) renderBuilder(); }).catch(() => { });
  claude.use('artifact').then(a => { capArt = a; if (bOpen) renderBuilder(); }).catch(() => { });
} else if (window.claude && typeof window.claude.use === 'function') {
  claude.use('downloads').then(d => { capDl = d; }).catch(() => { });
}
// ---- versione autonoma (fuori da Claude): generazione con l'API Gemini e download diretti
const GEMINI_MODE = !(window.claude && typeof window.claude.use === 'function');
let capImages = GEMINI_MODE;

const AI_NAME = GEMINI_MODE ? 'Gemini' : 'Claude';
const GKEY = 'er3d_gemini_key', GMODEL = 'er3d_gemini_model';
// in Gemini Canvas la chiave la inserisce Canvas: il caricatore imposta window.__ER3D_CANVAS__
const IN_CANVAS = !!window.__ER3D_CANVAS__;
const gem = { get key() { if (IN_CANVAS) return ''; try { return localStorage.getItem(GKEY) || ''; } catch (e) { return ''; } }, get model() { if (IN_CANVAS && window.__ER3D_CANVAS__.model) return window.__ER3D_CANVAS__.model; try { return localStorage.getItem(GMODEL) || 'gemini-2.5-flash'; } catch (e) { return 'gemini-2.5-flash'; } } };
const blobB64 = bl => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(bl); });
function stripJson(t) { t = String(t || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, ''); const a = t.search(/[\[{]/); if (a > 0) t = t.slice(a); const z = Math.max(t.lastIndexOf('}'), t.lastIndexOf(']')); if (z > 0) t = t.slice(0, z + 1); return JSON.parse(t); }
if (GEMINI_MODE) {
  capDl = { save: async ({ filename, data }) => { const blob = data instanceof Blob ? data : new Blob([data], { type: /\.html?$/i.test(filename) ? 'text/html' : 'application/json' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); } };
  if (!IS_EXPORT) capSample = {
    json: async (prompt, opts = {}) => {
      const key = gem.key; if (!key && !IN_CANVAS) { const e = new Error('Inserisci la tua chiave API Gemini nel passaggio 1.'); e.code = 'nokey'; throw e; }
      const parts = [{ text: prompt }]; for (const im of (opts.images || [])) parts.push({ inlineData: { mimeType: im.type || 'image/jpeg', data: await blobB64(im) } });
      const body = { contents: [{ role: 'user', parts }], generationConfig: opts.search ? { temperature: 0.7, maxOutputTokens: 8192 } : { responseMimeType: 'application/json', temperature: 1, maxOutputTokens: 32768 } }; if (opts.search) body.tools = [{ google_search: {} }];
      let last;
      for (let i = 0; i < 3; i++) {
        try {
          const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gem.model)}:generateContent?key=${encodeURIComponent(key)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: opts.signal,
            body: JSON.stringify(body) });
          if (r.status === 429 || r.status >= 500) { last = new Error('Gemini è occupato (' + r.status + ')'); last.code = 'rate_limited'; await new Promise(s => setTimeout(s, 1500 * (i + 1) * (i + 1))); continue; }
          const j = await r.json(); if (!r.ok) { const e = new Error((j.error && j.error.message) || ('Errore ' + r.status)); e.code = r.status === 400 || r.status === 403 ? 'badkey' : 'error'; throw e; }
          const txt = (((j.candidates || [])[0] || {}).content || {}).parts; const t = (txt || []).map(p => p.text || '').join('');
          if (!t) { const e = new Error('Gemini non ha restituito testo (contenuto bloccato o troppo lungo).'); e.code = 'refused'; throw e; }
          const out = stripJson(t); const gm = (((j.candidates || [])[0] || {}).groundingMetadata || {}).groundingChunks; if (gm && out && typeof out === 'object') out._fonti = gm.map(c => c.web && (c.web.title || c.web.uri)).filter(Boolean).slice(0, 5); return out;
        } catch (e) { if (e.name === 'AbortError' || e.code === 'badkey' || e.code === 'nokey') throw e; last = e; }
      }
      throw last || new Error('Generazione non riuscita');
    }
  };
}
const ERR = { nokey: 'Inserisci la tua chiave API Gemini nel passaggio 1.', badkey: 'Gemini ha rifiutato la richiesta: controlla la chiave API e il nome del modello.', not_granted: 'Non hai autorizzato l’app a usare l’IA.', rate_limited: 'Troppe richieste o limite di utilizzo raggiunto: riprova tra qualche minuto.', refused: 'L’IA non ha potuto generare questo contenuto: modifica il tema o il materiale.', invalid_json: 'La risposta di l’IA non era nel formato atteso: riprova.', upstream_error: 'Errore temporaneo del servizio: riprova.', cancelled: 'Generazione interrotta.', sampling_disabled: 'L’IA non è disponibile per questo account.', prompt_too_large: 'Il materiale è troppo lungo: riduci il testo.', session_expired: 'Sessione scaduta: accedi di nuovo a l’IA.' };
const errMsg = e => (e && ERR[e.code]) || (e && e.message) || 'Errore imprevisto.';

// ------------------------------------------------------- PAGINA / FILE
function buildPage(data) {
  if (!__SELF__ && window.__ER3D_CANVAS__) { // versione Canvas: pagina leggera che carica l'app dalla stessa fonte del caricatore
    const C = window.__ER3D_CANVAS__, dj = JSON.stringify(data).replace(/</g, '\\u003c'), base = String(C.base || '');
    return `<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${String(data.titolo || 'Escape Room 3D').replace(/[<&]/g, '')}</title>
<script type="importmap">{"imports":{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js","three/addons/":"https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/"}}<\/script></head><body>
<script>window.__ER3D_CANVAS__={base:${JSON.stringify(base)},model:${JSON.stringify(C.model || '')}};window.__ER3D_DATA__=${dj};<\/script>
<script src="${base}er3d-ui.js"><\/script><script type="module" src="${base}er3d-app.js"><\/script></body></html>`;
  }
  const self = JSON.stringify(__SELF__).replace(/</g, '\\u003c');
  const dj = JSON.stringify(data).replace(/</g, '\\u003c');
  return __SELF__.replace(MARK_S, () => self).replace(MARK_D, () => dj);
}
function cleanData(extra) { const d = resetRunState(JSON.parse(JSON.stringify(DATA))); d.config = cfg; return Object.assign(d, extra || {}); }
const slug = s => (String(s || 'escape-room-3d').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'escape-room-3d');
async function saveFile(filename, data) {
  if (!capDl) { toast('Il download non è disponibile in questa vista.'); return false; }
  try { await capDl.save({ filename, data }); toast('File pronto: ' + filename); return true; }
  catch (e) { if (e.code !== 'declined') toast('Download non riuscito: ' + (e.message || e.code)); return false; }
}
// progetti salvati su questo dispositivo: l'app si apre sempre vuota e li propone nel passaggio 1
const PKEY = 'er3d_progetti_v1';
function savedList() { try { return JSON.parse(localStorage.getItem(PKEY) || '[]'); } catch (e) { return []; } }
function writeSaved(l) { localStorage.setItem(PKEY, JSON.stringify(l)); }
async function saveProject() {
  if (!DATA.stanze || !DATA.stanze.length) { toast('Genera prima l’escape room.'); return; }
  try {
    const d = cleanData({ modalita: 'docente', esportato: false }); if (!DATA._pid) DATA._pid = 'p' + Date.now().toString(36); d._pid = DATA._pid;
    const l = savedList().filter(x => x.id !== DATA._pid); l.unshift({ id: DATA._pid, titolo: DATA.titolo || 'Senza titolo', data: new Date().toISOString(), progetto: d });
    while (l.length) { try { writeSaved(l.slice(0, 12)); break; } catch (e) { if (l.length <= 1) throw e; l.pop(); } }
    toast('Progetto salvato su questo dispositivo. Per sicurezza scaricane anche una copia (.json).'); renderBuilder();
  } catch (e) { toast('Spazio del browser esaurito o non disponibile: scarica il progetto come file .json.'); }
}
function loadSaved(id) { const it = savedList().find(x => x.id === id); if (!it) return; applyNewData(it.progetto); DATA._pid = id; bStep = 2; renderBuilder(); toast('Progetto «' + (it.titolo || '') + '» caricato'); }
function deleteSaved(id) { const it = savedList().find(x => x.id === id); if (!it || !confirm('Eliminare il progetto salvato «' + it.titolo + '»?')) return; try { writeSaved(savedList().filter(x => x.id !== id)); } catch (e) { } renderBuilder(); }
// traduce nella lingua dell'escape i nomi di oggetti ed elementi della scena (solo per il file esportato)
async function translateNames(d) {
  const lang = d.lingua || 'Inglese'; if (/^ital/i.test(lang)) return true;
  const needCat = !FURN_NAMES[lang];
  const scenes = [d.scenaIntro3D, d.scenaFinale3D].concat(d.stanze.map(s => s.scena3D)).filter(Boolean);
  scenes.forEach(sc => (sc.arredi || []).forEach(a => { if (!a.nome && needCat && FURN_NAMES.Inglese[a.tipo]) a.nome = FURN_NAMES.Inglese[a.tipo]; }));
  const names = new Set();
  d.stanze.forEach(s => (s.oggetti || []).forEach(o => { if (o.nome) names.add(o.nome); }));
  scenes.forEach(sc => (sc.arredi || []).forEach(a => { if (a.nome) names.add(a.nome); }));
  DATA._tradNomi = DATA._tradNomi || {}; const cache = DATA._tradNomi[lang] = DATA._tradNomi[lang] || {};
  const todo = [...names].filter(n => !cache[n]);
  if (todo.length) {
    if (!capSample) return false;
    toast('Traduco i nomi degli oggetti in ' + lang + '…');
    try {
      const r = await capSample.json(`Traduci in ${lang} questi nomi di oggetti ed elementi di una scena di un'escape room didattica. Se un nome è già in ${lang}, lascialo invariato. Usa nomi brevi e naturali, con l'iniziale maiuscola, senza articolo. Rispondi SOLO con JSON: {"t":[…]} con le traduzioni nello stesso ordine e lo stesso numero di elementi.\n${JSON.stringify(todo)}`, { cache: false });
      const t = r && Array.isArray(r.t) ? r.t : [];
      todo.forEach((n, i) => { const v = typeof t[i] === 'string' && t[i].trim() ? t[i].trim().slice(0, 60) : ''; if (v) cache[n] = v; });
    } catch (e) { return false; }
  }
  const tr = n => cache[n] || n;
  d.stanze.forEach(s => (s.oggetti || []).forEach(o => { if (o.nome) o.nome = tr(o.nome); }));
  scenes.forEach(sc => (sc.arredi || []).forEach(a => { if (a.nome) a.nome = tr(a.nome); }));
  return todo.every(n => cache[n]);
}
let expBusy = false;
async function exportStudentHtml() {
  if (expBusy) return; expBusy = true;
  try {
    const d = cleanData({ modalita: 'studente', esportato: true, editorAbilitato: false }); delete d.config;
    const ok = await translateNames(d); delete d._tradNomi;
    if (!ok) toast('Non sono riuscito a tradurre tutti i nomi: esporto con quelli attuali.');
    await saveFile(slug(DATA.titolo) + '.html', buildPage(d));
  } finally { expBusy = false; }
}
function exportProjectJson() { saveFile(slug(DATA.titolo) + '-progetto.json', JSON.stringify(cleanData(), null, 1)); }
function importProjectJson(file) {
  const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(String(r.result)); if (!d || !Array.isArray(d.stanze)) throw new Error('formato'); applyNewData(d); toast('Progetto caricato'); } catch (e) { toast('File non valido: serve un progetto .json esportato da questa app.'); } }; r.readAsText(file);
}
function applyNewData(d) {
  Object.keys(DATA).forEach(k => delete DATA[k]); Object.assign(DATA, d); DATA.modalita = 'docente'; DATA.esportato = false;
  DATA.stanze.forEach(s => { s.quesiti = s.quesiti || []; s.oggetti = s.oggetti || []; });
  cfg = defaultConfig(); refreshLocale(); progress = freshProgress(); escapeCompleted = false; teacherUnlocked = false;
  sceneMode = 'intro'; roomIdx = 0; modalState = null; loadScene(); renderBuilder();
}

// --------------------------------------------------- MATERIALE (PDF ecc.)
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('script')); document.head.appendChild(s); }); }
async function readMaterial(file) {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf')) {
    if (!window.pdfjsLib) { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js'); window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; }
    const pdf = await window.pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; let txt = '';
    for (let i = 1; i <= Math.min(pdf.numPages, 60); i++) { const pg = await pdf.getPage(i); const c = await pg.getTextContent(); txt += c.items.map(x => x.str).join(' ') + '\n'; if (txt.length > 60000) break; }
    return txt;
  }
  if (name.endsWith('.docx')) {
    if (!window.mammoth) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js');
    const r = await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() }); return r.value;
  }
  return await file.text();
}

function shrinkPhoto(file) {
  return new Promise((res, rej) => { const img = new Image(); const u = URL.createObjectURL(file); img.onload = () => { const k = Math.min(1, 1024 / Math.max(img.width, img.height)); const cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); cv.toBlob(bl => bl ? res({ name: file.name, blob: bl, url: cv.toDataURL('image/jpeg', 0.6) }) : rej(new Error('img')), 'image/jpeg', 0.82); }; img.onerror = () => rej(new Error('img')); img.src = u; });
}
function docsLuoghiText(max = 12000) { const parts = [cfg.docLuoghi || ''].concat(luoghiDocs.map(d => `[${d.name}]\n${d.text}`)).filter(Boolean); return parts.join('\n\n').slice(0, max); }
// scheda del luogo: prima di costruire la scena, l'IA si documenta (materiali del docente, foto, conoscenze; con Gemini anche il web)
function promptScheda(luogo) {
  const doc = docsLuoghiText(); const Q = '"""';
  return `Sei un esperto di storia dell'architettura, geografia e ricostruzioni 3D. Devi preparare la SCHEDA DI DOCUMENTAZIONE di un luogo che verrà ricostruito in 3D in un'escape room didattica.
LUOGO: "${luogo}"
Storia dell'escape: "${(cfg.storia || cfg.tema || DATA.titolo || '').slice(0, 1500)}"
${doc ? `DOCUMENTAZIONE FORNITA DAL DOCENTE (fonte principale, ha la precedenza sulle tue conoscenze):\n${Q}\n${doc}\n${Q}\n` : ''}${luoghiFoto.length ? 'Ti allego anche FOTO di riferimento: usa solo quelle che ritraggono questo luogo e descrivi con precisione forme, proporzioni, colori e materiali che vi vedi.\n' : ''}${GEMINI_MODE ? 'Cerca sul web informazioni affidabili su questo luogo (dimensioni, aspetto, materiali, storia) prima di scrivere.\n' : ''}
Scrivi in italiano una scheda concreta e misurabile, utile a chi deve modellarlo con forme geometriche semplici:
- se è un luogo reale: dimensioni reali (altezze e larghezze in metri), forma generale, struttura della facciata o del paesaggio, materiali e colori esatti (con codici #rrggbb), elementi caratteristici da non dimenticare in ordine di importanza, cosa c'è intorno, aspetto nell'epoca indicata dalla storia;
- se è un luogo immaginario: proponi tu un aspetto coerente con l'epoca e la storia, con le stesse voci;
- indica se i giocatori si trovano all'aperto, al chiuso o in alto (tetti, terrazze, torri) e da dove guardano.
Non inventare dati che non conosci: scrivi "circa" quando stimi.
Rispondi SOLO con JSON: {"scheda":"testo di 120-220 parole","fonti":["fonte o 'conoscenze generali'"]}`;
}
async function faiScheda(luogo, signal) {
  if (!luogo || !capSample) return '';
  const opts = { signal, cache: false }; if (luoghiFoto.length && capImages) opts.images = luoghiFoto.slice(0, 4).map(f => f.blob); if (GEMINI_MODE) opts.search = true;
  try { let r; try { r = await capSample.json(promptScheda(luogo), opts); } catch (e1) { if (!opts.search || (e1 && (e1.code === 'cancelled' || e1.name === 'AbortError'))) throw e1; delete opts.search; r = await capSample.json(promptScheda(luogo), opts); } const t = r && typeof r.scheda === 'string' ? r.scheda.trim().slice(0, 2500) : ''; const f = [].concat(r && Array.isArray(r._fonti) ? r._fonti : [], r && Array.isArray(r.fonti) ? r.fonti : []).filter(x => typeof x === 'string').slice(0, 5).join(' • '); return t ? t + (f ? `\n(Fonti: ${f})` : '') : ''; }
  catch (e) { if (e && (e.code === 'cancelled' || e.name === 'AbortError')) throw e; return ''; }
}
async function rifaiScheda(i) {
  const s = DATA.stanze[i]; if (!s || genBusy) return; genBusy = true; renderBuilder(); toast('Mi documento su «' + (s.ambientazione || s.nome) + '»…');
  try { s.schedaLuogo = await faiScheda(s.ambientazione || s.nome); toast(s.schedaLuogo ? 'Scheda aggiornata: ora puoi ricreare l’ambientazione.' : 'Non sono riuscito a scrivere la scheda.'); } finally { genBusy = false; renderBuilder(); }
}

// ------------------------------------------------------------ PROMPT
// variazione creativa: ogni generazione riceve una "regia" diversa
const pick = a => a[Math.floor(Math.random() * a.length)];
function regia() {
  return `REGIA DI QUESTA VERSIONE (codice ${Math.random().toString(36).slice(2, 8)}): rispettala solo se non contraddice la descrizione del luogo.
- Momento e clima: ${pick(['prima mattina', 'mezzogiorno pieno', 'pomeriggio dorato', 'tramonto', 'notte di luna piena', 'giornata nuvolosa', 'dopo la pioggia', 'foschia leggera', 'aria tersa e limpida'])}
- Composizione: ${pick(['un grande elemento centrale attorno a cui ruota tutto', 'percorso a serpentina da sud a nord', 'due zone distinte separate da un ostacolo', 'spazio raccolto con un punto focale sul fondo', 'disposizione a semicerchio', 'zona alta e zona bassa, con dislivelli e piattaforme', 'luogo disordinato e vissuto, pieno di dettagli', 'luogo monumentale e simmetrico'])}
- Racconto visivo: ${pick(['qualcuno se n’è appena andato in fretta', 'il luogo è abbandonato da tempo', 'è in corso un lavoro interrotto', 'c’è stata una festa o una cerimonia', 'qualcosa si è rotto o è crollato', 'il luogo è curato e in piena attività', 'una tempesta ha lasciato tracce'])}
- Palette: ${pick(['calda (ocra, terracotta, oro)', 'fredda (blu, acciaio, verde acqua)', 'naturale e terrosa', 'contrastata con un colore d’accento vivace', 'pastello e luminosa', 'cupa con luci calde puntiformi'])}
Inventa elementi e disposizione nuovi: non riutilizzare schemi standard.`;
}
function promptContenuti() {
  const c = cfg; const N = c.numStanze, Q = c.numQuesiti, O = c.numOggetti;
  return `Sei un progettista esperto di escape room didattiche in 3D per la scuola secondaria italiana.
Progetta i CONTENUTI di un'escape room attenendoti RIGOROSAMENTE a questi parametri.
- Tema: "${c.tema || 'a scelta, coerente con gli argomenti'}"
${docsLuoghiText(3000) ? `- Documentazione sui luoghi fornita dal docente (usala per scegliere e descrivere i luoghi):\n${docsLuoghiText(3000)}\n` : ''}${c.storia ? `- Storia e luoghi voluti dal docente:\n"""\n${c.storia.slice(0, 4000)}\n"""\n` : ''}${c.argomenti ? `- Argomenti del programma indicati dal docente:\n"""\n${c.argomenti.slice(0, 6000)}\n"""\n` : ''}${matFile && matFile.text ? `- Materiale del docente («${matFile.name}»):\n"""\n${matFile.text.slice(0, 45000)}\n"""\n` : ''}- Lingua di TUTTI i testi per gli studenti: ${c.lingua} (livello QCER ${c.livello})
- Stanze di gioco: esattamente ${N}. Enigmi per stanza: esattamente ${Q}. Oggetti interattivi per stanza: esattamente ${O}.

REGOLE
1. Aderenza alle fonti: ogni enigma, risposta, suggerimento, indizio e regola didattica si basa SOLO sugli argomenti e sul materiale indicati. Vietato introdurre contenuti estranei.
2. Tutti i testi per gli studenti (titolo, introduzione, testoFinale, nomi delle stanze, personaggi, enigmi, opzioni, risposte, suggerimenti, feedback, regole, nomi degli oggetti, testi nascosti, codici, biglietti) sono in ${c.lingua}, adeguati al livello ${c.livello}.
3. Tipi di enigma: "aperta" (risposta breve e univoca di 1–3 parole, senza ambiguità) oppure "scelta_multipla" (3 o 4 opzioni plausibili, senza prefissi A) B) C); "rispostaCorretta" identica a una delle opzioni). Alterna i tipi.
4. Ogni stanza ha "letteraFinale" (una sola lettera maiuscola): lette in ordine, le lettere formano una parola sensata di ${N} lettere in ${c.lingua}, legata al tema.
5. Ruoli degli oggetti ("ruolo"):
   - "copre_hotspot": spostandolo si scopre l'enigma indicato da targetHotspotIndex; "posizioneEnigma" = "sotto" (l'enigma è sotto l'oggetto) o "dietro" (è dietro l'oggetto);
   - "contenitore_apribile": scrigno o scatola che si apre; "contenutoRivelato" = "hotspot" (un enigma) o "suggerimento" (un indizio);
   - "copre_suggerimento": spostandolo si scopre un indizio scritto in "contenutoNascosto";
   - "oggetto_hotspot": l'oggetto stesso è l'enigma indicato da targetHotspotIndex (si clicca);
   - "decorativo": distrattore plausibile, non nasconde nulla.
   Non serve che ogni enigma sia legato a un oggetto: gli enigmi liberi verranno nascosti sotto o dietro i mobili.
   In ogni stanza: l'enigma 0 è nascosto (un "copre_hotspot" con targetHotspotIndex 0, oppure un "contenitore_apribile" con contenutoRivelato "hotspot" e targetHotspotIndex 0); almeno un indizio ("copre_suggerimento" o contenitore con "suggerimento") che aiuta davvero a risolvere un enigma della stanza; nessuna serratura né codice chiave; ${O >= 3 ? 'un "oggetto_hotspot";' : ''} gli altri "decorativo". Due oggetti non puntano mai allo stesso enigma; targetHotspotIndex va da 0 a ${Q - 1}.
6. "nome" degli oggetti: oggetti concreti, piccoli, da appoggiare su un mobile, coerenti col tema (libro, vaso, scrigno, bottiglia, clessidra, lanterna, bussola, microscopio, provetta…).
7. "indizioSottostante": facoltativo, un breve biglietto nascosto sotto un solo oggetto per stanza ("" negli altri).
8. "atmosfera" della stanza: uno tra ${MOODS.join(', ')}.
9. "regolaDidattica": la regola o il concetto chiave della stanza, in 1–2 frasi brevi: comparirà scritta nella scena.
10. AMBIENTAZIONI: la storia si svolge nei luoghi voluti dal docente; se non li indica, ricavali dall'argomento disciplinare, scegliendo i luoghi dove quel contenuto vive davvero (es. motore asincrono trifase → un'officina elettromeccanica, la sala macchine di una fabbrica, una cabina elettrica; antico Egitto → la riva del Nilo, un tempio, la tomba nella piramide; ciclo dell'acqua → una sorgente di montagna, un fiume, il mare; Shakespeare → il Globe Theatre, una strada della Londra elisabettiana). Mai una stanza generica arredata. Evita i luoghi più scontati: a ogni generazione scegli luoghi diversi e sorprendenti, pur coerenti con l'argomento (codice variante: ${Math.random().toString(36).slice(2, 7)}). Ogni stanza è un luogo DIVERSO della storia, non una stanza generica: per esempio in una foresta una radura, un villaggio sugli alberi, una grotta, la riva di un lago; nell'antica Roma il foro, le terme, l'arena, una domus. Usa luoghi all'aperto quando la storia lo suggerisce. Per ogni stanza scrivi "ambientazione": 2–3 frasi IN ITALIANO che descrivono il luogo da ricostruire in 3D (che luogo è, epoca, all'aperto o al chiuso, momento del giorno, clima, elementi caratteristici). Scrivi anche "ambientazioneIntro" (dove inizia la missione) e "ambientazioneFinale" (il luogo dell'uscita), sempre in italiano.

Rispondi SOLO con JSON valido, in questo formato:
{"titolo":"…","introduzione":"…(3-4 frasi)","testoFinale":"…(2 frasi)","ambientazioneIntro":"…","ambientazioneFinale":"…","stanze":[{"nome":"…","personaggio":"…","letteraFinale":"A","regolaDidattica":"…","ambientazione":"…","atmosfera":"mistero","quesiti":[{"titolo":"…","tipo":"aperta","domanda":"…","opzioni":[],"rispostaCorretta":"…","suggerimento":"…","feedbackErrore":"…"}],"oggetti":[{"nome":"…","ruolo":"copre_hotspot","posizioneEnigma":"sotto","targetHotspotIndex":0,"contenutoRivelato":"","contenutoNascosto":"","passwordChiave":"","indizioSottostante":""}]}]}`;
}
const SURF_ALL = SURFACE_FURN.concat(['ceppo', 'roccia', 'altare', 'sarcofago', 'pozzo', 'carro', 'panchina', 'trono', 'tronco_caduto', 'arco_rovina', 'vela_relitto']);
const hasSurface = a => !!a && (SURF_ALL.includes(a.tipo) || (a.tipo === 'custom' && (a.parti || []).some(p => p && p.appoggio)));
const CAT_INT = ['tavolo', 'scrivania', 'tavolino', 'sedia', 'sgabello', 'divano', 'letto', 'libreria', 'scaffale', 'armadio', 'cassettiera', 'baule', 'cassa', 'barile', 'banco_laboratorio', 'lavagna', 'piedistallo', 'colonna', 'camino', 'tappeto', 'pianta_vaso', 'lampada_terra', 'candelabro', 'globo_su_supporto', 'telescopio', 'statua', 'console_scifi', 'pannello_controllo', 'portale', 'scala_a_pioli'];
const CAT_NAT = ['albero', 'pino', 'palma', 'albero_morto', 'cespuglio', 'fiori', 'roccia', 'masso', 'fungo_gigante', 'tronco_caduto', 'ceppo', 'laghetto', 'falo', 'cristalli', 'stalagmite'];
const CAT_STO = ['tenda', 'capanna', 'staccionata', 'pozzo', 'carro', 'arco_rovina', 'obelisco', 'piramide', 'sarcofago', 'altare', 'trono', 'torcia', 'cartello', 'lampione', 'panchina', 'razzo', 'antenna', 'vela_relitto'];
const CONF_T = ['citta', 'guglie', 'alberi', 'pini', 'palme', 'giungla', 'bosco_morto', 'rocce', 'montagne', 'dune', 'ghiaccio', 'mare', 'lago', 'canneto', 'campi', 'villaggio', 'mura', 'palizzata', 'siepe', 'recinzione', 'edifici', 'grattacieli', 'cristalli', 'nessuno'];
function sanitizeFigure(a) {
  const r = { nome: String(a.nome || '').slice(0, 50) };
  if (a.tipo === 'animale') { const sp = String(a.specie || (a.animale && a.animale.specie) || 'cane').toLowerCase().replace(/\s+/g, '_'); r.specie = ANIMALI_LIST.includes(sp) ? sp : 'cane'; ['colore2'].forEach(k => { if (isHex(a[k])) r[k] = a[k]; }); r.posa = ['in_piedi', 'seduto', 'sdraiato'].includes(a.posa) ? a.posa : 'in_piedi'; r.movimento = ['fermo', 'vaga', 'vola', 'nuota'].includes(a.movimento) ? a.movimento : 'fermo'; if (!isHex(a.colore)) delete r.colore; return r; }
  const p = a.persona || {}; const ab = p.abiti || {}, ca = p.capelli || {};
  r.persona = { genere: ['uomo', 'donna', 'bambino', 'bambina', 'anziano', 'anziana'].includes(p.genere) ? p.genere : 'uomo', pelle: col(p.pelle, '#d9a27e'),
    capelli: { colore: col(ca.colore, '#3b2a1e'), stile: ['corti', 'lunghi', 'raccolti', 'calvo', 'barba', 'corti_barba', 'lunghi_barba'].includes(ca.stile) ? ca.stile : 'corti' },
    abiti: { stile: ABITI.includes(ab.stile) ? ab.stile : 'moderno', colore: col(ab.colore, '#3f5f8f'), colore2: col(ab.colore2, '#2b2b33') },
    copricapo: COPRICAPI.includes(p.copricapo) ? p.copricapo : 'nessuno', coloreCopricapo: col(p.coloreCopricapo, '#5a3a22'), posa: POSE.includes(p.posa) ? p.posa : 'in_piedi', attrezzo: ATTREZZI.includes(p.attrezzo) ? p.attrezzo : 'nessuno' };
  return r;
}
const FIG_RULES = () => `PERSONE E ANIMALI (rendono vivo il luogo: inseriscili sempre, coerenti con luogo, epoca e storia; sono statici o si muovono da soli, non si spostano)
- persona: {"tipo":"persona","nome":"Nefer, la giovane scriba","x":2,"z":-1,"rotazioneY":-1.2,"persona":{"genere":"uomo|donna|bambino|bambina|anziano|anziana","pelle":"#rrggbb","capelli":{"colore":"#rrggbb","stile":"corti|lunghi|raccolti|calvo|barba|corti_barba|lunghi_barba"},"abiti":{"stile":"${ABITI.join('|')}","colore":"#rrggbb","colore2":"#rrggbb"},"copricapo":"${COPRICAPI.join('|')}","coloreCopricapo":"#rrggbb","posa":"${POSE.join('|')}","attrezzo":"${ATTREZZI.join('|')}"}}
- animale: {"tipo":"animale","specie":"…","nome":"…","x":…,"z":…,"rotazioneY":…,"colore":"#rrggbb","colore2":"#rrggbb","posa":"in_piedi|seduto|sdraiato","movimento":"fermo|vaga|vola|nuota"}; specie ammesse: ${ANIMALI_LIST.join(', ')} ("vola" solo per gli uccelli, "nuota" per pesci, delfini e tartarughe marine, "vaga" per chi cammina)
- Abiti, copricapi, attrezzi, colori della pelle e dei capelli devono rispecchiare l'epoca e il luogo; varia età, genere e pose. Mettili in punti liberi, lontano dagli oggetti da trovare; rivolgili verso il centro o verso ciò che stanno facendo.`;
const CITY_RULES = () => `CITTÀ, CASE E MONUMENTI (per piazze, strade, quartieri, città antiche e moderne)
- edificio: {"tipo":"edificio","nome":"Bottega del fornaio","x":…,"z":…,"rotazioneY":…,"edificio":{"stile":"${STILI_EDIFICI.join('|')}","piani":1-14,"larghezza":3-24,"profondita":3-18,"colore":"#rrggbb","coloreTetto":"#rrggbb","colorePersiane":"#rrggbb|nessuna","insegna":"testo breve (facoltativo)","portico":true|false}}. La facciata con finestre, porte e balconi è disegnata in base allo stile; la facciata principale guarda verso +z prima della rotazione: ruota ogni edificio perché guardi la piazza o la strada.
- monumento (duomo_milano = Duomo di Milano fedele: facciata a capanna, 135 guglie, Madonnina): {"tipo":"monumento","monumento":"${MONUMENTI.join('|')}","x":…,"z":…,"rotazioneY":…}. Dentro l'area metti solo monumenti piccoli (fontana, statua_equestre, colonna_traiana, arco_trionfo, faro, mulino_vento, torre_medievale, campanile); quelli grandi (colosseo, pantheon, torre_eiffel, big_ben, piramide_giza, sfinge, duomo_cupola, cattedrale_gotica, castello…) vanno nello SFONDO.
- "sfondo" (solo esterno): [{"monumento":"colosseo","direzione":"N|S|E|O|NE|NO|SE|SO","spostamento":-30..30}] = monumenti all'orizzonte, oltre le case (fino a 4). Sono costruiti a GRANDEZZA REALE e l'app calcola da sola la distanza giusta: il Duomo di Milano è alto 108 m, la Torre Eiffel 330 m, il Colosseo 48 m, quindi dominano le case.
- scene in alto (tetti, terrazze, torri, campanili): "quota": altezza in metri della terrazza su cui si trovano i giocatori (la città resta sotto). Per i tetti/le terrazze/le guglie del Duomo di Milano usa "sotto":"duomo_milano" (i giocatori stanno sulle terrazze di marmo, la cattedrale è sotto di loro, la guglia maggiore con la Madonnina d'oro si alza vicino), terreno marmo, confine "guglie".
- arredo urbano: bancarella, fontanella, semaforo, automobile, carrozza, gondola, cabina_telefonica, albero_viale, marciapiede, lampione, panchina, cartello.
- terreno per strade e piazze: sanpietrini, acciottolato, lastricato, asfalto. Confine "citta" con "stile" (uno degli stili degli edifici) = isolati di case tutt'intorno.
- Per una città reale o un'epoca precisa (Roma antica, Parigi, Londra vittoriana, Venezia, un borgo medievale, Il Cairo…) usa lo stile locale per case e confine, i monumenti di quel luogo e figure con abiti dell'epoca. Disponi gli edifici lungo i bordi per formare una piazza o una strada, lasciando libero il centro.`;
const NATURE_RULES = () => `AMBIENTI NATURALI (mare, lago, fiume, montagna, campagna)
- "acqua" (solo esterno): {"tipo":"mare|lago|fiume","lato":"N|S|E|O","larghezza":2-12} = acqua vera dentro la scena lungo quel lato (N = fondo della scena, lontano dall'ingresso che è a S), con spiaggia o riva; non ci si cammina dentro. Il mare arriva all'orizzonte, il lago ha la riva opposta, il fiume una sponda di fronte. Gli elementi a terra stanno fuori dall'acqua; in acqua solo barca, barca_vela, canoa, boa, molo (il pontile parte da riva e va verso l'acqua: ruotalo), scoglio.
- mare e spiaggia: terreno sabbia, confine mare o rocce, acqua mare; ombrellone, sdraio, scoglio, barca, barca_vela, boa, molo, rete_pesca, faro, case "casa_pescatori"; gabbiani, granchi (pesci), delfini in acqua.
- lago e fiume: terreno erba o prato_fiorito, confine pini, canneto o montagne; molo, barca, canoa, canneto, ponte_legno, cascata, pescatori; cigni, papere, aironi.
- montagna: terreno erba, roccia, ghiaia o neve; confine montagne o pini; baite (edificio "baita"), pino, masso, roccia, cascata, croce_vetta, ometto, tenda, falo; mucche, capre, cervi, aquile.
- campagna: terreno erba o terra; confine campi, alberi o colline; campo {"tipo":"campo","coltura":"grano|mais|lavanda|girasoli|ortaggi|riso","larghezza":2-16,"profondita":2-16} (ci si cammina sopra), fienile, trattore, balla_fieno, covone, filare_vite, spaventapasseri, abbeveratoio, arnia, carriola, pozzo, staccionata, cascina (edificio "cascina"); mucche, pecore, galline, cavalli, maiali, cani, contadini.
- Usa la luce e il cielo del momento della giornata (alba sul lago, mezzogiorno in campagna, tramonto sul mare, neve in montagna solo se richiesta).`;
const SCENE_RULES = () => `CATALOGHI (usa SOLO questi valori)
- tipo di ambiente: "esterno" (luoghi all'aperto: foreste, radure, piazze, città antiche, deserti, spiagge, villaggi, accampamenti, giardini, rovine, pianeti, fondali marini), "grotta" (grotte, miniere, tombe scavate, catacombe, cunicoli), "interno" (dentro un edificio: case, templi, laboratori, castelli, navi, biblioteche, astronavi)
- cielo (solo esterno): ${Object.keys(SKIES).join(', ')}; facoltativo "cielo3D": {"coloreAlto":"#rrggbb","coloreBasso":"#rrggbb"} per un cielo dai colori particolari
- materiali (terreno, pavimento, pareti, soffitto): ${MATERIALI.join(', ')}
- confine (solo esterno: ciò che circonda e chiude l'area): ${CONF_T.join(', ')}
- illuminazione: ${Object.keys(PRESETS).join(', ')}
- particelle: ${PARTICELLE.join(', ')}. Usa sempre "nessuna", a meno che il docente non abbia chiesto espressamente quell'effetto (neve, pioggia, lucciole…) nella storia o nella descrizione del luogo.
- arredi d'interno: ${CAT_INT.join(', ')}
- natura: ${CAT_NAT.join(', ')}
- storia e mondi: ${CAT_STO.join(', ')}
- mobili da parete (solo "interno", entro 0,6 m da una parete: verranno appoggiati e orientati in automatico): libreria, scaffale, armadio, camino, lavagna, pannello_controllo, portale, scala_a_pioli, cassettiera
- decorazioni alle pareti (solo "interno"): ${DEC_TYPES.join(', ')}; parete N, E, S, O; posizione da 0 a 1
- oggetti piccoli: ${OBJ_TYPES.filter(k => k !== 'custom').join(', ')}

ELEMENTI SU MISURA (il cuore della scena)
La scena va INVENTATA ogni volta per questo luogo: i cataloghi servono solo come riempitivo. Ogni elemento che caratterizza il luogo, il tema disciplinare e l'epoca lo costruisci tu con "tipo":"custom", un "nome" e "parti": da 4 a 12 forme geometriche ben proporzionate che, combinate, rendono l'oggetto riconoscibile.
Formato compatto di ogni parte (array): ["forma", dim, pos, rot, "#rrggbb", "materiale"] e, solo per un piano su cui appoggiare oggetti, un settimo valore true.
- forma: box|cilindro|cono|sfera|toro|piramide|capsula
- dim in metri: box [larghezza, altezza, profondità]; cilindro [raggio sopra, raggio sotto, altezza]; cono e piramide [raggio, altezza]; sfera [raggio]; toro [raggio, spessore]; capsula [raggio, lunghezza]
- pos [x, y, z]: centro della parte rispetto alla base dell'elemento (y = altezza dal suolo del centro); rot [gradi attorno a x, y, z]
- materiale: opaco|lucido|metallo|vetro|luce|legno|pietra|tessuto ("luce" = parte luminosa: lampade, schermi, fiamme, spie)
Esempio, un motore elettrico su basamento: {"tipo":"custom","nome":"Motore asincrono trifase","x":-2,"z":-3,"rotazioneY":0,"parti":[["box",[0.9,0.12,0.5],[0,0.06,0],[0,0,0],"#3a3f45","metallo"],["cilindro",[0.26,0.26,0.7],[0,0.42,0],[0,0,90],"#2f6db5","lucido"],["toro",[0.27,0.025],[0.2,0.42,0],[0,90,0],"#24569a","metallo"],["toro",[0.27,0.025],[-0.2,0.42,0],[0,90,0],"#24569a","metallo"],["cilindro",[0.04,0.04,0.25],[0.47,0.42,0],[0,0,90],"#c0c4c8","metallo"],["box",[0.2,0.14,0.18],[0,0.74,0],[0,0,0],"#1f4f8a","metallo"],["sfera",[0.02],[0.05,0.82,0.1],[0,0,0],"#ff3b30","luce"]]}
Per un interno puoi costruire anche elementi a parete (pannelli, quadri elettrici, bassorilievi, geroglifici, lavagne tecniche, poster, finestre): mettili entro 0,3 m dalla parete con la giusta rotazioneY.

COORDINATE
Metri; centro dell'area in (0,0); x da -larghezza/2 (ovest) a +larghezza/2 (est); z da -profondita/2 (nord, di fronte al giocatore) a +profondita/2 (sud, da dove entra). Lascia libera una fascia di 2 m a sud e un passaggio centrale; almeno 0,6 m tra un elemento e l'altro; elementi grandi verso i bordi, distribuiti su tutta l'area.`;
const SCENE_SIZE = `Dimensioni: esterno larghezza e profondita 14–24; grotta 9–16 con altezza 4–7; interno 7–12 con altezza 3,2–6.
Per "esterno" indica: "cielo", "terreno" {materiale, colore, rilievo da 0 a 1 = colline intorno}, "confine" {tipo, colore}. Per "grotta": "pavimento" {materiale, colore} e "pareti" {colore della roccia}. Per "interno": "pavimento", "pareti", "soffitto" {materiale, colore} e da 2 a 5 "decorazioni". Per tutti: "illuminazione", "nebbia" da 0 a 0,6, "particelle".`;
function promptLayoutCompact(s, i) {
  return promptLayout(s, i).replace(/- "arredi": da 10 a 16 elementi, di cui da 5 a 8 "custom"[^;]*;/, '- "arredi": da 8 a 12 elementi, di cui 3 o 4 "custom" (al massimo 8 forme ciascuno) e 1 o 2 figure;') + '\nIMPORTANTE: risposta COMPATTA, senza "sfondo" e con poche forme per elemento: il JSON deve essere breve e completo.';
}
// tre tentativi: completo, compatto, scena di riserva ricavata dalla descrizione del luogo
async function layoutRobusto(s, i, signal) {
  for (const fn of [promptLayout, promptLayoutCompact]) {
    try { const lay = await capSample.json(fn(s, i), { signal, cache: false }); if (lay && lay.scena3D && Array.isArray(lay.scena3D.arredi) && lay.scena3D.arredi.length >= 4) return { lay, ok: true }; }
    catch (e) { if (e && (e.code === 'cancelled' || e.name === 'AbortError')) throw e; }
  }
  return { lay: { scena3D: fallbackScene(s.ambientazione || s.nome || '') }, ok: false };
}
function fallbackScene(txt) {
  const t = String(txt).toLowerCase(); const sp = { tipo: 'interno', larghezza: 14, profondita: 12, illuminazione: 'giorno', nebbia: 0.08, particelle: 'nessuna', arredi: [], decorazioni: [] };
  const FC = { pino: '#2f5a3a', albero: '#3f7a3a', cespuglio: '#3f7a3a', masso: '#7a756c', roccia: '#7a756c', scoglio: '#6f6a64', statua: '#e4ddd0', colonna: '#e4ddd0', tenda: '#c2410c', falo: '#ff8a3a', staccionata: '#8a6a42', pozzo: '#9a8e7e', cartello: '#8a6a42', panchina: '#6b4329', lampione: '#2a2a2a', ombrellone: '#e11d48', barca: '#2f5a8a' };
  const A = (tipo, x, z, extra) => sp.arredi.push(Object.assign({ tipo, x, z, rotazioneY: 0 }, FC[tipo] ? { colore: FC[tipo] } : {}, extra || {}));
  const P = (x, z, abiti, posa) => A('persona', x, z, { persona: { genere: Math.random() < 0.5 ? 'uomo' : 'donna', abiti: { stile: abiti, colore: pick(['#7a2e2e', '#2e4a7a', '#2f6a45', '#8a6a2a']), colore2: '#3a3a3a' }, posa } });
  if (/mare|spiaggia|porto|costa/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'giorno', terreno: { materiale: 'sabbia', colore: '#e2cd98', rilievo: 0.3 }, confine: { tipo: 'rocce' }, acqua: { tipo: 'mare', lato: 'N', larghezza: 5 } }); A('barca', -3, -5.5); A('boa', 3, -5.8); A('ombrellone', -4, 1); A('sdraio', -3, 2); A('ombrellone', 4, 0); A('scoglio', 6, -2); A('rete_pesca', 2, 2.5); A('edificio', -6, 4, { rotazioneY: 1.57, edificio: { stile: 'casa_pescatori', piani: 2, larghezza: 6, profondita: 5 } }); A('cassa', 1, 0); A('barile', 2, 1); A('cartello', 0, 4); A('animale', 1, -2, { specie: 'gabbiano' }); P(-1, 1, 'moderno', 'indica'); }
  else if (/lago|fiume|riva|sponda/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'alba', terreno: { materiale: 'prato_fiorito', colore: '#5a8a3a', rilievo: 0.5 }, confine: { tipo: 'pini' }, acqua: { tipo: /fiume|riva|sponda/.test(t) && !/lago/.test(t) ? 'fiume' : 'lago', lato: 'N', larghezza: 4 } }); A('molo', 0, -3, { rotazioneY: 0 }); A('barca', 3, -5); A('canoa', -3, -5); A('pino', -6, 2); A('pino', 6, 1); A('masso', 5, -1); A('ceppo', -3, 1); A('tronco_caduto', 2, 2); A('cartello', 0, 4); A('animale', -4, -5, { specie: 'cigno' }); P(-2, 0, 'moderno', 'pensa'); }
  else if (/montagn|vetta|alp|rifugio|baita|ghiacc/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'giorno', terreno: { materiale: /nev|ghiacc|inverno/.test(t) ? 'neve' : 'erba', colore: /nev|ghiacc/.test(t) ? '#f2f6fa' : '#5a7a3a', rilievo: 1 }, confine: { tipo: 'montagne' } }); A('edificio', -5, -3, { rotazioneY: 0.5, edificio: { stile: 'baita', piani: 2, larghezza: 6, profondita: 5 } }); A('pino', 5, -4); A('pino', 6, 1); A('pino', -6, 3); A('masso', 3, 1); A('roccia', -2, 2); A('croce_vetta', 4, -5); A('cascata', 0, -5.5); A('tenda', 3, 3); A('falo', 1, 3); A('cartello', 0, 4); A('animale', -2, -1, { specie: 'capra' }); P(-1, 2, 'moderno', 'indica'); }
  else if (/campagna|fattoria|campi|cascina|vigna|contadin/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'giorno', terreno: { materiale: 'erba', colore: '#6a8a3a', rilievo: 0.4 }, confine: { tipo: 'campi' } }); A('fienile', -5, -3); A('campo', 3, -3, { coltura: 'grano', larghezza: 6, profondita: 4 }); A('filare_vite', 3, 2); A('trattore', -1, -2); A('balla_fieno', -3, 2); A('balla_fieno', -2, 3); A('spaventapasseri', 5, -1); A('pozzo', 0, 2); A('staccionata', 5, 4); A('cartello', 0, 4); A('animale', -4, 1, { specie: 'mucca' }); A('animale', 2, 0, { specie: 'gallina' }); P(1, 1, 'tuta_lavoro', 'lavora'); }
  else if (/duomo/.test(t) && /milano/.test(t) && /guglie|tett|terrazz|sopra|cima/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'giorno', terreno: { materiale: 'marmo', colore: '#e9e2d8', rilievo: 0 }, confine: { tipo: 'guglie' }, sotto: 'duomo_milano', larghezza: 16, profondita: 10 }); A('statua', -6, -3); A('statua', 6, -3); A('panchina', 0, 3); A('cartello', 0, 4); P(-2, 1, 'moderno', 'indica'); P(2, 0, 'moderno', 'legge'); A('animale', 3, -2, { specie: 'piccione' }); }
  else if (/duomo/.test(t) && /milano/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'giorno', terreno: { materiale: 'lastricato', colore: '#b8b0a2', rilievo: 0 }, confine: { tipo: 'citta', stile: 'palazzo_rinascimentale' }, sfondo: [{ monumento: 'duomo_milano', direzione: 'N', distanza: 0, scala: 1, spostamento: 0 }], larghezza: 22, profondita: 16 }); A('lampione', -4, 0); A('lampione', 4, 0); A('monumento', -7, 3, { monumento: 'fontana' }); A('bancarella', -6, 4); A('panchina', 5, 4); A('cartello', 0, 5); P(-2, 3, 'moderno', 'indica'); A('animale', 2, 4, { specie: 'piccione' }); }
  else if (OPEN_RE.test(t) || /guglie|tett|terrazz/.test(t)) { Object.assign(sp, { tipo: 'esterno', cielo: 'giorno', terreno: { materiale: /guglie|duomo|tett|terrazz/.test(t) ? 'marmo' : 'lastricato', colore: '#d9d2c4', rilievo: 0 }, confine: /guglie|duomo/.test(t) ? { tipo: 'guglie' } : { tipo: 'citta', stile: 'borgo_italiano' } }); if (/guglie|duomo/.test(t)) { A('statua', -4, -3); A('statua', 4, -3); A('colonna', -5, 2); A('colonna', 5, 2); A('panchina', 0, 3); A('cartello', 0, 4); } else { A('monumento', 0, -2, { monumento: 'fontana' }); A('bancarella', -4, 2); A('bancarella', 4, 2); A('lampione', -3, -4); A('lampione', 3, -4); A('panchina', 0, 3); A('cartello', 0, 4); } P(-2, 1, 'moderno', 'indica'); P(2, 1, 'moderno', 'legge'); }
  else { A('tavolo', 0, 0); A('sedia', 0, 1); A('libreria', -6, -5); A('scaffale', 6, -5); A('baule', -5, 3); A('cassa', 5, 3); A('lampada_terra', -6, 0); A('tappeto', 0, 0); A('lavagna', 0, -5.6); A('pianta_vaso', 6, 0); P(2, -2, 'moderno', 'legge'); sp.pavimento = { materiale: 'legno_scuro', colore: '#6b4329' }; sp.pareti = { materiale: 'intonaco', colore: '#c9b48a' }; }
  return sp;
}
function promptLayout(s, i) {
  const lst = s.oggetti.map((o, k) => `${k}. "${o.nome}" (ruolo: ${o.ruolo})`).join('\n');
  const free = s.quesiti.map((q, k) => k).filter(k => !s.oggetti.some(o => o.targetHotspotIndex === k && HS_ROLES(o)));
  return `Crea la SCENA 3D della stanza ${i + 1} di un'escape room didattica. Non è una stanza generica con i mobili: devi ricostruire FEDELMENTE il luogo descritto, così che gli studenti lo riconoscano subito.
Storia e tema: "${(cfg.storia ? cfg.storia + ' — ' : '') + (cfg.tema || DATA.titolo)}"
LUOGO DA RICOSTRUIRE: "${s.ambientazione || s.nome}"
${s.schedaLuogo ? `SCHEDA DEL LUOGO (documentazione verificata: seguila FEDELMENTE per forme, misure reali, proporzioni, materiali, colori ed elementi caratteristici; ciò che la scheda descrive va costruito con elementi custom o con i monumenti del catalogo):\n${s.schedaLuogo.slice(0, 2600)}\n` : ''}
Nome della stanza: "${s.nome}". Atmosfera: ${s.atmosfera || cfg.atmosfera}. Regola didattica: "${s.regolaDidattica || ''}".

${SCENE_RULES()}
${FIG_RULES()}
${CITY_RULES()}
${NATURE_RULES()}

REQUISITI
- Scegli il "tipo" che corrisponde al luogo: se la descrizione è all'aperto (foresta, piazza, riva, deserto, spiaggia, villaggio, rovine, campi, montagna…) usa SEMPRE "esterno", che non ha pareti; "interno" solo se il luogo è davvero dentro un edificio.
- "confine" è ciò che si vede tutt'intorno all'orizzonte: per un luogo naturale usa alberi, pini, giungla, montagne, mare, lago, canneto, campi, dune, rocce; "villaggio" o "edifici" per città e paesi; "mura", "palizzata" e "recinzione" SOLO se il luogo è davvero un cortile, una fortezza o un recinto.
- ${SCENE_SIZE}
- Prima di scrivere, immagina il luogo come lo vedrebbe un esperto della disciplina: quali macchine, strumenti, architetture, piante, oggetti di culto o di lavoro ci sono davvero? (Es.: motore asincrono trifase → officina elettromeccanica con motori sul banco prova, quadro elettrico, avvolgitrice, trapano a colonna, carroponte, rastrelliera di attrezzi, bobine di rame; antico Egitto → colonne papiriformi, statue di divinità, obelischi, barca solare, sarcofago dipinto, bracieri, pareti con geroglifici.)
- "arredi": da 10 a 16 elementi, di cui da 5 a 8 "custom" progettati da te per questo luogo e da 2 a 4 figure (persone e/o animali) che lo abitano; dal catalogo prendi al massimo 6 elementi, solo come riempitivo coerente (alberi, rocce, casse, sedie…). Niente elementi fuori contesto (niente mobili da salotto in un'officina o in un tempio, niente oggetti moderni in un'epoca antica). Ogni scena dell'escape deve essere diversa dalle altre.
- Almeno ${Math.max(3, Math.ceil(s.oggetti.length * 0.75))} elementi con un piano d'appoggio per gli oggetti (${SURF_ALL.join(', ')}, oppure "custom" con una parte "appoggio": true).
- Metti un elemento che mostri la regola didattica: una "lavagna" se è un interno moderno, altrimenti un "cartello".
- Colori #rrggbb coerenti con il luogo e l'epoca.
- Oggetti: per ciascuno di questi, nello stesso ordine, preferisci "custom" con "parti" (da 3 a 10 parti, formato compatto, nessuna dimensione oltre 0,6 m), che rappresenti esattamente l'oggetto nominato; usa il catalogo oggetti solo se contiene proprio quell'oggetto, due colori ("coloreBase", "coloreAccento") e "suArredo" = indice (da 0) dell'arredo con piano d'appoggio su cui sistemarlo, oppure -1 per terra. Distribuiscili su elementi diversi. Un "contenitore_apribile" deve avere tipo "scrigno" o "scatola".
Oggetti:
${lst}
${free.length ? `- Nascondi questi enigmi sotto o dietro un elemento spostabile (non camino, portale, colonna, piramide): ${free.map(k => '#' + k).join(', ')}. In "nascondigli" indica l'indice dell'arredo e "posizione": "sotto" (tappeto, sedia, cassa, barile, ceppo, roccia, cespuglio, baule, statua…) o "dietro" (libreria, armadio, albero, masso, tenda, carro, custom alti…). Elementi diversi per enigmi diversi.` : ''}

${regia()}
${s._prevScene ? `Questa è una NUOVA versione: rendila chiaramente diversa dalla precedente, che conteneva: ${s._prevScene}.` : ''}

Rispondi SOLO con JSON valido, per esempio:
{"scena3D":{"tipo":"esterno","larghezza":18,"profondita":16,"cielo":"tramonto","terreno":{"materiale":"sottobosco","colore":"#5a4a2a","rilievo":0.6},"confine":{"tipo":"alberi","colore":"#2f5a2a"},"illuminazione":"tramonto","nebbia":0.25,"particelle":"nessuna","arredi":[{"tipo":"falo","x":0,"z":0,"rotazioneY":0,"colore":"#ff8a3a"},{"tipo":"custom","nome":"Totem","x":3,"z":-5,"rotazioneY":0,"parti":[["cilindro",[0.3,0.35,2.6],[0,1.3,0],[0,0,0],"#8a5a3a","legno"],["sfera",[0.25],[0,2.85,0],[0,0,0],"#fde047","luce"]]}],"decorazioni":[]},"oggetti":[{"tipo":"custom","nome":"Pergamena","parti":[["cilindro",[0.04,0.04,0.3],[0,0.04,0],[0,0,90],"#e8d9b0","tessuto"]],"suArredo":0}],"nascondigli":[{"enigma":1,"arredo":3,"posizione":"dietro"}]}`;
}
function promptIntroFinale() {
  return `Crea due scene 3D (senza enigmi e senza oggetti) per l'escape room didattica "${DATA.titolo}".
Storia e tema: "${(cfg.storia ? cfg.storia + ' — ' : '') + (cfg.tema || DATA.titolo)}". Atmosfera: ${cfg.atmosfera}.
1) "scenaIntro3D": il luogo dove inizia la missione: "${DATA.ambientazioneIntro || 'un ingresso scenografico coerente con la storia'}".
2) "scenaFinale3D": il luogo dell'uscita finale: "${DATA.ambientazioneFinale || 'il luogo dell’uscita, solenne'}". Deve contenere l'uscita in fondo, a nord (z vicino a -profondita/2): un "portale" oppure un elemento "custom" adatto alla storia (un cancello, una porta, il portellone di un'astronave, un ponte…).
${DATA._schedaIntro ? `SCHEDA del luogo iniziale: ${DATA._schedaIntro.slice(0, 1400)}\n` : ''}${DATA._schedaFinale ? `SCHEDA del luogo finale: ${DATA._schedaFinale.slice(0, 1400)}\n` : ''}Ricostruisci FEDELMENTE i luoghi descritti: non stanze generiche.
${regia()}

${SCENE_RULES()}
${FIG_RULES()}
${CITY_RULES()}
${NATURE_RULES()}

REQUISITI per ciascuna scena: ${SCENE_SIZE} Da 8 a 14 arredi, di cui da 4 a 6 "custom" progettati da te per questo luogo, tema ed epoca (il catalogo solo come riempitivo) e da 2 a 4 figure (persone e/o animali). Colori #rrggbb.
Rispondi SOLO con JSON valido: {"scenaIntro3D":{"tipo":"esterno","larghezza":16,"profondita":14,"cielo":"alba","terreno":{"materiale":"erba","colore":"#4a7a3a","rilievo":0.5},"confine":{"tipo":"alberi","colore":"#3f7a3a"},"illuminazione":"giorno","nebbia":0.1,"particelle":"nessuna","arredi":[],"decorazioni":[]},"scenaFinale3D":{"tipo":"…","…":"stessa forma"}}`;
}

// --------------------------------------------------------- VALIDAZIONE
const isHex = c => /^#[0-9a-f]{6}$/i.test(String(c || ''));
const col = (c, d) => isHex(c) ? c : d;
const num = (v, a, b, d) => { const n = +v; return Number.isFinite(n) ? clamp(n, a, b) : d; };
function sanitizeParts(parts, max, lim) {
  parts = (Array.isArray(parts) ? parts : []).map(p => Array.isArray(p) ? { forma: p[0], dim: p[1], pos: p[2], rot: p[3], colore: p[4], materiale: p[5], appoggio: p[6] === true } : p);
  return parts.filter(p => p && PART_FORMS.includes(p.forma)).slice(0, max).map(p => Object.assign({ forma: p.forma, dim: (Array.isArray(p.dim) ? p.dim : [0.2]).slice(0, 3).map(v => num(v, 0.005, lim, 0.1)), pos: (Array.isArray(p.pos) ? p.pos : [0, 0, 0]).slice(0, 3).map(v => num(v, -lim, lim * 2, 0)), rot: (Array.isArray(p.rot) ? p.rot : [0, 0, 0]).slice(0, 3).map(v => num(v, -360, 360, 0)), colore: col(p.colore, '#8a8a8a'), materiale: PART_MATS.includes(p.materiale) ? p.materiale : 'opaco', appoggio: !!p.appoggio }, Array.isArray(p.scala) ? { scala: p.scala.slice(0, 3).map(v => num(v, 0.1, 5, 1)) } : {}));
}
function sanitizeSpec(s, fallback) {
  const d = Object.assign(defaultSpec(), fallback || {}); if (!s || typeof s !== 'object') return d;
  const tipo = ['esterno', 'grotta', 'interno'].includes(s.tipo) ? s.tipo : 'interno';
  const L = { interno: [6, 14, 7], esterno: [10, 26, 16], grotta: [8, 18, 11] }[tipo];
  const surf = (x, dd) => ({ materiale: MATERIALI.includes((x || {}).materiale) ? x.materiale : dd.materiale, colore: col((x || {}).colore, dd.colore) });
  const W = num(s.larghezza, L[0], L[1], L[2]), D = num(s.profondita, L[0], L[1], L[2]);
  const out = {
    tipo, larghezza: W, profondita: D, altezza: num(s.altezza, 3, tipo === 'grotta' ? 9 : 7, tipo === 'grotta' ? 5 : 4),
    pavimento: surf(s.pavimento, tipo === 'grotta' ? { materiale: 'roccia', colore: '#4a4540' } : d.pavimento), pareti: surf(s.pareti, tipo === 'grotta' ? { materiale: 'roccia', colore: '#6a6258' } : d.pareti), soffitto: surf(s.soffitto, d.soffitto),
    illuminazione: PRESETS[s.illuminazione] ? s.illuminazione : (tipo === 'grotta' ? 'sotterraneo' : 'giorno'), nebbia: num(s.nebbia, 0, 0.6, 0.1), particelle: PARTICELLE.includes(s.particelle) ? s.particelle : 'nessuna',
    arredi: (Array.isArray(s.arredi) ? s.arredi : []).filter(a => a && FURN[a.tipo]).slice(0, 30).map(a => { const r = { tipo: a.tipo, x: num(a.x, -W / 2, W / 2, 0), z: num(a.z, -D / 2, D / 2, 0), rotazioneY: num(a.rotazioneY, -7, 7, 0), colore: col(a.colore, '#6b4329') }; if (a.tipo === 'custom') { r.nome = String(a.nome || 'Elemento').slice(0, 40); r.parti = sanitizeParts(a.parti, 24, 8); } if (a.tipo === 'edificio') { const e = a.edificio || a; r.edificio = { stile: STILI_EDIFICI.includes(e.stile) ? e.stile : 'borgo_italiano', piani: num(e.piani, 1, 14, 3), larghezza: num(e.larghezza, 3, 24, 7), profondita: num(e.profondita, 3, 18, 6) }; ['colore', 'coloreTetto', 'colorePersiane'].forEach(k => { if (isHex(e[k])) r.edificio[k] = e[k]; }); if (e.tetto) r.edificio.tetto = String(e.tetto); if (e.insegna) r.edificio.insegna = String(e.insegna).slice(0, 26); if (e.portico) r.edificio.portico = true; r.nome = String(a.nome || '').slice(0, 50); delete r.colore; }
      if (a.tipo === 'campo') { r.coltura = ['grano', 'mais', 'lavanda', 'girasoli', 'ortaggi', 'riso'].includes(a.coltura) ? a.coltura : 'grano'; r.larghezza = num(a.larghezza, 2, 16, 6); r.profondita = num(a.profondita, 2, 16, 4); }
      if (a.tipo === 'monumento') { r.monumento = MONUMENTI.includes(a.monumento) ? a.monumento : 'fontana'; r.nome = String(a.nome || MON_NAMES[r.monumento] || '').slice(0, 50); if (!isHex(a.colore)) delete r.colore; }
      if (a.tipo === 'persona' || a.tipo === 'animale') { Object.assign(r, sanitizeFigure(a)); if (a.tipo === 'animale' && !isHex(a.colore)) delete r.colore; if (a.tipo === 'persona') delete r.colore; } if (a.scala) r.scala = num(a.scala, 0.5, 2, 1); return r; }),
    decorazioni: tipo !== 'interno' ? [] : (Array.isArray(s.decorazioni) ? s.decorazioni : []).filter(x => x && DEC_TYPES.includes(x.tipo) && PARETI[x.parete]).slice(0, 6).map(x => ({ tipo: x.tipo, parete: x.parete, posizione: num(x.posizione, 0.08, 0.92, 0.5) }))
  };
  if (tipo === 'esterno') { const t = s.terreno || {}; out.cielo = SKIES[s.cielo] ? s.cielo : 'giorno'; out.terreno = { materiale: MATERIALI.includes(t.materiale) ? t.materiale : 'erba', colore: col(t.colore, '#4a7a3a'), rilievo: num(t.rilievo, 0, 1, 0.5) }; const c = s.confine || {}; out.confine = { tipo: CONF_T.includes(c.tipo) ? c.tipo : 'alberi', colore: col(c.colore, '#3f7a3a') }; }
  if (tipo === 'esterno' && s.acqua && ACQUA_TIPI.includes(s.acqua.tipo)) { out.acqua = { tipo: s.acqua.tipo, lato: ['N', 'S', 'E', 'O'].includes(s.acqua.lato) ? s.acqua.lato : 'N', larghezza: num(s.acqua.larghezza, 2, 12, 5) }; if (isHex(s.acqua.colore)) out.acqua.colore = s.acqua.colore; if (s.acqua.larghezzaFiume) out.acqua.larghezzaFiume = num(s.acqua.larghezzaFiume, 3, 14, 6); }
  if (tipo === 'esterno') { if (s.sotto === 'duomo_milano') out.sotto = 'duomo_milano'; else if (+s.quota > 0) out.quota = num(s.quota, 3, 150, 20); }
  if (tipo === 'esterno' && Array.isArray(s.sfondo)) out.sfondo = s.sfondo.slice(0, 6).map(x => x && MONUMENTI.includes(x.monumento) ? { monumento: x.monumento, direzione: ['N', 'S', 'E', 'O', 'NE', 'NO', 'SE', 'SO'].includes(x.direzione) ? x.direzione : 'N', distanza: num(x.distanza, 0, 600, 0), scala: num(x.scala, 0.5, 1.6, 1), spostamento: num(x.spostamento, -40, 40, 0) } : null).filter(Boolean);
  const GRANDI = ['duomo_milano', 'colosseo', 'pantheon', 'tempio_greco', 'torre_eiffel', 'torre_pisa', 'big_ben', 'piramide_giza', 'sfinge', 'duomo_cupola', 'cattedrale_gotica', 'castello', 'moschea', 'piramide_maya', 'statua_liberta', 'pagoda'];
  if (tipo === 'esterno' && out.arredi) { const big = out.arredi.filter(a => a.tipo === 'monumento' && GRANDI.includes(a.monumento)); if (big.length) { out.arredi = out.arredi.filter(a => !big.includes(a)); out.sfondo = (out.sfondo || []).concat(big.map(a => ({ monumento: a.monumento, direzione: Math.abs(a.x) > Math.abs(a.z) ? (a.x > 0 ? 'E' : 'O') : (a.z > 0 ? 'S' : 'N'), distanza: 0, scala: 1, spostamento: 0 }))).slice(0, 6); } }
  if (tipo === 'esterno' && out.confine && s.confine && STILI_EDIFICI.includes(s.confine.stile)) out.confine.stile = s.confine.stile;
  if (tipo === 'esterno' && s.cielo3D && (isHex(s.cielo3D.coloreAlto) || isHex(s.cielo3D.coloreBasso))) out.cielo3D = { coloreAlto: col(s.cielo3D.coloreAlto, '#4f8fd6'), coloreBasso: col(s.cielo3D.coloreBasso, '#cfe6f5') };
  return out;
}

const ROLE_OK = ['copre_hotspot', 'copre_suggerimento', 'oggetto_hotspot', 'contenitore_apribile', 'decorativo'];
function sanitizeContent(g) {
  const Q = cfg.numQuesiti;
  const out = { titolo: String(g.titolo || cfg.tema || 'Escape Room 3D'), introduzione: String(g.introduzione || ''), testoFinale: String(g.testoFinale || ''), ambientazioneIntro: String(g.ambientazioneIntro || ''), ambientazioneFinale: String(g.ambientazioneFinale || ''), stanze: [] };
  (g.stanze || []).slice(0, cfg.numStanze).forEach((s, i) => {
    const qs = (s.quesiti || []).slice(0, Q).map((q, k) => { const tipo = q.tipo === 'scelta_multipla' && Array.isArray(q.opzioni) && q.opzioni.length > 1 ? 'scelta_multipla' : 'aperta'; const r = { titolo: String(q.titolo || ('#' + (k + 1))), tipo, domanda: String(q.domanda || ''), opzioni: tipo === 'scelta_multipla' ? q.opzioni.map(String).slice(0, 5) : [], rispostaCorretta: String(q.rispostaCorretta || ''), suggerimento: String(q.suggerimento || ''), feedbackErrore: String(q.feedbackErrore || ''), urlEsterno: '', passwordSbloccoSuccessivo: '' }; if (tipo === 'scelta_multipla' && !r.opzioni.some(o => norm(o) === norm(r.rispostaCorretta))) r.opzioni[0] = r.rispostaCorretta; return r; });
    const used = new Set();
    const ogg = (s.oggetti || []).slice(0, cfg.numOggetti).map((o, k) => {
      let ruolo = o.ruolo === 'copre_chiave' ? 'copre_suggerimento' : ROLE_OK.includes(o.ruolo) ? o.ruolo : 'decorativo'; let t = Math.round(num(o.targetHotspotIndex, 0, Math.max(0, qs.length - 1), 0));
      const pointsToQ = ruolo === 'copre_hotspot' || ruolo === 'oggetto_hotspot' || (ruolo === 'contenitore_apribile' && o.contenutoRivelato === 'hotspot');
      if (pointsToQ) { if (used.has(t)) ruolo = 'decorativo'; else used.add(t); }
      return { nome: String(o.nome || 'Object ' + (k + 1)), ruolo, posizioneEnigma: o.posizioneEnigma === 'dietro' ? 'dietro' : 'sotto', targetHotspotIndex: t, contenutoRivelato: o.contenutoRivelato === 'hotspot' ? 'hotspot' : 'suggerimento', contenutoNascosto: String(o.contenutoNascosto || ''), passwordChiave: String(o.passwordChiave || ''), indizioSottostante: String(o.indizioSottostante || '') };
    });
    out.stanze.push({ nome: String(s.nome || 'Room ' + (i + 1)), ambientazione: String(s.ambientazione || ''), personaggio: String(s.personaggio || ''), letteraFinale: String(s.letteraFinale || 'A').trim().charAt(0).toUpperCase() || 'A', regolaDidattica: String(s.regolaDidattica || ''), atmosfera: MOODS.includes(s.atmosfera) ? s.atmosfera : cfg.atmosfera, paletteColori: PALETTES[i % PALETTES.length].slice(), quesiti: qs, oggetti: ogg, audio: { type: 'generated', mood: MOODS.includes(s.atmosfera) ? s.atmosfera : cfg.atmosfera, seed: Math.floor(1000 + Math.random() * 900000), volume: 0.35 } });
  });
  return out;
}
// effetti atmosferici solo se il docente li chiede esplicitamente
const FX_KEYS = { neve: /nev|snow|ghiacc|bufer|fiocch/i, pioggia: /piogg|piov|rain|temporal|acquazz/i, lucciole: /lucciol|firefl/i, foglie: /foglie che cadono|foglie cadenti|caduta delle foglie|falling leaves/i, petali: /petal/i, bolle: /bolle|bollicine|bubbl/i, braci: /brac|scintill|faville|ember/i, polvere: /polver|pulviscol|dust/i };
// all'aperto = niente pareti: se la descrizione parla di un luogo aperto, la scena diventa "esterno" anche se l'IA ha scelto "interno"
const OPEN_RE = /all['’ ]aperto|a cielo aperto|\b(foresta|bosco|radura|prato|giardin|parco|piazza|foro romano|strada|via |vicolo|mercato all|spiaggia|riva|sponda|fiume|lago|mare|porto|molo|isola|deserto|oasi|dun[ae]|savana|giungla|montagn|valle|collina|vulcano|campagna|campi|fattoria|villaggio|accampamento|rovine|cortile|arena|stadio|pianeta|superficie di|cratere|ghiacciaio|tundra|steppa|canyon|cascata|frutteto|vigneto|cimitero|binari|stazione all|guglie|tetti|terrazz|cortile)/i;
const CLOSED_RE = /\b(interno|all['’ ]interno|dentro|stanza|sala|salone|camera|laboratorio|officina|aula|biblioteca|cucina|cantina|sotterraneo|tomba|cripta|cella|corridoio|museo|negozio|bottega|tempio|chiesa|cattedrale|castello|palazzo|nave|astronave|capsula|treno|vagone|bunker|ufficio|fabbrica|teatro)\b/i;
function fixTipo(spec, txt) {
  if (!spec || !txt) return spec; const open = OPEN_RE.test(txt), closed = CLOSED_RE.test(txt) && !/all['’ ]aperto|a cielo aperto/i.test(txt);
  if (spec.tipo === 'interno' && open && !closed) {
    spec.tipo = 'esterno'; spec.cielo = spec.cielo || (/nott/i.test(txt) ? 'notte' : /tramont/i.test(txt) ? 'tramonto' : /alba/i.test(txt) ? 'alba' : 'giorno');
    spec.terreno = spec.terreno || { materiale: /deserto|spiaggia|dun|sabbia/i.test(txt) ? 'sabbia' : /nev|ghiacc/i.test(txt) ? 'neve' : /piazza|strada|foro|cortile/i.test(txt) ? 'pietra' : 'erba', colore: /deserto|spiaggia|dun|sabbia/i.test(txt) ? '#d9c08a' : /nev|ghiacc/i.test(txt) ? '#f2f6fa' : /piazza|strada|foro|cortile/i.test(txt) ? '#a8a090' : '#4f7d3a', rilievo: 0.4 };
    spec.confine = { tipo: /mare|spiaggia|porto|molo|isola/i.test(txt) ? 'mare' : /deserto|dun/i.test(txt) ? 'dune' : /montagn|valle|ghiacc/i.test(txt) ? 'montagne' : /giungla/i.test(txt) ? 'giungla' : /fiume|riva|sponda|lago/i.test(txt) ? 'canneto' : /piazza|strada|foro|città|vicolo|quartiere|mercato/i.test(txt) ? 'citta' : /villaggio|borgo/i.test(txt) ? 'villaggio' : /campagna|campi|fattoria/i.test(txt) ? 'campi' : 'alberi' };
    if (spec.confine.tipo === 'citta') spec.confine.stile = /roma|romano|foro|pompei/i.test(txt) ? 'romana' : /parigi|francese/i.test(txt) ? 'parigina' : /londra|vittorian/i.test(txt) ? 'londinese' : /venezia/i.test(txt) ? 'veneziana' : /medieval|borgo/i.test(txt) ? 'medievale' : /firenze|rinasciment/i.test(txt) ? 'palazzo_rinascimentale' : /cairo|egitt/i.test(txt) ? 'egizia' : /atene|grec/i.test(txt) ? 'greca' : /tokyo|giappon|kyoto/i.test(txt) ? 'giapponese' : /new york|moderna|oggi/i.test(txt) ? 'moderna' : /west|far west/i.test(txt) ? 'western' : 'borgo_italiano';
    spec.larghezza = Math.max(spec.larghezza || 12, 14); spec.profondita = Math.max(spec.profondita || 12, 12); spec.decorazioni = [];
    if (spec.illuminazione === 'laboratorio' || spec.illuminazione === 'candele') spec.illuminazione = 'giorno';
  }
  if (spec.tipo === 'esterno' && !spec.acqua) { const wt = /\b(mare|spiaggia|porto|molo|costa|scogliera)/i.test(txt) ? 'mare' : /\blago/i.test(txt) ? 'lago' : /\b(fiume|riva|sponda|torrente|nilo|tevere|senna|tamigi)/i.test(txt) ? 'fiume' : null; if (wt) { spec.acqua = { tipo: wt, lato: 'N', larghezza: wt === 'fiume' ? 4 : 6 }; if (spec.confine && (spec.confine.tipo === 'mare' || spec.confine.tipo === 'canneto')) spec.confine.tipo = wt === 'mare' ? 'rocce' : 'canneto'; } }
  if (spec.tipo === 'esterno' && /duomo/i.test(txt) && /milan/i.test(txt)) {
    if (/guglie|tett|terrazz|sopra il duomo|in cima/i.test(txt)) { if (!spec.sotto) { spec.sotto = 'duomo_milano'; spec.terreno = { materiale: 'marmo', colore: '#e9e2d8', rilievo: 0 }; spec.confine = { tipo: 'guglie' }; delete spec.acqua; } }
    else if (!(spec.sfondo || []).some(x => x.monumento === 'duomo_milano')) spec.sfondo = [{ monumento: 'duomo_milano', direzione: 'N', distanza: 0, scala: 1, spostamento: 0 }].concat(spec.sfondo || []).slice(0, 6);
    if (spec.arredi) spec.arredi = spec.arredi.filter(a => !(a.tipo === 'monumento' && /duomo|cattedrale/.test(a.monumento)));
  }
  return spec;
}
function fxFilter(spec, extra) {
  if (!spec || !spec.particelle || spec.particelle === 'nessuna') return spec;
  const txt = [cfg.storia, cfg.tema, extra].filter(Boolean).join(' ');
  const re = FX_KEYS[spec.particelle]; if (!re || !re.test(txt)) spec.particelle = 'nessuna';
  return spec;
}
function applyLayout(s, lay) {
  const orig = (lay && lay.scena3D && Array.isArray(lay.scena3D.arredi)) ? lay.scena3D.arredi : []; const idxMap = []; let nn = 0; orig.forEach((a, i) => { idxMap[i] = a && FURN[a.tipo] && nn < 30 ? nn++ : -1; });
  const mapIdx = v => { const k = Math.round(+v); return Number.isFinite(k) && idxMap[k] != null ? idxMap[k] : -1; };
  s.scena3D = fxFilter(fixTipo(sanitizeSpec(lay && lay.scena3D), (s.ambientazione || '') + ' ' + (s.schedaLuogo || '').slice(0, 400)), s.ambientazione);
  const sc = s.scena3D, out = sc.tipo !== 'interno';
  if (!sc.arredi.some(a => a.tipo === 'lavagna' || a.tipo === 'cartello')) sc.arredi.push(out ? { tipo: 'cartello', x: -1.5, z: -sc.profondita / 2 + 2.5, rotazioneY: 0, colore: '#6b4a2a' } : { tipo: 'lavagna', x: 0, z: -sc.profondita / 2 + 0.3, rotazioneY: 0, colore: '#2f4a3a' });
  const nSurf = sc.arredi.filter(hasSurface).length;
  if (nSurf < 2) sc.arredi.push(out ? { tipo: 'ceppo', x: -1.6, z: 0.4, colore: '#5a3d26' } : { tipo: 'tavolo', x: -1.2, z: 0.2, rotazioneY: 0, colore: '#6b4329' }, out ? { tipo: 'roccia', x: 2, z: -1.2, colore: '#7a756c' } : { tipo: 'cassettiera', x: sc.larghezza / 2 - 0.4, z: -1, rotazioneY: 0, colore: '#5a3820' });
  const lo = (lay && Array.isArray(lay.oggetti)) ? lay.oggetti : [];
  s.oggetti.forEach((o, k) => {
    const L = lo[k] || {}; let tipo = OBJ[L.tipo] ? L.tipo : 'libro'; if (o.ruolo === 'contenitore_apribile' && !CONTAINER_TYPES.has(tipo)) tipo = 'scrigno';
    const parti = tipo === 'custom' ? sanitizeParts(L.parti, 12, 0.6) : null; if (tipo === 'custom' && !parti.length) tipo = 'libro';
    o.modello3D = { tipo, coloreBase: col(L.coloreBase, '#8b5a2b'), coloreAccento: col(L.coloreAccento, '#d4a017'), ...(tipo === 'custom' ? { parti } : {}) };
    let su = mapIdx(L.suArredo); if (su >= s.scena3D.arredi.length || (su >= 0 && !hasSurface(s.scena3D.arredi[su]))) su = -1;
    if (su < 0 && Number(L.suArredo) !== -1) { const cands = s.scena3D.arredi.map((a, i) => [a, i]).filter(([a]) => hasSurface(a)); if (cands.length) su = cands[k % cands.length][1]; }
    o.suArredo = su; delete o._init; delete o._pos; delete o._rotY; delete o._base; delete o.posizione3D;
  });
  const freeQ = s.quesiti.map((q, k) => k).filter(k => !s.oggetti.some(o => o.targetHotspotIndex === k && HS_ROLES(o)));
  (lay && Array.isArray(lay.nascondigli) ? lay.nascondigli : []).forEach(n => {
    const q = Math.round(+n.enigma), ai = mapIdx(n.arredo); const a = s.scena3D.arredi[ai];
    if (!freeQ.includes(q) || !a || FIXED_FURN.has(a.tipo) || a.enigma != null || s.scena3D.arredi.some(x => x.enigma === q)) return;
    a.enigma = q; a.posizioneEnigma = n.posizione === 'dietro' ? 'dietro' : 'sotto';
  });
}

// ---------------------------------------------------------- GENERAZIONE
function logStep(id, label, state) { const e = genLog.find(x => x.id === id); if (e) { e.state = state; if (label) e.label = label; } else genLog.push({ id, label, state }); renderGenLog(); }
function renderGenLog() { const box = $('genLog'); if (!box) return; box.innerHTML = genLog.map(x => `<li class="st-${x.state}"><span>${x.state === 'ok' ? '✓' : x.state === 'err' ? '✕' : x.state === 'run' ? '<i class="mini-spin"></i>' : '•'}</span>${esc(x.label)}</li>`).join(''); }
async function generateAll() {
  if (!capSample || genBusy) return;
  if (!cfg.tema.trim() && !cfg.argomenti.trim() && !matFile) { toast('Inserisci almeno il tema, gli argomenti o un file di materiale.'); return; }
  genBusy = true; genLog = []; genCtl = new AbortController(); renderBuilder();
  try {
    logStep('c', 'Progettazione di enigmi, oggetti e lettere segrete', 'run');
    const raw = await capSample.json(promptContenuti(), { signal: genCtl.signal, cache: false });
    const cont = sanitizeContent(raw); if (!cont.stanze.length) throw { code: 'invalid_json' };
    logStep('c', `Contenuti pronti: ${cont.stanze.length} stanze, password «${cont.stanze.map(s => s.letteraFinale).join('')}»`, 'ok');
    const langObj = LINGUE_GOOGLE.find(l => l.code === cfg.lingua);
    const nd = { titolo: cont.titolo, introduzione: cont.introduzione, testoFinale: cont.testoFinale, ambientazioneIntro: cont.ambientazioneIntro, ambientazioneFinale: cont.ambientazioneFinale, lingua: cfg.lingua, langTag: (langObj && langObj.langTag) || 'en-US', livello: cfg.livello, autore: cfg.autore, brand: cfg.brand, linkCanale: cfg.linkCanale, pinDocente: cfg.pinDocente || '1234', mostraContatore: true, modalita: 'docente', esportato: false, introAudio: { type: 'generated', mood: 'avventura', seed: 4242, volume: 0.35 }, finaleAudio: { type: 'generated', mood: 'vittoria', seed: 777, volume: 0.35 }, stanze: cont.stanze, config: cfg };
    let slot = Promise.resolve(), slot2 = Promise.resolve(); const lane = (i, fn) => { if (i % 2) { slot2 = slot2.then(fn); return slot2; } slot = slot.then(fn); return slot; };
    const jobs = cont.stanze.map((s, i) => lane(i, async () => { logStep('d' + i, `Documentazione: ${s.ambientazione ? s.ambientazione.slice(0, 50) : s.nome}`, 'run'); s.schedaLuogo = await faiScheda(s.ambientazione || s.nome, genCtl.signal); logStep('d' + i, `Documentazione: ${s.ambientazione ? s.ambientazione.slice(0, 50) : s.nome}`, s.schedaLuogo ? 'ok' : 'err'); logStep('l' + i, `Scena 3D: ${s.nome}`, 'run'); return layoutRobusto(s, i, genCtl.signal).then(({ lay, ok }) => { applyLayout(s, lay); logStep('l' + i, `Scena 3D: ${s.nome}${ok ? '' : ' (scena di riserva: puoi rigenerarla con 🎲)'}`, ok ? 'ok' : 'err'); }); }));
    logStep('if', 'Scena introduttiva e scena finale', 'run');
    nd.titolo = cont.titolo; DATA.titolo = cont.titolo; DATA.ambientazioneIntro = cont.ambientazioneIntro; DATA.ambientazioneFinale = cont.ambientazioneFinale;
    jobs.push(Promise.all([faiScheda(cont.ambientazioneIntro, genCtl.signal), faiScheda(cont.ambientazioneFinale, genCtl.signal)]).then(([a1, a2]) => { DATA._schedaIntro = a1; DATA._schedaFinale = a2; return capSample.json(promptIntroFinale(), { signal: genCtl.signal, cache: false }); }).then(r => { nd.scenaIntro3D = fxFilter(fixTipo(sanitizeSpec(r && r.scenaIntro3D), nd.ambientazioneIntro), nd.ambientazioneIntro); nd.scenaFinale3D = fxFilter(fixTipo(sanitizeSpec(r && r.scenaFinale3D), nd.ambientazioneFinale), nd.ambientazioneFinale); logStep('if', 'Scena introduttiva e scena finale', 'ok'); }).catch(e => { if (e && e.code === 'cancelled') throw e; nd.scenaIntro3D = fxFilter(fixTipo(sanitizeSpec(fallbackScene(cont.ambientazioneIntro || '')), cont.ambientazioneIntro), ''); nd.scenaFinale3D = fxFilter(fixTipo(sanitizeSpec(fallbackScene(cont.ambientazioneFinale || '')), cont.ambientazioneFinale), ''); logStep('if', 'Scene introduttiva e finale (di riserva)', 'err'); }));
    await Promise.all(jobs);
    if (!nd.scenaIntro3D) nd.scenaIntro3D = sanitizeSpec({ larghezza: 8, profondita: 8, altezza: 5, illuminazione: 'tramonto', arredi: [{ tipo: 'colonna', x: -2.6, z: -2.6 }, { tipo: 'colonna', x: 2.6, z: -2.6 }, { tipo: 'statua', x: 0, z: -2.6 }, { tipo: 'tappeto', x: 0, z: 0.4 }], decorazioni: [{ tipo: 'finestra', parete: 'E', posizione: 0.5 }, { tipo: 'porta', parete: 'S', posizione: 0.5 }] });
    if (!nd.scenaFinale3D) nd.scenaFinale3D = sanitizeSpec({ larghezza: 8, profondita: 8, altezza: 5, illuminazione: 'sotterraneo', arredi: [{ tipo: 'portale', x: 0, z: -3.6, colore: '#8b5cf6' }, { tipo: 'candelabro', x: -2, z: -1.5, colore: '#b08a3c' }, { tipo: 'candelabro', x: 2, z: -1.5, colore: '#b08a3c' }] });
    if (!nd.scenaFinale3D.arredi.length) nd.scenaFinale3D.arredi.push({ tipo: 'portale', x: 0, z: -nd.scenaFinale3D.profondita / 2 + 0.4, rotazioneY: 0, colore: '#8b5cf6' });
    applyNewData(nd); bStep = 2; logStep('done', 'Escape room pronta: controlla i testi nel passo 2', 'ok'); renderBuilder();
  } catch (e) {
    logStep('err', errMsg(e), 'err');
  } finally { genBusy = false; genCtl = null; renderBuilder(); }
}
function createEmpty() {
  const N = cfg.numStanze, Q = cfg.numQuesiti, O = cfg.numOggetti; const word = 'ESCAPEROOM'.slice(0, N).padEnd(N, 'X');
  const st0 = Array.from({ length: N }, (_, i) => { const s = { nome: 'Stanza ' + (i + 1), personaggio: '', letteraFinale: word[i], regolaDidattica: '', atmosfera: cfg.atmosfera, paletteColori: PALETTES[i % PALETTES.length].slice(), audio: { type: 'generated', mood: cfg.atmosfera, seed: 1000 + i, volume: 0.35 }, quesiti: Array.from({ length: Q }, (_, k) => ({ titolo: 'Enigma ' + (k + 1), tipo: 'aperta', domanda: '', opzioni: [], rispostaCorretta: '', suggerimento: '', feedbackErrore: '', urlEsterno: '', passwordSbloccoSuccessivo: '' })), oggetti: Array.from({ length: O }, (_, k) => ({ nome: 'Oggetto ' + (k + 1), ruolo: k === 0 ? 'copre_hotspot' : k === 1 ? 'copre_suggerimento' : 'decorativo', targetHotspotIndex: 0, contenutoNascosto: '', passwordChiave: '', indizioSottostante: '' })) }; applyLayout(s, { scena3D: Object.assign(defaultSpec(), { arredi: [{ tipo: 'tavolo', x: -1, z: 0, colore: '#6b4329' }, { tipo: 'libreria', x: -2, z: -3.8, colore: '#5a3820' }, { tipo: 'cassettiera', x: 3.6, z: -1, colore: '#5a3820' }, { tipo: 'scrivania', x: 2, z: 1, colore: '#6b4329' }, { tipo: 'lavagna', x: 1.5, z: -3.8, colore: '#2f4a3a' }] }) }); return s; });
  const langObj = LINGUE_GOOGLE.find(l => l.code === cfg.lingua);
  applyNewData({ titolo: cfg.tema || 'Escape Room 3D', introduzione: '', testoFinale: '', lingua: cfg.lingua, langTag: (langObj && langObj.langTag) || 'it-IT', livello: cfg.livello, autore: cfg.autore, brand: cfg.brand, linkCanale: cfg.linkCanale, pinDocente: cfg.pinDocente, mostraContatore: true, introAudio: { type: 'generated', mood: 'avventura', seed: 4242, volume: 0.35 }, finaleAudio: { type: 'generated', mood: 'vittoria', seed: 777, volume: 0.35 }, scenaIntro3D: sanitizeSpec({ illuminazione: 'tramonto', arredi: [{ tipo: 'tappeto', x: 0, z: 0 }, { tipo: 'statua', x: 0, z: -2.6 }], decorazioni: [{ tipo: 'porta', parete: 'S', posizione: 0.5 }] }), scenaFinale3D: sanitizeSpec({ illuminazione: 'sotterraneo', arredi: [{ tipo: 'portale', x: 0, z: -3.6, colore: '#8b5cf6' }] }), stanze: st0, config: cfg });
  bStep = 2; renderBuilder();
}
async function regenIntroFinale() {
  if (!capSample || genBusy) return; genBusy = true; toast('Ricostruzione di intro e finale…'); renderBuilder();
  try { const r = await capSample.json(promptIntroFinale(), { cache: false }); if (r && r.scenaIntro3D) DATA.scenaIntro3D = fxFilter(fixTipo(sanitizeSpec(r.scenaIntro3D), DATA.ambientazioneIntro), DATA.ambientazioneIntro); if (r && r.scenaFinale3D) DATA.scenaFinale3D = fxFilter(fixTipo(sanitizeSpec(r.scenaFinale3D), DATA.ambientazioneFinale), DATA.ambientazioneFinale); toast('Intro e finale ricostruiti'); if (sceneMode !== 'room') loadScene(); }
  catch (e) { toast(errMsg(e)); } finally { genBusy = false; renderBuilder(); }
}
async function regenRoomLayout(i) {
  if (!capSample || genBusy) return; const s = DATA.stanze[i]; genBusy = true; toast(`Ricostruzione di «${s.nome}»…`); renderBuilder();
  try { const prev = ((s.scena3D || {}).arredi || []).map(a => a.nome || a.tipo); s._prevScene = [...new Set(prev)].slice(0, 14).join(', '); let lay, ok = true; try { ({ lay, ok } = await layoutRobusto(s, i)); } finally { delete s._prevScene; } if (!ok) toast('La generazione non è riuscita: ho messo una scena di riserva. Riprova con 🎲 tra poco.'); applyLayout(s, lay); s.quesiti.forEach(q => { delete q._pos; delete q._manual; delete q.posizione3D; delete q._runPos; }); progress = freshProgress(); toast(`«${s.nome}» ricostruita`); if (sceneMode === 'room' && roomIdx === i) loadScene(); }
  catch (e) { toast(errMsg(e)); } finally { genBusy = false; renderBuilder(); }
}

// -------------------------------------------------- POSIZIONAMENTO OGGETTI
function placeOnFurniture(o, k) {
  const g = room.furniture.find(f => f.userData.idx === o.suArredo); if (!g) return null;
  const surf = []; g.traverse(m => { if (m.isMesh && m.userData.surface) surf.push(m); }); if (!surf.length) return null;
  const used = (g.userData._placed = (g.userData._placed || 0) + 1) - 1;
  const usable = surf.length > 2 ? surf.slice(1, -1) : surf; const m = usable[used % usable.length];
  const b = new THREE.Box3().setFromObject(m); const sz = b.getSize(new V3()), c = b.getCenter(new V3());
  const offs = [[0, 0.05], [0.28, -0.12], [-0.28, 0.12], [0.14, 0.2], [-0.14, -0.2]][Math.floor(used / usable.length) % 5];
  return dropPoint(room, c.x + offs[0] * sz.x, c.z + offs[1] * sz.z, b.max.y + 0.04);
}

// ------------------------------------------------------------ INTERFACCIA
const STEPS = [[1, 'Configurazione'], [2, 'Struttura e testi'], [3, 'Ambienti 3D'], [4, 'Prova ed esporta']];
function openBuilder(step) { if (IS_EXPORT) return; if (editMode) exitEditorSilently(); bOpen = true; if (step) bStep = step; $('builder').hidden = false; renderBuilder(); syncMusic(); }
function closeBuilder() { bOpen = false; $('builder').hidden = true; setTimeout(syncMusic, 0); }
function exitEditorSilently() { editMode = false; if (tc) tc.detach(); if (hsProxy) hsProxy.visible = false; controls.minPolarAngle = 0.15; edSel = null; $('edPanel').hidden = true; document.body.classList.remove('editing'); DATA.stanze.forEach(s => s.oggetti.forEach(o => { if (o._pos) o._init = Object.assign({}, o._pos); })); }
function goStep(n) {
  if (n === 3) { edPending = true; closeBuilder(); if (sceneMode === 'intro' && DATA.stanze.length) { sceneMode = 'room'; roomIdx = 0; } modalState = null; loadScene().then(() => { edPending = false; enterEditor(); }); return; }
  bStep = n; renderBuilder();
}
const field = (lbl, html, hint) => `<label class="bf"><span>${lbl}</span>${html}${hint ? `<small>${hint}</small>` : ''}</label>`;
const stepper = (k, lbl, min, max) => `<div class="bnum"><span>${lbl}</span><div><button data-b="dec" data-k="${k}" aria-label="Meno">–</button><b>${cfg[k]}</b><button data-b="inc" data-k="${k}" data-max="${max}" data-min="${min}" aria-label="Più">＋</button></div></div>`;
function renderBuilder() {
  const B = $('builder'); if (!bOpen) return;
  const has = DATA.stanze && DATA.stanze.length;
  const side = `<aside class="bside"><div class="blogo">🧩 Escape Room <b>3D</b> Builder</div><nav>${STEPS.map(([n, l]) => `<button class="${bStep === n ? 'on' : ''}" data-b="step" data-n="${n}" ${n > 1 && !has ? 'disabled' : ''}><i>${n}</i>${l}</button>`).join('')}</nav><div class="bside-foot">${has ? `<button data-b="play">▶ Torna al gioco</button>` : ''}<small>Progetto: ${esc(DATA.titolo || '—')}</small></div></aside>`;
  let main = '';
  if (bStep === 1) {
    const ai = !!capSample;
    const sv = savedList();
    main = `<h1>1. Configurazione</h1><p class="lead">Indica tema, argomenti e materiale: ${AI_NAME} progetta enigmi, oggetti e arredamento 3D di ogni stanza.</p>
    ${sv.length ? `<details class="bcard bsaved"><summary>📂 Riprendi un progetto salvato (${sv.length})</summary><ul>${sv.map(x => `<li><span><b>${esc(x.titolo)}</b><small>${esc(new Date(x.data).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' }))}</small></span><button class="bbtn" data-b="loadsv" data-id="${esc(x.id)}">Apri</button><button class="bx" data-b="delsv" data-id="${esc(x.id)}" aria-label="Elimina ${esc(x.titolo)}">🗑</button></li>`).join('')}</ul></details>` : ''}
    <section class="bcard"><div class="bgrid">${field('Tema / ambientazione', `<input type="text" data-c="tema" value="${esc(cfg.tema)}" placeholder="Es. Il laboratorio perduto, Missione su Marte…">`)}
    ${field('Atmosfera', `<select data-c="atmosfera">${MOODS.map(m => `<option value="${m}" ${cfg.atmosfera === m ? 'selected' : ''}>${MOOD_LBL[m]}</option>`).join('')}</select>`)}
    ${field('Lingua del gioco', `<select data-c="lingua">${LINGUE_GOOGLE.map(l => `<option value="${esc(l.code)}" ${cfg.lingua === l.code ? 'selected' : ''}>${esc(l.label)}</option>`).join('')}</select>`)}
    ${field('Livello QCER', `<select data-c="livello">${['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => `<option ${cfg.livello === l ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}</div>
    ${GEMINI_MODE && !IN_CANVAS ? `<div class="bgrid" style="grid-template-columns:2fr 1fr">${field('🔑 Chiave API Gemini', `<input type="password" data-g="key" value="${esc(gem.key)}" placeholder="Incolla qui la chiave (AIza…)" autocomplete="off">`, 'Gratuita su <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>. Resta salvata solo in questo browser.')}${field('Modello', `<input type="text" data-g="model" value="${esc(gem.model)}">`, 'Es. gemini-2.5-flash o gemini-2.5-pro')}</div>` : ''}
    ${field('Storia e luoghi', `<textarea rows="3" data-c="storia" placeholder="Es. Gli studenti si perdono in una foresta incantata: dalla radura al villaggio degli gnomi, fino alla grotta del drago. Oppure: un viaggio nell'antica Roma tra foro, terme e Colosseo.">${esc(cfg.storia || '')}</textarea>`, 'Ogni stanza diventa un luogo diverso della storia, ricostruito in 3D: all’aperto, in grotta o al chiuso.')}
    ${field('Argomenti del programma', `<textarea rows="3" data-c="argomenti" placeholder="Es. past simple dei verbi irregolari; comparativi e superlativi…">${esc(cfg.argomenti)}</textarea>`)}
    <div class="bfile"><label class="bbtn ghost">📎 ${matFile ? 'Sostituisci materiale' : 'Allega materiale (PDF, DOCX, TXT)'}<input type="file" data-b="mat" accept=".pdf,.docx,.txt,.md" hidden></label>${matFile ? `<span class="bok">✓ ${esc(matFile.name)} — ${Math.round(matFile.text.length / 1000)}k caratteri letti</span><button class="bx" data-b="matdel" aria-label="Rimuovi materiale">✕</button>` : '<small>Il testo viene estratto qui, nel browser.</small>'}</div></section>
    <section class="bcard bluoghi"><h3>📚 Documentazione sui luoghi <small>(facoltativa, rende le scene più fedeli)</small></h3>
    <p class="bsmall">Carica le tue ricerche sui luoghi della storia (PDF, Word, TXT) e qualche foto (facciate, vedute, piazze, paesaggi): ${AI_NAME} le studia, scrive una scheda per ogni luogo e ricostruisce le scene seguendola.${GEMINI_MODE ? ' In questa versione Gemini cerca anche sul web.' : ''}</p>
    ${field('Note sui luoghi', `<textarea rows="3" data-c="docLuoghi" placeholder="Es. Duomo di Milano: facciata a capanna in marmo di Candoglia rosato, alta 56 m, 135 guglie, guglia maggiore 108 m con la Madonnina dorata…">${esc(cfg.docLuoghi || '')}</textarea>`)}
    <div class="bfile"><label class="bbtn ghost">📄 Aggiungi documenti<input type="file" data-b="ldoc" accept=".pdf,.docx,.txt,.md" multiple hidden></label><label class="bbtn ghost">🖼 Aggiungi foto<input type="file" data-b="lfoto" accept="image/*" multiple hidden></label></div>
    ${luoghiDocs.length ? `<ul class="blist">${luoghiDocs.map((d, i) => `<li>📄 ${esc(d.name)} <small>(${Math.round(d.text.length / 1000)}k caratteri)</small><button class="bx" data-b="ldocdel" data-i="${i}" aria-label="Rimuovi ${esc(d.name)}">✕</button></li>`).join('')}</ul>` : ''}
    ${luoghiFoto.length ? `<div class="bthumbs">${luoghiFoto.map((f, i) => `<figure><img src="${f.url}" alt="${esc(f.name)}"><button class="bx" data-b="lfotodel" data-i="${i}" aria-label="Rimuovi foto ${esc(f.name)}">✕</button></figure>`).join('')}</div><p class="bsmall">Le foto servono solo durante la generazione: non vengono salvate nel progetto.</p>` : ''}</section>
    <section class="bcard"><div class="bnums">${stepper('numStanze', 'Stanze', 1, 6)}${stepper('numQuesiti', 'Enigmi per stanza', 1, 6)}${stepper('numOggetti', 'Oggetti per stanza', 2, 6)}</div></section>
    <section class="bcard"><div class="bgrid">${field('Autore', `<input type="text" data-c="autore" value="${esc(cfg.autore)}">`)}${field('Scuola / brand', `<input type="text" data-c="brand" value="${esc(cfg.brand)}">`)}${field('Link (canale, sito)', `<input type="url" data-c="linkCanale" value="${esc(cfg.linkCanale)}" placeholder="https://…">`)}${field('PIN area docente', `<input type="text" data-c="pinDocente" value="${esc(cfg.pinDocente)}">`)}</div></section>
    <div class="bactions">${ai ? `<button class="bbtn primary big" data-b="gen" ${genBusy ? 'disabled' : ''}>✨ Genera l'escape room con ${AI_NAME}</button>` : `<p class="bwarn">La generazione con ${AI_NAME} funziona aprendo il builder dentro ${AI_NAME}. Qui puoi creare la struttura vuota e compilarla a mano.</p>`}<button class="bbtn ghost" data-b="empty" ${genBusy ? 'disabled' : ''}>Crea struttura vuota da compilare</button>${genBusy ? '<button class="bbtn danger" data-b="stop">■ Interrompi</button>' : ''}</div>
    ${genLog.length ? `<section class="bcard"><h3>Avanzamento</h3><ul id="genLog" class="glog"></ul>${genBusy ? '<p class="bsmall">La generazione richiede in genere 1–3 minuti. Puoi lasciare aperta la pagina.</p>' : ''}</section>` : ''}`;
  } else if (bStep === 2) {
    main = `<h1>2. Struttura e testi</h1><p class="lead">Controlla e correggi tutto ciò che leggeranno gli studenti. Password finale: <b class="pw2">${esc(DATA.stanze.map(s => s.letteraFinale).join(''))}</b></p>
    <section class="bcard">${field('Titolo', `<input type="text" data-d="titolo" value="${esc(DATA.titolo)}">`)}${field('Introduzione (missione)', `<textarea rows="3" data-d="introduzione">${esc(DATA.introduzione)}</textarea>`)}${field('Testo della scena finale', `<textarea rows="2" data-d="testoFinale">${esc(DATA.testoFinale)}</textarea>`)}
    <div class="bgrid2">${field('Luogo della scena introduttiva', `<textarea rows="2" data-d="ambientazioneIntro" placeholder="Es. il limitare di una foresta all’alba">${esc(DATA.ambientazioneIntro || '')}</textarea>`)}${field('Luogo della scena finale', `<textarea rows="2" data-d="ambientazioneFinale" placeholder="Es. un antico cancello di pietra">${esc(DATA.ambientazioneFinale || '')}</textarea>`)}</div>
    ${capSample ? `<div><button class="bbtn ghost sm" data-b="reif" ${genBusy ? 'disabled' : ''}>🪄 Ricrea intro e finale in 3D</button></div>` : ''}</section>
    ${DATA.stanze.map((s, i) => `<section class="bcard room"><div class="rhead"><span class="rnum" style="background:${esc((s.paletteColori || [])[0] || '#4f46e5')}">${i + 1}</span><input type="text" class="rname" data-s="${i}" data-f="nome" value="${esc(s.nome)}" aria-label="Nome della stanza"><label class="rlet">Lettera<input type="text" maxlength="1" data-s="${i}" data-f="letteraFinale" value="${esc(s.letteraFinale)}"></label>${capSample ? `<button class="bbtn ghost sm" data-b="relay" data-i="${i}" ${genBusy ? 'disabled' : ''}>🪄 Ricrea l’ambientazione</button>` : ''}</div>
      ${field('Luogo da ricostruire in 3D', `<textarea rows="2" data-s="${i}" data-f="ambientazione" placeholder="Es. una radura nella foresta di notte, con un falò e le lucciole">${esc(s.ambientazione || '')}</textarea>`, 'Modifica la descrizione e premi «Ricrea l’ambientazione»: ${AI_NAME} ricostruisce la scena da capo.')}
      ${field('📚 Scheda del luogo (documentazione usata per costruire la scena)', `<textarea rows="4" data-s="${i}" data-f="schedaLuogo" placeholder="Misure, forme, materiali, colori ed elementi caratteristici del luogo. Puoi scriverla tu o farla preparare.">${esc(s.schedaLuogo || '')}</textarea>`, `Correggila se serve, poi premi «Ricrea l’ambientazione». ${capSample ? `<button class="bbtn ghost sm" data-b="schedaregen" data-i="${i}" ${genBusy ? 'disabled' : ''}>📋 Rifai la scheda</button>` : ''}`)}
      ${field('Regola didattica (mostrata nella scena)', `<textarea rows="2" data-s="${i}" data-f="regolaDidattica">${esc(s.regolaDidattica)}</textarea>`)}
      <div class="qgrid">${s.quesiti.map((q, k) => `<div class="qcard"><div class="qh"><b>#${k + 1}</b><input type="text" data-s="${i}" data-q="${k}" data-f="titolo" value="${esc(q.titolo)}" aria-label="Titolo enigma"><select data-s="${i}" data-q="${k}" data-f="tipo"><option value="aperta" ${q.tipo === 'aperta' ? 'selected' : ''}>Risposta aperta</option><option value="scelta_multipla" ${q.tipo === 'scelta_multipla' ? 'selected' : ''}>Scelta multipla</option><option value="esterno" ${q.tipo === 'esterno' ? 'selected' : ''}>Gioco esterno</option></select></div>
        ${q.tipo === 'esterno' ? `${field('Link del gioco (https)', `<input type="url" data-s="${i}" data-q="${k}" data-f="urlEsterno" value="${esc(q.urlEsterno || '')}" placeholder="https://learningapps.org/…">`)}${field('Codice che sblocca l’enigma successivo', `<input type="text" data-s="${i}" data-q="${k}" data-f="passwordSbloccoSuccessivo" value="${esc(q.passwordSbloccoSuccessivo || '')}">`)}` : `${field('Domanda', `<textarea rows="2" data-s="${i}" data-q="${k}" data-f="domanda">${esc(q.domanda)}</textarea>`)}
        ${q.tipo === 'scelta_multipla' ? field('Opzioni (una per riga)', `<textarea rows="3" data-s="${i}" data-q="${k}" data-f="opzioni">${esc((q.opzioni || []).join('\n'))}</textarea>`) : ''}
        ${field('Risposta corretta', `<input type="text" class="ok" data-s="${i}" data-q="${k}" data-f="rispostaCorretta" value="${esc(q.rispostaCorretta)}">`)}
        <div class="bgrid2">${field('Suggerimento', `<input type="text" data-s="${i}" data-q="${k}" data-f="suggerimento" value="${esc(q.suggerimento)}">`)}${field('Messaggio se sbaglia', `<input type="text" data-s="${i}" data-q="${k}" data-f="feedbackErrore" value="${esc(q.feedbackErrore)}">`)}</div>`}</div>`).join('')}</div>
      <p class="bsmall">Oggetti (${s.oggetti.length}): ${s.oggetti.map(o => esc(o.nome) + ' <em>(' + esc(RUOLI[o.ruolo] || o.ruolo) + ')</em>').join(' • ')} — ruoli, testi nascosti e posizioni si modificano nell’editor 3D.</p></section>`).join('')}
    <div class="bactions"><button class="bbtn primary big" data-b="step" data-n="3">Vai agli ambienti 3D →</button></div>`;
  } else if (bStep === 4) {
    main = `<h1>4. Prova ed esporta</h1><p class="lead">Gioca l’escape room come uno studente, salva il progetto e scarica il gioco da condividere.</p>
    <div class="bcards">
      <section class="bcard tile"><h3>▶ Prova</h3><p>Gioca dall’inizio in prima persona, con lucchetti e sequenza degli enigmi attivi.</p><button class="bbtn primary" data-b="playstart">Gioca dall’inizio</button></section>
      <section class="bcard tile"><h3>💾 Salva il progetto</h3><p>Salva tutto (testi, stanze, posizioni) in questo browser: lo ritrovi nel passaggio 1, in «Riprendi un progetto salvato». L’app si apre sempre vuota. Per non perderlo, scarica anche il file .json.</p><button class="bbtn primary" data-b="save">Salva su questo dispositivo</button></section>
      <section class="bcard tile"><h3>🎓 Gioco per gli studenti</h3><p>Un file HTML autonomo, senza builder né editor, con area docente protetta dal PIN. Si apre in qualunque browser con connessione a Internet; per smartphone e giroscopio caricalo su un sito HTTPS (Netlify Drop, Google Sites, Classroom).</p><button class="bbtn primary" data-b="exphtml" ${capDl ? '' : 'disabled'}>Scarica il gioco (.html)</button></section>
      <section class="bcard tile"><h3>📦 File di progetto</h3><p>Per fare una copia di sicurezza o riprendere il lavoro su un altro account.</p><div class="row"><button class="bbtn ghost" data-b="expjson" ${capDl ? '' : 'disabled'}>Scarica .json</button><label class="bbtn ghost">Apri .json<input type="file" accept=".json" data-b="impjson" hidden></label></div></section>
    </div>`;
  }
  B.innerHTML = `<div class="bwrap">${side}<main class="bmain">${main}</main></div>`;
  renderGenLog();
}
function onBuilderClick(e) {
  const b = e.target.closest('[data-b]'); if (!b || b.disabled) return; const a = b.dataset.b;
  if (a === 'step') goStep(+b.dataset.n);
  else if (a === 'loadsv') loadSaved(b.dataset.id); else if (a === 'delsv') deleteSaved(b.dataset.id);
  else if (a === 'play') { closeBuilder(); renderUI(); }
  else if (a === 'playstart') { closeBuilder(); progress = freshProgress(); escapeCompleted = false; teacherUnlocked = false; viewMode = 'fp'; modalState = { type: 'intro' }; setScene('intro'); }
  else if (a === 'inc' || a === 'dec') { const k = b.dataset.k; const lim = { numStanze: [1, 6], numQuesiti: [1, 6], numOggetti: [2, 6] }[k]; cfg[k] = clamp(cfg[k] + (a === 'inc' ? 1 : -1), lim[0], lim[1]); renderBuilder(); }
  else if (a === 'gen') generateAll(); else if (a === 'stop') { if (genCtl) genCtl.abort(); }
  else if (a === 'empty') createEmpty();
  else if (a === 'matdel') { matFile = null; renderBuilder(); }
  else if (a === 'ldocdel') { luoghiDocs.splice(+b.dataset.i, 1); renderBuilder(); } else if (a === 'lfotodel') { luoghiFoto.splice(+b.dataset.i, 1); renderBuilder(); }
  else if (a === 'schedaregen') rifaiScheda(+b.dataset.i);
  else if (a === 'relay') regenRoomLayout(+b.dataset.i); else if (a === 'reif') regenIntroFinale();
  else if (a === 'save') saveProject(); else if (a === 'exphtml') exportStudentHtml(); else if (a === 'expjson') exportProjectJson();
}
async function onBuilderChange(e) {
  if (e.target.dataset && e.target.dataset.g) { try { localStorage.setItem(e.target.dataset.g === 'key' ? GKEY : GMODEL, e.target.value.trim()); } catch (er) { } return; }
  const el = e.target;
  if (el.type === 'file' && e.type !== 'change') return;
  if (el.dataset.b === 'ldoc' && el.files) { for (const f of el.files) { try { const text = (await readMaterial(f)).replace(/\s+\n/g, '\n').trim(); if (text) luoghiDocs.push({ name: f.name, text: text.slice(0, 40000) }); } catch (er) { toast('Non riesco a leggere «' + f.name + '».'); } } el.value = ''; renderBuilder(); return; }
  if (el.dataset.b === 'lfoto' && el.files) { for (const f of el.files) { if (luoghiFoto.length >= 8) { toast('Al massimo 8 foto.'); break; } try { luoghiFoto.push(await shrinkPhoto(f)); } catch (er) { toast('Non riesco a leggere la foto «' + f.name + '».'); } } el.value = ''; renderBuilder(); return; }
  if (el.dataset.b === 'mat' && el.files && el.files[0]) { const f = el.files[0]; toast('Lettura di «' + f.name + '»…'); try { const text = (await readMaterial(f)).replace(/\s+\n/g, '\n').trim(); if (!text) throw new Error('vuoto'); matFile = { name: f.name, text }; } catch (er) { toast('Non riesco a leggere il file: copia il testo negli argomenti.'); } renderBuilder(); return; }
  if (el.dataset.b === 'impjson' && el.files && el.files[0]) { importProjectJson(el.files[0]); return; }
  if (el.dataset.c) { cfg[el.dataset.c] = el.value; if (['autore', 'brand', 'linkCanale', 'pinDocente'].includes(el.dataset.c)) { const map = { pinDocente: 'pinDocente' }; DATA[map[el.dataset.c] || el.dataset.c] = el.value; DATA.config = cfg; } return; }
  if (el.dataset.d) { DATA[el.dataset.d] = el.value; if (el.dataset.d === 'titolo') document.title = el.value; return; }
  if (el.dataset.s != null) {
    const s = DATA.stanze[+el.dataset.s]; const f = el.dataset.f;
    if (el.dataset.q != null) { const q = s.quesiti[+el.dataset.q]; if (f === 'opzioni') q.opzioni = el.value.split('\n').map(x => x.trim()).filter(Boolean); else q[f] = el.value; if (f === 'tipo' && e.type === 'change') renderBuilder(); }
    else { s[f] = f === 'letteraFinale' ? el.value.toUpperCase().slice(0, 1) : el.value; if (f === 'letteraFinale' && e.type === 'change') renderBuilder(); }
  }
}
$('builder').addEventListener('click', onBuilderClick);
$('builder').addEventListener('input', onBuilderChange);
$('builder').addEventListener('change', onBuilderChange);
