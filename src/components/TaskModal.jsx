import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { CATEGORY_ACCENTS } from '../data/presets';

export default function TaskModal({ isOpen, editingTask, onClose, onSave }) {
  const [title, setTitle] = useState('');
  const [scheduledTime, setScheduledTime] = useState('07:00');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [selectedAccent, setSelectedAccent] = useState(CATEGORY_ACCENTS[0]);

  useEffect(() => {
    if (editingTask) {
      setTitle(editingTask.title);
      setScheduledTime(editingTask.scheduledTime || '07:00');
      setDurationMinutes(editingTask.durationMinutes || 60);
      const found =
        CATEGORY_ACCENTS.find((c) => c.color === editingTask.accent) || CATEGORY_ACCENTS[0];
      setSelectedAccent(found);
    } else {
      setTitle('');
      setScheduledTime('07:00');
      setDurationMinutes(60);
      setSelectedAccent(CATEGORY_ACCENTS[0]);
    }
  }, [editingTask, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      scheduledTime,
      durationMinutes: Math.max(1, Math.min(240, Number(durationMinutes) || 30)),
      icon: selectedAccent.icon,
      accent: selectedAccent.color,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-3"
          onClick={onClose}
        >
          <motion.form
            initial={{ y: 80, scale: 0.94, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={{ y: 80, scale: 0.94, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl bg-[#202032] p-5 arcade-box-lg text-white space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-[#FFE600]">
                {editingTask ? 'Sửa nhiệm vụ' : 'Thêm nhiệm vụ mới'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-[#2C2C44] text-zinc-300 border border-[#09090B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase text-zinc-300 mb-1.5">
                Tên việc cần làm
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Ôn từ vựng HSK 2"
                required
                className="w-full rounded-xl bg-[#14141F] px-3.5 py-2.5 text-sm font-bold text-white border-2 border-[#09090B] focus:outline-none focus:border-[#FFE600]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-extrabold uppercase text-zinc-300 mb-1.5">
                  Giờ dự kiến
                </label>
                <input
                  type="time"
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-xl bg-[#14141F] px-3 py-2.5 text-sm font-bold text-white border-2 border-[#09090B] font-mono-timer focus:outline-none focus:border-[#FFE600]"
                />
              </div>

              <div>
                <label className="block text-xs font-extrabold uppercase text-zinc-300 mb-1.5">
                  Thời lượng (phút)
                </label>
                <input
                  type="number"
                  min={1}
                  max={240}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="w-full rounded-xl bg-[#14141F] px-3 py-2.5 text-sm font-bold text-white border-2 border-[#09090B] font-mono-timer focus:outline-none focus:border-[#FFE600]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase text-zinc-300 mb-1.5">
                Màu & Biểu tượng
              </label>
              <div className="flex items-center gap-2">
                {CATEGORY_ACCENTS.map((item) => {
                  const active = selectedAccent.color === item.color;
                  return (
                    <button
                      key={item.color}
                      type="button"
                      onClick={() => setSelectedAccent(item)}
                      className={`flex-1 py-2 rounded-xl text-lg border-2 border-[#09090B] cursor-pointer transition-transform ${
                        active ? 'scale-110 ring-2 ring-white' : 'opacity-70'
                      }`}
                      style={{ backgroundColor: item.color }}
                    >
                      {item.icon}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="arcade-btn w-full rounded-xl bg-[#4ADE80] text-black py-3 text-sm font-black uppercase tracking-wide cursor-pointer"
            >
              {editingTask ? 'Lưu thay đổi' : 'Chốt thêm việc'}
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
