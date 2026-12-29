import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Music2, Pause, X } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { useAudioPreview } from '../context/AudioContext.jsx';
import { APPLE_EASE, clipEmbedUrl, isDirectMp4, mapUrl, safeHref } from '../utils/osu.js';

function ClipViewer({ clip }) {
  const [err, setErr] = useState(false);
  const href = safeHref(clip.url);
  const embed = clipEmbedUrl(clip.url);
  const directMp4 = isDirectMp4(clip.url);

  return (
    <div className="clip-card">
      {!err && directMp4 && (
        <video
          src={href}
          controls
          playsInline
          preload="metadata"
          onError={() => setErr(true)}
          style={{ marginBottom: 8 }}
        />
      )}
      {!err && !directMp4 && embed && (
        <iframe
          src={embed}
          allowFullScreen
          loading="lazy"
          title="Clip de la comunidad"
          style={{ marginBottom: 8 }}
        />
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <a href={href} target="_blank" rel="noopener noreferrer" className="clip-link">
          <ExternalLink size={13} />
          {err ? 'El clip expiró o no se pudo cargar — abrir enlace original' : 'Abrir clip original'}
        </a>
        {clip.count > 1 && (
          <span style={{ fontSize: 12, color: 'var(--muted)', fontWeight: 700 }}>
            ×{clip.count} votos
          </span>
        )}
      </div>
    </div>
  );
}

export function CategoryModal({ category, onClose, onSelectPlayer }) {
  const { playingId, togglePreview } = useAudioPreview();

  useEffect(() => {
    if (!category) return;
    const onKey = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [category, onClose]);

  const maxPts = Math.max(category?.entries?.[0]?.points || 1, 1);

  return (
    <AnimatePresence>
      {category && (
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
            aria-labelledby="cat-modal-title"
            initial={{ opacity: 0, scale: 0.94, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.28, ease: APPLE_EASE }}
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <div className="cat-group" style={{ color: 'var(--pink)' }}>
                  {category.group} · {category.entries.length} nominado{category.entries.length !== 1 ? 's' : ''}
                </div>
                <h3 id="cat-modal-title">{category.name}</h3>
                <p>{category.desc}</p>
              </div>
              <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {category.entries.map((e, idx) => {
                const place = idx + 1;
                const pct = Math.max(4, Math.round((e.points / maxPts) * 100));
                const isMap = Boolean(e.map);
                const isPlaying = isMap && playingId === e.map;
                const pKey = e.id ? `u${e.id}` : `n:${String(e.name).toLowerCase()}`;

                return (
                  <div key={`${e.map || pKey}-${idx}`} className={`rank-row ${place === 1 ? 'p1' : ''}`}>
                    <div className="rank-row-top">
                      <span className="rank-num tabular">#{place}</span>
                      <Avatar entry={e} size={42} />
                      <div className="rank-row-info">
                        {isMap ? (
                          <a
                            href={mapUrl(e.map)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rank-row-name"
                            style={{ display: 'block' }}
                          >
                            {e.title || e.name}
                          </a>
                        ) : (
                          <button
                            type="button"
                            className="rank-row-name"
                            style={{ padding: 0, textAlign: 'left' }}
                            onClick={() => {
                              onClose();
                              onSelectPlayer(pKey);
                            }}
                          >
                            {e.name}
                          </button>
                        )}
                        <div className="rank-row-sub tabular">
                          {isMap
                            ? `${e.artist || ''} · mapper: ${e.mapper || '—'}`
                            : `${e.rank ? `#${e.rank} PA · ` : ''}${e.votes} voto${e.votes !== 1 ? 's' : ''} · ${e.firsts}× 1º`}
                        </div>
                      </div>

                      {isMap && (
                        <button
                          type="button"
                          className={`audio-btn ${isPlaying ? 'playing' : ''}`}
                          onClick={() => togglePreview(e.map)}
                        >
                          {isPlaying ? <Pause size={13} /> : <Music2 size={13} />}
                        </button>
                      )}

                      <div className="rank-row-pts tabular">
                        <b>{e.points}</b>
                        <small>pts</small>
                      </div>
                    </div>

                    <div className="rank-bar">
                      <motion.i
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.55, delay: Math.min(idx * 0.03, 0.25), ease: APPLE_EASE }}
                      />
                    </div>

                    {e.notes?.length > 0 && (
                      <div style={{ display: 'grid', gap: 6, marginTop: 4 }}>
                        {e.notes.map((note, ni) => (
                          <p key={ni} className="cat-note">
                            “{note}”
                          </p>
                        ))}
                      </div>
                    )}

                    {e.clips?.length > 0 && (
                      <div style={{ display: 'grid', gap: 8 }}>
                        {e.clips.map((cl, ci) => (
                          <ClipViewer key={ci} clip={cl} />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
