import React, { useState, useEffect } from 'react';
import { BrandLogo, PayLogo, useBrand } from '../brand';
import { UserData, Transaction } from '../types';
import { ref, set, onValue, get, push, update, increment, runTransaction, remove } from 'firebase/database';
import { database } from '../firebase';

// 1. SETTINGS MODAL
export const SettingsModal: React.FC<{
  isOpen: boolean;
  user: UserData | null;
  onClose: () => void;
  onSave: (name: string, pass?: string) => void;
}> = ({ isOpen, user, onClose, onSave }) => {
  const [name, setName] = useState(user?.name || '');
  const [pass, setPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  useEffect(() => {
    if (user) setName(user.name || '');
  }, [user]);

  if (!isOpen) return null;

  const handleSave = () => {
    if (pass) {
      if (pass !== confirmPass) {
        alert('Passwords do not match!');
        return;
      }
    }
    onSave(name.trim(), pass || undefined);
  };

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[3000] p-6 backdrop-blur-sm transition-opacity">
      <div className="bg-[#1c1c24] text-white w-full max-w-[400px] p-6 rounded-3xl shadow-2xl border border-white/10">
        <h3 className="text-white font-black text-lg mb-6 text-center uppercase tracking-widest border-b border-white/10 pb-3 flex items-center justify-center gap-2">
          <i className="fas fa-cog text-amber-400"></i> Account Settings
        </h3>

        <label className="text-[10px] text-gray-400 font-black uppercase tracking-wider pl-1">
          Display Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full p-4 mt-1 bg-[#242430] border border-white/10 text-white rounded-xl mb-4 font-bold focus:border-amber-400 outline-none shadow-inner"
        />

        <label className="text-[10px] text-gray-400 font-black uppercase tracking-wider pl-1">
          New Password (Optional)
        </label>
        <input
          type="password"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className="w-full p-4 mt-1 bg-[#242430] border border-white/10 text-white rounded-xl mb-4 font-bold focus:border-amber-400 outline-none shadow-inner placeholder-gray-600"
          placeholder="New Password"
        />

        <label className="text-[10px] text-gray-400 font-black uppercase tracking-wider pl-1">
          Confirm Password
        </label>
        <input
          type="password"
          value={confirmPass}
          onChange={(e) => setConfirmPass(e.target.value)}
          className="w-full p-4 mt-1 bg-[#242430] border border-white/10 text-white rounded-xl mb-6 font-bold focus:border-amber-400 outline-none shadow-inner placeholder-gray-600"
          placeholder="Confirm Password"
        />

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-4 bg-[#242430] text-gray-300 rounded-xl font-black uppercase tracking-wider hover:bg-[#2e2e3e] transition border border-white/10"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-950 rounded-xl font-black uppercase tracking-wider shadow-lg hover:scale-105 transition transform cursor-pointer"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
};

// 2. AVATAR MODAL
export const AvatarModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSelectAvatar: (url: string) => void;
}> = ({ isOpen, onClose, onSelectAvatar }) => {
  if (!isOpen) return null;

  const seeds = ['Felix', 'Aneka', 'Jocelyn', 'Robert', 'Luna', 'Midnight', 'Bandit', 'Oscar', 'Milo'];

  return (
    <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-[3000] p-6 backdrop-blur-sm">
      <div className="bg-[#1c1c24] text-white w-full max-w-[400px] p-6 rounded-3xl shadow-2xl border border-white/10">
        <h3 className="text-white font-black text-lg mb-6 text-center uppercase tracking-widest border-b border-white/10 pb-3 flex items-center justify-center gap-2">
          <i className="fas fa-user-circle text-amber-400"></i> Select Avatar
        </h3>
        <div className="grid grid-cols-3 gap-4 mb-6">
          {seeds.map((s) => {
            const url = `https://api.dicebear.com/7.x/avataaars/svg?seed=${s}`;
            return (
              <img
                key={s}
                src={url}
                onClick={() => onSelectAvatar(url)}
                className="w-20 h-20 rounded-full border-2 border-white/10 hover:border-amber-400 cursor-pointer transition-all hover:scale-110 mx-auto bg-[#242430] shadow-md"
                alt="Avatar option"
              />
            );
          })}
        </div>
        <button
          onClick={onClose}
          className="w-full py-4 bg-[#242430] text-gray-300 rounded-xl font-black uppercase tracking-wider hover:bg-[#2e2e3e] transition border border-white/10 cursor-pointer"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

// 3. PLATFORM NOTIF MODAL
export const PlatformNotifModal: React.FC<{
  isOpen: boolean;
  message: string;
  onClose: () => void;
}> = ({ isOpen, message, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-6 backdrop-blur-sm">
      <div className="bg-[#1c1c24] text-white w-full max-w-[350px] rounded-3xl shadow-2xl overflow-hidden transform transition-transform duration-300 border border-amber-500/30">
        <div className="bg-gradient-to-r from-amber-500 to-yellow-500 p-5 text-center relative shadow-sm">
          <i className="fas fa-bell text-4xl text-gray-950 animate-bounce mb-2 drop-shadow-md"></i>
          <h3 className="text-gray-950 font-black text-xl uppercase tracking-widest drop-shadow-sm">
            Welcome
          </h3>
        </div>
        <div className="p-6 text-center bg-[#1c1c24]">
          <p className="text-gray-300 text-sm font-medium leading-relaxed mb-6 whitespace-pre-wrap">
            {message}
          </p>
          <button
            onClick={onClose}
            className="w-full bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-gray-950 py-4 rounded-xl font-black uppercase tracking-wider shadow-[0_6px_20px_rgba(245,158,11,0.4)] hover:scale-105 transition transform active:scale-95 cursor-pointer"
          >
            CONFIRM
          </button>
        </div>
      </div>
    </div>
  );
};

// 4. BIND WALLET MODAL
export const BindWalletModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onSaveWallet: (type: string, num: string) => void;
}> = ({ isOpen, onClose, onSaveWallet }) => {
  const [bindType, setBindType] = useState('bKash');
  const [num, setNum] = useState('');

  if (!isOpen) return null;

  const handleSave = () => {
    if (!bindType || !num) {
      alert('Select Wallet Type & Enter Details');
      return;
    }
    onSaveWallet(bindType, num);
    setNum('');
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[2000] p-6 backdrop-blur-sm">
      <div className="bg-[#1c1c24] text-white w-full max-w-[420px] p-6 rounded-3xl shadow-2xl border border-white/10">
        <h3 className="text-white font-black text-lg mb-6 text-center uppercase tracking-widest border-b border-white/10 pb-3 flex items-center justify-center gap-2">
          <i className="fas fa-link text-amber-400"></i> Bind Wallet
        </h3>
        
        {/* Option Grid */}
        <div className="grid grid-cols-2 gap-2.5 mb-6">
          {/* bKash */}
          <div
            onClick={() => setBindType('bKash')}
            className={`p-3.5 rounded-2xl flex flex-col items-center cursor-pointer transition border shadow-sm ${
              bindType === 'bKash' ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 bg-[#242430]'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-[#e2136e] flex items-center justify-center text-white text-sm font-black mb-1.5 shadow-sm">
              bK
            </div>
            <span className="text-[11px] font-black text-gray-200 uppercase tracking-wider">bKash</span>
          </div>

          {/* Nagad */}
          <div
            onClick={() => setBindType('Nagad')}
            className={`p-3.5 rounded-2xl flex flex-col items-center cursor-pointer transition border shadow-sm ${
              bindType === 'Nagad' ? 'border-amber-400 bg-amber-500/15' : 'border-white/10 bg-[#242430]'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-[#f6921e] flex items-center justify-center text-white text-sm font-black mb-1.5 shadow-sm">
              Ng
            </div>
            <span className="text-[11px] font-black text-gray-200 uppercase tracking-wider">Nagad</span>
          </div>
        </div>

        <label className="text-[10px] text-gray-400 font-black uppercase tracking-wider pl-1">
          {bindType} Number (11 Digits)
        </label>
        <input
          type="text"
          value={num}
          onChange={(e) => setNum(e.target.value)}
          className="w-full p-4 mt-1 bg-[#242430] border border-white/10 text-white rounded-xl mb-6 font-bold focus:border-amber-400 outline-none shadow-inner placeholder-gray-600 text-sm font-mono"
          placeholder="01XXXXXXXXX"
        />

        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-4 bg-[#242430] text-gray-300 rounded-xl font-black uppercase tracking-wider hover:bg-[#2e2e3e] transition border border-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex-1 py-4 bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-950 rounded-xl font-black uppercase tracking-wider shadow-[0_6px_20px_rgba(245,158,11,0.4)] hover:scale-105 transition transform cursor-pointer"
          >
            Save Wallet
          </button>
        </div>
      </div>
    </div>
  );
};

// 5. GATEWAY MODAL
export const GatewayModal: React.FC<{
  isOpen: boolean;
  amount: number;
  method: 'bKash' | 'Nagad' | string;
  depositNumbers: Record<string, string> | null;
  depositLogos?: Record<string, string> | null;
  onClose: () => void;
  onBack?: () => void;
  onSubmitTrx: (trx: string) => void;
}> = ({ isOpen, amount, method, depositNumbers, depositLogos, onClose, onBack, onSubmitTrx }) => {
  const [trx, setTrx] = useState('');
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  if (!isOpen) return null;

  const isBkash = String(method).toLowerCase().includes('bkash');
  const isNagad = String(method).toLowerCase().includes('nagad');

  const getLiveNumber = () => {
    if (!depositNumbers) return '';
    const m = String(method).toLowerCase();
    if (m.includes('bkash')) {
      return depositNumbers.bKash || depositNumbers.bkash || depositNumbers.Bkash || depositNumbers.BKASH || '';
    } else if (m.includes('nagad')) {
      return depositNumbers.Nagad || depositNumbers.nagad || depositNumbers.NAGAD || '';
    }
    return '';
  };

  const adminUPI = getLiveNumber();

  const handleCopyUpi = () => {
    navigator.clipboard.writeText(adminUPI);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleCopyAmount = () => {
    navigator.clipboard.writeText(String(amount));
    setCopiedAmount(true);
    setTimeout(() => setCopiedAmount(false), 2000);
  };

  const handleSubmit = () => {
    const clean = trx.trim();
    if (!clean || clean.length < 6) {
      alert('Please enter a valid Transaction ID (TrxID)');
      return;
    }
    onSubmitTrx(clean);
    setTrx('');
  };


  return (
    <div className="fixed inset-0 z-[5000] bg-[#101017] text-white overflow-y-auto w-full max-w-[480px] mx-auto flex flex-col h-[100dvh] shadow-2xl">
      {/* Clean Header */}
      <div className="px-5 py-4 flex items-center justify-between bg-[#161622] border-b border-white/10 sticky top-0 z-20">
        <button
          onClick={onBack || onClose}
          className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-gray-300 hover:text-white transition cursor-pointer"
          title="Back to Deposit"
        >
          <i className="fas fa-arrow-left text-sm"></i>
        </button>

        <div className="flex items-center gap-2.5">
          {isBkash ? (
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md border border-[#e2136e]/50 flex-shrink-0 overflow-hidden p-0.5">
              <PayLogo method="bkash" className="w-full h-full object-contain rounded-lg" />
            </div>
          ) : isNagad ? (
            <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center shadow-md border border-[#f6921e]/50 flex-shrink-0 overflow-hidden p-0.5">
              <PayLogo method="nagad" className="w-full h-full object-contain rounded-lg" />
            </div>
          ) : (
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-sm font-bold border border-emerald-500/30">
              ৳
            </div>
          )}
          <span className="font-black text-base tracking-wide text-white">
            {method} Pay
          </span>
        </div>

        <button
          onClick={onClose}
          className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-gray-400 hover:text-white transition cursor-pointer"
        >
          <i className="fas fa-times text-sm"></i>
        </button>
      </div>

      {/* Main Body */}
      <div className="px-5 py-6 flex-1 overflow-y-auto">
        {/* Ultra-Clean Payment Card (Selected Element) */}
        <div className="bg-[#181824] border border-white/10 rounded-3xl p-5 shadow-xl relative overflow-hidden">
          {/* Amount Badge */}
          <div className="bg-[#12121a] border border-white/5 rounded-2xl p-4 mb-4 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block mb-0.5">
                Pay Amount
              </span>
              <span className="text-2xl font-black font-mono text-amber-400 tracking-tight">
                ৳{amount.toLocaleString('en-BD')}
              </span>
            </div>
            <button
              onClick={handleCopyAmount}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition flex items-center gap-1.5 cursor-pointer border ${
                copiedAmount
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-300'
              }`}
            >
              <i className={`fas ${copiedAmount ? 'fa-check' : 'fa-copy'}`}></i>
              <span>{copiedAmount ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          {/* UPI ID Box */}
          <div className="bg-[#12121a] border border-white/5 rounded-2xl p-4 mb-4">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              {method} Number
            </span>
            <div className="flex items-center justify-between gap-2 mt-1">
              <span className="font-mono font-bold text-[15px] text-gray-100 break-all select-all">
                {adminUPI}
              </span>
              <button
                onClick={handleCopyUpi}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5 flex-shrink-0 cursor-pointer shadow-sm ${
                  copiedUpi
                    ? 'bg-emerald-500 text-gray-950 font-black'
                    : 'bg-gradient-to-r from-amber-500 to-yellow-500 text-gray-950 font-black hover:opacity-90 active:scale-95'
                }`}
              >
                <i className={`fas ${copiedUpi ? 'fa-check' : 'fa-copy'}`}></i>
                <span>{copiedUpi ? 'Copied' : 'Copy Number'}</span>
              </button>
            </div>
          </div>

          {/* QR Code from Firebase */}
          <div className="bg-[#12121a] border border-white/5 rounded-2xl p-4 mb-4 flex flex-col items-center justify-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-3">
              Scan QR to Pay
            </span>
            <div className="w-48 h-48 bg-white p-2 rounded-2xl shadow-md border border-white/10 flex items-center justify-center overflow-hidden">
              <img
                src={
                  (depositLogos && (
                    depositLogos[method] ||
                    depositLogos[method.toLowerCase()] ||
                    depositLogos[`${method.toLowerCase()}_qr`] ||
                    depositLogos[`${method.toLowerCase()}Qr`] ||
                    depositLogos[`qr_${method.toLowerCase()}`] ||
                    depositLogos.qrCode ||
                    depositLogos.qr_code
                  )) ||
                  'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(adminUPI)
                }
                alt="Payment QR Code"
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
          </div>

          {/* UTR Input */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-1.5 px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                Transaction ID (TrxID)
              </span>
              <span className="text-[10px] font-mono text-gray-500">
                {trx.trim().length}
              </span>
            </div>
            <input
              type="text"
              inputMode="text"
              maxLength={20}
              value={trx}
              onChange={(e) => setTrx(e.target.value)}
              placeholder="Paste your TrxID here"
              className="w-full py-3.5 px-4 rounded-2xl bg-[#12121a] border border-white/10 text-white font-mono font-bold text-base focus:border-amber-400 outline-none placeholder-gray-500 shadow-inner"
            />
          </div>

          {/* Submit Action Button */}
          <button
            onClick={handleSubmit}
            className="w-full py-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-gray-950 font-black text-sm uppercase tracking-wider rounded-2xl transition shadow-[0_6px_20px_rgba(16,185,129,0.35)] active:scale-95 cursor-pointer flex items-center justify-center gap-2 border border-emerald-300"
          >
            <span>Submit TrxID</span>
            <i className="fas fa-check text-xs font-black"></i>
          </button>
        </div>
      </div>
    </div>
  );
};

// 6. SUBORDINATE DATA MODAL / PAGE
export const SubordinateModal: React.FC<{
  isOpen: boolean;
  user: UserData | null;
  onClose: () => void;
}> = ({ isOpen, user, onClose }) => {
  const [allUsers, setAllUsers] = useState<Record<string, UserData>>({});
  const [searchInput, setSearchInput] = useState('');
  const [levelFilter, setLevelFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const usersRef = ref(database, 'users');
    const unsubscribe = onValue(usersRef, (snap) => {
      if (snap.exists()) setAllUsers(snap.val());
    });
    return () => unsubscribe();
  }, [isOpen]);

  if (!isOpen) return null;

  const userList = Object.values(allUsers) as UserData[];
  const myUidStr = user ? String(user.uid) : '';
  const lv1: (UserData & { level: number })[] = [];
  const lv2: (UserData & { level: number })[] = [];
  const lv3: (UserData & { level: number })[] = [];

  userList.forEach((u) => {
    if (String(u.referrer) === myUidStr) lv1.push({ ...u, level: 1 });
  });
  const lv1Uids = lv1.map((u) => String(u.uid));

  userList.forEach((u) => {
    if (lv1Uids.includes(String(u.referrer))) lv2.push({ ...u, level: 2 });
  });
  const lv2Uids = lv2.map((u) => String(u.uid));

  userList.forEach((u) => {
    if (lv2Uids.includes(String(u.referrer))) lv3.push({ ...u, level: 3 });
  });

  let allDownlines = [...lv1, ...lv2, ...lv3];

  if (levelFilter !== 'All') {
    allDownlines = allDownlines.filter((u) => u.level === parseInt(levelFilter));
  }
  if (searchInput.trim()) {
    allDownlines = allDownlines.filter((u) => String(u.uid).includes(searchInput.trim()));
  }

  return (
    <div className="fixed inset-0 z-[100] bg-[#f0f2f5] overflow-y-auto max-w-[480px] mx-auto pb-10">
      <div className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20 border-b border-gray-200">
        <i
          onClick={onClose}
          className="fas fa-angle-left text-gray-800 text-2xl px-2 cursor-pointer active:scale-90 transition"
        ></i>
        <h2 className="font-black uppercase tracking-wider text-gray-800 text-lg flex-1 text-center pr-6">
          Subordinate Data
        </h2>
      </div>

      <div className="p-4">
        <div className="flex gap-2 mb-3">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by UID"
              className="w-full bg-white border border-gray-200 text-gray-700 text-sm p-3.5 rounded-xl shadow-sm outline-none focus:border-[#D4AF37] font-bold"
            />
          </div>
        </div>

        <div className="flex gap-2 mb-5">
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="w-1/3 bg-white border border-gray-200 text-gray-700 text-sm p-3.5 rounded-xl shadow-sm font-bold outline-none"
          >
            <option value="All">All Level</option>
            <option value="1">Level 1</option>
            <option value="2">Level 2</option>
            <option value="3">Level 3</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="w-2/3 bg-white border border-gray-200 text-gray-700 text-sm p-3.5 rounded-xl shadow-sm font-bold outline-none"
          />
        </div>

        <h3 className="text-xs font-black uppercase tracking-wider text-gray-500 mb-3 pl-1">
          Member List
        </h3>

        <div className="space-y-3">
          {allDownlines.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl text-center text-gray-400 border border-gray-100 shadow-sm">
              <i className="fas fa-box-open text-4xl mb-3 text-gray-200"></i>
              <p className="font-bold text-sm uppercase tracking-wider">
                {dateFilter ? `No data found for ${dateFilter}` : 'No Subordinates Found'}
              </p>
            </div>
          ) : (
            allDownlines.map((d, i) => {
              let uDepAmt = 0;
              let uBetAmt = 0;
              const uJoinedTime = d.joinDate || 'N/A';

              if (d.transactions) {
                const txs: Transaction[] = Array.isArray(d.transactions)
                  ? d.transactions
                  : (Object.values(d.transactions) as Transaction[]);
                txs.forEach((t) => {
                  if (
                    t.type === 'Deposit' &&
                    ['accepted', 'complete', 'success'].includes(String(t.status).toLowerCase())
                  ) {
                    uDepAmt += parseFloat(String(t.amount));
                  }
                });
              }

              if (d.betHistory) {
                const bets: any[] = Array.isArray(d.betHistory)
                  ? d.betHistory
                  : Object.values(d.betHistory);
                bets.forEach((b) => {
                  uBetAmt += parseFloat(String(b.amount));
                });
              }

              return (
                <div
                  key={i}
                  className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-3"
                >
                  <div className="flex items-center justify-between border-b border-gray-50 pb-3 mb-3">
                    <div className="flex items-center gap-3">
                      <span className="bg-gray-100 text-gray-800 font-black px-2 py-1 rounded text-xs uppercase shadow-sm">
                        LV{d.level}
                      </span>
                      <span className="text-[#D4AF37] font-mono text-[15px] font-black drop-shadow-sm">
                        {d.uid}
                      </span>
                    </div>
                    <span className="text-[11px] text-gray-400 font-bold">
                      <i className="far fa-calendar mr-1"></i>
                      {uJoinedTime}
                    </span>
                  </div>

                  <div className="flex justify-between text-center">
                    <div className="flex-1 border-r border-gray-100">
                      <div className="text-[10px] text-gray-500 mb-1 font-black uppercase tracking-wider">
                        Deposit
                      </div>
                      <div className="text-green-600 font-black text-sm">৳{uDepAmt.toFixed(2)}</div>
                    </div>
                    <div className="flex-1">
                      <div className="text-[10px] text-gray-500 mb-1 font-black uppercase tracking-wider">
                        Bet
                      </div>
                      <div className="text-blue-500 font-black text-sm">৳{uBetAmt.toFixed(2)}</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

// 7. COMMISSION MODAL
export const CommissionModal: React.FC<{
  isOpen: boolean;
  user: UserData | null;
  onClose: () => void;
}> = ({ isOpen, user, onClose }) => {
  if (!isOpen) return null;

  let totalComm = 0;
  const commHistory: Transaction[] = [];

  if (user?.transactions) {
    const txArr: Transaction[] = Array.isArray(user.transactions)
      ? user.transactions
      : Object.values(user.transactions);

    txArr.forEach((t) => {
      if (t.type === 'Commission Claim' || t.type === 'Commission Bonus') {
        commHistory.push(t);
        totalComm += parseFloat(String(t.amount));
      }
    });
  }

  return (
    <div className="fixed inset-0 z-[100] bg-[#f0f2f5] overflow-y-auto max-w-[480px] mx-auto pb-10">
      <div className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20 border-b border-gray-200">
        <i
          onClick={onClose}
          className="fas fa-angle-left text-gray-800 text-2xl px-2 cursor-pointer active:scale-90 transition"
        ></i>
        <h2 className="font-black uppercase tracking-wider text-gray-800 text-lg flex-1 text-center pr-6">
          Commission History
        </h2>
      </div>

      <div className="p-4">
        <div className="premium-card bg-gray-900 rounded-2xl border-0 shadow-[0_10px_30px_rgba(0,0,0,0.15)] p-6 text-center mb-5 relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-20"></div>
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2 relative z-10">
            Total Commission Earned
          </p>
          <h3 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-[#FFDF00] to-[#D4AF37] relative z-10 drop-shadow-md">
            ৳{totalComm.toFixed(2)}
          </h3>
        </div>

        <div className="space-y-3">
          {commHistory.length === 0 ? (
            <div className="bg-white p-6 rounded-2xl text-center text-gray-400 border border-gray-100 shadow-sm mt-5">
              <i className="fas fa-history text-4xl mb-3 text-gray-200"></i>
              <p className="font-bold text-sm uppercase tracking-wider">No commission history.</p>
            </div>
          ) : (
            commHistory.map((t, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-3 hover:shadow-md transition"
              >
                <div className="flex justify-between items-center border-b border-gray-50 pb-3 mb-3">
                  <span className="bg-green-50 text-green-600 text-[10px] px-2 py-1 rounded font-black uppercase tracking-widest shadow-sm">
                    <i className="fas fa-gift mr-1"></i> Reward
                  </span>
                  <span className="text-green-500 text-[16px] font-black">
                    +৳{parseFloat(String(t.amount)).toFixed(2)}
                  </span>
                </div>
                <div className="text-[11px] text-gray-500 flex justify-between font-bold">
                  <span>Date & Time</span>
                  <span className="font-mono text-gray-600">{t.date}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

// 8. HISTORY MODAL (Deposit/Withdraw history viewer)
export const HistoryModal: React.FC<{
  isOpen: boolean;
  type: 'Deposit' | 'Withdraw';
  user: UserData | null;
  onClose: () => void;
}> = ({ isOpen, type, user, onClose }) => {
  if (!isOpen) return null;

  const txArr: Transaction[] = user?.transactions
    ? Array.isArray(user.transactions)
      ? user.transactions
      : Object.values(user.transactions)
    : [];

  const filtered = txArr.filter((t) => t.type === type);

  return (
    <div className="fixed inset-0 bg-[#f0f2f5] z-[2000] overflow-y-auto max-w-[480px] mx-auto">
      <div className="bg-white p-4 sticky top-0 z-10 shadow-sm flex items-center justify-between">
        <i
          onClick={onClose}
          className="fas fa-angle-left text-gray-800 text-2xl cursor-pointer hover:scale-110 transition"
        ></i>
        <h2 className="text-lg font-black uppercase tracking-wider text-gray-800 absolute left-1/2 -translate-x-1/2 drop-shadow-sm">
          {type} History
        </h2>
        <div className="w-6"></div>
      </div>

      <div className="p-4">
        {filtered.length === 0 ? (
          <div className="text-center text-gray-400 mt-10 font-bold uppercase tracking-wider text-xs">
            No Data Found.
          </div>
        ) : (
          filtered.map((t, i) => {
            const st = String(t.status).toLowerCase();
            let statusText = 'Pending';
            let statusColor = 'text-blue-500';

            if (['accepted', 'complete', 'success'].includes(st)) {
              statusText = 'Complete';
              statusColor = 'text-green-500';
            } else if (st === 'rejected' || st === 'failed') {
              statusText = 'Failed';
              statusColor = 'text-red-500';
            }

            const orderNum = t.orderNum || 'TRX' + Math.floor(Math.random() * 1000000);
            const channelType = t.channel || t.method || 'System';

            return (
              <div
                key={i}
                className="bg-white border border-gray-100 rounded-xl mb-3 shadow-[0_4px_15px_rgba(0,0,0,0.03)] hover:shadow-[0_6px_20px_rgba(0,0,0,0.06)] transition"
              >
                <div className="flex justify-between items-center p-4 border-b border-gray-50">
                  <span className="bg-gray-100 text-gray-800 text-[10px] px-3 py-1.5 rounded shadow-sm font-black uppercase tracking-widest">
                    {t.type}
                  </span>
                  <span
                    className={`${statusColor} text-[11px] font-black uppercase tracking-widest drop-shadow-sm`}
                  >
                    {statusText}
                  </span>
                </div>
                <div className="p-4 text-[12px] text-gray-500 space-y-3 font-bold">
                  <div className="flex justify-between">
                    <span>Amount</span>
                    <span className="text-[#D4AF37] font-black text-sm drop-shadow-sm">
                      ৳{parseFloat(String(t.amount)).toFixed(2)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Type</span>
                    <span className="text-gray-700">{channelType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Time</span>
                    <span className="text-gray-700">{t.date}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Order Num</span>
                    <div className="flex items-center gap-2 text-gray-500">
                      <span className="font-mono text-[11px]">{orderNum}</span>
                      <i
                        className="far fa-copy text-lg cursor-pointer active:scale-90 transition hover:text-[#D4AF37]"
                        onClick={() => {
                          navigator.clipboard.writeText(orderNum);
                          alert('Order Num Copied');
                        }}
                      ></i>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// 9. GIFT CODE PAGE / VIEW
export const GiftCodePage: React.FC<{
  user: UserData | null;
  onBack: () => void;
  onRefreshUser: () => void;
}> = ({ user, onBack, onRefreshUser }) => {
  const { brand } = useBrand();
  const [giftInput, setGiftInput] = useState('');

  const handleRedeem = async () => {
    if (!user || !giftInput.trim()) return;
    const code = giftInput.trim().toUpperCase(); // admin saves codes in UPPERCASE

    try {
      const snap = await new Promise<any>((resolve) => {
        onValue(ref(database, 'gift_codes/' + code), (s) => resolve(s), { onlyOnce: true });
      });

      if (snap.exists() && (snap.val().active || snap.val().status === 'active')) {
        const data = snap.val();
        const maxLimit = data.maxLimit || 1;
        const claimedUsers = data.claimedUsers || {};
        const claimedCount = Object.keys(claimedUsers).length;

        if (claimedUsers[user.phone]) {
          alert('You have already claimed this gift code!');
          return;
        }

        if (claimedCount >= maxLimit) {
          alert('Gift code limit reached! Better luck next time.');
          return;
        }

        const amt = parseFloat(data.amount);
        const noteText = data.note || 'Red envelope bonus';
        if (isNaN(amt) || amt <= 0) {
          alert('Invalid gift code amount');
          return;
        }

        // Atomic claim: this user can claim this code only once, even with double taps
        const claim = await runTransaction(
          ref(database, `gift_codes/${code}/claimedUsers/${user.phone}`),
          (cur: any) => (cur ? undefined : true)
        );
        if (!claim.committed) {
          alert('You have already claimed this gift code!');
          return;
        }
        const afterSnap = await get(ref(database, `gift_codes/${code}/claimedUsers`));
        const nowCount = Object.keys(afterSnap.val() || {}).length;
        if (nowCount > maxLimit) {
          await remove(ref(database, `gift_codes/${code}/claimedUsers/${user.phone}`));
          alert('Gift code limit reached! Better luck next time.');
          return;
        }
        if (nowCount >= maxLimit) {
          await update(ref(database, 'gift_codes/' + code), { active: false, status: 'used' });
        }

        const nowTs = Date.now();
        const gKey = push(ref(database, `users/${user.phone}/giftHistory`)).key;
        const tKey = push(ref(database, `users/${user.phone}/transactions`)).key;
        await update(ref(database), {
          [`users/${user.phone}/balance`]: increment(amt),
          [`users/${user.phone}/wager_left`]: increment(amt * 2),
          [`users/${user.phone}/giftHistory/${gKey}`]: {
            code,
            amount: amt,
            date: new Date().toLocaleString(),
            timestamp: nowTs,
            note: noteText,
          },
          [`users/${user.phone}/transactions/${tKey}`]: {
            type: 'Red envelope',
            amount: amt,
            method: 'Gift Code',
            status: 'Complete',
            date: new Date().toLocaleString(),
            timestamp: nowTs,
            orderNum: 'GIFT' + nowTs,
            note: noteText,
          },
        });

        alert(`Claimed ৳${amt} BDT successfully!`);
        setGiftInput('');
        onRefreshUser();
      } else {
        alert('Invalid or Used Gift Code');
      }
    } catch (err) {
      console.error(err);
      alert('Error redeeming gift code');
    }
  };

  const giftHistory = user?.giftHistory
    ? Array.isArray(user.giftHistory)
      ? user.giftHistory
      : Object.values(user.giftHistory)
    : [];

  return (
    <div className="pb-24">
      <div className="bg-white p-4 flex items-center shadow-sm sticky top-0 z-20 border-b border-gray-200 mb-4">
        <i
          onClick={onBack}
          className="fas fa-angle-left text-gray-800 text-2xl px-2 cursor-pointer active:scale-90 transition"
        ></i>
        <h2 className="font-black uppercase tracking-wider text-gray-800 text-lg flex-1 text-center pr-6 drop-shadow-sm">
          Gift Code
        </h2>
      </div>

      <div className="px-4">
        <div className="w-full h-44 premium-card border border-amber-500/30 casino-dark-gradient rounded-2xl mb-5 relative overflow-hidden flex items-center justify-center shadow-[0_10px_25px_rgba(0,0,0,0.4)]">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-black/40 to-yellow-600/10 pointer-events-none"></div>
          <div className="relative z-10 text-center flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-[#1c1c26] border border-amber-400/40 p-2.5 flex items-center justify-center shadow-lg mb-2 group">
              <BrandLogo className="w-full h-full object-contain drop-shadow-[0_0_12px_rgba(245,158,11,0.6)]" />
            </div>
            <h3 className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 font-black tracking-widest uppercase mt-1 drop-shadow-sm text-lg">
              Redeem Reward
            </h3>
            <span className="text-[10px] text-gray-400 font-mono tracking-widest uppercase">{brand.name} Bonus</span>
          </div>
        </div>

        <div className="premium-card p-6 mb-6 text-center">
          <p className="text-gray-500 font-bold text-sm mb-6">
            Enter your exclusive gift code below to claim bonus!
          </p>
          <input
            type="text"
            value={giftInput}
            onChange={(e) => setGiftInput(e.target.value)}
            className="w-full p-4 rounded-xl bg-gray-50 border border-gray-200 text-center font-bold text-lg mb-5 outline-none placeholder-gray-400 focus:border-[#D4AF37] shadow-inner"
            placeholder="Enter Code Here"
          />
          <button
            onClick={handleRedeem}
            className="w-full casino-gradient text-gray-900 py-4 rounded-xl font-black text-lg shadow-[0_6px_20px_rgba(212,175,55,0.4)] active:scale-95 transition-transform uppercase tracking-wider hover:shadow-[0_8px_25px_rgba(212,175,55,0.5)]"
          >
            Claim Reward
          </button>
        </div>

        <div className="premium-card p-5">
          <h3 className="text-xs font-black text-gray-500 mb-4 flex items-center gap-2 uppercase tracking-wider">
            <i className="fas fa-history text-[#D4AF37]"></i> History
          </h3>
          <div className="space-y-3 pb-5">
            {giftHistory.length === 0 ? (
              <div className="text-center text-gray-400 text-xs mt-6 font-bold uppercase tracking-wider">
                No gifts claimed.
              </div>
            ) : (
              giftHistory.map((g, i) => (
                <div
                  key={i}
                  className="bg-gray-50 border border-gray-100 p-4 rounded-xl mb-3 flex justify-between items-center shadow-sm hover:shadow-md transition"
                >
                  <div>
                    <div className="text-xs font-black text-gray-800 mb-1 uppercase tracking-wider">
                      Reward Claimed
                    </div>
                    <div className="text-[10px] font-bold text-gray-400">{g.date}</div>
                  </div>
                  <div className="text-right flex items-center justify-end">
                    <div className="text-[#D4AF37] font-black text-sm bg-yellow-50 px-3 py-1.5 rounded shadow-sm border border-yellow-100">
                      <i className="fas fa-wallet mr-2"></i> {g.amount}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
