import React from 'react';
import { motion } from 'motion/react';

interface NavbarProps {
  currentTab: string;
  onSwitchTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentTab, onSwitchTab }) => {
  const navItems = [
    { id: 'home', label: 'Home', icon: 'fas fa-house' },
    { id: 'activity', label: 'Activity', icon: 'fas fa-[#fa0] fa-[#000] fa-chart-line' },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-[#16161c]/95 backdrop-blur-xl border-t border-amber-500/20 h-18 flex justify-around items-center z-50 shadow-[0_-12px_35px_rgba(0,0,0,0.8)] px-2">
      {/* Top Subtle Amber Ambient Line */}
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-amber-400/50 to-transparent"></div>

      {/* Home Button */}
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={() => onSwitchTab('home')}
        className="relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all cursor-pointer z-10 min-w-[62px]"
      >
        {currentTab === 'home' && (
          <motion.div
            layoutId="activeTabGlow"
            className="absolute inset-0 bg-gradient-to-b from-amber-500/20 to-amber-500/5 border border-amber-400/30 rounded-2xl -z-10 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
        <motion.i
          animate={currentTab === 'home' ? { y: -2, scale: 1.15 } : { y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className={`fas fa-house text-lg mb-1 ${
            currentTab === 'home'
              ? 'text-amber-400 drop-shadow-[0_2px_8px_rgba(245,158,11,0.8)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        ></motion.i>
        <span
          className={`text-[10px] font-black uppercase tracking-wider ${
            currentTab === 'home' ? 'text-amber-300' : 'text-gray-400'
          }`}
        >
          Home
        </span>
      </motion.button>

      {/* Activity Button */}
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={() => onSwitchTab('activity')}
        className="relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all cursor-pointer z-10 min-w-[62px]"
      >
        {currentTab === 'activity' && (
          <motion.div
            layoutId="activeTabGlow"
            className="absolute inset-0 bg-gradient-to-b from-amber-500/20 to-amber-500/5 border border-amber-400/30 rounded-2xl -z-10 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
        <motion.i
          animate={currentTab === 'activity' ? { y: -2, scale: 1.15 } : { y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className={`fas fa-chart-pie text-lg mb-1 ${
            currentTab === 'activity'
              ? 'text-amber-400 drop-shadow-[0_2px_8px_rgba(245,158,11,0.8)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        ></motion.i>
        <span
          className={`text-[10px] font-black uppercase tracking-wider ${
            currentTab === 'activity' ? 'text-amber-300' : 'text-gray-400'
          }`}
        >
          Activity
        </span>
      </motion.button>

      {/* Prominent Center Action Button with Motion Effects */}
      <motion.button
        whileHover={{ scale: 1.08, y: -2 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => onSwitchTab('promotion')}
        className="relative -top-6 group cursor-pointer z-20 flex flex-col items-center"
      >
        {/* Pulsing Backlight Ring */}
        <div className="absolute inset-0 rounded-full bg-amber-400/30 blur-md animate-pulse"></div>

        {/* Outer Hexagon / Circle Container */}
        <div className="relative w-15 h-15 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-300 flex items-center justify-center border-[4px] border-[#16161c] text-gray-950 shadow-[0_8px_25px_rgba(245,158,11,0.6)]">
          <motion.i
            animate={{ rotate: [0, 10, -10, 0] }}
            transition={{ repeat: Infinity, duration: 4, ease: 'easeInOut' }}
            className="fas fa-gem text-2xl drop-shadow-md text-gray-950"
          ></motion.i>
        </div>
        
        <span className="mt-1 text-[9px] font-black text-amber-400 uppercase tracking-widest drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)] bg-[#16161c]/90 px-2 py-0.5 rounded-full border border-amber-500/30">
          PROMO
        </span>
      </motion.button>

      {/* Wallet Button */}
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={() => onSwitchTab('wallet')}
        className="relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all cursor-pointer z-10 min-w-[62px]"
      >
        {currentTab === 'wallet' && (
          <motion.div
            layoutId="activeTabGlow"
            className="absolute inset-0 bg-gradient-to-b from-amber-500/20 to-amber-500/5 border border-amber-400/30 rounded-2xl -z-10 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
        <motion.i
          animate={currentTab === 'wallet' ? { y: -2, scale: 1.15 } : { y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className={`fas fa-wallet text-lg mb-1 ${
            currentTab === 'wallet'
              ? 'text-amber-400 drop-shadow-[0_2px_8px_rgba(245,158,11,0.8)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        ></motion.i>
        <span
          className={`text-[10px] font-black uppercase tracking-wider ${
            currentTab === 'wallet' ? 'text-amber-300' : 'text-gray-400'
          }`}
        >
          Wallet
        </span>
      </motion.button>

      {/* Account Button */}
      <motion.button
        whileTap={{ scale: 0.88 }}
        onClick={() => onSwitchTab('account')}
        className="relative flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all cursor-pointer z-10 min-w-[62px]"
      >
        {currentTab === 'account' && (
          <motion.div
            layoutId="activeTabGlow"
            className="absolute inset-0 bg-gradient-to-b from-amber-500/20 to-amber-500/5 border border-amber-400/30 rounded-2xl -z-10 shadow-[0_0_15px_rgba(245,158,11,0.25)]"
            transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          />
        )}
        <motion.i
          animate={currentTab === 'account' ? { y: -2, scale: 1.15 } : { y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
          className={`fas fa-user-gear text-lg mb-1 ${
            currentTab === 'account'
              ? 'text-amber-400 drop-shadow-[0_2px_8px_rgba(245,158,11,0.8)]'
              : 'text-gray-400 hover:text-gray-200'
          }`}
        ></motion.i>
        <span
          className={`text-[10px] font-black uppercase tracking-wider ${
            currentTab === 'account' ? 'text-amber-300' : 'text-gray-400'
          }`}
        >
          Account
        </span>
      </motion.button>
    </nav>
  );
};

