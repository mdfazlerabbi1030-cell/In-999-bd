import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ref, onValue } from 'firebase/database';
import { database } from '../firebase';
import { UserData, Transaction } from '../types';

interface PromotionPageProps {
  user: UserData | null;
  onOpenSubordinates: () => void;
  onOpenCommission: () => void;
}

export const PromotionPage: React.FC<PromotionPageProps> = ({
  user,
  onOpenSubordinates,
  onOpenCommission,
}) => {
  const [promoTab, setPromoTab] = useState<'direct' | 'team'>('direct');
  const [allUsers, setAllUsers] = useState<Record<string, UserData>>({});
  const [copied, setCopied] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  useEffect(() => {
    const usersRef = ref(database, 'users');
    const unsubscribe = onValue(usersRef, (snap) => {
      if (snap.exists()) {
        setAllUsers(snap.val());
      }
    });
    return () => unsubscribe();
  }, []);

  const getStandardDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const myUidStr = user ? String(user.uid) : '';

  // Direct and Team calculations
  const userList = Object.values(allUsers) as UserData[];
  const lv1: UserData[] = [];
  const lv2: UserData[] = [];
  const lv3: UserData[] = [];

  userList.forEach((u) => {
    if (String(u.referrer) === myUidStr) lv1.push(u);
  });
  const lv1Uids = lv1.map((u) => String(u.uid));

  userList.forEach((u) => {
    if (lv1Uids.includes(String(u.referrer))) lv2.push(u);
  });
  const lv2Uids = lv2.map((u) => String(u.uid));

  userList.forEach((u) => {
    if (lv2Uids.includes(String(u.referrer))) lv3.push(u);
  });

  const allTeam = [...lv1, ...lv2, ...lv3];

  let dirDepNum = 0;
  let dirDepAmt = 0;
  lv1.forEach((u) => {
    let hasDep = false;
    if (u.transactions) {
      const txs: Transaction[] = Array.isArray(u.transactions)
        ? u.transactions
        : (Object.values(u.transactions) as Transaction[]);
      txs.forEach((t) => {
        if (
          t.type === 'Deposit' &&
          ['accepted', 'complete', 'success'].includes(String(t.status).toLowerCase())
        ) {
          dirDepAmt += parseFloat(String(t.amount));
          hasDep = true;
        }
      });
    }
    if (hasDep) dirDepNum++;
  });

  let teamDepNum = 0;
  let teamDepAmt = 0;
  allTeam.forEach((u) => {
    let hasDep = false;
    if (u.transactions) {
      const txs: Transaction[] = Array.isArray(u.transactions)
        ? u.transactions
        : (Object.values(u.transactions) as Transaction[]);
      txs.forEach((t) => {
        if (
          t.type === 'Deposit' &&
          ['accepted', 'complete', 'success'].includes(String(t.status).toLowerCase())
        ) {
          teamDepAmt += parseFloat(String(t.amount));
          hasDep = true;
        }
      });
    }
    if (hasDep) teamDepNum++;
  });

  let totalComm = 0;
  let yestComm = 0;
  let todayComm = 0;
  const todayStr = getStandardDateStr(new Date());
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yestStr = getStandardDateStr(y);

  if (user?.transactions) {
    const txs = Array.isArray(user.transactions)
      ? user.transactions
      : Object.values(user.transactions);
    txs.forEach((t) => {
      if (String(t.type).toLowerCase().includes('commission')) {
        const tDateStr = getStandardDateStr(new Date(t.timestamp || t.date || Date.now()));
        const amt = parseFloat(String(t.amount)) || 0;
        totalComm += amt;
        if (tDateStr === yestStr) yestComm += amt;
        if (tDateStr === todayStr) todayComm += amt;
      }
    });
  }

  const getRefLink = () => `${window.location.origin}${window.location.pathname}?ref=${user?.uid || ''}`;

  const copyRefLink = () => {
    const refLink = getRefLink();
    navigator.clipboard.writeText(refLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="pb-28 text-gray-100 max-w-[480px] mx-auto px-1"
    >
      {/* Top Header Card */}
      <div className="bg-gradient-to-b from-[#22222d] via-[#1b1b24] to-[#14141a] p-5 text-center border-b border-amber-500/20 shadow-[0_12px_35px_rgba(0,0,0,0.6)] rounded-b-3xl relative overflow-hidden mb-5">
        <div className="absolute top-0 right-0 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <h2 className="font-black text-amber-400 text-lg tracking-[0.2em] uppercase drop-shadow-md flex items-center justify-center gap-2">
          <i className="fas fa-bullhorn text-amber-400"></i> Agency Center
        </h2>
        <p className="text-[10px] text-gray-400 uppercase tracking-widest font-bold mt-1">
          Invite Friends & Earn Lifetime Commissions
        </p>

        {/* Yesterday Commission Hero Banner */}
        <div className="mt-5 bg-[#1f1f28] rounded-2xl p-5 border border-amber-500/30 shadow-2xl relative overflow-hidden">
          <div className="absolute -top-6 -right-6 w-24 h-24 bg-amber-500/15 rounded-full blur-xl pointer-events-none"></div>
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 mx-auto flex items-center justify-center text-2xl mb-2 shadow-inner">
            <i className="fas fa-coins"></i>
          </div>

          <h3 className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 font-mono tracking-tight drop-shadow-md">
            ৳ {yestComm.toFixed(2)}
          </h3>

          <div className="mt-2 bg-amber-500/20 text-amber-300 text-[10px] font-black tracking-widest uppercase px-3.5 py-1 rounded-full inline-block border border-amber-500/40 shadow-sm">
            Yesterday's Total Commission
          </div>
          <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mt-2">
            Higher Subordinate Activity = Bigger Daily Payouts
          </p>
        </div>
      </div>

      <div className="px-3 space-y-5">
        {/* Subordinate Tabs Section */}
        <div className="bg-[#1c1c24] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
          <div className="flex text-center text-xs uppercase tracking-wider font-black bg-[#16161d] p-1.5 border-b border-white/10 relative">
            <button
              onClick={() => setPromoTab('direct')}
              className={`relative flex-1 py-3 rounded-xl transition-all cursor-pointer z-10 ${
                promoTab === 'direct' ? 'text-gray-950 font-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              {promoTab === 'direct' && (
                <motion.div
                  layoutId="subTabHighlight"
                  className="absolute inset-0 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 rounded-xl shadow-md -z-10"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              Direct Subordinates
            </button>

            <button
              onClick={() => setPromoTab('team')}
              className={`relative flex-1 py-3 rounded-xl transition-all cursor-pointer z-10 ${
                promoTab === 'team' ? 'text-gray-950 font-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              {promoTab === 'team' && (
                <motion.div
                  layoutId="subTabHighlight"
                  className="absolute inset-0 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 rounded-xl shadow-md -z-10"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              Team Subordinates
            </button>
          </div>

          <AnimatePresence mode="wait">
            {promoTab === 'direct' ? (
              <motion.div
                key="direct-sub-tab"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="p-4 grid grid-cols-2 gap-3 text-center"
              >
                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-white font-mono">{lv1.length}</div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    Direct Registers
                  </div>
                </div>

                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-emerald-400 font-mono">{dirDepNum}</div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    Deposit Count
                  </div>
                </div>

                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-amber-400 font-mono">
                    ৳{dirDepAmt.toFixed(2)}
                  </div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    Total Deposit
                  </div>
                </div>

                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-blue-400 font-mono">{dirDepNum > 0 ? 1 : 0}</div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    First Deposits
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="team-sub-tab"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="p-4 grid grid-cols-2 gap-3 text-center"
              >
                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-white font-mono">{allTeam.length}</div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    Team Registers
                  </div>
                </div>

                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-emerald-400 font-mono">{teamDepNum}</div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    Team Dep Count
                  </div>
                </div>

                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-amber-400 font-mono">
                    ৳{teamDepAmt.toFixed(2)}
                  </div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    Team Deposit Amt
                  </div>
                </div>

                <div className="bg-[#242430] p-3.5 rounded-2xl border border-white/5 shadow-sm">
                  <div className="text-xl font-black text-blue-400 font-mono">{teamDepNum > 0 ? 1 : 0}</div>
                  <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                    First Deposits
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* QR Code Trigger Button */}
        <motion.button
          whileTap={{ scale: 0.96 }}
          onClick={() => setShowQrModal(true)}
          className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-gray-950 font-black tracking-widest uppercase py-4 rounded-xl shadow-[0_8px_22px_rgba(245,158,11,0.4)] text-xs cursor-pointer flex items-center justify-center gap-2 border border-yellow-300/40"
        >
          <i className="fas fa-qrcode text-base"></i> View & Share Invitation QR Code
        </motion.button>

        {/* Agency Navigation Links */}
        <div className="space-y-3">
          {/* Copy Invitation Link Item */}
          <motion.div
            whileTap={{ scale: 0.98 }}
            onClick={copyRefLink}
            className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 flex justify-between items-center cursor-pointer hover:border-amber-400/50 transition shadow-lg group"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center text-lg border border-amber-500/30 group-hover:scale-110 transition">
                <i className="fas fa-link"></i>
              </div>
              <div>
                <span className="text-gray-100 font-black text-xs uppercase tracking-wider block">
                  Copy Invitation Link
                </span>
                <span className="text-[10px] text-gray-400">Share your referral URL</span>
              </div>
            </div>

            <div className="flex items-center gap-2 bg-[#262634] px-3 py-1.5 rounded-xl border border-white/10">
              <span className="text-[10px] text-amber-400 font-mono font-bold">
                {user?.uid || '...'}
              </span>
              <i
                className={`fas ${
                  copied ? 'fa-check text-emerald-400' : 'fa-copy text-amber-400'
                } text-xs`}
              ></i>
            </div>
          </motion.div>

          {/* Subordinate Data */}
          <motion.div
            whileTap={{ scale: 0.98 }}
            onClick={onOpenSubordinates}
            className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 flex justify-between items-center cursor-pointer hover:border-amber-400/50 transition shadow-lg group"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center text-lg border border-blue-500/30 group-hover:scale-110 transition">
                <i className="fas fa-users"></i>
              </div>
              <div>
                <span className="text-gray-100 font-black text-xs uppercase tracking-wider block">
                  Subordinate Data
                </span>
                <span className="text-[10px] text-gray-400">View team members & tiers</span>
              </div>
            </div>
            <i className="fas fa-chevron-right text-gray-500 text-xs"></i>
          </motion.div>

          {/* Commission Detail */}
          <motion.div
            whileTap={{ scale: 0.98 }}
            onClick={onOpenCommission}
            className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 flex justify-between items-center cursor-pointer hover:border-amber-400/50 transition shadow-lg group"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-lg border border-emerald-500/30 group-hover:scale-110 transition">
                <i className="fas fa-file-invoice-dollar"></i>
              </div>
              <div>
                <span className="text-gray-100 font-black text-xs uppercase tracking-wider block">
                  Commission Details
                </span>
                <span className="text-[10px] text-gray-400">Daily commission records</span>
              </div>
            </div>
            <i className="fas fa-chevron-right text-gray-500 text-xs"></i>
          </motion.div>

          {/* Invitation Rules */}
          <motion.div
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowRulesModal(true)}
            className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 flex justify-between items-center cursor-pointer hover:border-amber-400/50 transition shadow-lg group"
          >
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center text-lg border border-purple-500/30 group-hover:scale-110 transition">
                <i className="fas fa-scroll"></i>
              </div>
              <div>
                <span className="text-gray-100 font-black text-xs uppercase tracking-wider block">
                  Invitation Rules
                </span>
                <span className="text-[10px] text-gray-400">Agent commission rate table</span>
              </div>
            </div>
            <i className="fas fa-chevron-right text-gray-500 text-xs"></i>
          </motion.div>
        </div>

        {/* Promotion Overview Data Grid */}
        <div className="bg-[#1c1c24] border border-white/10 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-3">
            <i className="fas fa-chart-pie text-amber-400 text-base"></i>
            <span className="font-black tracking-widest uppercase text-white text-xs">
              Promotion Summary
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-[#242430] p-3 rounded-xl border border-white/5 shadow-sm">
              <div className="text-lg font-black text-amber-400 font-mono">
                ৳{todayComm.toFixed(2)}
              </div>
              <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                Today's Comm
              </div>
            </div>

            <div className="bg-[#242430] p-3 rounded-xl border border-white/5 shadow-sm">
              <div className="text-lg font-black text-emerald-400 font-mono">
                ৳{totalComm.toFixed(2)}
              </div>
              <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                Total Comm
              </div>
            </div>

            <div className="bg-[#242430] p-3 rounded-xl border border-white/5 shadow-sm">
              <div className="text-lg font-black text-white font-mono">{lv1.length}</div>
              <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                Direct Subs
              </div>
            </div>

            <div className="bg-[#242430] p-3 rounded-xl border border-white/5 shadow-sm">
              <div className="text-lg font-black text-white font-mono">{allTeam.length}</div>
              <div className="text-[9px] text-gray-400 font-black uppercase tracking-wider mt-1">
                Total Subs
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code Modal */}
      {showQrModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[3000] p-6 backdrop-blur-sm animate-fade-in">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#1c1c24] text-white w-full max-w-[360px] p-6 rounded-3xl shadow-2xl border border-amber-500/30 text-center relative"
          >
            <button
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-lg cursor-pointer"
            >
              <i className="fas fa-times"></i>
            </button>

            <h3 className="font-black text-amber-400 text-base uppercase tracking-widest mb-1">
              Invite QR Code
            </h3>
            <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-5">
              Scan or share this QR code with friends
            </p>

            <div className="bg-white p-4 rounded-2xl inline-block mb-5 shadow-2xl border-4 border-amber-400">
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
                  getRefLink()
                )}`}
                alt="Referral QR Code"
                className="w-44 h-44 object-contain"
              />
            </div>

            <div className="bg-[#262634] p-3 rounded-xl border border-white/10 mb-5 font-mono text-xs text-amber-300 truncate">
              {getRefLink()}
            </div>

            <button
              onClick={() => {
                copyRefLink();
                setShowQrModal(false);
              }}
              className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-950 font-black py-3.5 rounded-xl uppercase tracking-wider text-xs shadow-lg cursor-pointer"
            >
              Copy Link & Close
            </button>
          </motion.div>
        </div>
      )}

      {/* Invitation Rules Modal */}
      {showRulesModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[3000] p-6 backdrop-blur-sm animate-fade-in">
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-[#1c1c24] text-white w-full max-w-[400px] p-6 rounded-3xl shadow-2xl border border-amber-500/30 relative max-h-[80vh] overflow-y-auto"
          >
            <button
              onClick={() => setShowRulesModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white text-lg cursor-pointer"
            >
              <i className="fas fa-times"></i>
            </button>

            <h3 className="font-black text-amber-400 text-base uppercase tracking-widest mb-4 flex items-center gap-2 border-b border-white/10 pb-3">
              <i className="fas fa-scroll text-amber-400"></i> Agency Commission Rules
            </h3>

            <div className="space-y-4 text-xs text-gray-300">
              <div className="bg-[#242430] p-3.5 rounded-xl border border-white/10">
                <p className="font-black text-amber-300 uppercase tracking-wider mb-1">
                  Level 1 (Direct Subordinates)
                </p>
                <p className="text-[11px] text-gray-400">
                  Earn 0.6% commission on total valid turnover placed by your direct invitees.
                </p>
              </div>

              <div className="bg-[#242430] p-3.5 rounded-xl border border-white/10">
                <p className="font-black text-blue-300 uppercase tracking-wider mb-1">
                  Level 2 (Team Level 2)
                </p>
                <p className="text-[11px] text-gray-400">
                  Earn 0.3% commission on valid turnover placed by secondary subordinates.
                </p>
              </div>

              <div className="bg-[#242430] p-3.5 rounded-xl border border-white/10">
                <p className="font-black text-purple-300 uppercase tracking-wider mb-1">
                  Level 3 (Team Level 3)
                </p>
                <p className="text-[11px] text-gray-400">
                  Earn 0.15% commission on valid turnover placed by tertiary subordinates.
                </p>
              </div>

              <p className="text-[10px] text-gray-400 italic">
                * Commissions are calculated daily and distributed automatically at 00:30 AM.
              </p>
            </div>

            <button
              onClick={() => setShowRulesModal(false)}
              className="w-full mt-6 bg-[#282836] hover:bg-[#323244] text-white font-black py-3.5 rounded-xl uppercase tracking-wider text-xs border border-white/10 cursor-pointer"
            >
              Understood
            </button>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

