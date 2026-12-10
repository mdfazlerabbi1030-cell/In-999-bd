import React, { useEffect, useState } from 'react';
import { PlaneIcon } from './PlaneGraphics';
import { BrandLogo, useBrand } from '../brand';

interface HomePageProps {
  onOpenGame: () => void;
  onOpenAviator: () => void;
  onSwitchTab?: (tab: string) => void;
}

/**
 * Home screen. Everything branded (banners, notice, game list, name, logo)
 * is read from the admin panel via BrandProvider. No demo content is bundled.
 */
export const HomePage: React.FC<HomePageProps> = ({ onOpenGame, onOpenAviator, onSwitchTab }) => {
  const { brand, banners, games } = useBrand();
  const [activeBannerIdx, setActiveBannerIdx] = useState<number>(0);

  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setActiveBannerIdx((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [banners.length]);

  const current = banners.length > 0 ? banners[activeBannerIdx % banners.length] : null;

  return (
    <div className="p-4 pb-24 text-gray-100 max-w-[480px] mx-auto">
      {/* Banner carousel (admin: Brand & Content > Banners) */}
      {current && (
        <div className="w-full h-44 rounded-2xl bg-[#1c1c24] shadow-2xl mb-4 relative overflow-hidden border border-amber-500/30 select-none">
          <img
            src={current.url}
            onClick={() => current.link && window.open(current.link, '_blank')}
            className="w-full h-full object-cover object-center transition-all duration-700"
            alt={brand.name}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121216]/90 via-transparent to-black/20 pointer-events-none"></div>

          {brand.name && (
            <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md border border-amber-400/50 rounded-full px-3 py-1 flex items-center gap-1.5 shadow-md z-10">
              <BrandLogo className="w-4 h-4 object-contain" />
              <span className="text-[10px] font-black text-amber-300 uppercase tracking-widest">{brand.name}</span>
            </div>
          )}

          {banners.length > 1 && (
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10">
              {banners.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveBannerIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeBannerIdx % banners.length
                      ? 'w-4 bg-amber-400 shadow-[0_0_8px_#f59e0b]'
                      : 'w-1.5 bg-white/40 hover:bg-white/70'
                  }`}
                  aria-label={`Go to banner ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Marquee notice (admin: Brand & Content > Notice) */}
      {brand.marquee && brand.marquee.trim() !== '' && (
        <div className="bg-[#1c1c24]/90 backdrop-blur-md border border-amber-500/20 rounded-2xl px-3.5 py-2.5 flex items-center gap-3 mb-5 shadow-lg">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0 border border-amber-400/30">
            <i className="fas fa-bullhorn animate-pulse text-xs"></i>
          </div>
          <marquee className="text-xs text-gray-200 font-bold tracking-wide">{brand.marquee}</marquee>
        </div>
      )}

      {/* Quick Action Navigation Grid */}
      <div className="grid grid-cols-4 gap-2.5 mb-6">
        <button
          onClick={() => onSwitchTab && onSwitchTab('wallet')}
          className="bg-[#1c1c24] hover:bg-[#242430] border border-white/10 hover:border-amber-500/40 p-3 rounded-2xl flex flex-col items-center justify-center transition shadow-md active:scale-95 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 text-white flex items-center justify-center text-lg mb-1.5 shadow-[0_4px_12px_rgba(16,185,129,0.3)] group-hover:scale-110 transition">
            <i className="fas fa-plus"></i>
          </div>
          <span className="text-[10px] font-black text-gray-200 uppercase tracking-wider">Deposit</span>
        </button>

        <button
          onClick={() => onSwitchTab && onSwitchTab('wallet')}
          className="bg-[#1c1c24] hover:bg-[#242430] border border-white/10 hover:border-amber-500/40 p-3 rounded-2xl flex flex-col items-center justify-center transition shadow-md active:scale-95 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 text-gray-950 flex items-center justify-center text-lg mb-1.5 shadow-[0_4px_12px_rgba(245,158,11,0.3)] group-hover:scale-110 transition">
            <i className="fas fa-arrow-up-from-bracket"></i>
          </div>
          <span className="text-[10px] font-black text-gray-200 uppercase tracking-wider">Withdraw</span>
        </button>

        <button
          onClick={() => onSwitchTab && onSwitchTab('promotion')}
          className="bg-[#1c1c24] hover:bg-[#242430] border border-white/10 hover:border-amber-500/40 p-3 rounded-2xl flex flex-col items-center justify-center transition shadow-md active:scale-95 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 text-white flex items-center justify-center text-lg mb-1.5 shadow-[0_4px_12px_rgba(168,85,247,0.3)] group-hover:scale-110 transition">
            <i className="fas fa-users-line"></i>
          </div>
          <span className="text-[10px] font-black text-gray-200 uppercase tracking-wider">Invite</span>
        </button>

        <button
          onClick={() => onSwitchTab && onSwitchTab('activity')}
          className="bg-[#1c1c24] hover:bg-[#242430] border border-white/10 hover:border-amber-500/40 p-3 rounded-2xl flex flex-col items-center justify-center transition shadow-md active:scale-95 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-red-600 text-white flex items-center justify-center text-lg mb-1.5 shadow-[0_4px_12px_rgba(244,63,94,0.3)] group-hover:scale-110 transition">
            <i className="fas fa-gift"></i>
          </div>
          <span className="text-[10px] font-black text-gray-200 uppercase tracking-wider">Activity</span>
        </button>
      </div>

      {/* Aviator (built in) */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-[15px] font-black text-white flex items-center gap-2 tracking-wide drop-shadow-sm">
            <div className="w-1.5 h-4 bg-gradient-to-b from-[#ff2a50] to-[#a30023] rounded-full shadow-sm"></div>{' '}
            Featured Game
          </h3>
          <span className="flex items-center gap-1 text-[10px] font-black text-green-400">
            <i className="fas fa-circle text-[6px] animate-pulse"></i> LIVE
          </span>
        </div>
        <div
          onClick={onOpenAviator}
          className="relative rounded-3xl overflow-hidden cursor-pointer active:scale-[0.99] transition shadow-[0_10px_34px_rgba(229,5,57,0.28)] border border-[#e50539]/30 bg-gradient-to-br from-[#2a0b14] via-[#15101a] to-[#0b0c12] min-h-[132px]"
        >
          <div className="absolute -right-10 -bottom-12 w-56 h-56 rounded-full bg-[#e50539]/25 blur-3xl pointer-events-none"></div>
          <div
            className="absolute -right-24 -bottom-24 w-72 h-72 rays-spin opacity-70 pointer-events-none"
            style={{
              background: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(229,5,57,0.16) 0deg 7deg, transparent 7deg 16deg)',
              WebkitMaskImage: 'radial-gradient(circle at 50% 50%, #000 0%, transparent 68%)',
              maskImage: 'radial-gradient(circle at 50% 50%, #000 0%, transparent 68%)',
            }}
          ></div>
          <PlaneIcon className="absolute right-3 top-3 w-32 plane-float drop-shadow-[0_6px_16px_rgba(229,5,57,0.6)] pointer-events-none" />
          <div className="relative p-4 pr-28 min-h-[132px] flex flex-col justify-center">
            <span className="self-start px-2.5 py-0.5 rounded-full bg-[#e50539]/20 border border-[#ff5c7a]/40 text-[#ff8ba0] text-[10px] font-black uppercase tracking-wider mb-1.5">
              New • up to x1000
            </span>
            <h3 className="font-black italic text-3xl text-white tracking-wide leading-none drop-shadow-[0_2px_12px_rgba(229,5,57,0.6)]">
              AVIATOR
            </h3>
            <p className="text-[11px] text-gray-300 font-semibold mt-1.5">Cash out before the plane flies away!</p>
            <span className="self-start mt-2.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#ff2a50] to-[#c40028] text-white text-[11px] font-black tracking-wider shadow-[0_4px_14px_rgba(229,5,57,0.5)]">
              <i className="fas fa-play text-[9px] mr-1.5"></i>PLAY NOW
            </span>
          </div>
        </div>
      </div>

      {/* Games list (admin: Brand & Content > Games) */}
      {games.length > 0 && (
        <div className="mb-6">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-[15px] font-black text-white flex items-center gap-2 tracking-wide drop-shadow-sm">
              <div className="w-1.5 h-4 bg-gradient-to-b from-amber-400 to-amber-600 rounded-full shadow-sm"></div>{' '}
              Games
            </h3>
          </div>
          <div className="space-y-3">
            {games.map((g) => (
              <div
                key={g.id}
                onClick={/aviator/i.test(`${g.name} ${g.id}`) ? onOpenAviator : onOpenGame}
                className="relative rounded-3xl overflow-hidden cursor-pointer shadow-xl bg-gradient-to-br from-[#282834] via-[#1f1f28] to-[#141418] border border-amber-500/20 min-h-[120px] flex items-stretch"
              >
                {g.image && (
                  <img src={g.image} alt={g.name} className="w-28 object-cover shrink-0" />
                )}
                <div className="p-4 flex-1 min-w-0">
                  {g.tag && (
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider mb-1">
                      {g.tag}
                    </span>
                  )}
                  <h3 className="font-black text-2xl text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 tracking-wide truncate">
                    {g.name}
                  </h3>
                  {g.desc && <p className="text-[11px] text-gray-300 font-semibold mt-1">{g.desc}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
