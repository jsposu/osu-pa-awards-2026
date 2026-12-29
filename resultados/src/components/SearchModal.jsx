import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Trophy, X } from 'lucide-react';
import { Avatar } from './Avatar.jsx';
import { APPLE_EASE } from '../utils/osu.js';

export function SearchModal({ open, onClose, hallOfFame, allCategories, onSelectPlayer, onSelectCategory }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = e => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const { players, cats } = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedPlayers = hallOfFame
      .filter(p => !q || p.name.toLowerCase().includes(q))
      .slice(0, q ? 12 : 6);
    const matchedCats = allCategories
      .filter(
        c =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.desc.toLowerCase().includes(q) ||
          c.sectionName.toLowerCase().includes(q)
      )
      .slice(0, q ? 12 : 6);
    return { players: matchedPlayers, cats: matchedCats };
  }, [query, hallOfFame, allCategories]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel spotlight"
            role="dialog"
            aria-modal="true"
            aria-label="Buscar jugadores y categorías"
            initial={{ opacity: 0, scale: 0.95, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.22, ease: APPLE_EASE }}
            onClick={e => e.stopPropagation()}
          >
            <div className="search-input-wrap">
              <Search size={19} style={{ color: 'var(--muted)', flex: 'none' }} />
              <input
                ref={inputRef}
                className="search-input"
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Buscar jugador o categoría…"
              />
              <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar buscador">
                <X size={16} />
              </button>
            </div>

            <div className="modal-body">
              {players.length > 0 && (
                <div>
                  <div className="search-group-label">Jugadores</div>
                  {players.map(p => (
                    <button
                      key={p.key}
                      type="button"
                      className="search-item"
                      onClick={() => {
                        onClose();
                        onSelectPlayer(p.key);
                      }}
                    >
                      <Avatar entry={p} size={36} />
                      <div className="search-item-main">
                        <b>{p.name}</b>
                        <small className="tabular">
                          {p.rank ? `#${p.rank} PA · ` : ''}
                          {p.totalWins} premios · {p.totalPodiums} podios · {p.totalPoints} pts
                        </small>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {cats.length > 0 && (
                <div>
                  <div className="search-group-label">Categorías</div>
                  {cats.map(c => (
                    <button
                      key={c.id}
                      type="button"
                      className="search-item"
                      onClick={() => {
                        onClose();
                        onSelectCategory(c);
                      }}
                    >
                      <span
                        className="avatar-initials"
                        style={{ width: 36, height: 36, background: 'rgba(255,204,77,0.14)', color: 'var(--gold)' }}
                      >
                        <Trophy size={16} />
                      </span>
                      <div className="search-item-main">
                        <b>{c.name}</b>
                        <small>
                          {c.sectionName} · Ganador: {c.entries?.[0]?.map ? c.entries[0].title : c.entries?.[0]?.name || '—'}
                        </small>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {!players.length && !cats.length && (
                <p style={{ margin: '24px 0', textAlign: 'center', color: 'var(--muted)' }}>
                  No se encontraron resultados para “{query}”.
                </p>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
