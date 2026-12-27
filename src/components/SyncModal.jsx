import { useState } from 'react';
import { X, Cloud, RefreshCw, Copy, Download, Check } from 'lucide-react';

export default function SyncModal({
  isOpen,
  syncRoom,
  syncStatus,
  syncError,
  onClose,
  onConnectRoom,
  onDisconnectRoom,
  onSyncNow,
  onExportCode,
  onImportCode,
}) {
  const [roomInput, setRoomInput] = useState(syncRoom || '');
  const [importText, setImportText] = useState('');
  const [copied, setCopied] = useState(false);
  const [msg, setMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmitRoom = (e) => {
    e.preventDefault();
    const cleaned = roomInput.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (cleaned.length < 3) {
      setMsg('Mã phòng cần ít nhất 3 ký tự (chữ không dấu hoặc số).');
      return;
    }
    setMsg('');
    onConnectRoom(cleaned);
  };

  const handleCopy = async () => {
    const code = onExportCode();
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setMsg('Đã copy mã dữ liệu! Qua máy kia dán vào là xong.');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setImportText(code);
      setMsg('Trình duyệt chặn copy tự động, bro copy đoạn mã trong ô bên dưới nhé.');
    }
  };

  const handleImport = () => {
    if (!importText.trim()) return;
    const ok = onImportCode(importText.trim());
    if (ok) {
      setImportText('');
      setMsg('Nhập dữ liệu thành công! 🎉');
    } else {
      setMsg('Mã dữ liệu không hợp lệ, bro kiểm tra lại nhé.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-[#202032] p-5 arcade-box-lg space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-black uppercase tracking-wide text-[#38BDF8] flex items-center gap-2">
            <Cloud className="w-5 h-5" />
            Đồng bộ Điện thoại ↔ Web
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#2C2C44] text-zinc-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud Room Sync */}
        <form onSubmit={handleSubmitRoom} className="space-y-2.5 rounded-xl bg-[#14141F] p-3.5 border-2 border-[#09090B]">
          <div className="text-xs font-black text-[#FFE600] uppercase">
            Đồng bộ tự động qua Cloud
          </div>
          <p className="text-[11px] text-zinc-400 font-semibold">
            Nhập cùng 1 mã phòng (ví dụ <code className="text-white">tantai2001</code>) trên cả điện thoại và máy tính để tự đồng bộ.
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value)}
              placeholder="Nhập mã phòng (vd: tantai2001)"
              className="flex-1 rounded-xl bg-[#202032] px-3 py-2 text-xs font-bold text-white border-2 border-[#09090B] focus:outline-none focus:border-[#38BDF8]"
            />
            <button
              type="submit"
              className="arcade-btn rounded-xl bg-[#38BDF8] text-black px-3 py-2 text-xs font-black cursor-pointer shrink-0"
            >
              Kết nối
            </button>
          </div>

          {syncRoom && (
            <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-bold">
              <span className="text-zinc-300">
                Phòng: <span className="text-[#4ADE80] font-black">{syncRoom}</span> •{' '}
                {syncStatus === 'syncing'
                  ? 'Đang đồng bộ...'
                  : syncStatus === 'ok'
                  ? 'Đã đồng bộ ✓'
                  : syncStatus === 'no_kv'
                  ? 'Chưa gắn SYNC_KV trên Cloudflare'
                  : 'Lỗi kết nối'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onSyncNow}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2C2C44] px-2 py-1 text-zinc-200 hover:text-white cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Sync
                </button>
                <button
                  type="button"
                  onClick={onDisconnectRoom}
                  className="rounded-lg bg-rose-500/20 px-2 py-1 text-rose-300 hover:bg-rose-500 hover:text-white cursor-pointer"
                >
                  Ngắt
                </button>
              </div>
            </div>
          )}

          {syncError === 'NO_KV' && (
            <div className="rounded-lg bg-[#FF9F1C]/15 border border-[#FF9F1C] p-2 text-[11px] text-[#FF9F1C] font-semibold">
              Trên Cloudflare Workers &gt; <b>Settings</b> &gt; <b>Bindings</b>, bro thêm 1 KV Namespace tên <code>SYNC_KV</code> rồi deploy lại là tự sync ngay!
            </div>
          )}
        </form>

        {/* Manual Copy / Paste Fallback */}
        <div className="space-y-2 rounded-xl bg-[#14141F] p-3.5 border-2 border-[#09090B]">
          <div className="text-xs font-black text-[#4ADE80] uppercase">
            Hoặc Copy / Dán mã nhanh
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="arcade-btn flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#4ADE80] text-black py-2 px-3 text-xs font-black cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Đã copy!' : 'Copy mã dữ liệu'}
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Dán mã dữ liệu từ máy kia vào đây..."
              className="flex-1 rounded-xl bg-[#202032] px-3 py-2 text-xs font-bold text-white border-2 border-[#09090B] focus:outline-none focus:border-[#4ADE80]"
            />
            <button
              type="button"
              onClick={handleImport}
              className="arcade-btn inline-flex items-center gap-1 rounded-xl bg-[#FFE600] text-black px-3 py-2 text-xs font-black cursor-pointer shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Nhập
            </button>
          </div>
        </div>

        {msg && (
          <div className="text-center text-xs font-bold text-[#FFE600]">{msg}</div>
        )}
      </div>
    </div>
  );
}
