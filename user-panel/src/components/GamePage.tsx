import React, { useState, useEffect, useRef } from 'react';
import { BrandLogo, useBrand } from '../brand';
import { UserData, GameRecord, Bet } from '../types';
import { ref, onValue, set, get, runTransaction, push, query, limitToLast, update, increment } from 'firebase/database';
import { database } from '../firebase';

interface GamePageProps {
  user: UserData | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenCsChat: () => void;
  onRefreshBalance: () => void;
  onNavigateToWallet: (subTab: 'deposit' | 'withdraw') => void;
}

const marketConfigs = {
  '30s': { interval: 30, prefix: '30' },
  '1m': { interval: 60, prefix: '01' },
  '3m': { interval: 180, prefix: '03' },
  '5m': { interval: 300, prefix: '05' },
};

export const GamePage: React.FC<GamePageProps> = ({
  user,
  isOpen,
  onClose,
  onOpenCsChat,
  onRefreshBalance,
  onNavigateToWallet,
}) => {
  const { brand } = useBrand();
  const [currentMarket, setCurrentMarket] = useState<'30s' | '1m' | '3m' | '5m'>('30s');
  const [currentLivePeriods, setCurrentLivePeriods] = useState<Record<string, string>>({
    '30s': '0',
    '1m': '0',
    '3m': '0',
    '5m': '0',
  });
  const [timerDisplay, setTimerDisplay] = useState({ min1: '0', min2: '0', sec1: '0', sec2: '0' });
  const [remSeconds, setRemSeconds] = useState(30);
  const [isLocked, setIsLocked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const [historyData, setHistoryData] = useState<GameRecord[]>([]);
  const [processedDisplayData, setProcessedDisplayData] = useState<GameRecord[]>([]);
  // Real results (written by the admin panel) for all markets, keyed by period id. Bets are settled ONLY from these.
  const [allHistory, setAllHistory] = useState<Record<string, GameRecord>>({});

  const [gameTab, setGameTab] = useState<'global' | 'chart' | 'personal'>('global');
  const [globalPage, setGlobalPage] = useState(1);
  const [chartPage, setChartPage] = useState(1);
  const [personalPage, setPersonalPage] = useState(1);

  // Bet Confirmation Modal state
  const [betModalOpen, setBetModalOpen] = useState(false);
  const [selectedBetType, setSelectedBetType] = useState<string | number>('Red');
  const [betAmount, setBetAmount] = useState(1);

  // Result popup state
  const [winModalOpen, setWinModalOpen] = useState(false);
  const [winModalData, setWinModalData] = useState<{
    period: string;
    num: number;
    size: 'Big' | 'Small';
    color: string;
    colorBg: string;
    wonAmt: number;
    marketTitle: string;
    isWin: boolean;
    lostAmt: number;
  }>({
    period: '20250713100010221',
    num: 6,
    size: 'Big',
    color: 'Red',
    colorBg: 'bg-red-500',
    wonAmt: 1097.60,
    marketTitle: 'WinGo 1 Min',
    isWin: true,
    lostAmt: 0,
  });
  const [autoCloseSeconds, setAutoCloseSeconds] = useState(3);

  // Auto-close timer for Win modal
  useEffect(() => {
    if (!winModalOpen) return;
    setAutoCloseSeconds(3);
    const interval = setInterval(() => {
      setAutoCloseSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setWinModalOpen(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [winModalOpen]);

  // Settle PENDING bets using REAL results only (written by the admin panel).
  // The bet list is settled inside a transaction, so every bet is paid exactly once.
  const settlingRef = useRef(false);
  useEffect(() => {
    if (!user || !user.phone || Object.keys(allHistory).length === 0 || settlingRef.current) return;

    const localBets: Bet[] = user.betHistory
      ? Array.isArray(user.betHistory) ? user.betHistory : Object.values(user.betHistory)
      : [];
    if (!localBets.some((b) => b && b.status === 'PENDING' && allHistory[String(b.period)])) return;

    settlingRef.current = true;
    let totalWin = 0;
    let latestWin: any = null;
    let totalLoss = 0;
    let latestLoss: any = null;

    runTransaction(ref(database, `users/${user.phone}/betHistory`), (cur: any) => {
      totalWin = 0;
      latestWin = null;
      totalLoss = 0;
      latestLoss = null;
      if (!cur) return undefined;
      const arr: Bet[] = Array.isArray(cur) ? [...cur] : (Object.values(cur) as Bet[]);
      let changed = false;

      arr.forEach((b) => {
        if (!b || b.status !== 'PENDING') return;
        const rec = allHistory[String(b.period)];
        if (!rec) return;
        changed = true;

        const winNum = rec.num;
        const winSize = rec.size;
        let winColors: string[] = [];
        let colorText = '';
        let colorBg = 'bg-red-500';

        if (winNum === 0) {
          winColors = ['Red', 'Violet'];
          colorText = 'Red Violet';
          colorBg = 'bg-gradient-to-r from-red-500 to-purple-500';
        } else if (winNum === 5) {
          winColors = ['Green', 'Violet'];
          colorText = 'Green Violet';
          colorBg = 'bg-gradient-to-r from-green-500 to-purple-500';
        } else if ([1, 3, 7, 9].includes(winNum)) {
          winColors = ['Green'];
          colorText = 'Green';
          colorBg = 'bg-green-500';
        } else {
          winColors = ['Red'];
          colorText = 'Red';
          colorBg = 'bg-red-500';
        }

        let isWin = false;
        let payoutMult = 0;
        const selStr = String(b.selection);
        if (!isNaN(parseInt(selStr))) {
          if (parseInt(selStr) === winNum) { isWin = true; payoutMult = 9; }
        } else if (selStr === 'Green') {
          if (winColors.includes('Green')) { isWin = true; payoutMult = winNum === 5 ? 1.5 : 2; }
        } else if (selStr === 'Red') {
          if (winColors.includes('Red')) { isWin = true; payoutMult = winNum === 0 ? 1.5 : 2; }
        } else if (selStr === 'Violet') {
          if (winColors.includes('Violet')) { isWin = true; payoutMult = 4.5; }
        } else if (selStr === 'Big') {
          if (winSize === 'Big') { isWin = true; payoutMult = 2; }
        } else if (selStr === 'Small') {
          if (winSize === 'Small') { isWin = true; payoutMult = 2; }
        }

        if (isWin) {
          b.status = 'WIN';
          const wonAmt = b.amount * payoutMult;
          b.wonAmt = wonAmt;
          totalWin += wonAmt;
          latestWin = {
            period: b.period,
            num: winNum,
            size: winSize,
            color: colorText,
            colorBg,
            wonAmt,
            marketTitle: marketTitles[b.market as keyof typeof marketTitles] || 'WinGo',
            isWin: true,
            lostAmt: 0,
          };
        } else {
          b.status = 'LOSS';
          b.wonAmt = 0;
          totalLoss += Number(b.amount) || 0;
          latestLoss = {
            period: b.period,
            num: winNum,
            size: winSize,
            color: colorText,
            colorBg,
            wonAmt: 0,
            lostAmt: 0,
            isWin: false,
            marketTitle: marketTitles[b.market as keyof typeof marketTitles] || 'WinGo',
          };
        }
      });
      if (latestLoss) latestLoss.lostAmt = totalLoss;

      return changed ? arr : undefined;
    })
      .then(async (res) => {
        if (!res.committed) return;
        if (totalWin > 0) {
          await update(ref(database), { [`users/${user.phone}/balance`]: increment(totalWin) });
        }
        // show the result banner: WIN has priority, otherwise show the LOSS banner
        const banner = latestWin || latestLoss;
        if (banner) {
          setWinModalData(banner);
          setWinModalOpen(true);
        }
      })
      .catch((e) => console.error('Bet settlement failed', e))
      .finally(() => { settlingRef.current = false; });
  }, [allHistory, user]);

  // Audio ref for tick sound
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // SVG Trend lines ref
  const chartDrawBoxRef = useRef<HTMLDivElement>(null);
  const svgCanvasRef = useRef<SVGSVGElement>(null);

  const PAGE_SIZE = 10;

  // Listen to real results of every market (used to settle bets, whichever tab the user is on)
  useEffect(() => {
    if (!isOpen) return;
    const unsubs = Object.keys(marketConfigs).map((mk) =>
      onValue(query(ref(database, `global_history/${mk}`), limitToLast(150)), (snap) => {
        const map: Record<string, GameRecord> = {};
        if (snap.exists()) {
          Object.values(snap.val()).forEach((r: any) => {
            const n = parseInt(r.num);
            if (!isNaN(n)) map[String(r.period)] = { period: String(r.period), num: n, size: n >= 5 ? 'Big' : 'Small' };
          });
        }
        setAllHistory((prev) => {
          const next = { ...prev };
          Object.keys(next).forEach((k) => { if (k.substring(8, 10) === marketConfigs[mk as keyof typeof marketConfigs].prefix && !map[k]) delete next[k]; });
          return { ...next, ...map };
        });
      })
    );
    return () => unsubs.forEach((u) => u());
  }, [isOpen]);

  // RESULT KEEPER - the game must never stop.
  // Normally the admin panel writes every result within ~1 second (and can force a number).
  // If a finished period still has NO result after a few seconds (admin panel closed / offline),
  // the first player's app creates it (random). Only missing results are ever created, never overwritten.
  const allHistoryRef = useRef<Record<string, GameRecord>>({});
  const keeperTried = useRef<Set<string>>(new Set());
  useEffect(() => { allHistoryRef.current = allHistory; }, [allHistory]);

  useEffect(() => {
    if (!isOpen || !user) return;
    let serverOffset = 0;
    const unsubOffset = onValue(ref(database, '.info/serverTimeOffset'), (s) => { serverOffset = s.val() || 0; });
    const openedAt = Date.now();
    const jitter = Math.random(); // random spread so players do not all write at once
    let heartbeat = 0;
    const unsubHb = onValue(ref(database, 'settings/engineHeartbeat'), (s) => {
      heartbeat = parseFloat(String(s.val())) || 0;
    });

    const periodIdAt = (mk: string, ms: number) => {
      const conf = marketConfigs[mk as keyof typeof marketConfigs];
      const d = new Date(ms + 21600000);
      const dateStr = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
      const sec = d.getUTCHours() * 3600 + d.getUTCMinutes() * 60 + d.getUTCSeconds();
      return `${dateStr}${conf.prefix}${String(Math.floor(sec / conf.interval) + 1).padStart(4, '0')}`;
    };

    const timer = setInterval(() => {
      // wait until the real results have been loaded once
      if (Object.keys(allHistoryRef.current).length === 0 && Date.now() - openedAt < 4000) return;
      const nowMs = Date.now() + serverOffset;
      Object.keys(marketConfigs).forEach((mk) => {
        const ivMs = marketConfigs[mk as keyof typeof marketConfigs].interval * 1000;
        const curStart = Math.floor(nowMs / ivMs) * ivMs;
        for (let k = 1; k <= 6; k++) {
          const pStart = curStart - k * ivMs;
          // admin engine alive -> give it time (it also applies forced results); admin offline -> create the result almost instantly
          const adminAlive = heartbeat > 0 && nowMs - heartbeat < 15000;
          const graceMs = adminAlive ? 5500 + jitter * 1500 : 600 + jitter * 900;
          if (nowMs - (pStart + ivMs) < graceMs) continue;
          const pid = periodIdAt(mk, pStart);
          const key = `${mk}/${pid}`;
          if (allHistoryRef.current[pid] || keeperTried.current.has(key)) continue;
          keeperTried.current.add(key);
          const num = Math.floor(Math.random() * 10);
          runTransaction(ref(database, `global_history/${mk}/${pid}`), (cur: any) =>
            cur ? undefined : { period: pid, num, size: num >= 5 ? 'Big' : 'Small', time: Date.now(), auto: true }
          ).catch(() => keeperTried.current.delete(key));
        }
      });
    }, 500);

    return () => { clearInterval(timer); unsubOffset(); unsubHb(); };
  }, [isOpen, user?.phone]);

  // Listen to Global history for current market
  useEffect(() => {
    if (!isOpen) return;

    const histRef = ref(database, `global_history/${currentMarket}`);
    const unsubscribe = onValue(histRef, (snap) => {
      let records: GameRecord[] = [];
      if (snap.exists()) {
        const raw = Object.values(snap.val()) as any[];
        records = raw
          .map((r) => ({
            period: String(r.period),
            num: parseInt(r.num),
            size: r.size as 'Big' | 'Small',
          }))
          .sort((a, b) => parseInt(b.period) - parseInt(a.period));
      }
      setHistoryData(records);
    });

    return () => unsubscribe();
  }, [isOpen, currentMarket]);

  // Game loop & timer tick
  useEffect(() => {
    if (!isOpen) return;

    let serverOffset = 0;
    const offsetRef = ref(database, '.info/serverTimeOffset');
    const unsubOffset = onValue(offsetRef, (s) => {
      serverOffset = s.val() || 0;
    });

    const interval = setInterval(() => {
      const nowMs = new Date().getTime() + serverOffset;
      const bdTime = new Date(nowMs + 21600000); // UTC+6 offset
      const y = bdTime.getUTCFullYear();
      const m = String(bdTime.getUTCMonth() + 1).padStart(2, '0');
      const d = String(bdTime.getUTCDate()).padStart(2, '0');
      const dateStr = `${y}${m}${d}`;
      const totalSeconds =
        bdTime.getUTCHours() * 3600 + bdTime.getUTCMinutes() * 60 + bdTime.getUTCSeconds();

      const newPeriods: Record<string, string> = {};

      Object.keys(marketConfigs).forEach((marketKey) => {
        const conf = marketConfigs[marketKey as keyof typeof marketConfigs];
        const periodIdx = Math.floor(totalSeconds / conf.interval) + 1;
        const periodId = `${dateStr}${conf.prefix}${String(periodIdx).padStart(4, '0')}`;

        newPeriods[marketKey] = periodId;

        if (marketKey === currentMarket) {
          const rem = conf.interval - (totalSeconds % conf.interval);
          const minStr = Math.floor(rem / 60)
            .toString()
            .padStart(2, '0');
          const secStr = (rem % 60).toString().padStart(2, '0');

          setTimerDisplay({
            min1: minStr[0],
            min2: minStr[1],
            sec1: secStr[0],
            sec2: secStr[1],
          });
          setRemSeconds(rem);

          if (rem <= 5 && rem > 0) {
            setIsLocked(true);
            if (!isMuted && audioRef.current) {
              audioRef.current.currentTime = 0;
              audioRef.current.play().catch(() => {});
            }
          } else if (rem === 0) {
            setIsLocked(true);
          } else {
            setIsLocked(false);
          }
        }
      });

      setCurrentLivePeriods(newPeriods);
    }, 1000);

    return () => {
      clearInterval(interval);
      unsubOffset();
    };
  }, [isOpen, currentMarket, isMuted]);

  // Display data = real results only (set by the admin panel). No client-side fake/random results.
  useEffect(() => {
    setProcessedDisplayData(historyData.slice(0, 50));
  }, [historyData, currentMarket]);

  // Draw chart trend lines
  useEffect(() => {
    if (gameTab !== 'chart' || !isOpen) return;

    const timer = setTimeout(() => {
      if (!svgCanvasRef.current || !chartDrawBoxRef.current) return;
      const drawBox = chartDrawBoxRef.current;
      const canvas = svgCanvasRef.current;

      canvas.setAttribute('width', String(drawBox.offsetWidth));
      canvas.setAttribute('height', String(drawBox.offsetHeight));

      const winElements = drawBox.querySelectorAll('.chart-win-num');
      const boxRect = drawBox.getBoundingClientRect();
      let svgLines = '';

      for (let i = 0; i < winElements.length - 1; i++) {
        const el1 = winElements[i];
        const el2 = winElements[i + 1];
        const rect1 = el1.getBoundingClientRect();
        const rect2 = el2.getBoundingClientRect();

        const x1 = rect1.left - boxRect.left + rect1.width / 2;
        const y1 = rect1.top - boxRect.top + rect1.height / 2;
        const x2 = rect2.left - boxRect.left + rect2.width / 2;
        const y2 = rect2.top - boxRect.top + rect2.height / 2;

        svgLines += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#D4AF37" stroke-width="1.5" opacity="0.6" />`;
      }

      canvas.innerHTML = svgLines;
    }, 100);

    return () => clearTimeout(timer);
  }, [gameTab, chartPage, processedDisplayData, isOpen]);

  if (!isOpen) return null;

  const currentPeriodId = currentLivePeriods[currentMarket] || '...';

  const handleSelectBet = (type: string | number) => {
    if (isLocked) return;
    setSelectedBetType(type);
    setBetAmount(1);
    setBetModalOpen(true);
  };

  const handleConfirmBet = async () => {
    if (!user) return;
    if (user.balance < betAmount) {
      alert('Insufficient Balance');
      return;
    }

    const updatedUser = { ...user };
    updatedUser.balance -= betAmount;
    let currentWager = parseFloat(String(updatedUser.wager_left || 0));
    currentWager -= betAmount;
    if (currentWager < 0) currentWager = 0;
    updatedUser.wager_left = currentWager;

    const betRecord: Bet = {
      market: currentMarket,
      period: currentPeriodId,
      selection: selectedBetType,
      amount: betAmount,
      status: 'PENDING',
      date: new Date().toISOString(),
      timestamp: Date.now(),
    };

    const betsArr = updatedUser.betHistory
      ? Array.isArray(updatedUser.betHistory)
        ? [...updatedUser.betHistory]
        : Object.values(updatedUser.betHistory)
      : [];

    betsArr.unshift(betRecord);
    updatedUser.betHistory = betsArr;

    try {
      // Transaction to aggregate live bet
      runTransaction(
        ref(database, `live_bets/${currentMarket}/${currentPeriodId}/${selectedBetType}`),
        (current) => (parseFloat(current) || 0) + betAmount
      );

      // Record detailed live bet for admin
      push(ref(database, `admin_live_bets/${currentMarket}/${currentPeriodId}`), {
        phone: user.phone,
        uid: user.uid,
        name: user.name || user.phone,
        selection: selectedBetType,
        amount: betAmount,
        timestamp: Date.now(),
        date: new Date().toISOString(),
      });

      // Atomic: balance is decreased server-side, only this one bet is added (no whole-user overwrite)
      const betKey = push(ref(database, `users/${user.phone}/betHistory`)).key;
      await update(ref(database), {
        [`users/${user.phone}/balance`]: increment(-betAmount),
        [`users/${user.phone}/wager_left`]: currentWager,
        [`users/${user.phone}/betHistory/${betKey}`]: betRecord,
      });
      setBetModalOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error placing bet');
    }
  };

  // Recent balls mini summary
  const recentMini = processedDisplayData.slice(0, 5);

  // Pagination for Global
  const totalGlobalPages = Math.ceil(processedDisplayData.length / PAGE_SIZE) || 1;
  const globalPageData = processedDisplayData.slice(
    (globalPage - 1) * PAGE_SIZE,
    globalPage * PAGE_SIZE
  );

  // Pagination for Chart
  const totalChartPages = Math.ceil(processedDisplayData.length / PAGE_SIZE) || 1;
  const chartPageData = processedDisplayData.slice(
    (chartPage - 1) * PAGE_SIZE,
    chartPage * PAGE_SIZE
  );

  // User personal bets
  const userBetsArr: Bet[] = user?.betHistory
    ? Array.isArray(user.betHistory)
      ? user.betHistory
      : Object.values(user.betHistory)
    : [];
  const currentMarketBets = userBetsArr.filter((b) => (b.market || '30s') === currentMarket);
  const totalPersonalPages = Math.ceil(currentMarketBets.length / PAGE_SIZE) || 1;
  const personalPageData = currentMarketBets.slice(
    (personalPage - 1) * PAGE_SIZE,
    personalPage * PAGE_SIZE
  );

  const marketTitles = {
    '30s': 'WinGo 30s',
    '1m': 'WinGo 1M',
    '3m': 'WinGo 3M',
    '5m': 'WinGo 5M',
  };

  return (
    <div className="fixed inset-0 bg-gray-900 z-[100] overflow-y-auto max-w-[480px] mx-auto pb-10">
      <audio
        ref={audioRef}
        src="https://actions.google.com/sounds/v1/alarms/beep_short.ogg"
        preload="auto"
      ></audio>

      <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none"></div>

      {/* Top Bar */}
      <div className="casino-dark-gradient p-3 flex justify-between items-center sticky top-0 z-30 shadow-[0_10px_20px_rgba(0,0,0,0.3)] border-b border-gray-800 text-white">
        <div className="flex items-center gap-2">
          <i
            onClick={onClose}
            className="fas fa-chevron-left p-2 cursor-pointer text-[#D4AF37] text-lg hover:scale-110 transition"
          ></i>
          <h2 className="font-black italic text-xl drop-shadow-sm text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 flex items-center gap-2">
            <div className="w-6 h-6 rounded-md overflow-hidden bg-[#242432] border border-amber-400/50 p-0.5 flex items-center justify-center shadow-sm">
              <BrandLogo className="w-full h-full object-contain" />
            </div>
            <span>{brand.name}</span>
          </h2>
        </div>
        <div className="flex gap-4 items-center pr-2 text-xl text-[#D4AF37]">
          <i
            className="fas fa-headset cursor-pointer hover:text-white transition hover:scale-110"
            onClick={onOpenCsChat}
          ></i>
          <i
            onClick={() => setIsMuted(!isMuted)}
            className={`fas ${
              isMuted ? 'fa-volume-mute text-gray-500' : 'fa-volume-up'
            } cursor-pointer hover:text-white transition hover:scale-110`}
          ></i>
        </div>
      </div>

      <div className="p-4 relative z-10">
        {/* Balance Card */}
        <div className="bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.2)] p-5 mb-4 text-center">
          <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1 flex justify-center items-center gap-1">
            <i className="fas fa-wallet text-[#D4AF37]"></i> Wallet Balance
          </p>
          <h2 className="text-3xl font-black text-white mb-4 drop-shadow-md">
            ৳ {(user?.balance || 0).toFixed(2)}{' '}
            <i
              onClick={onRefreshBalance}
              className="fas fa-sync-alt text-gray-500 text-sm cursor-pointer ml-1 hover:text-[#D4AF37] transition hover:rotate-180"
            ></i>
          </h2>
          <div className="flex gap-3">
            <button
              onClick={() => {
                onClose();
                onNavigateToWallet('withdraw');
              }}
              className="flex-1 bg-white/10 text-white border border-white/20 py-3 rounded-xl font-black text-sm uppercase tracking-wider hover:bg-white/20 transition shadow-inner"
            >
              Withdraw
            </button>
            <button
              onClick={() => {
                onClose();
                onNavigateToWallet('deposit');
              }}
              className="flex-1 casino-gradient text-gray-900 py-3 rounded-xl font-black text-sm uppercase tracking-wider shadow-[0_4px_15px_rgba(212,175,55,0.4)] hover:scale-105 transition transform"
            >
              Deposit
            </button>
          </div>
        </div>

        {/* Time Tabs */}
        <div className="bg-white/5 backdrop-blur-sm rounded-xl shadow-inner border border-white/10 flex mb-4 p-1">
          {(['30s', '1m', '3m', '5m'] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setCurrentMarket(m);
                setGlobalPage(1);
                setChartPage(1);
                setPersonalPage(1);
              }}
              className={`flex-1 py-2 rounded-lg market-btn ${
                currentMarket === m ? 'market-btn-active' : 'text-gray-400'
              }`}
            >
              <i className="far fa-clock text-lg mb-1"></i> {marketTitles[m]}
            </button>
          ))}
        </div>

        {/* Period & Timer Box */}
        <div className="casino-gradient rounded-t-2xl p-5 flex justify-between shadow-[0_10px_25px_rgba(212,175,55,0.3)] text-gray-900 relative border-2 border-b-0 border-[#FFDF00]/30 overflow-hidden">
          <div className="w-1/2 border-r border-gray-900/20 pr-3 relative z-10">
            <div className="border border-gray-900 text-gray-900 rounded-full px-2 py-0.5 text-[9px] inline-flex items-center gap-1 font-black mb-2 uppercase tracking-wider bg-white/20 shadow-sm">
              <i className="fas fa-book"></i> How to play
            </div>
            <p className="text-sm font-black mb-3 tracking-wide drop-shadow-sm">
              {marketTitles[currentMarket]}
            </p>
            <div className="flex gap-1">
              {recentMini.map((r, i) => {
                const n = r.num;
                const bg =
                  n === 0 || n === 5
                    ? 'bg-purple-600'
                    : n % 2 === 0
                    ? 'bg-red-500'
                    : 'bg-green-500';
                return (
                  <div
                    key={i}
                    className={`w-5 h-5 rounded-full ${bg} flex items-center justify-center text-[10px] border border-white/20 font-black shadow-sm text-white`}
                  >
                    {n}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="w-1/2 pl-3 text-right flex flex-col justify-center items-end relative z-10">
            <p className="text-[10px] font-black mb-2 uppercase tracking-widest text-gray-800 drop-shadow-sm">
              Time Remaining
            </p>
            <div className="flex gap-1 text-2xl font-black items-center mb-2 drop-shadow-md">
              <span className="bg-gray-900 text-[#FFDF00] w-7 h-10 rounded-lg flex items-center justify-center shadow-inner border border-gray-700">
                {timerDisplay.min1}
              </span>
              <span className="bg-gray-900 text-[#FFDF00] w-7 h-10 rounded-lg flex items-center justify-center shadow-inner border border-gray-700">
                {timerDisplay.min2}
              </span>
              <span className="text-gray-900 font-bold">:</span>
              <span className="bg-gray-900 text-[#FFDF00] w-7 h-10 rounded-lg flex items-center justify-center shadow-inner border border-gray-700">
                {timerDisplay.sec1}
              </span>
              <span className="bg-gray-900 text-[#FFDF00] w-7 h-10 rounded-lg flex items-center justify-center shadow-inner border border-gray-700">
                {timerDisplay.sec2}
              </span>
            </div>
            <p className="text-[11px] font-mono font-black text-gray-800 drop-shadow-sm">
              {currentPeriodId}
            </p>
          </div>
        </div>

        {/* Betting Controls */}
        <div className="bg-white/5 backdrop-blur-md rounded-b-2xl p-5 mb-4 shadow-[0_15px_30px_rgba(0,0,0,0.4)] border border-t-0 border-white/10 relative overflow-hidden">
          {/* Betting Lock Overlay */}
          {isLocked && (
            <div className="absolute inset-0 bg-[#1a1c24]/80 z-[100] flex items-center justify-center backdrop-blur-[3px]">
              <div className="flex gap-4">
                <div className="bg-white text-[#D4AF37] text-8xl font-black rounded-2xl w-28 h-40 flex items-center justify-center shadow-[0_0_40px_rgba(255,223,0,0.6)] border-4 border-white countdown-digit-lock">
                  0
                </div>
                <div className="bg-white text-[#D4AF37] text-8xl font-black rounded-2xl w-28 h-40 flex items-center justify-center shadow-[0_0_40px_rgba(255,223,0,0.6)] border-4 border-white countdown-digit-lock">
                  {remSeconds}
                </div>
              </div>
            </div>
          )}

          {/* Color buttons */}
          <div className="flex gap-3 mb-5">
            <button
              onClick={() => handleSelectBet('Green')}
              className="flex-1 btn-green-glossy py-3.5 rounded-xl text-white font-black text-sm uppercase tracking-wider transition-transform active:scale-95 cursor-pointer"
            >
              Green
            </button>
            <button
              onClick={() => handleSelectBet('Violet')}
              className="flex-1 btn-violet-glossy py-3.5 rounded-xl text-white font-black text-sm uppercase tracking-wider transition-transform active:scale-95 cursor-pointer"
            >
              Violet
            </button>
            <button
              onClick={() => handleSelectBet('Red')}
              className="flex-1 btn-red-glossy py-3.5 rounded-xl text-white font-black text-sm uppercase tracking-wider transition-transform active:scale-95 cursor-pointer"
            >
              Red
            </button>
          </div>

          {/* Ball Number Buttons 0-9 */}
          <div className="bg-[#242424] rounded-2xl p-3 sm:p-4 mb-5 border border-white/10 shadow-2xl overflow-hidden">
            <div className="grid grid-cols-5 gap-y-3 sm:gap-y-4 gap-x-1.5 sm:gap-x-2 justify-items-center">
              <button
                onClick={() => handleSelectBet(0)}
                className="bdg-ball bdg-ball-0"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-violet">0</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(1)}
                className="bdg-ball bdg-ball-green"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-green">1</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(2)}
                className="bdg-ball bdg-ball-red"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-red">2</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(3)}
                className="bdg-ball bdg-ball-green"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-green">3</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(4)}
                className="bdg-ball bdg-ball-red"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-red">4</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(5)}
                className="bdg-ball bdg-ball-5"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-violet">5</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(6)}
                className="bdg-ball bdg-ball-red"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-red">6</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(7)}
                className="bdg-ball bdg-ball-green"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-green">7</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(8)}
                className="bdg-ball bdg-ball-red"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-red">8</span>
                </div>
              </button>
              <button
                onClick={() => handleSelectBet(9)}
                className="bdg-ball bdg-ball-green"
              >
                <div className="bdg-ball-inner">
                  <span className="bdg-ball-num bdg-ball-num-green">9</span>
                </div>
              </button>
            </div>
          </div>

          {/* Shortcuts */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5 pb-1 text-xs">
            <button
              onClick={() => handleSelectBet(Math.floor(Math.random() * 10))}
              className="px-4 py-2 border border-[#D4AF37] text-[#D4AF37] rounded-lg font-black uppercase tracking-wider bg-transparent hover:bg-[#D4AF37]/10 transition cursor-pointer"
            >
              Random
            </button>
            {['X1', 'X5', 'X10', 'X20', 'X50', 'X100'].map((mult) => (
              <button
                key={mult}
                className="px-3 py-2 bg-white/10 text-white rounded-lg font-bold border border-white/10 hover:bg-white/20 transition cursor-pointer"
              >
                {mult}
              </button>
            ))}
          </div>

          {/* Big / Small */}
          <div className="flex gap-3">
            <button
              onClick={() => handleSelectBet('Big')}
              className="flex-1 bg-gradient-to-r from-orange-400 to-orange-600 text-white py-3.5 rounded-l-full rounded-r-sm font-black text-sm shadow-[0_6px_15px_rgba(249,115,22,0.4)] uppercase tracking-widest active:scale-95 transition-transform border border-orange-300/30 cursor-pointer"
            >
              Big
            </button>
            <button
              onClick={() => handleSelectBet('Small')}
              className="flex-1 bg-gradient-to-r from-blue-400 to-blue-600 text-white py-3.5 rounded-r-full rounded-l-sm font-black text-sm shadow-[0_6px_15px_rgba(59,130,246,0.4)] uppercase tracking-widest active:scale-95 transition-transform border border-blue-300/30 cursor-pointer"
            >
              Small
            </button>
          </div>
        </div>

        {/* History Section */}
        <div className="bg-white rounded-2xl shadow-[0_10px_25px_rgba(0,0,0,0.15)] border border-gray-100 overflow-hidden mt-6">
          <div className="flex text-center p-1.5 bg-gray-50 border-b border-gray-200">
            <button
              onClick={() => setGameTab('global')}
              className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition ${
                gameTab === 'global'
                  ? 'bg-[#D4AF37] text-white shadow-sm'
                  : 'text-gray-500 bg-transparent hover:text-gray-800'
              }`}
            >
              Game history
            </button>
            <button
              onClick={() => setGameTab('chart')}
              className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition ${
                gameTab === 'chart'
                  ? 'bg-[#D4AF37] text-white shadow-sm'
                  : 'text-gray-500 bg-transparent hover:text-gray-800'
              }`}
            >
              Chart
            </button>
            <button
              onClick={() => setGameTab('personal')}
              className={`flex-1 py-3 rounded-xl font-black text-xs uppercase tracking-wider transition ${
                gameTab === 'personal'
                  ? 'bg-[#D4AF37] text-white shadow-sm'
                  : 'text-gray-500 bg-transparent hover:text-gray-800'
              }`}
            >
              My history
            </button>
          </div>

          {/* Global History Tab */}
          {gameTab === 'global' && (
            <div>
              <div className="bg-gray-100 p-3 flex justify-between text-[10px] text-gray-500 font-black uppercase tracking-widest text-center border-b border-gray-200">
                <div className="w-2/5 text-left pl-2">Period</div>
                <div className="w-1/5">Number</div>
                <div className="w-1/5">Size</div>
                <div className="w-1/5">Color</div>
              </div>
              <div className="bg-white">
                {globalPageData.map((r, idx) => {
                  const num = r.num;
                  const colorClass =
                    num === 0 || num === 5
                      ? 'text-purple-500'
                      : num % 2 === 0
                      ? 'text-red-500'
                      : 'text-green-500';

                  return (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-3 border-b border-gray-100 text-xs text-center hover:bg-gray-50 transition"
                    >
                      <div className="w-2/5 text-gray-500 text-left pl-2 font-mono">{r.period}</div>
                      <div className={`w-1/5 text-center text-[20px] font-black ${colorClass}`}>
                        {num}
                      </div>
                      <div className="w-1/5 text-center font-bold capitalize text-gray-800">
                        {r.size}
                      </div>
                      <div className="w-1/5 flex justify-center items-center gap-1">
                        {num === 0 ? (
                          <>
                            <span className="dot dot-red"></span>
                            <span className="dot dot-violet"></span>
                          </>
                        ) : num === 5 ? (
                          <>
                            <span className="dot dot-green"></span>
                            <span className="dot dot-violet"></span>
                          </>
                        ) : num % 2 === 0 ? (
                          <span className="dot dot-red"></span>
                        ) : (
                          <span className="dot dot-green"></span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-center items-center gap-4 py-4 text-gray-500 bg-white border-t border-gray-100 shadow-inner">
                <button
                  onClick={() => setGlobalPage(Math.max(1, globalPage - 1))}
                  className="w-10 h-10 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition shadow-sm"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
                <span className="text-sm font-black font-mono">
                  {globalPage}/{totalGlobalPages}
                </span>
                <button
                  onClick={() => setGlobalPage(Math.min(totalGlobalPages, globalPage + 1))}
                  className="w-10 h-10 rounded-lg bg-[#D4AF37] text-white flex items-center justify-center shadow-md hover:scale-105 transition"
                >
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          )}

          {/* Chart History Tab */}
          {gameTab === 'chart' && (
            <div>
              <div className="bg-white p-3 overflow-x-auto relative pb-6">
                <div
                  ref={chartDrawBoxRef}
                  className="relative min-w-[320px] pb-4"
                >
                  <svg
                    ref={svgCanvasRef}
                    className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
                  ></svg>

                  <div className="relative z-20 space-y-2.5">
                    {chartPageData.map((r, idx) => {
                      const num = r.num;
                      const sizeClass =
                        r.size === 'Big' ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white';
                      const sizeLetter = r.size === 'Big' ? 'B' : 'S';

                      return (
                        <div
                          key={idx}
                          className="grid grid-cols-[auto_1fr_auto] gap-2 items-center py-2.5 border-b border-gray-100"
                        >
                          <div className="text-[10px] text-gray-500 font-mono w-[95px]">
                            {r.period}
                          </div>
                          <div className="grid grid-cols-10 gap-1 text-center relative z-10 w-full max-w-[200px] mx-auto">
                            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
                              if (i === num) {
                                let bg =
                                  num === 0 || num === 5
                                    ? 'bg-purple-500'
                                    : num % 2 === 0
                                    ? 'bg-red-500'
                                    : 'bg-green-500';
                                if (num === 0) bg = 'bg-gradient-to-br from-red-500 to-purple-500';
                                if (num === 5)
                                  bg = 'bg-gradient-to-br from-green-500 to-purple-500';

                                return (
                                  <div
                                    key={i}
                                    className={`mx-auto w-[20px] h-[20px] rounded-full ${bg} text-white font-bold flex items-center justify-center text-[10px] shadow-sm chart-win-num`}
                                  >
                                    {i}
                                  </div>
                                );
                              }
                              return (
                                <div
                                  key={i}
                                  className="mx-auto w-[20px] h-[20px] rounded-full text-gray-300 flex items-center justify-center text-[10px] font-bold"
                                >
                                  {i}
                                </div>
                              );
                            })}
                          </div>
                          <div
                            className={`w-5 h-5 rounded-sm flex items-center justify-center text-[10px] font-black ${sizeClass} shadow-sm`}
                          >
                            {sizeLetter}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex justify-center items-center gap-4 py-4 text-gray-500 bg-white border-t border-gray-100 shadow-inner">
                <button
                  onClick={() => setChartPage(Math.max(1, chartPage - 1))}
                  className="w-10 h-10 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition shadow-sm"
                >
                  <i className="fas fa-chevron-left"></i>
                </button>
                <span className="text-sm font-black font-mono">
                  {chartPage}/{totalChartPages}
                </span>
                <button
                  onClick={() => setChartPage(Math.min(totalChartPages, chartPage + 1))}
                  className="w-10 h-10 rounded-lg bg-[#D4AF37] text-white flex items-center justify-center shadow-md hover:scale-105 transition"
                >
                  <i className="fas fa-chevron-right"></i>
                </button>
              </div>
            </div>
          )}

          {/* Personal History Tab */}
          {gameTab === 'personal' && (
            <div>
              <div className="bg-gray-100 p-3 flex justify-between text-[10px] text-gray-500 font-black uppercase tracking-widest border-b border-gray-200">
                <div className="w-1/3 pl-2">Period</div>
                <div className="w-1/3 text-center">Detail</div>
                <div className="w-1/3 text-right pr-2">Result</div>
              </div>
              <div className="bg-white">
                {personalPageData.length === 0 ? (
                  <div className="text-center text-gray-400 mt-6 font-bold pb-6">No bets yet.</div>
                ) : (
                  personalPageData.map((b, idx) => {
                    const color =
                      b.status === 'WIN'
                        ? 'text-green-500'
                        : b.status === 'LOSS'
                        ? 'text-red-500'
                        : 'text-[#D4AF37]';

                    return (
                      <div key={idx} className="flex justify-between p-3 border-b border-gray-100 text-xs">
                        <div>
                          <div className="text-gray-600 mb-1 font-mono">{b.period}</div>
                          <div className="text-[10px] text-gray-400 font-bold">
                            {marketTitles[b.market || '30s']}
                          </div>
                        </div>
                        <div className="text-center">
                          <div className="text-gray-800 font-bold mb-1">{b.selection}</div>
                          <div className="text-gray-500">৳{b.amount}</div>
                        </div>
                        <div className="text-right">
                          <div className={`${color} font-black mb-1 uppercase drop-shadow-sm`}>
                            {b.status}
                          </div>
                          <div className="text-gray-800 font-bold">
                            {b.status === 'WIN'
                              ? '+' + (b.wonAmt || 0).toFixed(2)
                              : '-' + b.amount}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {personalPageData.length > 0 && (
                <div className="flex justify-center items-center gap-4 py-4 text-gray-500 bg-white border-t border-gray-100 shadow-inner">
                  <button
                    onClick={() => setPersonalPage(Math.max(1, personalPage - 1))}
                    className="w-10 h-10 rounded-lg border border-gray-200 flex items-center justify-center hover:bg-gray-50 transition shadow-sm"
                  >
                    <i className="fas fa-chevron-left"></i>
                  </button>
                  <span className="text-sm font-black font-mono">
                    {personalPage}/{totalPersonalPages}
                  </span>
                  <button
                    onClick={() => setPersonalPage(Math.min(totalPersonalPages, personalPage + 1))}
                    className="w-10 h-10 rounded-lg bg-[#D4AF37] text-white flex items-center justify-center shadow-md hover:scale-105 transition"
                  >
                    <i className="fas fa-chevron-right"></i>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bet Confirm Modal */}
      {betModalOpen && (
        <div className="fixed inset-0 z-[1000] bg-black/70 flex items-end backdrop-blur-sm">
          <div className="bg-white w-full max-w-[480px] mx-auto rounded-t-3xl p-6 shadow-[0_-10px_35px_rgba(0,0,0,0.5)] border-t border-[#D4AF37]/30 transform transition-transform duration-300">
            <div className="text-center mb-6">
              <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest mb-1">
                {marketTitles[currentMarket]}
              </p>
              <h2
                className={`text-4xl font-black uppercase drop-shadow-sm ${
                  selectedBetType === 'Green'
                    ? 'text-green-500'
                    : selectedBetType === 'Red'
                    ? 'text-red-500'
                    : selectedBetType === 'Violet'
                    ? 'text-purple-500'
                    : 'text-gray-800'
                }`}
              >
                {selectedBetType}
              </h2>
            </div>

            <div className="bg-gray-50 p-5 rounded-2xl flex justify-between items-center mb-6 border border-gray-200 shadow-inner">
              <span className="text-[11px] font-black text-gray-500 uppercase tracking-widest">
                Your Balance
              </span>
              <span className="text-[#D4AF37] font-black text-xl drop-shadow-sm">
                ৳ {(user?.balance || 0).toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between mb-8">
              <span className="text-[11px] text-gray-700 font-black uppercase tracking-widest">
                Bet Amount
              </span>
              <div className="flex items-center gap-5">
                <button
                  onClick={() => setBetAmount(Math.max(1, betAmount - 1))}
                  className="w-12 h-12 bg-gray-100 text-gray-600 rounded-full font-black text-xl hover:bg-gray-200 shadow-inner transition hover:scale-105 cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-24 text-center bg-transparent border-b-2 border-[#D4AF37] font-black text-3xl text-gray-800 outline-none"
                />
                <button
                  onClick={() => setBetAmount(betAmount + 1)}
                  className="w-12 h-12 casino-gradient text-gray-900 rounded-full font-black text-xl shadow-md transition hover:scale-105 cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={() => setBetModalOpen(false)}
                className="flex-1 py-4 bg-gray-100 rounded-xl font-black text-gray-500 hover:bg-gray-200 uppercase tracking-wider transition shadow-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmBet}
                className="flex-1 py-4 casino-gradient text-gray-900 rounded-xl font-black uppercase tracking-wider shadow-[0_6px_20px_rgba(212,175,55,0.4)] active:scale-95 transition-transform hover:scale-105 cursor-pointer"
              >
                CONFIRM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Congratulations Popup Modal */}
      {winModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 backdrop-blur-md animate-fade-in">
          <div className="result-popup w-full max-w-[340px] relative text-center">
            {/* Top Wings & Rocket Badge */}
            <div className="relative -mb-11 z-30 flex justify-center items-center">
              <div className="relative flex items-center justify-center">
                {/* Wings background */}
                <div className="absolute w-40 h-10 bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-500 rounded-full blur-[1px] opacity-95 shadow-lg"></div>
                {/* Outer Golden Emblem Circle */}
                <div className="w-20 h-20 rounded-full bg-gradient-to-b from-yellow-200 via-amber-400 to-yellow-600 p-1 shadow-[0_8px_25px_rgba(245,158,11,0.7)] relative z-10 border-2 border-yellow-100 flex items-center justify-center">
                  <div className="w-full h-full rounded-full bg-gradient-to-b from-amber-400 to-amber-600 flex items-center justify-center border border-yellow-100 shadow-inner">
                    {winModalData.isWin ? (
                      <i className="fas fa-rocket text-white text-3xl drop-shadow-md transform -rotate-45"></i>
                    ) : (
                      <i className="fas fa-times-circle text-white text-3xl drop-shadow-md"></i>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Red Gradient Card Body */}
            <div className={`${winModalData.isWin ? 'bg-gradient-to-b from-[#FF5533] via-[#FF3333] to-[#E11D48] shadow-[0_20px_60px_rgba(225,29,72,0.6)] border-red-400/40' : 'bg-gradient-to-b from-[#64748b] via-[#475569] to-[#1e293b] shadow-[0_20px_60px_rgba(15,23,42,0.7)] border-slate-400/40'} rounded-[30px] p-5 pt-14 text-white border relative overflow-hidden`}>
              {/* Congratulations Header */}
              <h2 className="text-3xl font-black tracking-wide text-white drop-shadow-md mb-3">
                {winModalData.isWin ? 'Congratulations' : 'Better Luck Next Time'}
              </h2>

              {/* Lottery Results Row */}
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold mb-3 bg-black/10 py-1.5 px-2 rounded-full border border-white/10">
                <span className="text-red-100 font-semibold text-[11px]">Lottery results</span>
                <span className={`px-2.5 py-0.5 rounded-full text-white text-[11px] font-black shadow-sm ${winModalData.colorBg}`}>
                  {winModalData.color}
                </span>
                <span className="w-5 h-5 rounded-full bg-white text-red-600 flex items-center justify-center font-black text-xs shadow-md">
                  {winModalData.num}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-red-600/80 text-white text-[11px] font-black shadow-sm">
                  {winModalData.size}
                </span>
              </div>

              {/* White Voucher Paper Receipt */}
              <div className="bg-white rounded-2xl p-4 shadow-2xl text-center border border-red-100 my-3 relative overflow-hidden">
                <div className={`font-extrabold text-xs uppercase tracking-wider mb-1 ${winModalData.isWin ? 'text-red-500' : 'text-slate-500'}`}>
                  {winModalData.isWin ? 'Bonus' : 'Loss'}
                </div>
                <div className={`text-3xl sm:text-4xl font-black my-1 font-mono tracking-tight drop-shadow-sm ${winModalData.isWin ? 'text-red-500' : 'text-slate-600'}`}>
                  {winModalData.isWin ? `৳${winModalData.wonAmt.toFixed(2)}` : `-৳${winModalData.lostAmt.toFixed(2)}`}
                </div>
                <div className="text-[11px] text-gray-400 font-semibold mt-1">
                  Period: {winModalData.marketTitle}
                </div>
                <div className="text-[10px] text-gray-400 font-mono tracking-wider">
                  {winModalData.period}
                </div>
              </div>

              {/* Auto Close Indicator */}
              <div className="flex items-center justify-center gap-2 text-xs text-white/95 font-semibold mt-4">
                <div className="w-4 h-4 rounded-full bg-white text-red-500 flex items-center justify-center text-[10px] font-bold shadow-sm">
                  ✓
                </div>
                <span>{autoCloseSeconds} seconds auto close</span>
              </div>
            </div>

            {/* Bottom Floating Close Button (X) */}
            <button
              onClick={() => setWinModalOpen(false)}
              className="mt-5 w-10 h-10 rounded-full border-2 border-white/80 text-white flex items-center justify-center text-lg mx-auto hover:bg-white/20 transition active:scale-95 shadow-xl cursor-pointer"
            >
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
