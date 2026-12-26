import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PEPE_MOODS } from '../data/presets';

const MOOD_ANIMATIONS = {
  chill: {
    y: [0, -5, 0],
    scale: [1, 1.03, 1],
    transition: { duration: 2.4, repeat: Infinity, ease: 'easeInOut' },
  },
  hype: {
    y: [0, -10, 0],
    scale: [1, 1.08, 1],
    rotate: [0, -3, 3, 0],
    transition: { duration: 0.9, repeat: Infinity, ease: 'easeInOut' },
  },
  flex: {
    scale: [1, 1.12, 1],
    rotate: [0, -4, 4, 0],
    transition: { duration: 1.1, repeat: Infinity, ease: 'easeInOut' },
  },
  nerd: {
    y: [0, -4, 0],
    rotate: [-1.5, 1.5, -1.5],
    transition: { duration: 0.6, repeat: Infinity, ease: 'easeInOut' },
  },
  angry: {
    x: [-6, 6, -5, 5, -3, 3, 0],
    scale: [1, 1.06, 1],
    transition: { duration: 0.5, repeat: Infinity, repeatDelay: 1.1 },
  },
  sleep: {
    y: [0, 3, 0],
    rotate: [-3, 3, -3],
    transition: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
  },
  boss: {
    y: [0, -6, 0],
    scale: [1, 1.05, 1],
    transition: { duration: 2.0, repeat: Infinity, ease: 'easeInOut' },
  },
  win: {
    y: [0, -26, 0, -14, 0],
    scale: [1, 1.22, 0.95, 1.14, 1],
    rotate: [0, -8, 8, -4, 0],
    transition: { duration: 0.9, repeat: Infinity, repeatDelay: 1.0 },
  },
};

const MOOD_ORDER = ['chill', 'hype', 'flex', 'nerd', 'angry', 'sleep', 'boss', 'win'];

export default function PepeMascot({ mood = 'chill', quote, onPoke, onSelectMood }) {
  const [bursts, setBursts] = useState([]);
  const cfg = PEPE_MOODS[mood] || PEPE_MOODS.chill;
  const anim = MOOD_ANIMATIONS[mood] || MOOD_ANIMATIONS.chill;

  const handleTapPepe = () => {
    const id = Date.now() + Math.random();
    const emoji = cfg.emoji || '🐸';
    setBursts((prev) => [...prev.slice(-5), { id, emoji }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 900);
    onPoke();
  };

  return (
    <div
      className="relative rounded-2xl bg-[#1E1E2E]/95 p-3.5 arcade-box-lg overflow-visible space-y-2.5"
      style={{
        boxShadow: `6px 6px 0px #09090B, 0 0 28px ${cfg.badgeColor}28`,
      }}
    >
      {/* Floating Tap Bursts */}
      <AnimatePresence>
        {bursts.map((b) => (
          <motion.div
            key={b.id}
            initial={{ opacity: 1, y: 10, x: 35, scale: 0.7 }}
            animate={{ opacity: 0, y: -55, x: 35 + (Math.random() * 40 - 20), scale: 1.7 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeOut' }}
            className="pointer-events-none absolute top-2 left-4 text-2xl z-30 select-none"
          >
            {b.emoji}
          </motion.div>
        ))}
      </AnimatePresence>

      <div className="flex items-center gap-3.5">
        {/* Pepe Sticker Avatar */}
        <motion.button
          type="button"
          onClick={handleTapPepe}
          whileTap={{ scale: 0.8, rotate: -12 }}
          whileHover={{ scale: 1.07 }}
          animate={anim}
          aria-label="Chạm vào ếch Pepe"
          className="relative shrink-0 w-24 h-24 rounded-2xl bg-white p-1 arcade-box cursor-pointer select-none overflow-hidden"
          style={{
            boxShadow: `4px 4px 0px #09090B, 0 0 22px ${cfg.badgeColor}65`,
          }}
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={mood}
              src={cfg.image}
              alt={`Pepe ${mood}`}
              initial={{ scale: 0.5, opacity: 0, rotate: -14 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.5, opacity: 0, rotate: 14 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="w-full h-full object-contain rounded-xl"
            />
          </AnimatePresence>
        </motion.button>

        {/* Speech Bubble */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span
              className="inline-block px-2 py-0.5 text-[11px] font-black uppercase tracking-wider text-black rounded-md border-2 border-[#09090B]"
              style={{ backgroundColor: cfg.badgeColor }}
            >
              {cfg.label}
            </span>
            <span className="text-[10px] text-zinc-400 font-bold">Chạm Pepe kêu 🔊</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={quote}
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="rounded-xl bg-[#2A2A40] px-3 py-2 text-sm font-bold text-white border-2 border-[#09090B] leading-snug"
            >
              {quote}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* 8-Meme Quick Switcher Strip */}
      <div className="flex items-center justify-between gap-1 pt-0.5">
        {MOOD_ORDER.map((m) => {
          const active = m === mood;
          const item = PEPE_MOODS[m];
          return (
            <button
              key={m}
              type="button"
              onClick={() => onSelectMood?.(m)}
              title={item.label}
              className={`flex-1 h-7 rounded-lg text-sm flex items-center justify-center border border-[#09090B] cursor-pointer transition-transform ${
                active ? 'bg-[#FFE600] scale-105' : 'bg-[#2B2B40] opacity-75 hover:opacity-100'
              }`}
            >
              {item.emoji}
            </button>
          );
        })}
      </div>
    </div>
  );
}
