import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Gamepad2, Trophy, RotateCcw, Zap, Brain, Crosshair } from 'lucide-react';
import { arcadeSfx } from '../utils/sound';

const HS_KEY = 'pepe_quest_game_scores_v1';

function loadScores() {
  try {
    return JSON.parse(localStorage.getItem(HS_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveScore(key, value) {
  const prev = loadScores();
  localStorage.setItem(HS_KEY, JSON.stringify({ ...prev, [key]: value }));
}

/* ---------------- GAME 1: Đập Pepe 30s ---------------- */
function WhacAPepe({ onGameWin }) {
  const [playing, setPlaying] = useState(false);
  const [timeLeft, setTimeLeft] = useState(30);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => loadScores().whac || 0);
  const [activeSlot, setActiveSlot] = useState(null); // { idx, type: 'normal' | 'gold' | 'angry' }

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          setPlaying(false);
          setActiveSlot(null);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [playing]);

  useEffect(() => {
    if (!playing) return;
    const spawner = setInterval(() => {
      const idx = Math.floor(Math.random() * 9);
      const r = Math.random();
      const type = r < 0.2 ? 'gold' : r < 0.4 ? 'angry' : 'normal';
      setActiveSlot({ idx, type });
    }, 680);
    return () => clearInterval(spawner);
  }, [playing]);

  useEffect(() => {
    if (!playing && timeLeft === 0) {
      if (score > best) {
        setBest(score);
        saveScore('whac', score);
        confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 } });
        arcadeSfx.complete(true);
        onGameWin?.(`Kỷ lục mới Đập Pepe: ${score} điểm! 🏆`);
      } else {
        arcadeSfx.alarm(true);
      }
    }
  }, [playing, timeLeft]);

  const startGame = () => {
    arcadeSfx.start(true);
    setScore(0);
    setTimeLeft(30);
    setPlaying(true);
  };

  const hitSlot = (idx) => {
    if (!playing || !activeSlot || activeSlot.idx !== idx) return;
    if (activeSlot.type === 'gold') {
      arcadeSfx.complete(true);
      setScore((s) => s + 3);
    } else if (activeSlot.type === 'angry') {
      arcadeSfx.remove(true);
      setScore((s) => Math.max(0, s - 2));
    } else {
      arcadeSfx.frog(true);
      setScore((s) => s + 1);
    }
    setActiveSlot(null);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-black">
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#FFE600] font-mono-timer">
          ⏱ {timeLeft}s
        </span>
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#4ADE80] font-mono-timer">
          Điểm: {score}
        </span>
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#38BDF8] font-mono-timer">
          <Trophy className="w-3 h-3 inline mr-1" />
          {best}
        </span>
      </div>

      <p className="text-[11px] text-zinc-400 font-semibold text-center">
        Chạm Pepe cười (<span className="text-[#4ADE80]">+1</span>), Pepe 10đ (
        <span className="text-[#FFE600]">+3</span>), né Pepe giận (<span className="text-[#FF5757]">-2</span>)!
      </p>

      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 9 }).map((_, idx) => {
          const isHere = activeSlot?.idx === idx;
          const img =
            activeSlot?.type === 'gold'
              ? '/pepe/pepe-win.jpg'
              : activeSlot?.type === 'angry'
              ? '/pepe/pepe-angry.jpg'
              : '/pepe/pepe-hype.jpg';
          return (
            <button
              key={idx}
              type="button"
              onClick={() => hitSlot(idx)}
              className="aspect-square rounded-2xl bg-[#14141F] border-[3px] border-[#09090B] flex items-center justify-center overflow-hidden cursor-pointer relative active:scale-95 transition-transform"
            >
              <AnimatePresence>
                {isHere && (
                  <motion.div
                    initial={{ scale: 0.3, y: 20, opacity: 0 }}
                    animate={{ scale: 1, y: 0, opacity: 1 }}
                    exit={{ scale: 0.3, opacity: 0 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 20 }}
                    className={`w-full h-full p-1.5 ${
                      activeSlot.type === 'gold'
                        ? 'bg-[#FFE600]'
                        : activeSlot.type === 'angry'
                        ? 'bg-[#FF5757]'
                        : 'bg-white'
                    }`}
                  >
                    <img
                      src={img}
                      alt="Pepe"
                      className="w-full h-full object-contain rounded-xl pointer-events-none"
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={startGame}
        className="arcade-btn w-full rounded-xl bg-[#4ADE80] text-black py-2.5 text-xs font-black uppercase cursor-pointer"
      >
        {playing ? 'Chơi lại từ đầu' : timeLeft === 0 ? 'Chơi lại 30s nữa!' : 'Bắt đầu Đập Pepe!'}
      </button>
    </div>
  );
}

/* ---------------- GAME 2: Lật Thẻ Pepe ---------------- */
const CARD_EMOJIS = ['🐸', '🔥', '🏮', '💻', '💪', '🍿'];

function createShuffledCards() {
  return [...CARD_EMOJIS, ...CARD_EMOJIS]
    .sort(() => Math.random() - 0.5)
    .map((emoji, idx) => ({ id: idx, emoji, matched: false }));
}

function MemoryMatch({ onGameWin }) {
  const [cards, setCards] = useState(createShuffledCards);
  const [flipped, setFlipped] = useState([]);
  const [moves, setMoves] = useState(0);
  const [bestMoves, setBestMoves] = useState(() => loadScores().memory || null);

  const handleFlip = (idx) => {
    if (flipped.length === 2 || flipped.includes(idx) || cards[idx].matched) return;
    arcadeSfx.click(true);
    const nextFlipped = [...flipped, idx];
    setFlipped(nextFlipped);

    if (nextFlipped.length === 2) {
      const nextMoves = moves + 1;
      setMoves(nextMoves);
      const [a, b] = nextFlipped;
      if (cards[a].emoji === cards[b].emoji) {
        arcadeSfx.frog(true);
        const nextCards = cards.map((c, i) =>
          i === a || i === b ? { ...c, matched: true } : c
        );
        setCards(nextCards);
        setFlipped([]);
        if (nextCards.every((c) => c.matched)) {
          confetti({ particleCount: 55, spread: 70, origin: { y: 0.6 } });
          arcadeSfx.complete(true);
          if (!bestMoves || nextMoves < bestMoves) {
            setBestMoves(nextMoves);
            saveScore('memory', nextMoves);
          }
          onGameWin?.(`Phá đảo Lật Thẻ trong ${nextMoves} lượt! 🧠`);
        }
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  };

  const reset = () => {
    arcadeSfx.start(true);
    setCards(createShuffledCards());
    setFlipped([]);
    setMoves(0);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-black">
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#FFE600] font-mono-timer">
          Số lượt: {moves}
        </span>
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#38BDF8] font-mono-timer">
          Kỷ lục: {bestMoves ? `${bestMoves} lượt` : '--'}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {cards.map((card, idx) => {
          const isOpen = flipped.includes(idx) || card.matched;
          return (
            <motion.button
              key={card.id}
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => handleFlip(idx)}
              className={`aspect-square rounded-xl border-[2.5px] border-[#09090B] text-2xl flex items-center justify-center cursor-pointer transition-colors ${
                card.matched
                  ? 'bg-[#4ADE80] text-black'
                  : isOpen
                  ? 'bg-[#FFE600] text-black'
                  : 'bg-[#14141F] text-zinc-500'
              }`}
            >
              {isOpen ? card.emoji : '?'}
            </motion.button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={reset}
        className="arcade-btn w-full flex items-center justify-center gap-1.5 rounded-xl bg-[#38BDF8] text-black py-2.5 text-xs font-black uppercase cursor-pointer"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Xếp lại bộ thẻ
      </button>
    </div>
  );
}

/* ---------------- GAME 3: Đo Phản Xạ (Reaction Time) ---------------- */
function ReactionTest({ onGameWin }) {
  const [phase, setPhase] = useState('idle'); // 'idle' | 'wait' | 'go' | 'done' | 'early'
  const [ms, setMs] = useState(null);
  const [bestMs, setBestMs] = useState(() => loadScores().reaction || null);
  const goTimeRef = useRef(0);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const startWait = () => {
    arcadeSfx.click(true);
    setPhase('wait');
    setMs(null);
    const delay = 1400 + Math.random() * 2400;
    timerRef.current = setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase('go');
    }, delay);
  };

  const handleBoxClick = () => {
    if (phase === 'idle' || phase === 'done' || phase === 'early') {
      startWait();
      return;
    }
    if (phase === 'wait') {
      clearTimeout(timerRef.current);
      arcadeSfx.remove(true);
      setPhase('early');
      return;
    }
    if (phase === 'go') {
      const diff = Math.round(performance.now() - goTimeRef.current);
      setMs(diff);
      setPhase('done');
      arcadeSfx.complete(true);
      if (!bestMs || diff < bestMs) {
        setBestMs(diff);
        saveScore('reaction', diff);
        onGameWin?.(`Phản xạ siêu nhân: ${diff}ms! ⚡`);
      }
    }
  };

  const bg =
    phase === 'wait'
      ? 'bg-[#FF5757] text-white'
      : phase === 'go'
      ? 'bg-[#4ADE80] text-black'
      : phase === 'early'
      ? 'bg-[#FF9F1C] text-black'
      : 'bg-[#14141F] text-white';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-black">
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#FFE600] font-mono-timer">
          Gần nhất: {ms ? `${ms} ms` : '--'}
        </span>
        <span className="rounded-lg bg-[#14141F] px-2.5 py-1 border border-[#09090B] text-[#4ADE80] font-mono-timer">
          Kỷ lục: {bestMs ? `${bestMs} ms` : '--'}
        </span>
      </div>

      <button
        type="button"
        onClick={handleBoxClick}
        className={`w-full h-44 rounded-2xl border-[3px] border-[#09090B] flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-colors ${bg}`}
      >
        {phase === 'idle' && (
          <>
            <Zap className="w-10 h-10 text-[#FFE600] mb-2" />
            <div className="text-base font-black">Bấm để bắt đầu đo phản xạ!</div>
            <div className="text-xs text-zinc-400 mt-1">Đợi chuyển XANH LÁ rồi chạm thật nhanh</div>
          </>
        )}
        {phase === 'wait' && (
          <>
            <div className="text-2xl font-black">ĐỢI ĐÃ... ✋</div>
            <div className="text-xs opacity-85 mt-1">Đừng bấm vội!</div>
          </>
        )}
        {phase === 'go' && (
          <>
            <div className="text-3xl font-black">CHẠM NGAY!! ⚡</div>
          </>
        )}
        {phase === 'early' && (
          <>
            <div className="text-xl font-black">Bấm hụt rồi bro! 😅</div>
            <div className="text-xs font-bold mt-1">Chạm lại để thử tiếp</div>
          </>
        )}
        {phase === 'done' && (
          <>
            <div className="font-mono-timer text-4xl font-black text-[#4ADE80]">{ms} ms</div>
            <div className="text-xs font-bold text-zinc-300 mt-1">
              {ms < 230 ? 'Tay nhanh như điện! 🔥' : ms < 320 ? 'Khá mượt đó bro!' : 'Chạm để thử lại cho nhanh hơn'}
            </div>
          </>
        )}
      </button>
    </div>
  );
}

/* ---------------- MAIN GAMES WRAPPER ---------------- */
export default function PepeGamesView({ onGameWin }) {
  const [game, setGame] = useState('whac'); // 'whac' | 'memory' | 'reaction'

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#FFE600] flex items-center gap-1.5">
            <Gamepad2 className="w-4 h-4" />
            Góc Game Offline — Xả Stress
          </h3>
          <span className="text-[10px] font-black text-[#4ADE80] bg-[#14141F] px-2 py-0.5 rounded border border-[#09090B]">
            100% Offline
          </span>
        </div>

        {/* Game Selector */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setGame('whac')}
            className={`arcade-btn flex items-center justify-center gap-1 rounded-xl py-2 px-1 text-[11px] font-black cursor-pointer ${
              game === 'whac' ? 'bg-[#FFE600] text-black' : 'bg-[#14141F] text-zinc-300'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            Đập Pepe
          </button>

          <button
            type="button"
            onClick={() => setGame('memory')}
            className={`arcade-btn flex items-center justify-center gap-1 rounded-xl py-2 px-1 text-[11px] font-black cursor-pointer ${
              game === 'memory' ? 'bg-[#38BDF8] text-black' : 'bg-[#14141F] text-zinc-300'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            Lật Thẻ
          </button>

          <button
            type="button"
            onClick={() => setGame('reaction')}
            className={`arcade-btn flex items-center justify-center gap-1 rounded-xl py-2 px-1 text-[11px] font-black cursor-pointer ${
              game === 'reaction' ? 'bg-[#4ADE80] text-black' : 'bg-[#14141F] text-zinc-300'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            Phản Xạ
          </button>
        </div>

        <div className="pt-1">
          {game === 'whac' && <WhacAPepe onGameWin={onGameWin} />}
          {game === 'memory' && <MemoryMatch onGameWin={onGameWin} />}
          {game === 'reaction' && <ReactionTest onGameWin={onGameWin} />}
        </div>
      </div>
    </motion.div>
  );
}
