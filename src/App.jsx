import { useState, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import {
  Plus,
  Volume2,
  VolumeX,
  Flame,
  BarChart3,
  ListTodo,
  RotateCcw,
  Music,
  Sparkles,
  Gamepad2,
  Sun,
  Moon,
  Cloud,
} from 'lucide-react';
import { DEFAULT_PRESETS, SHIFT_PRESETS, PEPE_MOODS } from './data/presets';
import { arcadeSfx, bgMusic } from './utils/sound';
import PepeMascot from './components/PepeMascot';
import ArcadeBackground from './components/ArcadeBackground';
import ActiveTimerCard from './components/ActiveTimerCard';
import TaskCard from './components/TaskCard';
import StatsView from './components/StatsView';
import PepeDJView from './components/PepeDJView';
import PepeGamesView from './components/PepeGamesView';
import TaskModal from './components/TaskModal';
import SyncModal from './components/SyncModal';

const STORAGE_KEY = 'pepe_quest_state_v2';
const SYNC_ROOM_KEY = 'pepe_quest_sync_room';
const DEFAULT_SYNC_ROOM = 'tantai2001';
const SYNC_API_URL =
  typeof window !== 'undefined' && window.location.hostname.endsWith('workers.dev')
    ? '/api/sync'
    : 'https://con-ch.phamttai2001.workers.dev/api/sync';

function hasMeaningfulData(s) {
  if (!s) return false;
  const tasks = Array.isArray(s.tasks) ? s.tasks : [];
  const hasCarryover = tasks.some((t) => (t.carryoverSeconds || 0) > 0);
  const hasProgress = tasks.some(
    (t) => t.status !== 'todo' || (t.extraSeconds || 0) > 0 || t.remainingSeconds < t.durationMinutes * 60
  );
  const hasAdhoc = tasks.some((t) => t.kind === 'adhoc');
  const hasHistory = Object.keys(s.history || {}).length > 0;
  const hasPassion = Object.keys(s.passionStats || {}).length > 0;
  return hasCarryover || hasProgress || hasAdhoc || hasHistory || hasPassion;
}

function getTimeUntilMidnightLabel(nowMs = Date.now()) {
  const now = new Date(nowMs);
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffMins = Math.max(0, Math.ceil((midnight.getTime() - nowMs) / 60000));
  const h = Math.floor(diffMins / 60);
  const m = diffMins % 60;
  return `${h}g ${String(m).padStart(2, '0')}p`;
}

// Local calendar day rolls over at 00:00 midnight
function getLogicalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLogicalDateKey(dt);
}

function createDailyTasksFromTemplates(templates, carryoverMap = {}, extraCarryoverSeconds = 0) {
  return templates.map((tpl, idx) => {
    const taskCarryover = (carryoverMap[tpl.id] || 0) + (idx === 0 ? extraCarryoverSeconds : 0);
    const totalSeconds = tpl.durationMinutes * 60 + taskCarryover;
    return {
      ...tpl,
      baseDurationMinutes: tpl.durationMinutes,
      durationMinutes: Math.round(totalSeconds / 60),
      carryoverSeconds: taskCarryover,
      kind: 'daily',
      status: 'todo', // 'todo' | 'running' | 'paused' | 'done' | 'overtime'
      remainingSeconds: totalSeconds,
      baseRemainingSeconds: totalSeconds,
      extraSeconds: 0,
      baseExtraSeconds: 0,
      startedAt: null,
      completedAt: null,
    };
  });
}

