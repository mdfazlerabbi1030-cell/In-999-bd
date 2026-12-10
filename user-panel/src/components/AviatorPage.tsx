import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ref, runTransaction } from 'firebase/database';
import { database } from '../firebase';
import { PlaneLoader } from './PlaneLoader';
import { BrandLogo } from '../brand';

interface AviatorPageProps {
  user: { phone: string } | null;
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: string) => void;
}

/**
 * Full screen Aviator. The game itself lives in /public/aviator.html and runs in an iframe
 * (same origin -> it reuses the logged-in user, balance and Firebase session of this app).
 * The game talks back with postMessage({type:'aviator:back', tab}).
 */
export const AviatorPage: React.FC<AviatorPageProps> = ({ user, isOpen, onClose, onNavigate }) => {
  const [loaded, setLoaded] = useState(false);
  const [minTime, setMinTime] = useState(false);
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!isOpen) {
      setLoaded(false);
      setMinTime(false);
      return;
    }
    const t = setTimeout(() => setMinTime(true), 1500);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin) return;
      const d: any = e.data;
      if (d && d.type === 'aviator:back') {
        onClose();
        if (d.tab && d.tab !== 'home') onNavigate(String(d.tab));
      }
    };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [isOpen, onClose, onNavigate]);

  const handleLoad = () => {
    setLoaded(true);
    // Safety net: if the game page cannot write the balance itself, the balance is changed from here
    // (this app is always signed in). Only used when the game's own write fails.
    try {
      const w: any = frameRef.current?.contentWindow;
      if (w && user?.phone) {
        w.__AVI_HOOKS = {
          adjustBalance: (delta: number) => {
            runTransaction(ref(database, `users/${user.phone}/balance`), (b: any) => (parseFloat(b) || 0) + delta).catch(() => {});
          },
        };
      }
    } catch {
      /* ignore */
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="aviator-overlay"
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 28 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="fixed inset-0 z-[9000] max-w-[480px] mx-auto bg-[#0c0d12]"
        >
          <iframe
            ref={frameRef}
            title="Aviator"
            src={`${import.meta.env.BASE_URL}aviator.html`}
            onLoad={handleLoad}
            allow="autoplay"
            className="w-full h-full border-0 block"
          />

          <AnimatePresence>
            {!(loaded && minTime) && (
              <motion.div
                key="aviator-loader"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="absolute inset-0 z-10 bg-[#07080d] flex flex-col items-center justify-center px-8 overflow-hidden"
              >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_100%,rgba(229,5,57,0.35),transparent_60%)]" />
                <div className="relative z-10 flex flex-col items-center">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#ff2a50] to-[#a30023] p-[2px] shadow-[0_0_34px_rgba(229,5,57,0.55)]">
                    <div className="w-full h-full rounded-[14px] bg-[#12131a] flex items-center justify-center overflow-hidden">
                      <BrandLogo className="w-9 h-9 object-contain" />
                    </div>
                  </div>
                  <PlaneLoader className="w-72 h-44 mt-4" duration={2200} />
                  <h2 className="text-xl font-black italic text-white tracking-widest mt-1">AVIATOR</h2>
                  <p className="text-[11px] text-gray-400 font-semibold mt-1">Preparing your flight…</p>
                  <div className="mt-5 w-44 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-[#ff2a50] to-[#ffb020] bar-slide" />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
