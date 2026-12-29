import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Trophy, X } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { APPLE_EASE, userUrl } from '../utils/osu.js';

export function PlayerModal({ player, onClose, onOpenCategoryById }) {
  useEffect(() => {
    if (!player) return;
    const onKey = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, onClose]);

  return (
    <AnimatePresence>
      {player && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-modal-title"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
                <Avatar entry={player} size={68} />
                <div style={{ minWidth: 0 }}>
                  <h3 id="player-modal-title" style={{ overflowWrap: 'anywhere' }}>
                    {player.name}
                  </h3>
                  <p className="tabular">
                    {player.rank ? `#${player.rank} PA` : 'Comunidad'}
                    {player.pp ? ` · ${player.pp} pp` : ''}
                    {player.acc ? ` · ${player.acc}` : ''}
                  </p>
                  {player.id && (
                    <a
                      href={userUrl(player.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="clip-link"
                      style={{ marginTop: 6 }}
                    >
                      Perfil en osu!
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
              <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              <div className="spec-grid tabular">
                <div className="spec-cell">
                  <b style={{ color: 'var(--gold)' }}>{player.totalWins}</b>
                  <small>Premios (#1)</small>
                </div>
                <div className="spec-cell">
                  <b>{player.totalPodiums}</b>
                  <small>Podios (Top 3)</small>
                </div>
                <div className="spec-cell">
                  <b>{player.totalPoints}</b>
                  <small>Puntos totales</small>
                </div>
              </div>

              {player.wins.length > 0 && (
                <div>
                  <div className="search-group-label" style={{ color: 'var(--gold)', marginBottom: 8 }}>
                    Títulos ganados
                  </div>
                  <div className="poty-wins" style={{ marginBottom: 0 }}>
                    {player.wins.map(w => (
                      <button
                        key={w.catId}
                        type="button"
                        className="win-chip"
                        onClick={() => {
                          onClose();
                          onOpenCategoryById(w.catId);
                        }}
                      >
                        <Trophy size={12} />
                        {w.catName}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="search-group-label" style={{ marginBottom: 8 }}>
                  Todas las categorías ({player.allPlacements.length})
                </div>
                <div style={{ display: 'grid', gap: 8 }}>
                  {[...player.allPlacements]
                    .sort((a, b) => a.place - b.place || b.points - a.points)
                    .map(pl => (
                      <button
                        key={pl.catId}
                        type="button"
                        className={`rank-row ${pl.place === 1 ? 'p1' : ''}`}
                        style={{ textAlign: 'left', width: '100%' }}
                        onClick={() => {
                          onClose();
                          onOpenCategoryById(pl.catId);
                        }}
                      >
                        <div className="rank-row-top">
                          <span className="rank-num tabular">#{pl.place}</span>
                          <div className="rank-row-info">
                            <div className="rank-row-name">{pl.catName}</div>
                            <div className="rank-row-sub tabular">
                              {pl.sectionName} · {pl.votes} voto{pl.votes !== 1 ? 's' : ''} · {pl.firsts}× 1º
                            </div>
                          </div>
                          <div className="rank-row-pts tabular">
                            <b>{pl.points}</b>
                            <small>pts</small>
                          </div>
                        </div>
                      </button>
                    ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
