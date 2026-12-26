import { motion } from 'framer-motion';

const FLOATING_ITEMS = [
  { char: '★', x: '8%', y: '14%', size: 'text-xl', color: '#FFE600', dur: 7 },
  { char: '⚡', x: '86%', y: '18%', size: 'text-2xl', color: '#38BDF8', dur: 6.5 },
  { char: '◆', x: '15%', y: '48%', size: 'text-lg', color: '#FB7185', dur: 8 },
  { char: '▲', x: '88%', y: '56%', size: 'text-xl', color: '#4ADE80', dur: 7.5 },
  { char: '★', x: '22%', y: '78%', size: 'text-2xl', color: '#C084FC', dur: 9 },
  { char: '✦', x: '78%', y: '82%', size: 'text-xl', color: '#FFE600', dur: 6.8 },
  { char: '●', x: '50%', y: '34%', size: 'text-sm', color: '#4ADE80', dur: 8.5 },
];

export default function ArcadeBackground({ mood = 'chill' }) {
  const glowColor =
    mood === 'win'
      ? 'rgba(74, 222, 128, 0.25)'
      : mood === 'hype'
      ? 'rgba(56, 189, 248, 0.25)'
      : mood === 'angry'
      ? 'rgba(251, 113, 133, 0.22)'
      : 'rgba(255, 230, 0, 0.18)';

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#11111B]">
      {/* Animated Neon Gradient Orbs */}
      <motion.div
        animate={{
          scale: [1, 1.2, 1],
          x: [0, 30, -20, 0],
          y: [0, -25, 15, 0],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl"
        style={{ background: glowColor }}
      />

      <motion.div
        animate={{
          scale: [1.1, 0.9, 1.1],
          x: [0, -35, 20, 0],
          y: [0, 30, -20, 0],
        }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl"
        style={{ background: 'rgba(192, 132, 252, 0.18)' }}
      />

      {/* Moving Retro Arcade Grid */}
      <motion.div
        animate={{ backgroundPosition: ['0px 0px', '36px 36px'] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Floating Arcade Shapes */}
      {FLOATING_ITEMS.map((item, idx) => (
        <motion.div
          key={idx}
          initial={{ opacity: 0.25 }}
          animate={{
            y: [-16, 16, -16],
            x: [-8, 8, -8],
            rotate: [0, 180, 360],
            opacity: [0.22, 0.55, 0.22],
          }}
          transition={{
            duration: item.dur,
            repeat: Infinity,
            ease: 'easeInOut',
            delay: idx * 0.4,
          }}
          className={`absolute font-black select-none ${item.size}`}
          style={{ left: item.x, top: item.y, color: item.color }}
        >
          {item.char}
        </motion.div>
      ))}
    </div>
  );
}
