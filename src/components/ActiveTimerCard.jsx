import { motion } from 'framer-motion';
import { Pause, CheckCircle2, Plus, Sparkles, Flame, Square } from 'lucide-react';

export function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function ActiveTimerCard({
  task,
  liveSeconds,
  wakeLockActive,
  onPause,
  onComplete,
  onAddFive,
  onStopOvertime,
}) {
  if (!task) return null;

  const isOvertime = task.status === 'overtime';
  const totalSec = task.durationMinutes * 60;
  const elapsed = Math.max(0, totalSec - liveSeconds);
  const pct = totalSec > 0 ? Math.min(100, Math.round((elapsed / totalSec) * 100)) : 0;

  return (
    <motion.div
      layout
      initial={{ scale: 0.9, opacity: 0, y: -12 }}
      animate={{ scale: 1, opacity: 1, y: 0 }}
      exit={{ scale: 0.88, opacity: 0, y: -12 }}
      transition={{ type: 'spring', stiffness: 320, damping: 24 }}
      className="rounded-2xl p-4 arcade-box-lg text-black relative overflow-hidden"
      style={{
        backgroundColor: isOvertime ? '#C084FC' : task.accent || '#FFE600',
      }}
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <motion.span
            animate={{ rotate: [0, -10, 10, 0] }}
            transition={{ duration: 1.4, repeat: Infinity }}
            className="text-2xl shrink-0"
          >
            {isOvertime ? '🔥' : task.icon}
          </motion.span>
          <div className="min-w-0">
            <div className="text-[11px] font-black uppercase tracking-wider opacity-85 flex items-center gap-1">
              <span className="inline-block w-2 h-2 rounded-full bg-red-600 animate-ping" />
              {isOvertime ? 'Đang cày thêm (Đam mê +)' : 'Đang chiến ngay'}
            </div>
            <h2 className="text-lg font-black truncate leading-tight">{task.title}</h2>
          </div>
        </div>

        {wakeLockActive && (
          <span className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-black/15 px-2 py-1 text-[11px] font-extrabold border border-black/30">
            <Sparkles className="w-3 h-3" /> Giữ sáng
          </span>
        )}
      </div>

      {/* Big Arcade Timer */}
      <div className="my-3 flex items-baseline justify-between rounded-xl bg-[#14141F] text-white px-4 py-3 border-[3px] border-[#09090B]">
        <span
          className={`font-mono-timer text-4xl sm:text-5xl font-extrabold tracking-tight ${
            isOvertime ? 'text-[#C084FC]' : 'text-[#FFE600]'
          }`}
        >
          {isOvertime ? `+${formatTime(liveSeconds)}` : formatTime(liveSeconds)}
        </span>
        <div className="text-right">
          {isOvertime ? (
            <>
              <div className="text-xs font-bold text-zinc-400">Chế độ</div>
              <div className="text-sm font-black text-[#4ADE80] flex items-center gap-1 justify-end">
                <Flame className="w-4 h-4 fill-[#4ADE80]" /> Bonus
              </div>
            </>
          ) : (
            <>
              <div className="text-xs font-bold text-zinc-400">Tiến độ</div>
              <div className="font-mono-timer text-lg font-extrabold text-[#4ADE80]">{pct}%</div>
            </>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {!isOvertime && (
        <div className="w-full h-3.5 rounded-full bg-[#14141F] border-2 border-[#09090B] overflow-hidden mb-3.5 p-0.5">
          <motion.div
            className="h-full rounded-full bg-[#4ADE80]"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>
      )}

      {/* Controls */}
      {isOvertime ? (
        <button
          type="button"
          onClick={onStopOvertime}
          className="arcade-btn w-full flex items-center justify-center gap-2 rounded-xl bg-[#4ADE80] text-black py-3 px-3 text-sm font-black cursor-pointer"
        >
          <Square className="w-4 h-4 fill-black" />
          Dừng & Lưu giờ cày thêm
        </button>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onPause}
            className="arcade-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#FFE600] text-black py-2.5 px-2 text-xs font-black cursor-pointer"
          >
            <Pause className="w-4 h-4 fill-black" />
            Tạm dừng
          </button>

          <button
            type="button"
            onClick={onAddFive}
            className="arcade-btn flex items-center justify-center gap-1 rounded-xl bg-white text-black py-2.5 px-2 text-xs font-black cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            5 phút
          </button>

          <button
            type="button"
            onClick={onComplete}
            className="arcade-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#4ADE80] text-black py-2.5 px-2 text-xs font-black cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
            Xong luôn
          </button>
        </div>
      )}
    </motion.div>
  );
}
