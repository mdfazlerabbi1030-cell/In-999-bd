import React, { useState, useMemo } from 'react';
import { BrandLogo, PayLogo, useBrand } from '../brand';
import { motion, AnimatePresence } from 'motion/react';
import { UserData, Transaction, Bet } from '../types';
import { ref, set, push, update, increment } from 'firebase/database';
import { database } from '../firebase';
import { DepositAmountModal } from './DepositAmountModal';

interface WalletPageProps {
  user: UserData | null;
  depositNumbers: Record<string, string> | null;
  depositLogos: Record<string, string> | null;
  onRefreshBalance: () => void;
  onOpenGateway: (amount: number, method: 'bKash' | 'Nagad', onBack?: () => void) => void;
  onOpenBindWallet: () => void;
  onOpenHistoryModal: (type: 'Deposit' | 'Withdraw') => void;
  onSwitchToActivityFinance: () => void;
}

export const WalletPage: React.FC<WalletPageProps> = ({
  user,
  onRefreshBalance,
  onOpenGateway,
  onOpenBindWallet,
}) => {
  const { brand } = useBrand();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [historyTab, setHistoryTab] = useState<'transactions' | 'bets'>('transactions');

  // Modals for Deposit & Withdraw to keep main page 100% clean
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawStep, setWithdrawStep] = useState<'method' | 'form'>('method');
  const [selectedWithdrawMethod, setSelectedWithdrawMethod] = useState<'bKash' | 'Nagad'>('bKash');

  // Withdraw Form State
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPass, setWithdrawPass] = useState('');
  const [withdrawAccountId, setWithdrawAccountId] = useState('');
  const [isSubmittingWithdraw, setIsSubmittingWithdraw] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    onRefreshBalance();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  const handleOpenWithdraw = () => {
    setWithdrawStep('method');
    setWithdrawAmount('');
    setWithdrawPass('');
    setWithdrawAccountId(user?.wallet?.num || '');
    setIsWithdrawModalOpen(true);
  };

  const handleSelectWithdrawMethod = (method: 'bKash' | 'Nagad') => {
    setSelectedWithdrawMethod(method);
    setWithdrawStep('form');
  };

  const handleInitiateWithdraw = async () => {
    if (!user) return;
    const accountNum = withdrawAccountId || user?.wallet?.num;
    if (!accountNum) {
      alert('Please enter your withdrawal bKash / Nagad number!');
      return;
    }

    const amt = parseFloat(withdrawAmount);
    if (isNaN(amt) || amt < 200) {
      alert('Minimum Withdrawal is ৳200 BDT');
      return;
    }

    if (user.balance < amt) {
      alert('Insufficient Balance!');
      return;
    }

    const left = parseFloat(String(user.wager_left || 0));
    if (left > 0) {
      alert(`Turnover Pending! You must bet ৳${left.toFixed(2)} more to withdraw.`);
      return;
    }

    setIsSubmittingWithdraw(true);

    const orderNum = 'WD' + Date.now() + Math.floor(Math.random() * 1000);
    const txKey = push(ref(database, `users/${user.phone}/transactions`)).key;
    const reqKey = push(ref(database, 'withdraw_requests')).key;
    const nowStr = new Date().toLocaleString();
    const nowTs = Date.now();

    try {
      // ONE atomic write: balance is deducted server-side + transaction + request (no whole-user overwrite)
      await update(ref(database), {
        [`users/${user.phone}/balance`]: increment(-amt),
        [`users/${user.phone}/transactions/${txKey}`]: {
          type: 'Withdraw',
          amount: amt,
          method: selectedWithdrawMethod,
          status: 'Pending',
          date: nowStr,
          timestamp: nowTs,
          orderNum,
        },
        [`withdraw_requests/${reqKey}`]: {
          phone: user.phone,
          uid: user.uid,
          amount: amt,
          method: selectedWithdrawMethod,
          number: accountNum,
          status: 'Pending',
          date: nowStr,
          timestamp: nowTs,
          orderNum,
        },
      });
      alert('Withdraw Request Sent Successfully!');
      setWithdrawAmount('');
      setWithdrawPass('');
      setIsWithdrawModalOpen(false);
      onRefreshBalance();
    } catch (err) {
      console.error(err);
      alert('Failed to send withdraw request.');
    } finally {
      setIsSubmittingWithdraw(false);
    }
  };

  const wagerLeft = parseFloat(String(user?.wager_left || 0));

  // Normalize transactions list
  const transactions: Transaction[] = useMemo(() => {
    if (!user || !user.transactions) return [];
    const list = Array.isArray(user.transactions)
      ? [...user.transactions]
      : Object.values(user.transactions);
    return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [user]);

  // Normalize bets list
  const bets: Bet[] = useMemo(() => {
    if (!user || !user.betHistory) return [];
    const list = Array.isArray(user.betHistory)
      ? [...user.betHistory]
      : Object.values(user.betHistory);
    return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }, [user]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="pb-28 text-gray-100 max-w-[480px] mx-auto"
    >
      {/* Top Wallet Balance & Action Card */}
      <div className="bg-gradient-to-b from-[#22222d] via-[#1b1b24] to-[#14141a] p-6 border-b border-amber-500/20 relative overflow-hidden shadow-[0_12px_35px_rgba(0,0,0,0.6)] rounded-b-3xl">
        {/* Glow Effects */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="flex justify-between items-center relative z-10 mb-2">
          <p className="text-[11px] text-gray-300 font-black uppercase tracking-[0.15em] flex items-center gap-1.5">
            <BrandLogo className="w-4 h-4 object-contain" />
            <span>{brand.name} Wallet</span>
          </p>
          <span className="text-[10px] text-amber-400 font-mono font-bold bg-amber-500/10 px-2.5 py-0.5 rounded-full border border-amber-500/20">
            UID: {user?.uid || '...'}
          </span>
        </div>

        {/* Balance Display */}
        <div className="flex items-center justify-between relative z-10 my-3">
          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 tracking-tight font-mono drop-shadow-md">
            ৳ {(user?.balance || 0).toFixed(2)}
          </div>
          <motion.button
            whileTap={{ rotate: 180, scale: 0.9 }}
            onClick={handleRefresh}
            className="w-10 h-10 rounded-xl bg-[#282836] border border-amber-500/30 text-amber-400 flex items-center justify-center transition hover:bg-amber-500/20 shadow-md cursor-pointer"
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
            onClick={handleOpenWithdraw}
            className="py-3.5 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-gray-950 rounded-xl font-black text-xs uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 cursor-pointer border border-yellow-300/40 active:scale-95 transition"
          >
            <i className="fas fa-arrow-up text-sm"></i>
            <span>Withdraw</span>
          </motion.button>
        </div>
      </div>

      {/* History Section Directly Below Wallet */}
      <div className="px-4 mt-5">
        <div className="bg-[#1c1c24] border border-white/10 rounded-2xl p-4 shadow-xl">
          {/* History Header & Switcher */}
          <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-3">
            <h3 className="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
              <i className="fas fa-clock-rotate-left text-amber-400"></i> History Records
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
      </div>

      {/* Deposit Modal - Amount and Payment Method Selection */}
      <DepositAmountModal
        isOpen={isDepositModalOpen}
        onClose={() => setIsDepositModalOpen(false)}
        onConfirmAmount={(amt, method) => {
          setIsDepositModalOpen(false);
          onOpenGateway(amt, method, () => setIsDepositModalOpen(true));
        }}
      />

      {/* Withdraw Modal */}
      <AnimatePresence>
        {isWithdrawModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[#181822] border border-amber-500/30 rounded-3xl w-full max-w-[460px] p-6 shadow-2xl relative my-auto max-h-[85vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="flex justify-between items-center mb-4 border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  {withdrawStep === 'form' && (
                    <button
                      onClick={() => setWithdrawStep('method')}
                      className="w-7 h-7 rounded-lg bg-white/10 text-amber-400 flex items-center justify-center hover:bg-white/20 transition cursor-pointer mr-1"
                    >
                      <i className="fas fa-arrow-left text-xs"></i>
                    </button>
                  )}
                  <h3 className="text-base font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <i className="fas fa-arrow-up text-amber-400"></i> {withdrawStep === 'method' ? 'Select Withdrawal Method' : `Withdraw via ${selectedWithdrawMethod}`}
                  </h3>
                </div>
                <button
                  onClick={() => setIsWithdrawModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 text-gray-300 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <i className="fas fa-times"></i>
                </button>
              </div>

              {withdrawStep === 'method' ? (
                <div className="space-y-3.5 mb-2">
                  <p className="text-xs text-gray-400 font-medium mb-3">Please choose your preferred payout channel for instant transfer:</p>

                  {/* bKash */}
                  <div
                    onClick={() => handleSelectWithdrawMethod('bKash')}
                    className="p-4 rounded-2xl border border-white/10 bg-[#22222e] hover:border-[#e2136e]/60 hover:bg-[#202032] transition-all cursor-pointer flex items-center justify-between shadow-md group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-md border border-[#e2136e]/50 flex-shrink-0 overflow-hidden p-1">
                        <PayLogo method="bkash" className="w-full h-full object-contain rounded-xl" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-white tracking-wide">bKash</h4>
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#e2136e]/20 text-pink-300 border border-pink-400/30">Mobile Banking</span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-0.5">Instant transfer to your bKash number</p>
                      </div>
                    </div>
                    <div className="w-6 h-6 rounded-full border-2 border-gray-600 group-hover:border-pink-400 flex items-center justify-center">
                      <i className="fas fa-chevron-right text-xs text-gray-400 group-hover:text-pink-300"></i>
                    </div>
                  </div>

                  {/* Nagad */}
                  <div
                    onClick={() => handleSelectWithdrawMethod('Nagad')}
                    className="p-4 rounded-2xl border border-white/10 bg-[#22222e] hover:border-[#f6921e]/60 hover:bg-[#202032] transition-all cursor-pointer flex items-center justify-between shadow-md group"
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center shadow-md border border-[#f6921e]/50 flex-shrink-0 overflow-hidden p-1">
                        <PayLogo method="nagad" className="w-full h-full object-contain rounded-xl" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-black text-white tracking-wide">Nagad</h4>
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f6921e]/20 text-orange-300 border border-orange-400/30">Mobile Banking</span>
                        </div>
                        <p className="text-[11px] text-gray-400 mt-0.5">Instant transfer to your Nagad number</p>
                      </div>
                    </div>
                    <div className="w-6 h-6 rounded-full border-2 border-gray-600 group-hover:border-orange-400 flex items-center justify-center">
                      <i className="fas fa-chevron-right text-xs text-gray-400 group-hover:text-orange-300"></i>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Selected Method Badge */}
                  <div className="bg-[#21212c] border border-amber-500/30 rounded-2xl p-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow border border-white/20 p-1 flex-shrink-0">
                        <PayLogo method={selectedWithdrawMethod} className="w-full h-full object-contain rounded-lg" />
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Selected Channel</p>
                        <p className="text-sm font-black text-white">{selectedWithdrawMethod} Payout</p>
                      </div>
                    </div>
                    <button
                      onClick={() => setWithdrawStep('method')}
                      className="text-xs font-bold text-amber-400 hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  {/* Method ID / Account Number Input */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 uppercase mb-1.5">
                      {selectedWithdrawMethod} Number
                    </label>
                    <input
                      type="text"
                      value={withdrawAccountId}
                      onChange={(e) => setWithdrawAccountId(e.target.value)}
                      placeholder={`Enter your ${selectedWithdrawMethod} number (e.g. 01XXXXXXXXX)`}
                      className="w-full p-3.5 rounded-xl bg-[#21212c] border border-white/10 text-white font-bold text-sm focus:border-amber-400 outline-none font-mono"
                    />
                  </div>

                  {/* Wager Check */}
                  <div className="bg-[#21212c] border border-white/10 rounded-2xl p-3.5">
                    <div className="flex justify-between text-xs font-black mb-1.5">
                      <span className="text-gray-400 uppercase">Wager Requirement</span>
                      <span className={wagerLeft <= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                        {wagerLeft <= 0 ? 'Completed' : `৳${wagerLeft.toFixed(2)} Pending`}
                      </span>
                    </div>
                    <div className="w-full bg-[#16161c] h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          wagerLeft <= 0
                            ? 'bg-emerald-500'
                            : 'bg-amber-500'
                        }`}
                        style={{ width: wagerLeft <= 0 ? '100%' : '50%' }}
                      ></div>
                    </div>
                  </div>

                  {/* Withdraw Amount Input */}
                  <div>
                    <label className="block text-xs font-bold text-gray-300 uppercase mb-1.5">Withdraw Amount (Min ৳200)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400 font-black text-lg font-mono">
                        ৳
                      </span>
                      <input
                        type="number"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder="200"
                        className="w-full p-3.5 pl-9 rounded-xl bg-[#21212c] border border-white/10 text-white font-black text-base font-mono focus:border-amber-400 outline-none"
                      />
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    disabled={isSubmittingWithdraw}
                    onClick={handleInitiateWithdraw}
                    className="w-full py-4 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-gray-950 font-black text-sm uppercase tracking-wider rounded-xl shadow-lg cursor-pointer transition border border-yellow-300/40 disabled:opacity-50 mt-2"
                  >
                    {isSubmittingWithdraw ? 'Processing...' : `Withdraw via ${selectedWithdrawMethod}`}
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
