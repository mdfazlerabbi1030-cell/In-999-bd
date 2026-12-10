import React from 'react';
import { BrandLogo } from '../brand';

interface HeaderProps {
  onOpenGift: () => void;
  onOpenCsChat: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenGift, onOpenCsChat }) => {
  return (
    <header className="bg-[#1f1f26]/95 backdrop-blur-md px-4 py-3 flex justify-between items-center sticky top-0 z-40 border-b border-white/10 shadow-lg">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-[#252532] border border-amber-400/50 shadow-[0_0_12px_rgba(245,158,11,0.4)] p-0.5">
          <BrandLogo className="w-full h-full object-contain" />
        </div>
        <h1 className="text-xl font-black italic tracking-wider text-white">
          <span className="text-amber-400 drop-shadow-[0_0_8px_rgba(245,158,11,0.6)]">In</span>999
        </h1>
      </div>
      <div className="flex items-center gap-4 text-gray-300 text-lg">
        <button
          onClick={onOpenGift}
          className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-amber-500/20 hover:text-amber-400 hover:border-amber-400/40 transition active:scale-95 text-amber-400 shadow-sm cursor-pointer"
          title="Gift Code"
        >
          <i className="fas fa-gift text-base"></i>
        </button>
        <button
          onClick={onOpenCsChat}
          className="w-9 h-9 rounded-full bg-white/5 border border-white/10 flex items-center justify-center hover:bg-amber-500/20 hover:text-amber-400 hover:border-amber-400/40 transition active:scale-95 text-amber-400 shadow-sm cursor-pointer"
          title="Support Chat"
        >
          <i className="fas fa-headset text-base"></i>
        </button>
      </div>
    </header>
  );
};
