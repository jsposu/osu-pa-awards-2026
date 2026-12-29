import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import Lenis from 'lenis';
import data from './data/results.json';
import { AudioProvider } from './context/AudioContext.jsx';
import { AmbientCanvas } from './components/AmbientCanvas.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Hero } from './components/Hero.jsx';
import { PotySpotlight } from './components/PotySpotlight.jsx';
import { HighlightsBento } from './components/HighlightsBento.jsx';
import { HallOfFame } from './components/HallOfFame.jsx';
import { SectionChapter } from './components/SectionChapter.jsx';
import { PPPlaysShowcase } from './components/PPPlaysShowcase.jsx';
import { CategoryModal } from './components/CategoryModal.jsx';
import { PlayerModal } from './components/PlayerModal.jsx';
import { SearchModal } from './components/SearchModal.jsx';

export default function App() {
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedPlayerKey, setSelectedPlayerKey] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const lenisRef = useRef(null);

  const anyModalOpen = Boolean(selectedCategory || selectedPlayerKey || searchOpen);

  const { allCategories, categoryById, hofByKey } = useMemo(() => {
    const flat = data.sections.flatMap(sec =>
      sec.categories.map(c => ({ ...c, sectionId: sec.id, sectionName: sec.name }))
    );
    return {
      allCategories: flat,
      categoryById: new Map(flat.map(c => [c.id, c])),
      hofByKey: new Map(data.hallOfFame.map(p => [p.key, p])),
    };
  }, []);

  const potyCat = categoryById.get('player-of-the-year');
  const prideCat = categoryById.get('orgullo-de-panam');
  const potyWinner = potyCat?.entries?.[0];
  const potyHofRecord = potyWinner
    ? hofByKey.get(potyWinner.id ? `u${potyWinner.id}` : `n:${String(potyWinner.name).toLowerCase()}`)
    : null;

  // Initialize Lenis smooth scroll
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({
      duration: 1.1,
      easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = time => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis while a modal is open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (anyModalOpen) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenis?.start();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [anyModalOpen]);

  // Spotlight shortcut: Cmd+K / Ctrl+K / '/'
  useEffect(() => {
    const onKey = e => {
      const tag = e.target?.tagName;
      const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(prev => !prev);
      } else if (e.key === '/' && !inInput && !anyModalOpen) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [anyModalOpen]);

  const handleNavigate = useCallback(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: id === 'inicio' ? 0 : -48 });
    } else {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectPlayer = useCallback(
    key => {
      if (hofByKey.has(key)) setSelectedPlayerKey(key);
    },
    [hofByKey]
  );

  const handleOpenCategoryById = useCallback(
    catId => {
      const found = categoryById.get(catId);
      if (found) setSelectedCategory(found);
    },
    [categoryById]
  );

  const selectedPlayer = selectedPlayerKey ? hofByKey.get(selectedPlayerKey) : null;

  return (
    <MotionConfig reducedMotion="user">
      <AudioProvider>
        <AmbientCanvas />
        <div className="app-shell">
          <Navbar
            onOpenSearch={() => setSearchOpen(true)}
            onNavigate={handleNavigate}
          />

          <main>
            <Hero meta={data.meta} onNavigate={handleNavigate} />

            <PotySpotlight
              potyCat={potyCat}
              prideCat={prideCat}
              hofRecord={potyHofRecord}
              onSelectPlayer={handleSelectPlayer}
            />

            <HighlightsBento
              categoryById={categoryById}
              onSelectCategory={setSelectedCategory}
            />

            <HallOfFame
              hallOfFame={data.hallOfFame}
              onSelectPlayer={handleSelectPlayer}
            />

            {data.sections.map(sec => (
              <SectionChapter
                key={sec.id}
                section={sec}
                onSelectCategory={setSelectedCategory}
                onSelectPlayer={handleSelectPlayer}
              />
            ))}

            <PPPlaysShowcase
              plays={data.plays}
              onSelectPlayer={handleSelectPlayer}
            />
          </main>

          <footer className="footer">
            <div className="container footer-inner">
              <div className="footer-brand">
                <img src="./logo.png" alt="osu! Panamá" />
                <div>
                  <b>osu! Panamá Awards 2026</b>
                  <span>Resultados oficiales agregados · Top 50 osu!standard Panamá</span>
                </div>
              </div>
              <div className="footer-meta">
                <span>{data.meta.votersCount} votantes · {data.meta.totalPicks} votos</span>
                <a
                  href="https://github.com/jsposu/osu-pa-awards-2026"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub ↗
                </a>
              </div>
            </div>
          </footer>
        </div>

        <CategoryModal
          category={selectedCategory}
          onClose={() => setSelectedCategory(null)}
          onSelectPlayer={handleSelectPlayer}
        />

        <PlayerModal
          player={selectedPlayer}
          onClose={() => setSelectedPlayerKey(null)}
          onOpenCategoryById={handleOpenCategoryById}
        />

        <SearchModal
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          hallOfFame={data.hallOfFame}
          allCategories={allCategories}
          onSelectPlayer={handleSelectPlayer}
          onSelectCategory={setSelectedCategory}
        />
      </AudioProvider>
    </MotionConfig>
  );
}
