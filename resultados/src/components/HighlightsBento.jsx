import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Film, Flag, Music2, Sparkles, Star, Trophy, Pause } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { useSpotlight } from './useSpotlight.js';
import { useAudioPreview } from '../context/AudioContext.jsx';
import { APPLE_EASE, mapCoverUrl } from '../utils/osu.js';

export function HighlightsBento({ categoryById, onSelectCategory }) {
  const onMove = useSpotlight();
  const { playingId, togglePreview } = useAudioPreview();

  const items = [
    {
      id: 'player-of-the-year',
      span: 'bento-span-7',
      color: '#ffcc4d',
      icon: Trophy,
      tag: 'Player of the Year',
      spotlight: 'rgba(255, 204, 77, 0.2)',
    },
    {
      id: 'orgullo-de-panam',
      span: 'bento-span-5',
      color: '#ff5b66',
      icon: Flag,
      tag: 'Orgullo de Panamá',
      spotlight: 'rgba(232, 32, 42, 0.2)',
    },
    {
      id: 'comeback-of-the-year',
      span: 'bento-span-4',
      color: '#6ea2ff',
      icon: Sparkles,
      tag: 'Comeback of the Year',
      spotlight: 'rgba(42, 92, 240, 0.2)',
    },
    {
      id: 'rookie-of-the-year',
      span: 'bento-span-4',
      color: '#4de0a9',
      icon: Star,
      tag: 'Rookie of the Year',
      spotlight: 'rgba(53, 212, 154, 0.2)',
    },
    {
      id: 'mejor-momento-del-a-o',
      span: 'bento-span-4',
      color: '#ff66aa',
      icon: Film,
      tag: 'Mejor Momento del Año',
      spotlight: 'rgba(255, 102, 170, 0.2)',
    },
    {
      id: 'mejor-mapa-paname-o',
      span: 'bento-span-12',
      color: '#4de0a9',
      icon: Music2,
      tag: 'Mejor Mapa Panameño',
      spotlight: 'rgba(77, 224, 169, 0.2)',
      isMapHero: true,
    },
  ];

  return (
    <section id="destacados" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow" style={{ color: 'var(--gold)' }}>
              <span className="section-dot" style={{ background: 'var(--gold)' }} />
              <span>Lo más destacado</span>
            </div>
            <h2 className="section-title">
              Premios <em className="grad-panama">principales.</em>
            </h2>
            <p className="section-sub">
              Los momentos, regresos, talentos y el beatmap que marcaron 2026 en la comunidad.
            </p>
          </div>
        </div>

        <div className="bento-grid">
          {items.map((cfg, idx) => {
            const cat = categoryById.get(cfg.id);
            const winner = cat?.entries?.[0];
            if (!cat || !winner) return null;

            const Icon = cfg.icon;
            const isMap = Boolean(winner.map);
            const isPlaying = isMap && playingId === winner.map;
            const spanClass = cfg.isMapHero ? '' : cfg.span;

            return (
              <motion.article
                key={cfg.id}
                className={`glass-card bento-card ${spanClass} ${isMap ? 'bento-map-card' : ''}`}
                style={{
                  '--spotlight': cfg.spotlight,
                  ...(cfg.isMapHero ? { gridColumn: '1 / -1', minHeight: 280 } : {}),
                  ...(isMap ? { backgroundImage: `url(${mapCoverUrl(winner.map)})` } : {}),
                }}
                onMouseMove={onMove}
                onClick={() => onSelectCategory(cat)}
                role="button"
                tabIndex={0}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCategory(cat);
                  }
                }}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65, delay: idx * 0.05, ease: APPLE_EASE }}
              >
                {isMap && <div className="bento-map-overlay" aria-hidden="true" />}

                <div className="bento-content">
                  <div className="bento-top">
                    <span className="bento-tag" style={{ color: cfg.color }}>
                      <Icon size={15} />
                      {cfg.tag}
                    </span>
                    <span className="bento-pts tabular">{winner.points} pts</span>
                  </div>

                  <div className="bento-winner">
                    <Avatar entry={winner} size={cfg.isMapHero ? 88 : 68} />
                    <div style={{ minWidth: 0 }}>
                      <h3 className="bento-name">
                        {isMap ? winner.title || winner.name : winner.name}
                      </h3>
                      <p className="bento-meta">
                        {isMap
                          ? `${winner.artist || ''} · mapeado por ${winner.mapper || '—'}`
                          : `${winner.rank ? `#${winner.rank} PA · ` : ''}${winner.votes} votos · ${winner.firsts}× 1º`}
                      </p>
                    </div>
                  </div>

                  {winner.notes?.[0] && (
                    <p className="bento-quote">“{winner.notes[0]}”</p>
                  )}

                  <div className="bento-footer">
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      {isMap && (
                        <button
                          type="button"
                          className={`audio-btn ${isPlaying ? 'playing' : ''}`}
                          onClick={e => {
                            e.stopPropagation();
                            togglePreview(winner.map);
                          }}
                        >
                          {isPlaying ? (
                            <>
                              <span className="eq-bars" aria-hidden="true">
                                <i />
                                <i />
                                <i />
                              </span>
                              <Pause size={14} />
                              Pausar preview
                            </>
                          ) : (
                            <>
                              <Music2 size={14} />
                              Escuchar preview
                            </>
                          )}
                        </button>
                      )}
                      {winner.clips?.length > 0 && (
                        <span className="cat-clips-chip">
                          <Film size={12} />
                          {winner.clips.length} clip{winner.clips.length > 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    <span className="bento-more">
                      Ver podio completo ({cat.entries.length})
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
