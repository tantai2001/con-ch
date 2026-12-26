import { useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, Shuffle, Link2, ExternalLink, Sparkles, Volume2, Music, Square } from 'lucide-react';
import { djSfx, arcadeSfx } from '../utils/sound';

const RADIO_STATIONS = [
  {
    id: 'groovesalad',
    name: 'Groove Salad Chill',
    genre: 'Chillout / Ambient Beats',
    url: 'https://ice1.somafm.com/groovesalad-128-mp3',
    color: '#4ADE80',
  },
  {
    id: 'fluid',
    name: 'Fluid Hip-Hop Beats',
    genre: 'Instrumental Rap / Lo-fi',
    url: 'https://ice1.somafm.com/fluid-128-mp3',
    color: '#FFE600',
  },
  {
    id: 'beatblender',
    name: 'Beat Blender EDM',
    genre: 'Deep House / EDM Vibe',
    url: 'https://ice1.somafm.com/beatblender-128-mp3',
    color: '#38BDF8',
  },
  {
    id: 'lush',
    name: 'Lush Vocal Chill',
    genre: 'Dreamy Electronic Vocals',
    url: 'https://ice1.somafm.com/lush-128-mp3',
    color: '#C084FC',
  },
];

const SOUNDCLOUD_ARTISTS = [
  { label: 'Phan Mạnh Quỳnh', url: 'https://soundcloud.com/search/sounds?q=Phan%20Manh%20Quynh' },
  { label: 'Phạm Nguyên Ngọc', url: 'https://soundcloud.com/search/sounds?q=Pham%20Nguyen%20Ngoc' },
  { label: 'Đen Vâu', url: 'https://soundcloud.com/search/sounds?q=Den%20Vau' },
  { label: 'Avicii', url: 'https://soundcloud.com/search/sounds?q=Avicii' },
];

const DJ_PADS = [
  { id: 'bonk', label: 'BONK!', icon: '🏏', color: '#FF5757', fn: () => arcadeSfx.bonk(true) },
  { id: 'bruh', label: 'Bruh...', icon: '🗿', color: '#94A3B8', fn: () => arcadeSfx.bruh(true) },
  { id: 'airhorn', label: 'Còi MLG', icon: '📢', color: '#FFE600', fn: () => arcadeSfx.airhorn(true) },
  { id: 'frog', label: 'Ếch Ộp', icon: '🐸', color: '#4ADE80', fn: () => arcadeSfx.frog(true) },
  { id: 'boing', label: 'Boing!', icon: '🌀', color: '#38BDF8', fn: () => arcadeSfx.boing(true) },
  { id: 'coin', label: 'Ăn Xu', icon: '🪙', color: '#FACC15', fn: () => arcadeSfx.coin(true) },
  { id: 'rimshot', label: 'Ba-dum-tss', icon: '🥁', color: '#FB923C', fn: () => arcadeSfx.rimshot(true) },
  { id: 'laser', label: 'Laser Pew', icon: '🔫', color: '#C084FC', fn: () => djSfx.laser() },
  { id: 'kick', label: 'Bass Kick', icon: '🔊', color: '#F43F5E', fn: () => djSfx.kick() },
  { id: 'snare', label: 'Snare Đập', icon: '💥', color: '#F97316', fn: () => djSfx.snare() },
  { id: 'synth1', label: 'Synth Đô', icon: '🎹', color: '#22D3EE', fn: () => djSfx.synth(523.25) },
  { id: 'clap', label: 'Vỗ Tay', icon: '👏', color: '#FB7185', fn: () => djSfx.clap() },
];

