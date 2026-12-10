import React, { useState } from 'react';
import { UserData, Bet, Transaction } from '../types';

interface ActivityPageProps {
  user: UserData | null;
}

export const ActivityPage: React.FC<ActivityPageProps> = ({ user }) => {
  const [activeTab, setActiveTab] = useState<'bets' | 'finance'>('bets');
  const [typeFilter, setTypeFilter] = useState('All');

  const betsArr: Bet[] = user?.betHistory
    ? Array.isArray(user.betHistory)
      ? user.betHistory
      : Object.values(user.betHistory)
    : [];

  const txArr: Transaction[] = user?.transactions
    ? Array.isArray(user.transactions)
      ? user.transactions
      : Object.values(user.transactions)
    : [];

  const filteredTx = txArr.filter((t) => {
    if (typeFilter === 'All') return true;
    if (typeFilter === 'Deposit') return t.type === 'Deposit';
    if (typeFilter === 'Withdraw') return t.type === 'Withdraw';
    if (typeFilter === 'Red envelope') return t.type === 'Red envelope' || t.type === 'Gift Code';
    return t.type.toLowerCase().includes(typeFilter.toLowerCase());
  });

  return (
    <div className="pb-24 text-gray-100">
      <div className="bg-[#1f1f26]/95 backdrop-blur-md sticky top-14 z-20 border-b border-white/10 shadow-md">
        <div className="flex text-center text-sm font-black uppercase tracking-wider">
          <div
            onClick={() => setActiveTab('bets')}
            className={`flex-1 py-4 cursor-pointer transition-all border-b-2 ${
              activeTab === 'bets'
                ? 'text-amber-400 border-amber-400'
                : 'text-gray-400 border-transparent hover:text-gray-200'
            }`}
          >
            Bet History
          </div>
          <div
            onClick={() => setActiveTab('finance')}
            className={`flex-1 py-4 cursor-pointer transition-all border-b-2 ${
              activeTab === 'finance'
                ? 'text-amber-400 border-amber-400'
                : 'text-gray-400 border-transparent hover:text-gray-200'
            }`}
          >
            Transaction
          </div>
        </div>
      </div>

      {activeTab === 'bets' ? (
        <div className="p-0 pb-20 mt-2">
          {betsArr.length === 0 ? (
            <div className="text-center text-gray-400 font-bold py-12 text-sm">
              No betting records found.
            </div>
          ) : (
            betsArr.map((b, i) => {
              const st =
                b.status === 'WIN'
                  ? 'text-emerald-400'
                  : b.status === 'LOSS'
                  ? 'text-red-400'
                  : 'text-amber-400';
              return (
                <div
                  key={i}
                  className="bg-[#22222a] border border-white/10 mx-3 my-3 p-4 rounded-2xl flex justify-between text-xs shadow-lg hover:border-amber-500/30 transition"
                >
                  <div>
                    <div className="text-gray-400 font-mono font-bold">{b.period}</div>
                    <div className="font-black text-white mt-1 uppercase text-sm">
                      {b.market === 'aviator' ? `Aviator${b.multiplier ? ' ' + Number(b.multiplier).toFixed(2) + 'x' : ''}` : b.selection} <span className="text-amber-400 font-bold">(৳{b.amount})</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`${st} font-black uppercase tracking-wider text-sm drop-shadow-sm`}>
                      {b.status}
                    </div>
                    <div className="text-gray-400 mt-1 font-bold">
                      {new Date(b.date || b.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="p-0 pb-20 mt-2">
          <div className="flex gap-2 p-3 bg-[#18181c]">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="flex-1 p-3 rounded-xl border border-white/10 text-gray-200 bg-[#22222a] shadow-sm outline-none text-xs font-bold focus:border-amber-400"
            >
              <option value="All">All Transactions</option>
              <option value="Deposit">Deposit</option>
              <option value="Withdraw">Withdraw</option>
              <option value="Red envelope">Red Envelope / Gift</option>
              <option value="Game moved out">Game Moved Out</option>
              <option value="Game moved in">Game Moved In</option>
            </select>
          </div>

          <div className="min-h-[70vh] pb-10">
            {filteredTx.length === 0 ? (
              <div className="text-center text-gray-400 font-bold py-12 text-sm">
                No transaction records found.
              </div>
            ) : (
              filteredTx.map((t, i) => {
                const st = String(t.status).toLowerCase();
                let stColor = ['accepted', 'complete', 'success'].includes(st)
                  ? 'text-emerald-400'
                  : st === 'rejected'
                  ? 'text-red-400'
                  : 'text-amber-400';
                const prefix = ['Withdraw', 'Bet', 'Game moved out'].includes(t.type) ? '-' : '+';
                if (t.type === 'Withdraw') stColor = 'text-red-400';

                return (
                  <div
                    key={i}
                    className="bg-[#22222a] rounded-2xl mx-3 my-4 shadow-xl border border-white/10 overflow-hidden hover:border-amber-500/30 transition"
                  >
                    <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-gray-950 px-4 py-2 font-black text-xs tracking-wider uppercase shadow-sm flex justify-between items-center">
                      <span>{t.type}</span>
                      <span className="text-[10px] opacity-90">{t.status}</span>
                    </div>
                    <div className="p-4 space-y-3 text-xs">
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="text-gray-400">Detail</span>
                        <span className="text-gray-200 font-medium">{t.type}</span>
                      </div>
                      <div className="flex justify-between items-center border-b border-white/5 pb-2">
                        <span className="text-gray-400">Time</span>
                        <span className="text-gray-200 font-medium">
                          {t.date || new Date(t.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-gray-400 font-bold">Amount</span>
                        <span className={`${stColor} font-black text-base drop-shadow-sm`}>
                          {prefix}৳{parseFloat(String(t.amount)).toFixed(2)}
                        </span>
                      </div>
                      {t.note ? (
                        <div className="mt-3 p-3 bg-[#18181c] border border-white/5 rounded-xl text-gray-300 text-[11px] font-medium whitespace-pre-wrap shadow-inner">
                          {t.note}
                        </div>
                      ) : t.trx ? (
                        <div className="mt-3 p-3 bg-[#18181c] border border-white/5 rounded-xl text-gray-300 text-[11px] font-medium shadow-inner">
                          TrxID: {t.trx}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
