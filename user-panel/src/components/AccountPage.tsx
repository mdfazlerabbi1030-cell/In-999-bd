import React, { useState } from 'react';
import { BrandLogo, useBrand } from '../brand';
import { motion, AnimatePresence } from 'motion/react';
import { UserData, Transaction, Bet } from '../types';
import { DepositAmountModal } from './DepositAmountModal';

interface AccountPageProps {
  user: UserData | null;
  onRefreshBalance: () => void;
  onOpenAvatarModal: () => void;
  onOpenSettingsModal: () => void;
  onOpenBindWallet: () => void;
  onSwitchTab: (tab: string) => void;
  onOpenGateway?: (amount: number, method: 'bKash' | 'Nagad', onBack?: () => void) => void;
  onLogout: () => void;
  onReplaySplash?: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  user,
  onRefreshBalance,
  onOpenAvatarModal,
  onSwitchTab,
  onOpenGateway,
  onLogout,
}) => {
  const { brand } = useBrand();
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [historyTab, setHistoryTab] = useState<'transactions' | 'bets'>('transactions');

  const copyUid = () => {
    if (user?.uid) {
      navigator.clipboard.writeText(String(user.uid));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRefreshBalance();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  // Calculate VIP Tier based on balance
  const getVipTier = () => {
    const bal = user?.balance || 0;
    if (bal >= 50000) return { level: 'VIP 5', color: 'from-purple-500 to-indigo-500' };
    if (bal >= 20000) return { level: 'VIP 4', color: 'from-blue-500 to-cyan-400' };
    if (bal >= 5000) return { level: 'VIP 3', color: 'from-amber-400 to-yellow-500' };
    if (bal >= 1000) return { level: 'VIP 2', color: 'from-slate-300 to-slate-500' };
    return { level: 'VIP 1', color: 'from-amber-600 to-amber-700' };
  };

  const vip = getVipTier();

  // Normalize transactions list
  const transactions: Transaction[] = React.useMemo(() => {
    if (!user || !user.transactions) return [];
    const list = Array.isArray(user.transactions)
      ? [...user.transactions]
      : Object.values(user.transactions);
    return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [user]);

  // Normalize bets list
  const bets: Bet[] = React.useMemo(() => {
    if (!user || !user.betHistory) return [];
    const list = Array.isArray(user.betHistory)
      ? [...user.betHistory]
      : Object.values(user.betHistory);
    return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [user]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="pb-28 text-gray-100 max-w-[480px] mx-auto px-1"
    >
      {/* Top Wallet & Profile Header Card */}
      <div className="bg-gradient-to-b from-[#22222d] via-[#1b1b24] to-[#14141a] p-6 border-b border-amber-500/20 shadow-[0_12px_35px_rgba(0,0,0,0.6)] relative overflow-hidden rounded-b-3xl">
        {/* Glowing Backlight */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        {/* Brand Watermark Badge */}
        <div className="absolute top-3.5 right-4 flex items-center gap-1.5 bg-black/40 border border-white/10 px-2.5 py-1 rounded-full backdrop-blur-sm z-20">
          <BrandLogo className="w-3.5 h-3.5 object-contain" />
          <span className="text-[10px] font-black text-amber-300 tracking-wider">{brand.name}</span>
        </div>

        {/* Profile Info */}
        <div className="flex items-center gap-4 relative z-10">
          <div onClick={onOpenAvatarModal} className="relative cursor-pointer group">
            <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 blur-sm opacity-60 animate-pulse"></div>
            <img
              src={
                user?.avatar ||
                `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.uid || 'Felix'}`
              }
              className="relative w-16 h-16 rounded-full border-2 border-amber-400/80 object-cover bg-[#242430] shadow-[0_0_20px_rgba(245,158,11,0.4)] transition-transform group-hover:scale-105"
              alt="Avatar"
            />
            <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition backdrop-blur-xs">
              <i className="fas fa-camera text-amber-300 text-xs"></i>
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <h2 className="text-lg font-black text-white tracking-wide truncate drop-shadow-sm">
                {user?.name || 'Player'}
              </h2>
              {user?.isAdmin || user?.role === 'admin' ? (
                <span className="text-[9px] font-black px-2 py-0.5 rounded-full text-black bg-gradient-to-r from-amber-400 to-yellow-300 uppercase tracking-wider shadow-[0_0_10px_rgba(245,158,11,0.5)] flex items-center gap-1 border border-yellow-200">
                  <i className="fas fa-shield-halved text-[9px] text-black"></i> Master Admin
                </span>
              ) : (
                <span
                  className={`text-[9px] font-black px-2 py-0.5 rounded-full text-white bg-gradient-to-r ${vip.color} uppercase tracking-wider shadow-sm flex items-center gap-1`}
                >
                  <i className="fas fa-crown text-[9px]"></i> {vip.level}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div
                onClick={copyUid}
                className="bg-[#262634] hover:bg-[#2e2e3e] px-2.5 py-0.5 rounded-lg border border-white/10 inline-flex items-center gap-1.5 cursor-pointer transition shadow-inner"
              >
                <span className="text-[9px] text-gray-400 font-black uppercase tracking-widest">
                  UID
                </span>
                <span className="text-amber-400 font-mono font-black text-xs tracking-wider">
                  {user?.uid || '...'}
                </span>
                <i
                  className={`fas ${
                    copied ? 'fa-check text-emerald-400' : 'fa-copy text-gray-400'
                  } text-[10px]`}
                ></i>
              </div>
              {copied && (
                <span className="text-[10px] text-emerald-400 font-bold animate-fade-in">
                  Copied!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Main Balance Card */}
        <div className="mt-5 bg-[#21212b] rounded-2xl p-5 border border-amber-500/30 flex justify-between items-center relative z-10 shadow-2xl">
          <div>
            <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest mb-1 flex items-center gap-1.5">
              <i className="fas fa-wallet text-amber-400"></i> Main Wallet Balance
            </p>
            <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 drop-shadow-md font-mono">
              ৳ {(user?.balance || 0).toFixed(2)}
            </div>
          </div>

          <motion.button
            whileTap={{ rotate: 180, scale: 0.9 }}
            onClick={handleRefresh}
            className="w-10 h-10 rounded-xl bg-[#2b2b38] text-amber-400 hover:text-amber-300 border border-amber-500/30 shadow-lg flex items-center justify-center transition hover:bg-amber-500/20 cursor-pointer"
            title="Refresh balance"
          >
            <i className={`fas fa-sync-alt text-sm ${isRefreshing ? 'animate-spin' : ''}`}></i>
          </motion.button>
        </div>

        {/* Deposit & Withdraw Action Buttons */}
        <div className="grid grid-cols-2 gap-3 mt-4 relative z-10">
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setIsDepositModalOpen(true)}
            className="py-3.5 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer border border-emerald-400/30 active:scale-95 transition"
          >
            <i className="fas fa-arrow-down text-sm"></i>
            <span>Deposit</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => onSwitchTab('wallet')}
            className="py-3.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-gray-950 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer border border-yellow-300/40 active:scale-95 transition"
          >
            <i className="fas fa-arrow-up text-sm"></i>
            <span>Withdraw</span>
          </motion.button>
        </div>
      </div>

      {/* History Section (Directly Below Wallet) */}
      <div className="px-4 mt-5">
        <div className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 shadow-xl">
          {/* History Header & Switcher */}
          <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
              <i className="fas fa-clock-rotate-left text-amber-400"></i> History
            </h3>

            {/* Tab switch between Transactions and Game Bets */}
            <div className="flex bg-[#14141a] p-1 rounded-xl border border-white/10 text-[11px]">
              <button
                onClick={() => setHistoryTab('transactions')}
                className={`px-3 py-1 rounded-lg font-black transition cursor-pointer ${
                  historyTab === 'transactions'
                    ? 'bg-amber-400 text-gray-950 shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Transactions
              </button>
              <button
                onClick={() => setHistoryTab('bets')}
                className={`px-3 py-1 rounded-lg font-black transition cursor-pointer ${
                  historyTab === 'bets'
                    ? 'bg-amber-400 text-gray-950 shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                Game Bets
              </button>
            </div>
          </div>

          {/* History Content */}
          <AnimatePresence mode="wait">
            {historyTab === 'transactions' ? (
              <motion.div
                key="trx-list"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="space-y-2.5"
              >
                {transactions.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 text-xs">
                    <i className="fas fa-receipt text-2xl mb-2 text-gray-600 block"></i>
                    No transaction records yet.
                  </div>
                ) : (
                  transactions.slice(0, 15).map((t, idx) => {
                    const isCredit =
                      t.type.toLowerCase().includes('deposit') ||
                      t.type.toLowerCase().includes('bonus') ||
                      t.type.toLowerCase().includes('recharge');
                    const isComplete =
                      t.status.toLowerCase() === 'complete' ||
                      t.status.toLowerCase() === 'approved' ||
                      t.status.toLowerCase() === 'accepted' ||
                      t.status.toLowerCase() === 'success';

                    return (
                      <div
                        key={t.orderNum || idx}
                        className="bg-[#16161e] border border-white/5 p-3 rounded-xl flex items-center justify-between hover:border-white/10 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm flex-shrink-0 ${
                              isCredit
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            <i className={`fas ${isCredit ? 'fa-arrow-down' : 'fa-arrow-up'}`}></i>
                          </div>
                          <div className="min-w-0 truncate">
                            <p className="text-xs font-black text-white truncate">{t.type}</p>
                            <p className="text-[10px] text-gray-500 font-medium">
                              {t.date ||
                                (t.timestamp ? new Date(t.timestamp).toLocaleString() : 'Recent')}
                            </p>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0 ml-3">
                          <p
                            className={`text-xs font-mono font-black ${
                              isCredit ? 'text-emerald-400' : 'text-amber-400'
                            }`}
                          >
                            {isCredit ? '+' : '-'}৳{Math.abs(t.amount).toFixed(2)}
                          </p>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full inline-block ${
                              isComplete
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : t.status.toLowerCase() === 'rejected'
                                ? 'bg-red-500/10 text-red-400 border border-red-500/20'
                                : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </motion.div>
            ) : (
              <motion.div
                key="bets-list"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="space-y-2.5"
              >
                {bets.length === 0 ? (
                  <div className="text-center py-8 text-gray-500 text-xs">
                    <i className="fas fa-gamepad text-2xl mb-2 text-gray-600 block"></i>
                    No game bets played yet.
                  </div>
                ) : (
                  bets.slice(0, 15).map((b, idx) => {
                    const isWin = b.status === 'WIN';
                    const isPending = b.status === 'PENDING';

                    return (
                      <div
                        key={idx}
                        className="bg-[#16161e] border border-white/5 p-3 rounded-xl flex items-center justify-between hover:border-white/10 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black flex-shrink-0 ${
                              isWin
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : isPending
                                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                                : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}
                          >
                            {b.market === 'aviator' ? 'AVIATOR' : b.market}
                          </div>
                          <div className="min-w-0 truncate">
                            <p className="text-xs font-black text-white truncate">
                              {b.market === 'aviator' ? (
                                <>Aviator <span className="text-amber-400">{b.multiplier ? `cash out ${Number(b.multiplier).toFixed(2)}x` : b.status === 'PENDING' ? 'in flight' : 'flew away'}</span></>
                              ) : (
                                <>Pick: <span className="text-amber-400 uppercase">{b.selection}</span></>
                              )}
                            </p>
                            <p className="text-[10px] text-gray-500 font-medium">
                              Period #{b.period}
                            </p>
                          </div>
                        </div>

                        <div className="text-right flex-shrink-0 ml-3">
                          <p
                            className={`text-xs font-mono font-black ${
                              isWin
                                ? 'text-emerald-400'
                                : isPending
                                ? 'text-amber-300'
                                : 'text-gray-400'
                            }`}
                          >
                            {isWin ? `+৳${(b.wonAmt || 0).toFixed(2)}` : `৳${b.amount.toFixed(2)}`}
                          </p>
                          <span
                            className={`text-[9px] font-bold px-2 py-0.5 rounded-full inline-block ${
                              isWin
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : isPending
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}
                          >
                            {b.status}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Minimal Log Out Action */}
        <div className="mt-5 text-center">
          <button
            onClick={onLogout}
            className="text-gray-500 hover:text-red-400 text-xs font-bold py-2.5 px-4 rounded-xl transition cursor-pointer inline-flex items-center gap-2 bg-[#181820] border border-white/5 hover:border-red-500/30"
          >
            <i className="fas fa-power-off text-xs"></i>
            <span>Log Out Account</span>
          </button>
        </div>

        {/* Brand Footer */}
        <div className="mt-7 mb-2 flex items-center justify-center gap-2 opacity-60">
          <BrandLogo className="w-4 h-4 object-contain" />
          <span className="text-[11px] font-black tracking-widest text-gray-400 uppercase">
            {brand.name}
          </span>
        </div>
      </div>

      {/* Unified Instant Deposit Amount Modal */}
      <DepositAmountModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        onConfirmAmount={(amt, method) => {
          setIsDepositModalOpen(false);
          if (onOpenGateway) {
            onOpenGateway(amt, method, () => setIsDepositModalOpen(true));
          } else {
            onSwitchTab('wallet');
          }
        }}
      />
    </motion.div>
  );
};
