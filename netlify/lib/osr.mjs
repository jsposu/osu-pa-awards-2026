// Lectura de replays de osu! (.osr): cabecera + frames comprimidos con LZMA.

// ---------- decodificador LZMA ("LZMA alone": 5 bytes de propiedades + 8 de tamaño) ----------
export function lzmaDecode(buf) {
  if (buf.length < 13) throw new Error('lzma: datos muy cortos');
  let d = buf[0];
  if (d >= 9 * 5 * 5) throw new Error('lzma: propiedades inválidas');
  const lc = d % 9; d = (d / 9) | 0;
  const lp = d % 5, pb = (d / 5) | 0;
  let dictSize = buf[1] | buf[2] << 8 | buf[3] << 16 | buf[4] << 24;
  dictSize = Math.max(4096, dictSize >>> 0);
  let unpackSize = 0, known = false;
  for (let i = 0; i < 8; i++) if (buf[5 + i] !== 0xff) known = true;
  if (known) for (let i = 7; i >= 0; i--) unpackSize = unpackSize * 256 + buf[5 + i];
  const MAX = 64 * 1024 * 1024;
  if (known && unpackSize > MAX) throw new Error('lzma: demasiado grande');

  // decodificador de rango
  let pos = 13, range = 0xffffffff, code = 0;
  const byte = () => (pos < buf.length ? buf[pos++] : 0);
  if (byte() !== 0) throw new Error('lzma: rango inválido');
  for (let i = 0; i < 4; i++) code = (code << 8 | byte()) >>> 0;
  const norm = () => { if (range < 0x1000000) { range = (range << 8) >>> 0; code = (code << 8 | byte()) >>> 0; } };
  const bit = (probs, i) => {
    const p = probs[i], bound = (range >>> 11) * p;
    let b;
    if (code < bound) { range = bound; probs[i] = p + ((2048 - p) >>> 5); b = 0; }
    else { range -= bound; code -= bound; probs[i] = p - (p >>> 5); b = 1; }
    range >>>= 0; code >>>= 0; norm();
    return b;
  };
  const direct = n => {
    let r = 0;
    while (n--) { range >>>= 1; let t = 0; if (code >= range) { code -= range; t = 1; } r = (r << 1 | t) >>> 0; norm(); }
    return r;
  };
  const P = n => new Uint16Array(n).fill(1024);
  const tree = (probs, off, bits) => { let m = 1; for (let i = 0; i < bits; i++) m = m << 1 | bit(probs, off + m); return m - (1 << bits); };
  const treeRev = (probs, off, bits) => { let m = 1, s = 0; for (let i = 0; i < bits; i++) { const b = bit(probs, off + m); m = m << 1 | b; s |= b << i; } return s; };
  const lenCoder = () => ({ choice: P(2), low: P(16 << 3), mid: P(16 << 3), high: P(256) });
  const lenDecode = (L, ps) => {
    if (!bit(L.choice, 0)) return tree(L.low, ps << 3, 3);
    if (!bit(L.choice, 1)) return 8 + tree(L.mid, ps << 3, 3);
    return 16 + tree(L.high, 0, 8);
  };

  const lit = P(0x300 << (lc + lp));
  const isMatch = P(12 << 4), isRep = P(12), isRepG0 = P(12), isRepG1 = P(12), isRepG2 = P(12), isRep0Long = P(12 << 4);
  const posSlot = P(4 << 6), posDec = P(115), align = P(16);
  const lenD = lenCoder(), repLenD = lenCoder();

  let out = new Uint8Array(known ? unpackSize : 1 << 16), n = 0;
  const put = b => {
    if (n >= out.length) { if (out.length >= MAX) throw new Error('lzma: demasiado grande'); const o = new Uint8Array(out.length * 2); o.set(out); out = o; }
    out[n++] = b;
  };
  const back = dist => out[n - dist - 1];

  let state = 0, r0 = 0, r1 = 0, r2 = 0, r3 = 0;
  const pbMask = (1 << pb) - 1, lpMask = (1 << lp) - 1;
  while (!known || n < unpackSize) {
    const ps = n & pbMask;
    if (!bit(isMatch, (state << 4) + ps)) {
      const prev = n > 0 ? out[n - 1] : 0;
      const off = 0x300 * (((n & lpMask) << lc) + (prev >>> (8 - lc)));
      let sym = 1;
      if (state >= 7) {
        let mb = back(r0);
        do {
          const m = (mb >>> 7) & 1; mb <<= 1;
          const b = bit(lit, off + ((1 + m) << 8) + sym);
          sym = sym << 1 | b;
          if (m !== b) break;
        } while (sym < 0x100);
      }
      while (sym < 0x100) sym = sym << 1 | bit(lit, off + sym);
      put(sym & 0xff);
      state = state < 4 ? 0 : state < 10 ? state - 3 : state - 6;
      continue;
    }
    let len;
    if (bit(isRep, state)) {
      if (n === 0) throw new Error('lzma: datos inválidos');
      if (!bit(isRepG0, state)) {
        if (!bit(isRep0Long, (state << 4) + ps)) { state = state < 7 ? 9 : 11; put(back(r0)); continue; }
      } else {
        let dist;
        if (!bit(isRepG1, state)) dist = r1;
        else { if (!bit(isRepG2, state)) dist = r2; else { dist = r3; r3 = r2; } r2 = r1; }
        r1 = r0; r0 = dist;
      }
      len = lenDecode(repLenD, ps);
      state = state < 7 ? 8 : 11;
    } else {
      r3 = r2; r2 = r1; r1 = r0;
      len = lenDecode(lenD, ps);
      state = state < 7 ? 7 : 10;
      const slot = tree(posSlot, Math.min(len, 3) << 6, 6);
      if (slot < 4) r0 = slot;
      else {
        const bits = (slot >>> 1) - 1;
        let dist = ((2 | (slot & 1)) << bits) >>> 0;
        if (slot < 14) dist = (dist + treeRev(posDec, dist - slot, bits)) >>> 0;
        else {
          dist = (dist + (direct(bits - 4) << 4)) >>> 0;
          dist = (dist + treeRev(align, 0, 4)) >>> 0;
        }
        r0 = dist;
        if (r0 === 0xffffffff) break; // marca de fin
      }
      if (r0 >= n || r0 >= dictSize) throw new Error('lzma: distancia inválida');
    }
    len += 2;
    while (len-- > 0 && (!known || n < unpackSize)) put(back(r0));
  }
  return out.subarray(0, n);
}

