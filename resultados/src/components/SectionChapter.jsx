import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { CategoryCard } from './CategoryCard.jsx';
import { APPLE_EASE, SECTION_ACCENTS } from '../utils/osu.js';

export function SectionChapter({ section, onSelectCategory, onSelectPlayer }) {
  const headerRef = useRef(null);
  const accent = SECTION_ACCENTS[section.id] || SECTION_ACCENTS.skillsets;

  const { scrollYProgress } = useScroll({
    target: headerRef,
    offset: ['start end', 'end start'],
  });
  const titleY = useTransform(scrollYProgress, [0, 0.5, 1], [32, 0, -16]);

  return (
    <section id={section.id} className="section-block">
      <div className="container">
        <div ref={headerRef} className="section-header">
          <motion.div style={{ y: titleY }}>
            <div className="section-eyebrow" style={{ color: accent.color }}>
              <span className="section-dot" style={{ background: accent.color }} />
              <span>{accent.label}</span>
              {section.optional && <span className="opt-tag">Opcional</span>}
            </div>
            <h2 className="section-title">{section.name}</h2>
            <p className="section-sub">{section.sub}</p>
          </motion.div>

          <motion.span
            className="section-count-pill tabular"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, ease: APPLE_EASE }}
          >
            {section.categories.length} categoría{section.categories.length !== 1 ? 's' : ''}
          </motion.span>
        </div>

        <div className="cat-grid">
          {section.categories.map((cat, idx) => (
            <CategoryCard
              key={cat.id}
              category={cat}
              accent={accent}
              index={idx}
              onSelectCategory={onSelectCategory}
              onSelectPlayer={onSelectPlayer}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
