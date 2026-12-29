import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { useSpotlight } from './useSpotlight.js';
import { APPLE_EASE } from '../utils/osu.js';

const MODES = [
  { id: 'wins', label: 'Más premios' },
  { id: 'podiums', label: 'Más podios' },
  { id: 'points', label: 'Más puntos' },
];

export function HallOfFame({ hallOfFame, onSelectPlayer }) {
  const [mode, setMode] = useState('wins');
  const onMove = useSpotlight();

  const sorted = useMemo(() => {
    const list = [...hallOfFame];
    if (mode === 'podiums') {
      list.sort((a, b) => b.totalPodiums - a.totalPodiums || b.totalWins - a.totalWins || b.totalPoints - a.totalPoints);
    } else if (mode === 'points') {
      list.sort((a, b) => b.totalPoints - a.totalPoints || b.totalWins - a.totalWins);
    } else {
      list.sort((a, b) => b.totalWins - a.totalWins || b.totalPodiums - a.totalPodiums || b.totalPoints - a.totalPoints);
    }
    return list.filter(p => (mode === 'wins' ? p.totalWins > 0 : mode === 'podiums' ? p.totalPodiums > 0 : p.totalPoints > 0));
  }, [hallOfFame, mode]);

  const top3 = sorted.slice(0, 3);
  const rest = mode === 'wins' ? sorted.slice(3) : sorted.slice(3, 15);

  const metricOf = p =>
    mode === 'wins'
      ? { value: p.totalWins, unit: p.totalWins === 1 ? 'premio' : 'premios' }
      : mode === 'podiums'
      ? { value: p.totalPodiums, unit: p.totalPodiums === 1 ? 'podio' : 'podios' }
      : { value: p.totalPoints, unit: 'puntos' };

  return (
    <section id="hall-of-fame" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow" style={{ color: 'var(--pink)' }}>
              <span className="section-dot" style={{ background: 'var(--pink)' }} />
              <span>Salón de la Fama</span>
            </div>
            <h2 className="section-title">
              Más <em className="grad-gold">premiados.</em>
            </h2>
            <p className="section-sub">
              Suma total entre las 29 categorías de jugadores (se excluye Mejor Mapa). Toca a cualquiera para ver su historial completo.
            </p>
          </div>

          <div className="segmented" role="tablist" aria-label="Ordenar salón de la fama">
            {MODES.map(m => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={`seg-btn ${active ? 'active' : ''}`}
                  onClick={() => setMode(m.id)}
                >
                  {active && (
                    <motion.span
                      layoutId="hofTab"
                      className="seg-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hof-top3">
          {top3.map((p, idx) => {
            const place = idx + 1;
            const m = metricOf(p);
            const medalLabel = place === 1 ? '1er lugar' : place === 2 ? '2do lugar' : '3er lugar';
            return (
              <motion.button
                key={`${mode}-${p.key}`}
                type="button"
                className={`glass-card hof-hero-card place-${place}`}
                style={{
                  '--spotlight':
                    place === 1
                      ? 'rgba(255, 204, 77, 0.22)'
                      : place === 2
                      ? 'rgba(214, 220, 234, 0.16)'
                      : 'rgba(232, 150, 95, 0.18)',
                }}
                onMouseMove={onMove}
                onClick={() => onSelectPlayer(p.key)}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: idx * 0.06, ease: APPLE_EASE }}
              >
                <span className="hof-medal">{medalLabel}</span>
                <Avatar entry={p} size={place === 1 ? 104 : 88} />
                <div>
                  <h3 className="hof-hero-name">{p.name}</h3>
                  <div className="hof-hero-sub tabular">
                    {p.rank ? `#${p.rank} PA` : 'Comunidad'}
                    {p.pp ? ` · ${p.pp} pp` : ''}
                  </div>
                </div>
                <div className="hof-stat-big tabular">
                  {m.value}{' '}
                  <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--muted)' }}>
                    {m.unit}
                  </span>
                </div>
                <div className="hof-stat-row tabular">
                  <span>
                    <Trophy size={12} style={{ verticalAlign: -1, color: 'var(--gold)' }} /> {p.totalWins}
                  </span>
                  <span>·</span>
                  <span>{p.totalPodiums} podios</span>
                  <span>·</span>
                  <span>{p.totalPoints} pts</span>
                </div>
              </motion.button>
            );
          })}
        </div>

        <div className="hof-rest-grid">
          {rest.map((p, idx) => {
            const m = metricOf(p);
            return (
              <motion.button
                key={`${mode}-${p.key}`}
                type="button"
                className="glass-card hof-mini"
                onMouseMove={onMove}
                onClick={() => onSelectPlayer(p.key)}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.45, delay: Math.min(idx * 0.03, 0.25), ease: APPLE_EASE }}
              >
                <span className="hof-mini-rank tabular">{idx + 4}</span>
                <Avatar entry={p} size={42} />
                <div className="hof-mini-info">
                  <b>{p.name}</b>
                  <small className="tabular">
                    {p.totalWins}W · {p.totalPodiums}P · {p.totalPoints} pts
                  </small>
                </div>
                <div className="hof-mini-score tabular">
                  <b>{m.value}</b>
                  <small>{m.unit}</small>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