// ---------- .osr ----------
export function parseOsr(buf) {
  let p = 0;
  const u8 = () => buf[p++];
  const u16 = () => { const v = buf[p] | buf[p + 1] << 8; p += 2; return v; };
  const i32 = () => { const v = buf[p] | buf[p + 1] << 8 | buf[p + 2] << 16 | buf[p + 3] << 24; p += 4; return v; };
  const i64 = () => { const lo = i32() >>> 0, hi = i32(); return hi * 4294967296 + lo; };
  const uleb = () => { let r = 0, s = 0, b; do { b = u8(); r += (b & 0x7f) * 2 ** s; s += 7; } while (b & 0x80); return r; };
  const str = () => { const t = u8(); if (t === 0) return ''; if (t !== 0x0b) throw new Error('osr: texto inválido'); const len = uleb(); const s = Buffer.from(buf.subarray(p, p + len)).toString('utf8'); p += len; return s; };

  const mode = u8();
  const version = i32();
  const beatmapMd5 = str(), player = str(); str(); // md5 del replay
  const c300 = u16(), c100 = u16(), c50 = u16(), geki = u16(), katu = u16(), miss = u16();
  const score = i32(), combo = u16(), perfect = u8(), mods = i32();
  str(); // barra de vida
  i64(); // fecha
  const len = i32();
  if (len <= 0 || p + len > buf.length) throw new Error('osr: sin frames');
  const text = Buffer.from(lzmaDecode(buf.subarray(p, p + len))).toString('latin1');

  // frames "w|x|y|z": w = ms desde el frame anterior, z = teclas
  const frames = [];
  let t = 0;
  for (const part of text.split(',')) {
    const [w, x, y, z] = part.split('|');
    if (z === undefined) continue;
    const dt = +w;
    if (dt === -12345) continue; // semilla de RNG
    t += dt;
    if (!Number.isFinite(t)) continue;
    frames.push([t, +(+x).toFixed(1), +(+y).toFixed(1), +z | 0]);
  }
  return { mode, version, beatmapMd5, player, c300, c100, c50, geki, katu, miss, score, combo, perfect: !!perfect, mods, frames };
}