function isTimeOverdue(scheduledTime) {
  if (!scheduledTime || !scheduledTime.includes(':')) return false;
  const [h, m] = scheduledTime.split(':').map(Number);
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

function isDayAllDailyDone(entry) {
  if (!entry) return false;
  if (typeof entry.allDailyDone === 'boolean') return entry.allDailyDone;
  if (entry.dailyTotalCount > 0) return entry.dailyCompletedCount >= entry.dailyTotalCount;
  return false;
}

function computeStreak(history, todayKey, todayAllDailyDone) {
  let streak = todayAllDailyDone ? 1 : 0;
  let cursorKey = todayKey;
  for (let i = 1; i <= 365; i++) {
    cursorKey = getPreviousDateKey(cursorKey);
    if (isDayAllDailyDone(history[cursorKey])) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function buildDayHistoryEntry(tasks, nowMs = Date.now()) {
  const dailyTasks = tasks.filter((t) => t.kind !== 'adhoc');
  const dailyCompletedCount = dailyTasks.filter((t) => t.status === 'done').length;
  const dailyTotalCount = dailyTasks.length;
  const completedCount = tasks.filter((t) => t.status === 'done').length;
  const totalMinutes = tasks.reduce((sum, t) => {
    const rem = t.status === 'running' ? computeLiveSeconds(t, nowMs) : t.remainingSeconds;
    const ext = t.status === 'overtime' ? computeLiveSeconds(t, nowMs) : t.extraSeconds || 0;
    return sum + Math.round((t.durationMinutes * 60 - rem + ext) / 60);
  }, 0);
  return {
    completedCount,
    dailyCompletedCount,
    dailyTotalCount,
    allDailyDone: dailyTotalCount > 0 && dailyCompletedCount >= dailyTotalCount,
    totalMinutes,
  };
}

function rolloverDayState(prevTasks, templates, prevDateKey, history, nowMs = Date.now()) {
  const { updated: reconciled } = reconcileElapsedOnTasks(prevTasks, nowMs);
  const templateIds = new Set(templates.map((tpl) => tpl.id));
  const carryoverMap = {};
  let extraCarryoverSeconds = 0;

  for (const t of reconciled) {
    if (t.kind !== 'adhoc' && t.status !== 'done') {
      const rem = Math.max(0, t.remainingSeconds || 0);
      if (rem > 0) {
        if (templateIds.has(t.id)) {
          carryoverMap[t.id] = (carryoverMap[t.id] || 0) + rem;
        } else {
          extraCarryoverSeconds += rem;
        }
      }
    }
  }

  // Keep ALL adhoc tasks (both unfinished and done) so user sees what is already completed
  const persistentAdhoc = reconciled
    .filter((t) => t.kind === 'adhoc')
    .map((t) =>
      t.status === 'running' || t.status === 'overtime'
        ? { ...t, status: t.status === 'overtime' ? 'done' : 'paused', startedAt: null }
        : t
    );

  const nextHistory = prevDateKey
    ? { ...history, [prevDateKey]: buildDayHistoryEntry(reconciled, nowMs) }
    : history;

  return {
    tasks: [...createDailyTasksFromTemplates(templates, carryoverMap, extraCarryoverSeconds), ...persistentAdhoc],
    history: nextHistory,
  };
}

function computeLiveSeconds(task, nowMs = Date.now()) {
  if (!task) return 0;
  if (task.status === 'running' && task.startedAt) {
    const elapsed = Math.floor((nowMs - task.startedAt) / 1000);
    return Math.max(0, (task.baseRemainingSeconds ?? task.remainingSeconds) - elapsed);
  }
  if (task.status === 'overtime' && task.startedAt) {
    const elapsed = Math.floor((nowMs - task.startedAt) / 1000);
    return (task.baseExtraSeconds ?? task.extraSeconds ?? 0) + Math.max(0, elapsed);
  }
  return task.remainingSeconds;
}

function reconcileElapsedOnTasks(tasks, nowMs = Date.now()) {
  let anyCompleted = false;
  const updated = tasks.map((t) => {
    if (t.status === 'running' && t.startedAt) {
      const rem = computeLiveSeconds(t, nowMs);
      if (rem <= 0) {
        anyCompleted = true;
        return {
          ...t,
          status: 'done',
          remainingSeconds: 0,
          baseRemainingSeconds: 0,
          startedAt: null,
          completedAt: nowMs,
        };
      }
      return { ...t, remainingSeconds: rem };
    }
    if (t.status === 'overtime' && t.startedAt) {
      const ext = computeLiveSeconds(t, nowMs);
      return { ...t, extraSeconds: ext };
    }
    return t;
  });
  return { updated, anyCompleted };
}

function buildPassionDelta(passionStats, task, addedTotalMins, addedExtraMins) {
  const key = task.title.trim().toLowerCase();
  const prev = passionStats[key] || {
    title: task.title,
    icon: task.icon || '⚡',
    totalMinutes: 0,
    extraMinutes: 0,
  };
  return {
    ...passionStats,
    [key]: {
      ...prev,
      totalMinutes: prev.totalMinutes + Math.max(0, addedTotalMins),
      extraMinutes: prev.extraMinutes + Math.max(0, addedExtraMins),
    },
  };
}

function normalizeIncomingState(parsed) {
  const todayKey = getLogicalDateKey();
  const templates = parsed.templates?.length ? parsed.templates : DEFAULT_PRESETS;
  const shift = parsed.shift === 'night' ? 'night' : 'day';
  const history = parsed.history || {};
  const passionStats = parsed.passionStats || {};
  const adhocLog = parsed.adhocLog || [];
  const soundEnabled = parsed.soundEnabled !== undefined ? parsed.soundEnabled : true;
  const updatedAt = typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now();

  if (parsed.dateKey === todayKey && Array.isArray(parsed.tasks)) {
    const normalized = parsed.tasks.map((t) => ({
      kind: t.kind || 'daily',
      extraSeconds: 0,
      ...t,
    }));
    const { updated } = reconcileElapsedOnTasks(normalized, Date.now());
    return {
      dateKey: todayKey,
      shift,
      templates,
      tasks: updated,
      history,
      passionStats,
      adhocLog,
      soundEnabled,
      updatedAt,
    };
  }

  // New day (past 00:00 midnight): roll over remaining daily time & keep all adhoc tasks
  const prevTasks = Array.isArray(parsed.tasks) ? parsed.tasks : [];
  const rolled = rolloverDayState(prevTasks, templates, parsed.dateKey, history, Date.now());

  return {
    dateKey: todayKey,
    shift,
    templates,
    tasks: rolled.tasks,
    history: rolled.history,
    passionStats,
    adhocLog,
    soundEnabled,
    updatedAt,
  };
}

function loadInitialState() {
  const todayKey = getLogicalDateKey();
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('pepe_quest_state_v1');
    if (raw) {
      return normalizeIncomingState(JSON.parse(raw));
    }
  } catch {
    // Fallback
  }

  return {
    dateKey: todayKey,
    shift: 'day',
    templates: DEFAULT_PRESETS,
    tasks: createDailyTasksFromTemplates(DEFAULT_PRESETS),
    history: {},
    passionStats: {},
    adhocLog: [],
    soundEnabled: true,
    updatedAt: 0,
  };
}

export default function App() {
  const [state, setState] = useState(loadInitialState);
  const [tab, setTab] = useState('today'); // 'today' | 'stats' | 'dj' | 'games'
  const [soundEnabled, setSoundEnabled] = useState(state.soundEnabled);
  const [bgMode, setBgMode] = useState('off');
  const [pepeWinFlash, setPepeWinFlash] = useState(false);
  const [manualMood, setManualMood] = useState(null);
  const [customQuote, setCustomQuote] = useState(null);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKind, setModalKind] = useState('daily');
  const [editingTask, setEditingTask] = useState(null);
  const [quickAdhocTitle, setQuickAdhocTitle] = useState('');
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncRoom, setSyncRoom] = useState(() => {
    const saved = localStorage.getItem(SYNC_ROOM_KEY);
    if (saved === '__off__') return '';
    return saved || DEFAULT_SYNC_ROOM;
  });
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'syncing' | 'ok' | 'no_kv' | 'error'
  const [syncError, setSyncError] = useState('');

  const wakeLockRef = useRef(null);
  const winTimeoutRef = useRef(null);
  const isFirstMountRef = useRef(true);
  const skipNextPushRef = useRef(false);
  const pushTimeoutRef = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const activeTask = useMemo(
    () => state.tasks.find((t) => t.status === 'running' || t.status === 'overtime') || null,
    [state.tasks]
  );

  const pushStateToCloud = async (room, payload) => {
    if (!room) return;
    setSyncStatus('syncing');
    try {
      const res = await fetch(`${SYNC_API_URL}?room=${encodeURIComponent(room)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setSyncStatus(json.error === 'NO_KV' || json.error === 'NO_STORAGE' ? 'no_kv' : 'error');
        setSyncError(json.error || 'SYNC_FAILED');
        return;
      }
      setSyncStatus('ok');
      setSyncError('');
    } catch {
      setSyncStatus('error');
      setSyncError('NETWORK');
    }
  };

  const pullStateFromCloud = async (room, pushIfEmptyOrNewer = true) => {
    if (!room) return;
    setSyncStatus('syncing');
    try {
      const res = await fetch(`${SYNC_API_URL}?room=${encodeURIComponent(room)}`);
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setSyncStatus(json.error === 'NO_KV' || json.error === 'NO_STORAGE' ? 'no_kv' : 'error');
        setSyncError(json.error || 'SYNC_FAILED');
        return;
      }
      const remote = json.data;
      const localNow = stateRef.current;
      const localHasData = hasMeaningfulData(localNow);
      const remoteHasData = hasMeaningfulData(remote);

      const shouldPullRemote =
        remote &&
        ((!localHasData && remoteHasData) ||
          ((remoteHasData || !localHasData) && (remote.updatedAt || 0) > (localNow.updatedAt || 0)));

      if (shouldPullRemote) {
        skipNextPushRef.current = true;
        const normalized = normalizeIncomingState(remote);
        setState(normalized);
        setSoundEnabled(normalized.soundEnabled);
        setSyncStatus('ok');
        setSyncError('');
      } else if (
        pushIfEmptyOrNewer &&
        localHasData &&
        (!remote || !remoteHasData || (localNow.updatedAt || 0) > (remote.updatedAt || 0))
      ) {
        const ts = localNow.updatedAt || Date.now();
        await pushStateToCloud(room, { ...localNow, soundEnabled, updatedAt: ts });
      } else {
        setSyncStatus('ok');
        setSyncError('');
      }
    } catch {
      setSyncStatus('error');
      setSyncError('NETWORK');
    }
  };

  // Persist to localStorage & debounced cloud push
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      try {
        if (hasMeaningfulData(state)) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, soundEnabled }));
        }
      } catch {
        // Ignore quota errors
      }
      return;
    }

    const nextUpdatedAt = skipNextPushRef.current ? state.updatedAt || Date.now() : Date.now();
    const payload = { ...state, soundEnabled, updatedAt: nextUpdatedAt };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }

    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    if (syncRoom) {
      if (pushTimeoutRef.current) clearTimeout(pushTimeoutRef.current);
      pushTimeoutRef.current = setTimeout(() => {
        pushStateToCloud(syncRoom, payload);
      }, 900);
    }
  }, [state, soundEnabled, syncRoom]);

  // Initial pull & periodic 15s sync when tab is visible
  useEffect(() => {
    if (!syncRoom) return;
    pullStateFromCloud(syncRoom, true);
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') {
        pullStateFromCloud(syncRoom, false);
      }
    }, 15000);
    return () => clearInterval(id);
  }, [syncRoom]);

  // Reconcile timer when returning to tab / unlocking phone
  useEffect(() => {
    const syncOnVisible = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        setNowTick(now);
        let finishedNow = false;
        setState((prev) => {
          const { updated, anyCompleted } = reconcileElapsedOnTasks(prev.tasks, now);
          if (anyCompleted) finishedNow = true;
          return { ...prev, tasks: updated };
        });
        if (finishedNow) {
          triggerWinCelebration();
          arcadeSfx.alarm(soundEnabled);
        }
      }
    };
    document.addEventListener('visibilitychange', syncOnVisible);
    return () => document.removeEventListener('visibilitychange', syncOnVisible);
  }, [soundEnabled]);

  // Check 00:00 midnight day rollover every 15 seconds
  useEffect(() => {
    const id = setInterval(() => {
      const currentKey = getLogicalDateKey();
      setState((prev) => {
        if (prev.dateKey === currentKey) return prev;
        const rolled = rolloverDayState(prev.tasks, prev.templates, prev.dateKey, prev.history, Date.now());
        return {
          ...prev,
          dateKey: currentKey,
          tasks: rolled.tasks,
          history: rolled.history,
        };
      });
    }, 15000);
    return () => clearInterval(id);
  }, []);

  // Screen Wake Lock while active timer is running
  useEffect(() => {
    let cancelled = false;
    async function syncWakeLock() {
      if (activeTask && 'wakeLock' in navigator) {
        try {
          const sentinel = await navigator.wakeLock.request('screen');
          if (!cancelled) {
            wakeLockRef.current = sentinel;
            setWakeLockActive(true);
          } else {
            sentinel.release().catch(() => {});
          }
        } catch {
          setWakeLockActive(false);
        }
      } else {
        if (wakeLockRef.current) {
          wakeLockRef.current.release().catch(() => {});
          wakeLockRef.current = null;
        }
        setWakeLockActive(false);
      }
    }
    syncWakeLock();
    return () => {
      cancelled = true;
    };
  }, [Boolean(activeTask)]);

  // Live 1s tick based on Date.now()
  useEffect(() => {
    if (!activeTask) return;
    const interval = setInterval(() => {
      const now = Date.now();
      setNowTick(now);

      if (activeTask.status === 'running') {
        const rem = computeLiveSeconds(activeTask, now);
        if (rem <= 0) {
          setState((prev) => {
            const target = prev.tasks.find((t) => t.id === activeTask.id);
            const nextTasks = prev.tasks.map((t) =>
              t.id === activeTask.id
                ? {
                    ...t,
                    status: 'done',
                    remainingSeconds: 0,
                    baseRemainingSeconds: 0,
                    startedAt: null,
                    completedAt: now,
                  }
                : t
            );
            const nextPassion = target
              ? buildPassionDelta(prev.passionStats || {}, target, target.durationMinutes, 0)
              : prev.passionStats;

            return {
              ...prev,
              tasks: nextTasks,
              passionStats: nextPassion,
              history: {
                ...prev.history,
                [prev.dateKey]: buildDayHistoryEntry(nextTasks, now),
              },
            };
          });
          triggerWinCelebration();
          arcadeSfx.alarm(soundEnabled);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTask?.id, activeTask?.status, soundEnabled]);

  const triggerWinCelebration = () => {
    setManualMood(null);
    setPepeWinFlash(true);
    setCustomQuote(
      PEPE_MOODS.win.quotes[Math.floor(Math.random() * PEPE_MOODS.win.quotes.length)]
    );
    confetti({ particleCount: 75, spread: 80, origin: { y: 0.55 } });
    if (winTimeoutRef.current) clearTimeout(winTimeoutRef.current);
    winTimeoutRef.current = setTimeout(() => {
      setPepeWinFlash(false);
      setCustomQuote(null);
    }, 4500);
  };

  // Start or resume a task (auto-pauses any other running/overtime task!)
  const handleStartTask = (taskId) => {
    arcadeSfx.start(soundEnabled);
    setManualMood(null);
    setCustomQuote(null);
    const now = Date.now();
    setNowTick(now);

    setState((prev) => {
      const wasSwitched = prev.tasks.some(
        (t) => (t.status === 'running' || t.status === 'overtime') && t.id !== taskId
      );
      if (wasSwitched) {
        setCustomQuote('Đổi kèo mượt luôn! Việc kia tui giữ nguyên số phút dang dở rồi nha 👍');
      }

      let nextPassion = prev.passionStats || {};
      const nextTasks = prev.tasks.map((t) => {
        if (t.id === taskId) {
          return {
            ...t,
            status: 'running',
            baseRemainingSeconds: t.remainingSeconds,
            startedAt: now,
          };
        }
        if (t.status === 'running') {
          const rem = computeLiveSeconds(t, now);
          return {
            ...t,
            status: 'paused',
            remainingSeconds: rem,
            baseRemainingSeconds: rem,
            startedAt: null,
          };
        }
        if (t.status === 'overtime') {
          const ext = computeLiveSeconds(t, now);
          const addedMins = Math.round((ext - (t.extraSeconds || 0)) / 60);
          nextPassion = buildPassionDelta(nextPassion, t, addedMins, addedMins);
          return {
            ...t,
            status: 'done',
            extraSeconds: ext,
            baseExtraSeconds: ext,
            startedAt: null,
          };
        }
        return t;
      });

      return { ...prev, tasks: nextTasks, passionStats: nextPassion };
    });
  };

  const handleStartOvertime = (taskId) => {
    arcadeSfx.start(soundEnabled);
    setManualMood(null);
    const now = Date.now();
    setNowTick(now);
    setCustomQuote('Quá máu luôn bro! Bấm đếm giờ cày thêm để xem nay mê môn này cỡ nào 🔥');

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.id === taskId) {
          const baseExt = t.extraSeconds || 0;
          return {
            ...t,
            status: 'overtime',
            baseExtraSeconds: baseExt,
            startedAt: now,
          };
        }
        if (t.status === 'running') {
          const rem = computeLiveSeconds(t, now);
          return {
            ...t,
            status: 'paused',
            remainingSeconds: rem,
            baseRemainingSeconds: rem,
            startedAt: null,
          };
        }
        if (t.status === 'overtime') {
          const ext = computeLiveSeconds(t, now);
          return { ...t, status: 'done', extraSeconds: ext, baseExtraSeconds: ext, startedAt: null };
        }
        return t;
      }),
    }));
  };

  const handleStopOvertime = () => {
    arcadeSfx.complete(soundEnabled);
    const now = Date.now();
    triggerWinCelebration();

    setState((prev) => {
      let nextPassion = prev.passionStats || {};
      const nextTasks = prev.tasks.map((t) => {
        if (t.status !== 'overtime') return t;
        const ext = computeLiveSeconds(t, now);
        const addedMins = Math.max(1, Math.round((ext - (t.extraSeconds || 0)) / 60));
        nextPassion = buildPassionDelta(nextPassion, t, addedMins, addedMins);
        return {
          ...t,
          status: 'done',
          extraSeconds: ext,
          baseExtraSeconds: ext,
          startedAt: null,
        };
      });
      return {
        ...prev,
        tasks: nextTasks,
        passionStats: nextPassion,
        history: {
          ...prev.history,
          [prev.dateKey]: buildDayHistoryEntry(nextTasks, now),
        },
      };
    });
  };

  const handlePauseActive = () => {
    arcadeSfx.pause(soundEnabled);
    const now = Date.now();
    setCustomQuote('Tạm nghỉ chút nha bro, lát quay lại chiến tiếp chỗ đang dở!');
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (t.status !== 'running') return t;
        const rem = computeLiveSeconds(t, now);
        return {
          ...t,
          status: 'paused',
          remainingSeconds: rem,
          baseRemainingSeconds: rem,
          startedAt: null,
        };
      }),
    }));
  };

  const handleAddFiveMinutes = () => {
    arcadeSfx.click(soundEnabled);
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.status === 'running'
          ? {
              ...t,
              durationMinutes: t.durationMinutes + 5,
              remainingSeconds: t.remainingSeconds + 300,
              baseRemainingSeconds: (t.baseRemainingSeconds ?? t.remainingSeconds) + 300,
            }
          : t
      ),
    }));
  };

  const handleCompleteTask = (taskId) => {
    arcadeSfx.complete(soundEnabled);
    triggerWinCelebration();
    const now = Date.now();

    setState((prev) => {
      let nextPassion = prev.passionStats || {};
      const target = prev.tasks.find((t) => t.id === taskId);
      if (target) {
        const rem = target.status === 'running' ? computeLiveSeconds(target, now) : target.remainingSeconds;
        const workedMins = Math.max(1, Math.round((target.durationMinutes * 60 - rem) / 60) || target.durationMinutes);
        nextPassion = buildPassionDelta(nextPassion, target, workedMins, 0);
      }

      const nextTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'done',
              remainingSeconds: 0,
              baseRemainingSeconds: 0,
              startedAt: null,
              completedAt: now,
            }
          : t
      );
      return {
        ...prev,
        tasks: nextTasks,
        passionStats: nextPassion,
        history: {
          ...prev.history,
          [prev.dateKey]: buildDayHistoryEntry(nextTasks, now),
        },
      };
    });
  };

  const handleReopenTask = (taskId) => {
    arcadeSfx.click(soundEnabled);
    setState((prev) => {
      const nextTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: 'todo',
              remainingSeconds: t.durationMinutes * 60,
              baseRemainingSeconds: t.durationMinutes * 60,
              startedAt: null,
              completedAt: null,
            }
          : t
      );
      return {
        ...prev,
        tasks: nextTasks,
        history: {
          ...prev.history,
          [prev.dateKey]: buildDayHistoryEntry(nextTasks),
        },
      };
    });
  };

  const handleDeleteTask = (taskId) => {
    arcadeSfx.remove(soundEnabled);
    setState((prev) => {
      const nextTasks = prev.tasks.filter((t) => t.id !== taskId);
      return {
        ...prev,
        templates: prev.templates.filter((tpl) => tpl.id !== taskId),
        tasks: nextTasks,
        history: {
          ...prev.history,
          [prev.dateKey]: buildDayHistoryEntry(nextTasks),
        },
      };
    });
  };

  const handleClearDoneAdhoc = () => {
    arcadeSfx.remove(soundEnabled);
    setState((prev) => {
      const doneAdhoc = prev.tasks
        .filter((t) => t.kind === 'adhoc' && t.status === 'done')
        .map((t) => ({ title: t.title, icon: t.icon, dateKey: prev.dateKey }));
      const nextTasks = prev.tasks.filter((t) => !(t.kind === 'adhoc' && t.status === 'done'));
      return {
        ...prev,
        tasks: nextTasks,
        adhocLog: [...doneAdhoc, ...(prev.adhocLog || [])].slice(0, 50),
      };
    });
  };

  const handleSaveModal = (formData) => {
    arcadeSfx.click(soundEnabled);
    if (editingTask) {
      setState((prev) => ({
        ...prev,
        templates: prev.templates.map((tpl) =>
          tpl.id === editingTask.id ? { ...tpl, ...formData } : tpl
        ),
        tasks: prev.tasks.map((t) =>
          t.id === editingTask.id
            ? {
                ...t,
                ...formData,
                remainingSeconds:
                  t.status === 'todo'
                    ? formData.durationMinutes * 60
                    : Math.min(t.remainingSeconds, formData.durationMinutes * 60),
                baseRemainingSeconds:
                  t.status === 'todo'
                    ? formData.durationMinutes * 60
                    : Math.min(t.remainingSeconds, formData.durationMinutes * 60),
              }
            : t
        ),
      }));
    } else {
      const newId = `${modalKind}-${Date.now()}`;
      const newTpl = { id: newId, ...formData };
      const newTask = {
        ...newTpl,
        kind: modalKind,
        status: 'todo',
        remainingSeconds: formData.durationMinutes * 60,
        baseRemainingSeconds: formData.durationMinutes * 60,
        extraSeconds: 0,
        baseExtraSeconds: 0,
        startedAt: null,
        completedAt: null,
      };
      setState((prev) => ({
        ...prev,
        templates: modalKind === 'daily' ? [...prev.templates, newTpl] : prev.templates,
        tasks: [...prev.tasks, newTask],
      }));
      setCustomQuote('Đã thêm kèo mới! Sẵn sàng là bấm Bắt đầu ngay nha bro 💪');
    }
    setModalOpen(false);
    setEditingTask(null);
  };

  const handleQuickAddAdhoc = (e) => {
    e.preventDefault();
    if (!quickAdhocTitle.trim()) return;
    arcadeSfx.click(soundEnabled);
    const newTask = {
      id: `adhoc-${Date.now()}`,
      kind: 'adhoc',
      title: quickAdhocTitle.trim(),
      scheduledTime: '',
      durationMinutes: 25,
      icon: '📌',
      accent: '#FFE600',
      status: 'todo',
      remainingSeconds: 25 * 60,
      baseRemainingSeconds: 25 * 60,
      extraSeconds: 0,
      baseExtraSeconds: 0,
      startedAt: null,
      completedAt: null,
    };
    setState((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    setQuickAdhocTitle('');
    setCustomQuote('Đã ghi việc cần làm vào danh sách rồi nha! Xong nhớ tích ✅');
  };

  const handleResetToday = () => {
    arcadeSfx.frog(soundEnabled);
    setState((prev) => {
      const nextTasks = [
        ...createDailyTasksFromTemplates(prev.templates),
        ...prev.tasks.filter((t) => t.kind === 'adhoc'),
      ];
      return {
        ...prev,
        tasks: nextTasks,
        history: {
          ...prev.history,
          [prev.dateKey]: buildDayHistoryEntry(nextTasks),
        },
      };
    });
    setCustomQuote('Làm mới lịch cố định hôm nay rồi đó, chiến lại từ đầu nào! 🐸');
  };

  const handleToggleBgMusic = (mode) => {
    if (mode === 'off' || mode === bgMode) {
      bgMusic.stop();
      setBgMode('off');
    } else {
      bgMusic.start(mode);
      setBgMode(mode);
      setCustomQuote(
        mode === 'lofi'
          ? 'Lên nhạc Lo-fi Chill rồi đó, vừa nghe vừa cày cho êm tai bro 🎧'
          : 'Bật beat Arcade Cháy rồi! Quẩy tới bến luôn 🔥'
      );
    }
  };

  const handleToggleShift = () => {
    arcadeSfx.boing(soundEnabled);
    const nextShift = state.shift === 'night' ? 'day' : 'night';
    const presetMap = Object.fromEntries(SHIFT_PRESETS[nextShift].map((p) => [p.id, p]));

    setManualMood(nextShift === 'night' ? 'sleep' : 'boss');
    setCustomQuote(
      nextShift === 'night'
        ? 'Đã bật lịch CA ĐÊM (20h–08h)! Sáng 8h về ngủ một mạch tới 15h30, ĐỪNG ăn no rồi nằm nha bro 😴'
        : 'Đã bật lịch CA NGÀY (08h–20h)! Sáng 5h15 dậy chiến dự án & tập thể dục sảng khoái 🌞'
    );

    setState((prev) => ({
      ...prev,
      shift: nextShift,
      templates: SHIFT_PRESETS[nextShift],
      tasks: prev.tasks.map((t) => {
        if (t.kind !== 'daily' || !presetMap[t.id]) return t;
        const p = presetMap[t.id];
        return { ...t, title: p.title, scheduledTime: p.scheduledTime };
      }),
    }));
  };

  const sortTasks = (list) => {
    const rank = { overtime: 0, running: 0, paused: 1, todo: 2, done: 3 };
    return [...list].sort((a, b) => {
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return (a.scheduledTime || '').localeCompare(b.scheduledTime || '');
    });
  };

  const dailyTasks = useMemo(
    () => sortTasks(state.tasks.filter((t) => t.kind !== 'adhoc')),
    [state.tasks]
  );
  const adhocTasks = useMemo(
    () => sortTasks(state.tasks.filter((t) => t.kind === 'adhoc')),
    [state.tasks]
  );

  const pausedCount = state.tasks.filter((t) => t.status === 'paused').length;
  const dailyDoneCount = dailyTasks.filter((t) => t.status === 'done').length;
  const allDailyDone = dailyTasks.length > 0 && dailyDoneCount === dailyTasks.length;
  const totalCarryoverMinutes = dailyTasks.reduce(
    (sum, t) => sum + Math.round((t.carryoverSeconds || 0) / 60),
    0
  );
  const doneAdhocCount = adhocTasks.filter((t) => t.status === 'done').length;
  const allDone = allDailyDone;

  const pepeMood =
    manualMood ||
    (pepeWinFlash || allDone
      ? 'win'
      : activeTask
      ? activeTask.id === 'workout'
        ? 'flex'
        : activeTask.id === 'ai-project' || activeTask.id === 'chinese'
        ? 'nerd'
        : 'hype'
      : pausedCount > 0
      ? 'angry'
      : state.shift === 'night'
      ? 'sleep'
      : 'chill');

  const activeQuote = useMemo(() => {
    if (customQuote) return customQuote;
    const pool = PEPE_MOODS[pepeMood].quotes;
    return pool[0];
  }, [customQuote, pepeMood]);

  const handlePokePepe = () => {
    arcadeSfx.randomMeme(soundEnabled);
    setManualMood(null);
    const pool = PEPE_MOODS[pepeMood].quotes;
    setCustomQuote(pool[Math.floor(Math.random() * pool.length)]);
  };

  const handleSelectMood = (m) => {
    if (m === 'angry') arcadeSfx.bruh(soundEnabled);
    else if (m === 'win') arcadeSfx.complete(soundEnabled);
    else if (m === 'flex') arcadeSfx.airhorn(soundEnabled);
    else if (m === 'nerd') arcadeSfx.coin(soundEnabled);
    else if (m === 'sleep') arcadeSfx.boing(soundEnabled);
    else if (m === 'boss') arcadeSfx.rimshot(soundEnabled);
    else if (m === 'hype') arcadeSfx.start(soundEnabled);
    else arcadeSfx.frog(soundEnabled);
    setManualMood(m);
    const pool = PEPE_MOODS[m].quotes;
    setCustomQuote(pool[Math.floor(Math.random() * pool.length)]);
  };

  const activeLiveSeconds = activeTask ? computeLiveSeconds(activeTask, nowTick) : 0;
  const todayMinutes = state.tasks.reduce((sum, t) => {
    const rem = t.status === 'running' ? computeLiveSeconds(t, nowTick) : t.remainingSeconds;
    const ext = t.status === 'overtime' ? computeLiveSeconds(t, nowTick) : t.extraSeconds || 0;
    return sum + Math.round((t.durationMinutes * 60 - rem + ext) / 60);
  }, 0);
  const currentStreak = computeStreak(state.history, state.dateKey, allDailyDone);

  return (
    <div className="relative min-h-dvh pb-24">
      <ArcadeBackground mood={pepeMood} />

      <div className="relative z-10 mx-auto max-w-md px-3.5 pt-4 space-y-4">
        {/* Top Arcade Header */}
        <header className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFE600] text-black px-2.5 py-0.5 text-[11px] font-black uppercase border-2 border-[#09090B]">
              Pepe Quest
            </div>
            <h1 className="text-xl font-black tracking-tight mt-0.5">
              Chiến Từng Phút 🐸
            </h1>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => handleToggleBgMusic(bgMode === 'off' ? 'lofi' : 'off')}
              aria-label="Bật/tắt Lo-fi"
              className={`px-2 py-1.5 rounded-xl arcade-btn text-[11px] font-black flex items-center gap-1 cursor-pointer ${
                bgMode !== 'off' ? 'bg-[#C084FC] text-black' : 'bg-[#202032] text-zinc-300'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              Lo-fi
            </button>

            <button
              type="button"
              onClick={handleToggleShift}
              aria-label="Đổi Ca Ngày / Ca Đêm"
              className={`px-2.5 py-1.5 rounded-xl arcade-btn text-xs font-black flex items-center gap-1 cursor-pointer ${
                state.shift === 'night'
                  ? 'bg-[#818CF8] text-black'
                  : 'bg-[#FFE600] text-black'
              }`}
            >
              {state.shift === 'night' ? (
                <>
                  <Moon className="w-3.5 h-3.5 fill-black" /> Ca Đêm
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" /> Ca Ngày
                </>
              )}
            </button>

            <div className="flex items-center gap-1 rounded-xl bg-[#202032] px-2.5 py-1.5 arcade-box text-xs font-black text-[#FF9F1C]">
              <Flame className="w-4 h-4 fill-[#FF9F1C]" />
              {currentStreak}
            </div>

            <button
              type="button"
              onClick={() => setSyncModalOpen(true)}
              aria-label="Đồng bộ dữ liệu"
              title="Đồng bộ Điện thoại ↔ Web"
              className={`relative px-2 py-1.5 rounded-xl arcade-btn text-[11px] font-black flex items-center gap-1 cursor-pointer ${
                syncRoom ? 'bg-[#38BDF8] text-black' : 'bg-[#202032] text-zinc-300'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              Sync
              {syncRoom && (
                <span
                  className={`w-2 h-2 rounded-full border border-[#09090B] ${
                    syncStatus === 'ok'
                      ? 'bg-[#4ADE80]'
                      : syncStatus === 'syncing'
                      ? 'bg-[#FFE600] animate-pulse'
                      : 'bg-[#FF5757]'
                  }`}
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label="Bật/tắt âm thanh"
              className="p-2 rounded-xl bg-[#202032] text-white arcade-btn cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#4ADE80]" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-400" />
              )}
            </button>
          </div>
        </header>

        {/* Pepe Mascot Stage */}
        <PepeMascot
          mood={pepeMood}
          quote={activeQuote}
          onPoke={handlePokePepe}
          onSelectMood={handleSelectMood}
        />

        {tab === 'today' && (
          <div className="space-y-5">
            {/* Active Countdown / Overtime HUD */}
            <AnimatePresence>
              {activeTask && (
                <ActiveTimerCard
                  key={activeTask.id}
                  task={activeTask}
                  liveSeconds={activeLiveSeconds}
                  wakeLockActive={wakeLockActive}
                  onPause={handlePauseActive}
                  onComplete={() => handleCompleteTask(activeTask.id)}
                  onAddFive={handleAddFiveMinutes}
                  onStopOvertime={handleStopOvertime}
                />
              )}
            </AnimatePresence>

            {/* SECTION 1: 3 Nhiệm vụ chính hàng ngày */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-black uppercase tracking-wider text-[#FFE600]">
                  3 Nhiệm vụ chính ({dailyDoneCount}/{dailyTasks.length}) • Đủ mới giữ chuỗi 🔥
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetToday}
                    title="Làm mới lịch cố định"
                    className="arcade-btn inline-flex items-center gap-1 rounded-xl bg-[#202032] text-zinc-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      arcadeSfx.click(soundEnabled);
                      setModalKind('daily');
                      setEditingTask(null);
                      setModalOpen(true);
                    }}
                    className="arcade-btn inline-flex items-center gap-1 rounded-xl bg-[#FFE600] text-black px-2.5 py-1.5 text-xs font-black cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    Thêm lịch
                  </button>
                </div>
              </div>

              {totalCarryoverMinutes > 0 ? (
                <div className="rounded-xl bg-[#FF5757]/15 border-2 border-[#FF5757] px-3 py-2 text-xs font-bold text-[#FF9F1C] flex items-center justify-between gap-2">
                  <span>⏳ Nợ hôm qua cộng dồn (mốc 0h):</span>
                  <span className="font-mono-timer font-black text-white shrink-0">+{totalCarryoverMinutes} phút</span>
                </div>
              ) : (
                <div className="rounded-xl bg-[#1A1A28] border-2 border-[#09090B] px-3 py-2 text-[11px] font-bold text-zinc-300 flex items-center justify-between gap-2">
                  <span>🕛 Mốc cộng dồn 00:00 (còn {getTimeUntilMidnightLabel(nowTick)})</span>
                  <span className="font-mono-timer font-black text-[#4ADE80] shrink-0">Nợ: 0 phút</span>
                </div>
              )}

              <motion.div layout className="space-y-3">
                <AnimatePresence>
                  {dailyTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      liveSeconds={task.id === activeTask?.id ? activeLiveSeconds : task.remainingSeconds}
                      isOverdue={isTimeOverdue(task.scheduledTime)}
                      onStart={handleStartTask}
                      onStartOvertime={handleStartOvertime}
                      onComplete={handleCompleteTask}
                      onReopen={handleReopenTask}
                      onEdit={(t) => {
                        arcadeSfx.click(soundEnabled);
                        setModalKind('daily');
                        setEditingTask(t);
                        setModalOpen(true);
                      }}
                      onDelete={handleDeleteTask}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>
            </section>

            {/* SECTION 2: Việc cần làm (Hiện tới khi xong) */}
            <section className="space-y-3 pt-2 border-t-2 border-dashed border-zinc-700/80">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black uppercase tracking-wider text-[#38BDF8]">
                  Việc cần làm ({doneAdhocCount}/{adhocTasks.length} xong)
                </div>
                <div className="flex items-center gap-1.5">
                  {doneAdhocCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearDoneAdhoc}
                      className="arcade-btn inline-flex items-center gap-1 rounded-xl bg-[#202032] text-zinc-300 px-2.5 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      Dọn đã xong
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      arcadeSfx.click(soundEnabled);
                      setModalKind('adhoc');
                      setEditingTask(null);
                      setModalOpen(true);
                    }}
                    className="arcade-btn inline-flex items-center gap-1 rounded-xl bg-[#38BDF8] text-black px-2.5 py-1.5 text-xs font-black cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[3]" />
                    Chi tiết
                  </button>
                </div>
              </div>

              {/* Quick inline add */}
              <form onSubmit={handleQuickAddAdhoc} className="flex gap-2">
                <input
                  type="text"
                  value={quickAdhocTitle}
                  onChange={(e) => setQuickAdhocTitle(e.target.value)}
                  placeholder="Ghi nhanh việc cần làm (sẽ giữ tới khi xong)..."
                  className="flex-1 rounded-xl bg-[#1A1A28] px-3 py-2 text-xs font-bold text-white border-2 border-[#09090B] focus:outline-none focus:border-[#38BDF8]"
                />
                <button
                  type="submit"
                  className="arcade-btn rounded-xl bg-[#4ADE80] text-black px-3.5 py-2 text-xs font-black cursor-pointer shrink-0"
                >
                  + Ghi
                </button>
              </form>

              <motion.div layout className="space-y-3">
                <AnimatePresence>
                  {adhocTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      liveSeconds={task.id === activeTask?.id ? activeLiveSeconds : task.remainingSeconds}
                      isOverdue={isTimeOverdue(task.scheduledTime)}
                      onStart={handleStartTask}
                      onStartOvertime={handleStartOvertime}
                      onComplete={handleCompleteTask}
                      onReopen={handleReopenTask}
                      onEdit={(t) => {
                        arcadeSfx.click(soundEnabled);
                        setModalKind('adhoc');
                        setEditingTask(t);
                        setModalOpen(true);
                      }}
                      onDelete={handleDeleteTask}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>

              {adhocTasks.length === 0 && (
                <div className="rounded-xl bg-[#1A1A28]/80 p-3 text-center border-2 border-[#09090B] text-xs text-zinc-400 font-semibold">
                  Chưa có việc cần làm nào. Ghi nhanh ở ô trên, làm xong đánh dấu ✅ sẽ vẫn giữ lại để bro dễ theo dõi!
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'stats' && (
          <StatsView
            history={state.history}
            currentStreak={currentStreak}
            todayMinutes={todayMinutes}
            passionStats={state.passionStats}
            adhocLog={state.adhocLog}
          />
        )}

        <div className={tab === 'dj' ? 'block' : 'hidden'}>
          <PepeDJView
            bgMode={bgMode}
            onToggleBgMusic={handleToggleBgMusic}
            onPepeDance={(trackName) => {
              setManualMood('hype');
              setCustomQuote(`Đang chill: ${trackName} 🎧🐸`);
            }}
          />
        </div>

        {tab === 'games' && (
          <PepeGamesView
            onGameWin={(msg) => {
              setManualMood('win');
              setCustomQuote(msg);
            }}
          />
        )}
      </div>

      {/* Bottom Arcade Navigation Bar (4 Tabs) */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#14141F]/95 backdrop-blur border-t-[3px] border-[#09090B]">
        <div className="mx-auto max-w-md grid grid-cols-4 gap-1.5 p-2">
          <button
            type="button"
            onClick={() => {
              arcadeSfx.click(soundEnabled);
              setTab('today');
            }}
            className={`arcade-btn flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-black cursor-pointer ${
              tab === 'today' ? 'bg-[#FFE600] text-black' : 'bg-[#202032] text-zinc-300'
            }`}
          >
            <ListTodo className="w-4 h-4" />
            Hôm nay
          </button>

          <button
            type="button"
            onClick={() => {
              arcadeSfx.click(soundEnabled);
              setTab('stats');
            }}
            className={`arcade-btn flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-black cursor-pointer ${
              tab === 'stats' ? 'bg-[#38BDF8] text-black' : 'bg-[#202032] text-zinc-300'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            Thống kê
          </button>

          <button
            type="button"
            onClick={() => {
              arcadeSfx.click(soundEnabled);
              setTab('dj');
            }}
            className={`arcade-btn flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-black cursor-pointer ${
              tab === 'dj' ? 'bg-[#C084FC] text-black' : 'bg-[#202032] text-zinc-300'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Nhạc & DJ
          </button>

          <button
            type="button"
            onClick={() => {
              arcadeSfx.click(soundEnabled);
              setTab('games');
            }}
            className={`arcade-btn flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-black cursor-pointer ${
              tab === 'games' ? 'bg-[#4ADE80] text-black' : 'bg-[#202032] text-zinc-300'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            Game
          </button>
        </div>
      </nav>

      {/* Add / Edit Task Modal */}
      <TaskModal
        isOpen={modalOpen}
        editingTask={editingTask}
        onClose={() => {
          setModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveModal}
      />

      {/* Cloud & Manual Sync Modal */}
      <SyncModal
        isOpen={syncModalOpen}
        syncRoom={syncRoom}
        syncStatus={syncStatus}
        syncError={syncError}
        onClose={() => setSyncModalOpen(false)}
        onConnectRoom={(room) => {
          localStorage.setItem(SYNC_ROOM_KEY, room);
          setSyncRoom(room);
          pullStateFromCloud(room, true);
        }}
        onDisconnectRoom={() => {
          localStorage.setItem(SYNC_ROOM_KEY, '__off__');
          setSyncRoom('');
          setSyncStatus('idle');
          setSyncError('');
        }}
        onSyncNow={() => pullStateFromCloud(syncRoom, true)}
        onExportCode={() => JSON.stringify({ ...state, soundEnabled })}
        onImportCode={(raw) => {
          try {
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.tasks)) return false;
            const normalized = normalizeIncomingState({ ...parsed, updatedAt: Date.now() });
            setState(normalized);
            setSoundEnabled(normalized.soundEnabled);
            return true;
          } catch {
            return false;
          }
        }}
      />
    </div>
  );
}
