import React, { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Search } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'destacados', label: 'Destacados' },
  { id: 'hall-of-fame', label: 'Hall of Fame' },
  { id: 'skillsets', label: 'Skillsets' },
  { id: 'mods', label: 'Mods' },
  { id: 'player', label: 'Player' },
  { id: 'honor', label: 'Honorarios' },
  { id: 'community', label: 'Community' },
  { id: 'fun', label: 'For Fun' },
  { id: 'pp-plays', label: 'PP Plays' },
];

export function Navbar({ onOpenSearch, onNavigate }) {
  const [active, setActive] = useState('destacados');
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const sections = NAV_ITEMS.map(item => document.getElementById(item.id)).filter(Boolean);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      entries => {
        const visible = entries
          .filter(e => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActive(visible[0].target.id);
        }
      },
      { rootMargin: '-22% 0px -55% 0px', threshold: [0.05, 0.2, 0.5] }
    );

    sections.forEach(sec => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  const handleClick = (e, id) => {
    e.preventDefault();
    setActive(id);
    onNavigate(id);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <a
          href="#inicio"
          className="nav-brand"
          onClick={e => handleClick(e, 'inicio')}
          aria-label="Inicio — osu! Panamá Awards 2026"
        >
          <img src="./logo.png" alt="osu! Panamá" width="30" height="30" />
          <div className="nav-brand-text">
            <b>osu! Panamá</b>
            <span>Resultados 2026</span>
          </div>
        </a>

        <nav className="nav-links" aria-label="Secciones de resultados">
          {NAV_ITEMS.map(item => {
            const isActive = active === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={e => handleClick(e, item.id)}
                className={`nav-link ${isActive ? 'active' : ''}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="navActive"
                    className="nav-link-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                {item.label}
              </a>
            );
          })}
        </nav>

        <button
          type="button"
          className="nav-search"
          onClick={onOpenSearch}
          aria-label="Buscar jugadores o categorías"
        >
          <Search size={15} />
          <span>Buscar</span>
          <span className="kbd">⌘K</span>
        </button>
      </div>
      <motion.div className="nav-progress" style={{ scaleX }} />
    </header>
  );
}
