import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, Play, Trophy } from 'lucide-react';
import { APPLE_EASE, formatNumber } from '../utils/osu.js';

export function Hero({ meta, onNavigate }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  });

  // Beat 1: Title keynote entrance & scroll exit
  const beat1Opacity = useTransform(scrollYProgress, [0, 0.34, 0.48], [1, 1, 0]);
  const beat1Scale = useTransform(scrollYProgress, [0, 0.48], [1, 0.88]);
  const beat1Y = useTransform(scrollYProgress, [0, 0.48], [0, -70]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.14], [1, 0]);

  // Beat 2: Apple keynote numbers reveal
  const beat2Opacity = useTransform(scrollYProgress, [0.42, 0.58, 0.92, 1], [0, 1, 1, 0.88]);
  const beat2Scale = useTransform(scrollYProgress, [0.42, 0.62], [0.92, 1]);
  const beat2Y = useTransform(scrollYProgress, [0.42, 0.62], [60, 0]);

  const stats = [
    { value: formatNumber(meta.votersCount), label: 'Votantes', color: '#ff66aa' },
    { value: formatNumber(meta.categoriesCount), label: 'Categorías', color: '#6ea2ff' },
    { value: formatNumber(meta.totalPicks), label: 'Votos totales', color: '#ffcc4d' },
    { value: formatNumber(meta.playsCount), label: 'PP Plays', color: '#4de0a9' },
  ];

  return (
    <section id="inicio" ref={ref} className="hero-scroll">
      <div className="hero-sticky">
        <motion.div
          className="hero-beat"
          style={{ opacity: beat1Opacity, scale: beat1Scale, y: beat1Y }}
        >
          <motion.div
            className="hero-logo-wrap"
            initial={{ opacity: 0, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: APPLE_EASE }}
          >
            <div className="hero-logo-halo" aria-hidden="true" />
            <img src="./logo.png" alt="osu! Panamá" className="hero-logo" />
          </motion.div>

          <motion.div
            className="eyebrow"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.12, ease: APPLE_EASE }}
          >
            <span className="flag" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>osu!standard · Panamá · Edición 2026</span>
          </motion.div>

          <motion.h1
            className="hero-title"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.2, ease: APPLE_EASE }}
          >
            Awards <em className="grad-panama">2026.</em>
          </motion.h1>

          <motion.p
            className="hero-sub"
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.85, delay: 0.3, ease: APPLE_EASE }}
          >
            Los ganadores oficiales de osu! Panamá, elegidos por la comunidad.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.38, ease: APPLE_EASE }}
          >
            <button
              type="button"
              className="btn-pill primary"
              onClick={() => onNavigate('poty')}
            >
              <Trophy size={17} />
              Explorar ganadores
            </button>
            <button
              type="button"
              className="btn-pill ghost"
              onClick={() => onNavigate('pp-plays')}
            >
              <Play size={16} fill="currentColor" />
              Ver PP Plays
            </button>
          </motion.div>

          <motion.div className="scroll-cue" style={{ opacity: cueOpacity }} aria-hidden="true">
            <div className="scroll-cue-line">
              <div className="scroll-cue-dot" />
            </div>
            <span>Desliza</span>
          </motion.div>
        </motion.div>

        <motion.div
          className="hero-beat"
          style={{ opacity: beat2Opacity, scale: beat2Scale, y: beat2Y }}
        >
          <span className="stats-eyebrow">Resumen de la votación</span>
          <h2 className="stats-title">
            Un año completo.<br />
            <em className="grad-panama">En números.</em>
          </h2>
          <div className="stats-grid">
            {stats.map((s, idx) => (
              <div key={s.label} className="stat-tile">
                <span className="stat-num" style={{ color: s.color }}>
                  {s.value}
                </span>
                <span className="stat-label">{s.label}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            className="btn-pill ghost"
            style={{ marginTop: 32 }}
            onClick={() => onNavigate('poty')}
          >
            <ArrowDown size={16} />
            Conocer al MVP
          </button>
        </motion.div>
      </div>
    </section>
  );
}
