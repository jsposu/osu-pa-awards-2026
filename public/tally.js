import { POINTS, PLAYERS, ALL_CATS } from './awards.js';

const RANK = new Map(PLAYERS.map(p => [p.id, p.rank]));

// 1ª opción = 3 pts, 2ª = 2, 3ª = 1. Desempate: más 1ª opciones, luego más votos.
export function tally(ballots) {
  const maps = Object.fromEntries(ALL_CATS.map(c => [c.id, new Map()]));
  for (const b of ballots) {
    for (const [catId, list] of Object.entries(b.picks || {})) {
      const m = maps[catId];
      if (!m) continue;
      list.forEach((p, i) => {
        const key = p.map ? `m${p.map}` : p.id ? `u${p.id}` : `n:${p.name.toLowerCase()}`;
        const row = m.get(key) || { id: p.id || null, map: p.map || null, mapper: p.mapper || null, title: p.title || null, artist: p.artist || null, name: p.name, points: 0, votes: 0, firsts: 0, rank: RANK.get(p.id) || null, clips: [], notes: [] };
        row.points += POINTS[i] || 0;
        row.votes += 1;
        if (i === 0) row.firsts += 1;
        if (p.note) row.notes.push(p.note);
        if (p.clip) {
          const c = row.clips.find(x => x.url === p.clip);
          c ? c.count++ : row.clips.push({ url: p.clip, count: 1 });
        }
        m.set(key, row);
      });
    }
  }
  const out = {};
  for (const [catId, m] of Object.entries(maps)) {
    for (const row of m.values()) row.clips.sort((a, b) => b.count - a.count);
    out[catId] = [...m.values()].sort((a, b) =>
      b.points - a.points || b.firsts - a.firsts || b.votes - a.votes || a.name.localeCompare(b.name));
  }
  return out;
}
