import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Crown, Trophy, ChevronRight } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { APPLE_EASE } from '../utils/osu.js';

export function PotySpotlight({ potyCat, prideCat, hofRecord, onSelectPlayer }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const glowScale = useTransform(scrollYProgress, [0.1, 0.5, 0.9], [0.72, 1.18, 0.9]);
  const glowOpacity = useTransform(scrollYProgress, [0.05, 0.35, 0.8], [0.2, 0.95, 0.35]);
  const ringScale = useTransform(scrollYProgress, [0.12, 0.45, 0.85], [0.88, 1.02, 0.96]);
  const textY = useTransform(scrollYProgress, [0.12, 0.48], [46, 0]);

  const winner = potyCat?.entries?.[0];
  if (!winner) return null;

  const prideWinner = prideCat?.entries?.[0];
  const quotes = (prideWinner?.id === winner.id ? prideWinner?.notes : []) || [];
  const wins = hofRecord?.wins || [];

  return (
    <section id="poty" ref={ref} className="poty-scroll">
      <div className="poty-sticky">
        <motion.div
          className="poty-glow"
          style={{ scale: glowScale, opacity: glowOpacity }}
          aria-hidden="true"
        />

        <div className="poty-stage">
          <motion.div className="poty-portrait-col" style={{ scale: ringScale }}>
            <div className="poty-badge">
              <Crown size={14} />
              <span>Player of the Year 2026</span>
            </div>

            <div className="poty-ring">
              <div className="poty-ring-inner">
                <Avatar entry={winner} size={256} className="poty-avatar" />
              </div>
            </div>

            <div className="poty-rank-pill tabular">
              {hofRecord?.rank ? `#${hofRecord.rank} PA` : 'Top Panamá'}
              {hofRecord?.pp ? ` · ${hofRecord.pp} pp` : ''}
              {hofRecord?.acc ? ` · ${hofRecord.acc}` : ''}
            </div>
          </motion.div>

          <motion.div className="poty-copy" style={{ y: textY }}>
            <h2>
              <em className="grad-gold">{winner.name}</em>
            </h2>
            <p className="poty-kicker">
              El jugador más destacado del año en osu! Panamá.
            </p>

            <div className="poty-metrics">
              <div className="poty-metric">
                <b className="tabular">{winner.points}</b>
                <small>Puntos POTY</small>
              </div>
              <div className="poty-metric">
                <b className="tabular">{winner.votes}</b>
                <small>Votos</small>
              </div>
              <div className="poty-metric">
                <b className="tabular">{winner.firsts}×</b>
                <small>1er lugar</small>
              </div>
              <div className="poty-metric">
                <b className="tabular" style={{ color: 'var(--gold)' }}>
                  {wins.length}
                </b>
                <small>Premios 2026</small>
              </div>
            </div>

            {wins.length > 0 && (
              <>
                <p className="poty-wins-label">Todos sus títulos ({wins.length})</p>
                <div className="poty-wins">
                  {wins.map((w, idx) => (
                    <motion.span
                      key={w.catId}
                      className="win-chip"
                      initial={{ opacity: 0, y: 12 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.3 }}
                      transition={{ duration: 0.45, delay: idx * 0.04, ease: APPLE_EASE }}
                    >
                      <Trophy size={12} />
                      {w.catName}
                    </motion.span>
                  ))}
                </div>
              </>
            )}

            {quotes.length > 0 && (
              <div className="poty-quotes">
                {quotes.slice(0, 3).map((q, i) => (
                  <p key={i} className="poty-quote">
                    “{q}”
                  </p>
                ))}
              </div>
            )}

            {hofRecord && (
              <button
                type="button"
                className="btn-pill gold"
                onClick={() => onSelectPlayer(hofRecord.key)}
              >
                Ver perfil completo de {winner.name}
                <ChevronRight size={17} />
              </button>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
