/* Əsas sabitlər, köməkçilər və oyun vəziyyəti. */

import { B, CAPS, DEF_FIELDS, DIFF, FAC, HQI, MULT, POPU, U } from './data/rules.js';
import { S } from './state.js';

export const T = 32,
  MW = 64,
  MH = 48,
  WW = MW * T,
  WH = MH * T,
  N = MW * MH,
  STEP = 1 / 60,
  CAP = 500;
export const $ = id => document.getElementById(id);
export const cv = $('gameCv'),
  ctx = cv.getContext('2d', { alpha: false }), // render() bütün kanvası örtür
  mini = $('mini'),
  mctx = mini.getContext('2d');
S.fac = ['green', 'iron'];
S.me = 0; // bu telefonun tərəfi (onlayn döyüşdə 0 və ya 1); simulyasiya bunu oxumamalıdır
S.NET = null; // onlayn döyüş (net.js); tək oyunda null
/** Bu tərəfi insan idarə edir (onlayn döyüşdə hər iki tərəf). */
export const human = t => t === 0 || !!S.NET;
export const col = t => FAC[S.fac[t]];
S.META = null;
S.SKM = false;
export const popOf = k => POPU[k] ?? (U[k].arm === 'inf' ? 1 : 2);
export function popUsed(t) {
  let n = 0;
  for (const e of S.ents)
    if (!e.dead && e.team === t && e.cat === 'u') {
      n += popOf(e.type);
      if (e.pass) for (const p of e.pass) n += popOf(p.type);
    }
  for (const k in S.P[t].q) for (const q of S.P[t].q[k]) n += popOf(q.type);
  return n;
}
export const popCap = t => CAPS[(S.P[t].tier || 1) - 1],
  hqInc = t => (S.SKM ? HQI[(S.P[t].tier || 1) - 1] : 3),
  ROM = ['', 'I', 'II', 'III'];
export function nameOf(k, team) {
  const f = S.fac[team];
  if (k === 'power') return f === 'iron' ? 'Neft generatoru' : 'Külək stansiyası';
  if (k === 'super') return f === 'iron' ? 'Raket silosu' : 'Tornado generatoru';
  return (B[k] || U[k]).n;
}
export const armOf = e => (e.cat === 'b' ? 'bld' : U[e.type].arm),
  wpnOf = s => (s.cat === 'u' ? U[s.type] : B[s.type]).wpn,
  canHit = (s, e) => !!wpnOf(s) && MULT[wpnOf(s)][armOf(e)] > 0;
S.PB = [48, 36];
S.EB = [9, 7];
S.FIELDS = DEF_FIELDS;
S.CUSTOM = null;
S.MS = null;
S.cine = null;
S.WX = {};
S.nightC = null;
S.wxNode = null;
export const ter = new Uint8Array(N),
  res = new Uint16Array(N),
  res0 = new Uint16Array(N),
  occ = new Int32Array(N),
  vis = new Uint8Array(N),
  expl = new Uint8Array(N);
S.resTiles = [];
S.terrC = null;
S.props = []; // xəritə bəzəkləri (sprite rejimində): { k, v, x, y, a? }
S.propSprites = false;
S.miniT = null;
export const fogC = document.createElement('canvas');
fogC.width = MW;
fogC.height = MH;
export const fctx = fogC.getContext('2d'),
  fimg = fctx.createImageData(MW, MH);
S.matchSeed = 0;
S.ents = [];
S.nid = 1;
S.P = [];
S.sel = [];
S.time = 0;
S.running = false;
S.paused = false;
S.over = false;
S.D = DIFF[1];
S.AI = {};
S.dirty = false;
export let byId = new Map(),
  cam = { x: 0, y: 0, z: 1 };
S.fx = [];
S.proj = [];
S.scorch = [];
S.coast = [];
S.deposits = [];
S.pings = [];
S.specials = [];
S.targeting = false;
S.vetT = -99;
S.placing = null;
S.relocB = 0; // köçürülən binanın id-si (S.placing ilə birlikdə)
S.amode = false;
S.boxMode = false;
S.hover = { x: 0, y: 0 };
S.dragBox = null;
S.mouseAt = null;
S.lastClick = { t: 0, type: '' };
export let keys = {};
S.ecoT = 0;
S.VW = 0;
S.VH = 0;
S.dpr = 1;
S.last = 0;
S.acc = 0;
S.visT = 0;
S.aiT = 0;
S.endT = 0;
S.uiT = 0;
S.miniTT = 0;
S.smT = 0;
S.alertT = -99;
S.harvAlertT = -99;
S.readyT = -99;
S.stats = { built: 0, lost: 0, killed: 0 };
export const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH,
  I = (x, y) => y * MW + x;
S.NAV = false;
export const pass = (x, y) => {
  if (!inb(x, y)) return false;
  const t = ter[I(x, y)];
  if (S.NAV === 'amph') return (t <= 2 || t === 4) && !occ[I(x, y)];
  return S.NAV ? t === 2 || t === 4 : (t < 2 || t === 4) && !occ[I(x, y)];
};
/** Yol tapma rejimi: quru (false), dəniz (true), suda-quruda (hoverkraft: 'amph'). */
export const navOf = k => (U[k].amph ? 'amph' : !!U[k].nav);
export const passW = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH && pass((x / T) | 0, (y / T) | 0);
export const collide = (a, b) =>
  !!U[a.type].fly === !!U[b.type].fly &&
  !!U[a.type].nav === !!U[b.type].nav &&
  !(a.ghost > 0 || b.ghost > 0) &&
  !(a.team === b.team && (a.type === 'harv' || b.type === 'harv'));
export const adiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const turn = (a, b, m) => {
  const d = adiff(a, b);
  return Math.abs(d) <= m ? b : a + Math.sign(d) * m;
};
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const fmt = s => {
  s = Math.floor(s);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
};
export function rng(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
export function vnoise(seed) {
  const r = rng(seed),
    G = new Float32Array(20 * 16);
  for (let i = 0; i < G.length; i++) G[i] = r();
  const g = (a, b) => G[Math.min(15, Math.max(0, b)) * 20 + Math.min(19, Math.max(0, a))],
    s = t => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = s(x - xi),
      yf = s(y - yi),
      a = g(xi, yi),
      b = g(xi + 1, yi),
      c = g(xi, yi + 1),
      d = g(xi + 1, yi + 1);
    return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
  };
}
