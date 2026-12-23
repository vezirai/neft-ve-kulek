/* ---------- səhifənin içində işləyən bot: tərəfin bir əmri (öz təsadüfi ədədləri ilə) ---------- */
export const BOT = `(() => {
  const G = Game._dbg, T = 32;
  let s = 1;
  const R = () => (s = (s * 48271) % 2147483647) / 2147483647, pick = a => a[(R() * a.length) | 0];
  window.botSeed = v => (s = v);
  window.bot = t => {
    const S = G.S, pl = S.P[t], out = [], L = Game.LIST[S.fac[t]];
    const mine = S.ents.filter(e => !e.dead && e.team === t), foe = S.ents.filter(e => !e.dead && e.team !== t),
      us = mine.filter(e => e.cat === 'u'), bs = mine.filter(e => e.cat === 'b'), hq = bs.find(b => b.type === 'hq');
    const mcv = us.find(u => u.type === 'mcv');
    if (mcv) out.push(R() < 0.7 ? { k: 'dep', id: mcv.id } : { k: 'mv', ids: [mcv.id], x: mcv.x + (R() - 0.5) * 200, y: mcv.y + (R() - 0.5) * 200 });
    if (hq && !pl.bq) out.push({ k: 'bld', b: L.b.find(b => !bs.some(q => q.type === b)) || pick(L.b) });
    if (hq && pl.bq && pl.bq.done)
      for (let i = 0; i < 8; i++) out.push({ k: 'plc', b: pl.bq.type, x: hq.tx + Math.round((R() - 0.5) * 22), y: hq.ty + Math.round((R() - 0.5) * 22) });
    for (let i = 0; i < 2; i++) out.push({ k: 'trn', u: pick(L.u) });
    const grp = us.filter(u => u.type !== 'harv' && u.type !== 'mcv' && R() < 0.4).map(u => u.id), q = R();
    if (grp.length && foe.length) {
      const e = pick(foe), c = us.find(u => Game.U[u.type].cargo);
      if (q < 0.45) out.push({ k: 'mv', ids: grp, x: e.x, y: e.y, a: 1 });
      else if (q < 0.6) out.push({ k: 'atk', ids: grp, id: e.id });
      else if (q < 0.7) out.push({ k: 'mv', ids: grp, x: R() * 2048, y: R() * 1536 });
      else if (q < 0.75) out.push({ k: 'bak', ids: grp });
      else if (q < 0.85 && c) out.push({ k: 'brd', ids: grp, id: c.id });
      else if (q < 0.9) out.push({ k: 'unl', ids: us.map(u => u.id) });
      else if (S.PTS.length) { const p = pick(S.PTS); out.push({ k: 'mv', ids: grp, x: (p.x ?? p[0]), y: (p.y ?? p[1]), a: 1 }); }
      if (pl.sup) out.push({ k: 'sup', x: e.x, y: e.y });
    }
    if (bs.length && R() < 0.15) {
      const b = pick(bs);
      out.push(pick([{ k: 'rep', id: b.id, on: true }, { k: 'rly', id: b.id, x: R() * 2048, y: R() * 1536 }, { k: 'rel', id: b.id, x: b.tx + 3, y: b.ty + 1 }, { k: 'tup', on: true }]));
    }
    if (R() < 0.05) out.push(pick([null, 5, { k: 'zz' }, { k: 'mv', ids: 'x', x: 1, y: 1 }, { k: 'atk', ids: [1, 2], id: {} }, { k: 'plc', b: 'hq', x: 1e9, y: 1 }, { k: 'trn', u: '__proto__' }, { k: 'constructor' }]));
    return out;
  };
})()`;
