import { motion } from 'framer-motion';
import { Flame, Trophy, Clock, Heart, CheckSquare } from 'lucide-react';

export default function StatsView({
  history,
  currentStreak,
  todayMinutes,
  passionStats = {},
  adhocLog = [],
}) {
  // Build last 7 days list (local calendar date, 00:00 midnight boundary)
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dayNum = String(d.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${dayNum}`;
    const label = i === 0 ? 'Nay' : `${d.getDate()}/${d.getMonth() + 1}`;
    const entry = history[key] || { totalMinutes: 0, completedCount: 0 };
    const mins = i === 0 ? Math.max(todayMinutes, entry.totalMinutes || 0) : entry.totalMinutes || 0;
    days.push({ key, label, mins, completedCount: entry.completedCount || 0 });
  }

  const weekMinutes = days.reduce((acc, d) => acc + d.mins, 0);
  const maxMins = Math.max(60, ...days.map((d) => d.mins));

  const rankedPassions = Object.values(passionStats).sort(
    (a, b) => (b.totalMinutes + b.extraMinutes * 2) - (a.totalMinutes + a.extraMinutes * 2)
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="space-y-4"
    >
      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#FF9F1C] text-black p-4 arcade-box-lg">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase">
            <Flame className="w-4 h-4 fill-black" />
            Chuỗi Streak
          </div>
          <div className="mt-1 font-mono-timer text-3xl font-black">
            {currentStreak} <span className="text-base">ngày</span>
          </div>
          <p className="text-[11px] font-bold opacity-80 mt-0.5">
            Đủ 3 nhiệm vụ chính/ngày
          </p>
        </div>

        <div className="rounded-2xl bg-[#38BDF8] text-black p-4 arcade-box-lg">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase">
            <Clock className="w-4 h-4 stroke-[2.5]" />
            Cày tuần này
          </div>
          <div className="mt-1 font-mono-timer text-3xl font-black">
            {(weekMinutes / 60).toFixed(1)} <span className="text-base">giờ</span>
          </div>
          <p className="text-[11px] font-bold opacity-80 mt-0.5">
            Tổng {weekMinutes} phút tập trung
          </p>
        </div>
      </div>

      {/* Passion Ranking — Môn bro mê nhất */}
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#C084FC] flex items-center gap-1.5">
            <Heart className="w-4 h-4 fill-[#C084FC]" />
            Môn bro mê nhất (Tổng + Cày thêm)
          </h3>
        </div>

        {rankedPassions.length === 0 ? (
          <p className="text-xs text-zinc-400 font-semibold">
            Chưa có dữ liệu. Cứ bấm chạy giờ hoặc bấm 🔥 Cày thêm là bảng xếp hạng tự hiện lên!
          </p>
        ) : (
          <div className="space-y-2.5">
            {rankedPassions.map((item, idx) => (
              <div
                key={item.title}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#14141F] px-3 py-2.5 border-2 border-[#09090B]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-timer text-xs font-black text-[#FFE600] w-5">
                    #{idx + 1}
                  </span>
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-xs font-extrabold text-white truncate">
                    {item.title}
                  </span>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-timer text-xs font-black text-[#4ADE80]">
                    {item.totalMinutes}p
                  </div>
                  {item.extraMinutes > 0 && (
                    <div className="font-mono-timer text-[10px] font-black text-[#C084FC]">
                      +{item.extraMinutes}p mê
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 7-Day Bar Chart */}
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#FFE600] flex items-center gap-1.5">
            <Trophy className="w-4 h-4" />
            Phong độ 7 ngày gần nhất
          </h3>
          <span className="text-[11px] font-bold text-zinc-400">Reset 00:00 đêm</span>
        </div>

        <div className="flex items-end justify-between gap-2 h-36 pt-4">
          {days.map((day) => {
            const heightPct = Math.max(8, Math.round((day.mins / maxMins) * 100));
            return (
              <div key={day.key} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                <span className="font-mono-timer text-[10px] font-bold text-zinc-300">
                  {day.mins > 0 ? `${day.mins}p` : ''}
                </span>
                <div className="w-full flex-1 flex items-end">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${heightPct}%` }}
                    transition={{ type: 'spring', stiffness: 220, damping: 20 }}
                    className={`w-full rounded-t-lg border-2 border-[#09090B] ${
                      day.mins > 0 ? 'bg-[#4ADE80]' : 'bg-[#2C2C44]'
                    }`}
                  />
                </div>
                <span className="text-[11px] font-extrabold text-zinc-400">{day.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Ad-hoc Daily Log */}
      {adhocLog.length > 0 && (
        <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#38BDF8] flex items-center gap-1.5 mb-2.5">
            <CheckSquare className="w-4 h-4" />
            Nhật ký việc phát sinh đã xong
          </h3>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {adhocLog.slice(0, 15).map((entry, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-[#14141F] px-3 py-2 rounded-lg border border-[#09090B]"
              >
                <span className="font-bold text-zinc-200 truncate">
                  {entry.icon} {entry.title}
                </span>
                <span className="font-mono-timer text-[10px] text-zinc-400 shrink-0 ml-2">
                  {entry.dateKey}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
