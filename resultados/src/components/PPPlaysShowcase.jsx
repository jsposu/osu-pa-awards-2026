import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { useAudioPreview } from '../context/AudioContext.jsx';
import { APPLE_EASE, mapCoverUrl, safeHref, scoreUrl } from '../utils/osu.js';

export function PPPlaysShowcase({ plays, onSelectPlayer }) {
  const [idx, setIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [videoErr, setVideoErr] = useState(false);
  const videoRef = useRef(null);
  const { stopPreview } = useAudioPreview();

  const play = plays[idx];
  const sc = play?.score;

  useEffect(() => {
    setPlaying(false);
    setVideoErr(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [idx]);

  if (!play || !sc) return null;

  const togglePlay = async () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      stopPreview();
      try {
        await v.play();
        setPlaying(true);
      } catch {
        setVideoErr(true);
      }
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    const next = !muted;
    setMuted(next);
    if (v) v.muted = next;
  };

  const restart = () => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = 0;
    stopPreview();
    v.play().then(() => setPlaying(true)).catch(() => {});
  };

  const accPct = sc.acc != null ? (sc.acc * 100).toFixed(2) + '%' : '—';
  const stars = sc.stars != null ? `★ ${sc.stars.toFixed(2)}` : '—';
  const ppRounded = sc.pp != null ? Math.round(sc.pp) : '—';
  const modsList = Array.isArray(sc.mods) && sc.mods.length ? sc.mods : ['NM'];
  const cover = mapCoverUrl(sc.map);

  return (
    <section id="pp-plays" className="section-block">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="section-eyebrow" style={{ color: 'var(--gold)' }}>
              <span className="section-dot" style={{ background: 'var(--gold)' }} />
              <span>Bonus Showcase</span>
            </div>
            <h2 className="section-title">
              PP Plays <em className="grad-gold">por mod.</em>
            </h2>
            <p className="section-sub">
              Las mejores jugadas de 2026 en Panamá por cada mod, con replay renderizada en o!rdr.
            </p>
          </div>
        </div>

        <div className="glass-card plays-shell" style={{ '--spotlight': 'rgba(255, 204, 77, 0.14)' }}>
          <div className="plays-toolbar">
            <div className="mod-tabs" role="tablist" aria-label="Seleccionar mod">
              {plays.map((p, i) => {
                const active = i === idx;
                return (
                  <button
                    key={`${p.mod}-${p.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`mod-tab ${active ? 'active' : ''}`}
                    onClick={() => setIdx(i)}
                  >
                    {active && (
                      <motion.span
                        layoutId="modSelector"
                        className="mod-tab-pill"
                        transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                      />
                    )}
                    {p.mod}
                  </button>
                );
              })}
            </div>

            <span className="section-count-pill tabular">
              {idx + 1} / {plays.length}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={play.id}
              className="play-grid"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35, ease: APPLE_EASE }}
            >
              <div className="play-video-frame">
                {!videoErr && play.videoSrc ? (
                  <>
                    <video
                      ref={videoRef}
                      src={play.videoSrc}
                      poster={cover}
                      playsInline
                      preload="metadata"
                      muted={muted}
                      onPlay={() => {
                        stopPreview();
                        setPlaying(true);
                      }}
                      onPause={() => setPlaying(false)}
                      onEnded={() => setPlaying(false)}
                      onError={() => setVideoErr(true)}
                      onClick={togglePlay}
                      style={{ cursor: 'pointer' }}
                    />
                    <div className="play-controls">
                      <button
                        type="button"
                        className="play-ctrl-btn"
                        onClick={togglePlay}
                        aria-label={playing ? 'Pausar video' : 'Reproducir video'}
                      >
                        {playing ? <Pause size={15} /> : <Play size={15} fill="currentColor" />}
                      </button>
                      <button
                        type="button"
                        className="play-ctrl-btn"
                        onClick={toggleMute}
                        aria-label={muted ? 'Activar sonido' : 'Silenciar'}
                      >
                        {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
                      </button>
                      <button
                        type="button"
                        className="play-ctrl-btn"
                        onClick={restart}
                        aria-label="Reiniciar video"
                      >
                        <RotateCcw size={15} />
                      </button>
                      <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-soft)', paddingRight: 6 }}>
                        {play.mod} Replay
                      </span>
                    </div>
                  </>
                ) : (
                  <div
                    className="play-video-fallback"
                    style={{ backgroundImage: `url(${cover})` }}
                  >
                    <div className="play-video-fallback-scrim" aria-hidden="true" />
                    <p style={{ margin: 0, fontWeight: 700, fontSize: 17 }}>
                      No se pudo cargar el video incrustado.
                    </p>
                    {play.video && (
                      <a
                        href={safeHref(play.video)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-pill primary"
                      >
                        Abrir en o!rdr
                        <ExternalLink size={15} />
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="play-specs">
                <div>
                  <div className="play-pp-row">
                    <div className="play-pp-big tabular">
                      <em className="grad-gold">{ppRounded}</em>
                      <span>pp</span>
                    </div>
                    <span className={`play-grade ${sc.rank || ''}`}>{sc.rank || '—'}</span>
                  </div>

                  <button
                    type="button"
                    className="play-player"
                    style={{ width: '100%', textAlign: 'left', marginTop: 14 }}
                    onClick={() => onSelectPlayer(`u${sc.user.id}`)}
                  >
                    <Avatar entry={{ id: sc.user.id, name: sc.user.username }} size={48} />
                    <div>
                      <b>{sc.user.username}</b>
                      <small>
                        Jugada #{play.mod} · {new Date(sc.date).toLocaleDateString('es-PA', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </small>
                    </div>
                  </button>
                </div>

                <div>
                  <h3 className="play-map-title">
                    {sc.artist} - {sc.title}
                  </h3>
                  <p className="play-map-sub">
                    [{sc.version}] · mapeado por {sc.mapper}
                  </p>
                  <div className="play-mod-chips">
                    {modsList.map(m => (
                      <span key={m} className="mod-chip">
                        +{m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="spec-grid tabular">
                  <div className="spec-cell">
                    <b>{accPct}</b>
                    <small>Precisión</small>
                  </div>
                  <div className="spec-cell">
                    <b>
                      {sc.combo}
                      {sc.maxCombo ? `/${sc.maxCombo}x` : 'x'}
                    </b>
                    <small>Combo</small>
                  </div>
                  <div className="spec-cell">
                    <b>{stars}</b>
                    <small>Dificultad</small>
                  </div>
                </div>

                {sc.stats && (
                  <div className="hits-row tabular">
                    <span>
                      300: <b>{sc.stats.great}</b>
                    </span>
                    <span>
                      100: <b>{sc.stats.ok}</b>
                    </span>
                    <span>
                      50: <b>{sc.stats.meh}</b>
                    </span>
                    <span>
                      Miss: <b style={{ color: sc.miss ? '#ff7c84' : 'var(--ok)' }}>{sc.miss}</b>
                    </span>
                  </div>
                )}

                <div className="play-links">
                  <a
                    href={scoreUrl(sc.id)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-pill primary"
                    style={{ flex: 1, fontSize: 14, padding: '11px 18px' }}
                  >
                    Ver score en osu!
                    <ExternalLink size={14} />
                  </a>
                  {play.video && (
                    <a
                      href={safeHref(play.video)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-pill ghost"
                      style={{ fontSize: 14, padding: '11px 18px' }}
                    >
                      o!rdr
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
