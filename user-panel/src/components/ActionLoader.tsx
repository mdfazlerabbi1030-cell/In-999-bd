import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PlaneLoader } from './PlaneLoader';

interface ActionLoaderProps {
  isOpen: boolean;
  message?: string;
  submessage?: string;
}

/** Small blocking loader for actions (login, deposit, withdraw...): a plane keeps taking off. */
export const ActionLoader: React.FC<ActionLoaderProps> = ({
  isOpen,
  message = 'Processing...',
  submessage = 'Connecting to high-speed secure server',
}) => {
  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[99998] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 select-none"
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 14 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 14 }}
          className="relative bg-gradient-to-b from-[#1b1c27] via-[#12131c] to-[#0a0b12] border border-white/10 rounded-3xl px-6 pt-6 pb-7 flex flex-col items-center text-center shadow-[0_20px_60px_rgba(0,0,0,0.9)] max-w-xs w-full overflow-hidden"
        >
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[#e50539]/25 rounded-full blur-3xl pointer-events-none" />
          <PlaneLoader className="w-52 h-32 relative z-10" showMult={false} duration={2000} />
          <h3 className="relative z-10 mt-2 text-lg font-black text-white tracking-wide">{message}</h3>
          <p className="relative z-10 mt-1 text-[11px] text-gray-400 font-semibold">{submessage}</p>
          <div className="relative z-10 mt-4 w-40 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#ff2a50] to-[#ffb020] bar-slide" />
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
