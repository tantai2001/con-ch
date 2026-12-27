import { motion } from 'framer-motion';
import {
  Play,
  CheckCircle2,
  Trash2,
  Edit3,
  Clock,
  AlertTriangle,
  RotateCcw,
  Flame,
} from 'lucide-react';
import { formatTime } from './ActiveTimerCard';

export default function TaskCard({
  task,
  liveSeconds,
  isOverdue,
  onStart,
  onStartOvertime,
  onComplete,
  onReopen,
  onEdit,
  onDelete,
}) {
  const isRunning = task.status === 'running';
  const isOvertime = task.status === 'overtime';
  const isPaused = task.status === 'paused';
  const isDone = task.status === 'done';

  const displayRemaining = isRunning ? liveSeconds : task.remainingSeconds;
  const totalSec = task.durationMinutes * 60;
  const elapsedSec = Math.max(0, totalSec - displayRemaining);
  const progressPct = totalSec > 0 ? Math.min(100, Math.round((elapsedSec / totalSec) * 100)) : 0;
  const extraMins = Math.floor((task.extraSeconds || 0) / 60);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.88, y: 18 }}
      animate={{
        opacity: isDone ? 0.72 : 1,
        scale: isDone ? 0.97 : 1,
        y: 0,
      }}
      exit={{
        opacity: 0,
        scale: 0.35,
        x: 90,
        rotate: -8,
        transition: { duration: 0.26, ease: 'easeIn' },
      }}
      transition={{
        layout: { type: 'spring', stiffness: 320, damping: 28 },
        duration: 0.25,
      }}
      className={`rounded-2xl p-3.5 arcade-box relative overflow-hidden ${
        isRunning || isOvertime
          ? 'bg-[#26263A] ring-2 ring-[#FFE600]'
          : isDone
          ? 'bg-[#181824]'
          : 'bg-[#202032]'
      }`}
    >
      {/* Left accent stripe */}
      <div
        className="absolute left-0 top-0 bottom-0 w-2 border-r-2 border-[#09090B]"
        style={{ backgroundColor: isDone ? '#52525B' : task.accent || '#FFE600' }}
      />

      <div className="pl-2.5 flex items-start justify-between gap-2">
        {/* Info */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 mb-1">
            {task.scheduledTime && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#14141F] px-2 py-0.5 text-[11px] font-extrabold text-zinc-200 border border-zinc-700 font-mono-timer">
                <Clock className="w-3 h-3 text-[#FFE600]" />
                {task.scheduledTime}
              </span>
            )}

            {isPaused && (
              <motion.span
                animate={{ scale: [1, 1.06, 1] }}
                transition={{ duration: 1.4, repeat: Infinity }}
                className="inline-flex items-center gap-1 rounded-md bg-[#FF9F1C] px-2 py-0.5 text-[11px] font-black text-black border border-[#09090B]"
              >
                <AlertTriangle className="w-3 h-3" />
                Dang dở • còn {formatTime(task.remainingSeconds)}
              </motion.span>
            )}

            {!isDone && !isRunning && !isOvertime && !isPaused && isOverdue && (
              <motion.span
                animate={{ opacity: [1, 0.55, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
                className="inline-flex items-center gap-1 rounded-md bg-[#FF5757] px-2 py-0.5 text-[11px] font-black text-white border border-[#09090B]"
              >
                Nhắc nhở • tới giờ rồi!
              </motion.span>
            )}

            {isDone && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#4ADE80]/20 px-2 py-0.5 text-[11px] font-extrabold text-[#4ADE80] border border-[#4ADE80]/40">
                Đã xong ✓
              </span>
            )}

            {extraMins > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#C084FC] px-2 py-0.5 text-[11px] font-black text-black border border-[#09090B]">
                <Flame className="w-3 h-3 fill-black" /> +{extraMins}p cày thêm
              </span>
            )}

            {task.carryoverSeconds > 0 && !isDone && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#FF5757] px-2 py-0.5 text-[11px] font-black text-white border border-[#09090B]">
                +{Math.round(task.carryoverSeconds / 60)}p nợ hôm qua
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xl shrink-0">{task.icon}</span>
            <h3
              className={`text-base font-extrabold truncate ${
                isDone ? 'line-through text-zinc-400' : 'text-white'
              }`}
            >
              {task.title}
            </h3>
          </div>

          <div className="mt-1 flex items-center gap-2 text-xs text-zinc-400 font-semibold">
            <span>Mục tiêu: {task.durationMinutes} phút</span>
            {isPaused && (
              <span className="text-[#FF9F1C]">• Đã làm {progressPct}%</span>
            )}
          </div>
        </div>

        {/* Quick Edit / Delete */}
        <div className="flex items-center gap-1 shrink-0">
          {!isDone && !isOvertime && (
            <button
              type="button"
              onClick={() => onEdit(task)}
              aria-label="Sửa việc"
              className="p-1.5 rounded-lg bg-[#2C2C44] text-zinc-300 hover:text-white border border-[#09090B] cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(task.id)}
            aria-label="Xóa việc"
            className="p-1.5 rounded-lg bg-[#2C2C44] text-rose-400 hover:bg-rose-500 hover:text-white border border-[#09090B] cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pl-2.5 mt-3 flex items-center gap-2">
        {!isDone && !isOvertime ? (
          <>
            <button
              type="button"
              onClick={() => onStart(task.id)}
              disabled={isRunning}
              className={`arcade-btn flex-1 flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 text-xs font-black cursor-pointer ${
                isRunning
                  ? 'bg-zinc-700 text-zinc-300 cursor-default'
                  : isPaused
                  ? 'bg-[#FF9F1C] text-black'
                  : 'bg-[#FFE600] text-black'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              {isRunning ? 'Đang chạy ở trên' : isPaused ? 'Làm tiếp' : 'Bắt đầu ngay'}
            </button>

            <button
              type="button"
              onClick={() => onComplete(task.id)}
              className="arcade-btn flex items-center justify-center gap-1 rounded-xl bg-[#4ADE80] text-black py-2 px-3 text-xs font-black cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
              Xong
            </button>
          </>
        ) : isOvertime ? (
          <div className="w-full rounded-xl bg-[#C084FC]/20 border border-[#C084FC] py-1.5 px-3 text-center text-xs font-black text-[#C084FC]">
            Đang đếm giờ cày thêm ở trên 🔥
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStartOvertime(task.id)}
              className="arcade-btn flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#C084FC] text-black py-2 px-3 text-xs font-black cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 fill-black" />
              Cày thêm giờ
            </button>
            <button
              type="button"
              onClick={() => onReopen(task.id)}
              className="arcade-btn flex items-center justify-center gap-1.5 rounded-xl bg-[#2C2C44] text-zinc-200 py-2 px-3 text-xs font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm lại
            </button>
          </>
        )}
      </div>
    </motion.div>
  );
}
