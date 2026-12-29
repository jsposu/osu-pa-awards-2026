import React from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

const CIRCLES = [
  { size: 90, left: '8%', dur: 28, delay: -6 },
  { size: 130, left: '22%', dur: 34, delay: -18 },
  { size: 68, left: '38%', dur: 25, delay: -11 },
  { size: 112, left: '62%', dur: 31, delay: -22 },
  { size: 80, left: '78%', dur: 26, delay: -4 },
  { size: 146, left: '90%', dur: 38, delay: -15 },
];

export function AmbientCanvas() {
  const { scrollYProgress } = useScroll();
  const yRed = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const yBlue = useTransform(scrollYProgress, [0, 1], ['0%', '-24%']);
  const scalePink = useTransform(scrollYProgress, [0, 0.5, 1], [1, 1.25, 0.92]);

  return (
    <div className="ambient" aria-hidden="true">
      <motion.div className="ambient-blob b-red" style={{ y: yRed }} />
      <motion.div className="ambient-blob b-blue" style={{ y: yBlue }} />
      <motion.div className="ambient-blob b-pink" style={{ scale: scalePink }} />
      {CIRCLES.map((c, idx) => (
        <span
          key={idx}
          className="ambient-circle"
          style={{
            width: c.size,
            height: c.size,
            left: c.left,
            animationDuration: `${c.dur}s`,
            animationDelay: `${c.delay}s`,
          }}
        />
      ))}
      <div className="ambient-grain" />
    </div>
  );
}
