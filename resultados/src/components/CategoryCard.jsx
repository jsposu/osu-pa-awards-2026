import React from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Crown, Film, Music2, Pause } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { useSpotlight } from './useSpotlight.js';
import { useAudioPreview } from '../context/AudioContext.jsx';
import { APPLE_EASE, mapCoverUrl, mapUrl } from '../utils/osu.js';

export function CategoryCard({ category, accent, index, onSelectCategory, onSelectPlayer }) {
  const onMove = useSpotlight();
  const { playingId, togglePreview } = useAudioPreview();

  const entries = category.entries || [];
  const winner = entries[0];
  const runners = entries.slice(1, 3);
  if (!winner) return null;

  const isMap = category.kind === 'map' || Boolean(winner.map);
  const maxPts = Math.max(winner.points || 1, 1);
  const totalCatPts = entries.reduce((s, e) => s + (e.points || 0), 0) || 1;
  const share = Math.round((winner.points / totalCatPts) * 100);
  const isPlaying = isMap && playingId === winner.map;

  const keyFor = e => (e.id ? `u${e.id}` : `n:${String(e.name).toLowerCase()}`);

  return (
    <motion.article
      className={`glass-card cat-card ${isMap ? 'cat-card-map' : ''}`}
      style={{
        '--spotlight': accent.soft,
        ...(isMap ? { backgroundImage: `url(${mapCoverUrl(winner.map)})` } : {}),
      }}
      onMouseMove={onMove}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, delay: Math.min(index * 0.04, 0.24), ease: APPLE_EASE }}
    >
      {isMap && <div className="cat-card-map-scrim" aria-hidden="true" />}

      <div className="cat-card-body">
        <div className="cat-head">
          <div>
            <div className="cat-group" style={{ color: accent.color }}>
              {category.group}
            </div>
            <h3 className="cat-name">{category.name}</h3>
            <p className="cat-desc">{category.desc}</p>
          </div>
          {isMap && (
            <button
              type="button"
              className={`audio-btn ${isPlaying ? 'playing' : ''}`}
              onClick={() => togglePreview(winner.map)}
              aria-label={isPlaying ? 'Pausar preview' : 'Escuchar preview'}
            >
              {isPlaying ? <Pause size={14} /> : <Music2 size={14} />}
              <span>{isPlaying ? 'Sonando' : 'Preview'}</span>
            </button>
          )}
        </div>

        {isMap ? (
          <a
            href={mapUrl(winner.map)}
            target="_blank"
            rel="noopener noreferrer"
            className="winner-box"
          >
            <div className="winner-av-wrap">
              <Avatar entry={winner} size={56} />
              <span className="winner-crown" aria-hidden="true">
                <Crown size={12} />
              </span>
            </div>
            <div className="winner-info">
              <span className="winner-name">{winner.title || winner.name}</span>
              <span className="winner-sub">
                {winner.artist} · mapper: {winner.mapper || '—'}
              </span>
            </div>
            <div className="winner-pts tabular">
              <b>{winner.points}</b>
              <small>pts · {winner.votes}v</small>
            </div>
          </a>
        ) : (
          <button
            type="button"
            className="winner-box"
            onClick={() => onSelectPlayer(keyFor(winner))}
          >
            <div className="winner-av-wrap">
              <Avatar entry={winner} size={56} />
              <span className="winner-crown" aria-hidden="true">
                <Crown size={12} />
              </span>
            </div>
            <div className="winner-info">
              <span className="winner-name">{winner.name}</span>
              <span className="winner-sub tabular">
                {winner.rank ? `#${winner.rank} PA · ` : ''}
                {winner.votes} voto{winner.votes !== 1 ? 's' : ''} · {winner.firsts}× 1º
              </span>
            </div>
            <div className="winner-pts tabular">
              <b>{winner.points}</b>
              <small>pts · {share}%</small>
            </div>
          </button>
        )}

        <div className="dom-bar" title={`Dominancia: ${share}% de los puntos`}>
          <motion.i
            style={{ background: `linear-gradient(90deg, ${accent.color}, var(--gold))` }}
            initial={{ width: 0 }}
            whileInView={{ width: `${Math.max(12, Math.round((winner.points / maxPts) * Math.min(100, share * 2.2)))}%` }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.85, ease: APPLE_EASE }}
          />
        </div>

        {winner.notes?.[0] && (
          <p className="cat-note">“{winner.notes[0]}”</p>
        )}

        {winner.clips?.length > 0 && (
          <span className="cat-clips-chip">
            <Film size={12} />
            {winner.clips.length} clip{winner.clips.length > 1 ? 's' : ''} adjunto{winner.clips.length > 1 ? 's' : ''}
          </span>
        )}

        {runners.length > 0 && (
          <div className="runners">
            {runners.map((r, i) => {
              const place = i + 2;
              const content = (
                <>
                  <span className={`runner-place p${place}`}>{place}</span>
                  <Avatar entry={r} size={30} />
                  <span className="runner-name">{r.map ? r.title || r.name : r.name}</span>
                  <span className="runner-pts tabular">{r.points} pts</span>
                </>
              );
              return r.map ? (
                <a
                  key={r.map}
                  href={mapUrl(r.map)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="runner-row"
                >
                  {content}
                </a>
              ) : (
                <button
                  key={keyFor(r)}
                  type="button"
                  className="runner-row"
                  onClick={() => onSelectPlayer(keyFor(r))}
                >
                  {content}
                </button>
              );
            })}
          </div>
        )}

        <div className="cat-foot">
          <button
            type="button"
            className="cat-more-btn"
            onClick={() => onSelectCategory(category)}
          >
            <span>Ver tabla completa ({entries.length})</span>
            <ArrowUpRight size={15} />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