export default function PepeDJView({ bgMode = 'off', onToggleBgMusic, onPepeDance }) {
  const [activeStation, setActiveStation] = useState(null);
  const [scLink, setScLink] = useState('');
  const [embeddedScUrl, setEmbeddedScUrl] = useState(null);
  const [activePad, setActivePad] = useState(null);

  const playRandomStation = () => {
    const others = RADIO_STATIONS.filter((s) => s.id !== activeStation?.id);
    const pick = others[Math.floor(Math.random() * others.length)];
    setActiveStation(pick);
    onPepeDance?.(`Đài ${pick.name}`);
  };

  const handleEmbedSoundCloud = (e) => {
    e.preventDefault();
    if (!scLink.trim()) return;
    setEmbeddedScUrl(scLink.trim());
    setScLink('');
    onPepeDance?.('Nhạc SoundCloud');
  };

  const hitPad = (pad) => {
    setActivePad(pad.id);
    pad.fn();
    onPepeDance?.(pad.label);
    setTimeout(() => setActivePad(null), 160);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      {/* Background Beat Loop Card (Lo-fi & Arcade) */}
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#C084FC] flex items-center gap-1.5">
            <Music className="w-4 h-4" />
            Nhạc nền Lo-fi / Arcade (Offline)
          </h3>
          {bgMode !== 'off' && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#4ADE80] text-black px-2 py-0.5 text-[10px] font-black">
              Đang phát
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => onToggleBgMusic?.('lofi')}
            className={`arcade-btn rounded-xl py-2.5 px-2 text-xs font-black cursor-pointer ${
              bgMode === 'lofi' ? 'bg-[#38BDF8] text-black' : 'bg-[#14141F] text-zinc-200'
            }`}
          >
            🎧 Lo-fi Chill
          </button>

          <button
            type="button"
            onClick={() => onToggleBgMusic?.('arcade')}
            className={`arcade-btn rounded-xl py-2.5 px-2 text-xs font-black cursor-pointer ${
              bgMode === 'arcade' ? 'bg-[#FFE600] text-black' : 'bg-[#14141F] text-zinc-200'
            }`}
          >
            🕹️ Arcade
          </button>

          <button
            type="button"
            onClick={() => onToggleBgMusic?.('off')}
            className={`arcade-btn flex items-center justify-center gap-1 rounded-xl py-2.5 px-2 text-xs font-black cursor-pointer ${
              bgMode === 'off' ? 'bg-zinc-700 text-zinc-300' : 'bg-[#FF5757] text-white'
            }`}
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            Tắt
          </button>
        </div>
      </div>

      {/* 12-Pad Meme Soundboard & DJ */}
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#4ADE80] flex items-center gap-1.5">
            <Volume2 className="w-4 h-4" />
            Bàn Âm Thanh Meme (12 Tiếng)
          </h3>
          <span className="text-[11px] font-bold text-zinc-400">Bấm nghịch xả stress</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {DJ_PADS.map((pad) => {
            const isHit = activePad === pad.id;
            return (
              <motion.button
                key={pad.id}
                type="button"
                whileTap={{ scale: 0.88 }}
                animate={isHit ? { scale: 1.08, rotate: [-3, 3, 0] } : { scale: 1 }}
                onClick={() => hitPad(pad)}
                className="arcade-btn rounded-xl p-2.5 flex flex-col items-center justify-center gap-1 text-black cursor-pointer select-none"
                style={{ backgroundColor: pad.color }}
              >
                <span className="text-xl">{pad.icon}</span>
                <span className="text-[10px] font-black uppercase tracking-tight text-center leading-none">
                  {pad.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Radio Online Card */}
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#FFE600] flex items-center gap-1.5">
            <Radio className="w-4 h-4" />
            Radio Chill & EDM (0% Quảng cáo)
          </h3>
          <button
            type="button"
            onClick={playRandomStation}
            className="arcade-btn inline-flex items-center gap-1 rounded-lg bg-[#4ADE80] text-black px-2.5 py-1 text-[11px] font-black cursor-pointer"
          >
            <Shuffle className="w-3 h-3" />
            Ngẫu nhiên
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {RADIO_STATIONS.map((st) => {
            const active = activeStation?.id === st.id;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setActiveStation(st);
                  onPepeDance?.(`Đài ${st.name}`);
                }}
                className={`arcade-btn rounded-xl p-2.5 text-left cursor-pointer ${
                  active ? 'text-black' : 'bg-[#14141F] text-white'
                }`}
                style={active ? { backgroundColor: st.color } : undefined}
              >
                <div className="text-xs font-black truncate">{st.name}</div>
                <div className={`text-[10px] truncate ${active ? 'text-black/75 font-bold' : 'text-zinc-400'}`}>
                  {st.genre}
                </div>
              </button>
            );
          })}
        </div>

        {activeStation && (
          <div className="rounded-xl bg-[#14141F] p-3 border-2 border-[#09090B] space-y-2">
            <div className="flex items-center justify-between text-xs font-black text-[#4ADE80]">
              <span>📻 Đang phát: {activeStation.name}</span>
              <button
                type="button"
                onClick={() => setActiveStation(null)}
                className="text-[11px] text-[#FF5757] underline cursor-pointer"
              >
                Tắt đài
              </button>
            </div>
            <audio
              key={activeStation.url}
              src={activeStation.url}
              controls
              autoPlay
              className="w-full h-10"
            />
          </div>
        )}
      </div>

      {/* SoundCloud Card */}
      <div className="rounded-2xl bg-[#202032] p-4 arcade-box-lg space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-black uppercase tracking-wide text-[#FF9F1C] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            SoundCloud Nhạc Việt & EDM
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SOUNDCLOUD_ARTISTS.map((a) => (
            <a
              key={a.label}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="arcade-btn inline-flex items-center gap-1 rounded-lg bg-[#14141F] text-zinc-200 px-2.5 py-1.5 text-[11px] font-black"
            >
              {a.label}
              <ExternalLink className="w-3 h-3 text-[#FF9F1C]" />
            </a>
          ))}
        </div>

        <form onSubmit={handleEmbedSoundCloud} className="flex gap-2">
          <div className="relative flex-1">
            <Link2 className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={scLink}
              onChange={(e) => setScLink(e.target.value)}
              placeholder="Dán link bài hát/playlist SoundCloud..."
              className="w-full rounded-xl bg-[#14141F] pl-8 pr-3 py-2 text-xs font-bold text-white border-2 border-[#09090B] focus:outline-none focus:border-[#FF9F1C]"
            />
          </div>
          <button
            type="submit"
            className="arcade-btn rounded-xl bg-[#FF9F1C] text-black px-3 py-2 text-xs font-black cursor-pointer shrink-0"
          >
            Nhúng
          </button>
        </form>

        {embeddedScUrl && (
          <iframe
            title="SoundCloud Player"
            width="100%"
            height="166"
            scrolling="no"
            frameBorder="no"
            allow="autoplay"
            className="rounded-xl border-2 border-[#09090B]"
            src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(
              embeddedScUrl
            )}&color=%23ff5500&auto_play=true&hide_related=false&show_comments=false&show_user=true&show_reposts=false`}
          />
        )}
      </div>
    </motion.div>
  );
}
