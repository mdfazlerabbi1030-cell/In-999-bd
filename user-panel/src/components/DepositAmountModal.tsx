import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { PayLogo } from '../brand';

interface DepositAmountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirmAmount: (amount: number, method: 'bKash' | 'Nagad') => void;
}

export const DepositAmountModal: React.FC<DepositAmountModalProps> = ({
  isOpen,
  onClose,
  onConfirmAmount,
}) => {
  const PRESET_AMOUNTS = [100, 200, 300, 500, 1000, 2000, 5000, 10000, 20000];
  const [selectedAmount, setSelectedAmount] = useState<number | string>('');
  const [step, setStep] = useState<'amount' | 'method'>('amount');
  const [selectedMethod, setSelectedMethod] = useState<'bKash' | 'Nagad'>('bKash');

  // Whenever modal opens or is re-opened, start fresh with empty amount
  useEffect(() => {
    if (isOpen) {
      setStep('amount');
      setSelectedAmount('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePresetClick = (amt: number) => {
    setSelectedAmount(amt);
  };

  const handleBackToAmount = () => {
    setStep('amount');
    setSelectedAmount(''); // Reset so user can enter fresh amount
  };

  const handleProceedToMethod = () => {
    const amt = parseFloat(String(selectedAmount));
    if (isNaN(amt) || amt < 100) {
      alert('সর্বনিম্ন ডিপোজিট ৳100 (Minimum deposit is ৳100 BDT)');
      return;
    }
    setStep('method');
  };

  const handleFinalProceed = () => {
    const amt = parseFloat(String(selectedAmount));
    if (isNaN(amt) || amt < 100) {
      alert('সর্বনিম্ন ডিপোজিট ৳100 (Minimum deposit is ৳100 BDT)');
      return;
    }
    onConfirmAmount(amt, selectedMethod);
  };

  const handleClose = () => {
    setStep('amount');
    setSelectedAmount('');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[4000] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, y: 120, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 120, scale: 0.95 }}
          transition={{ type: 'spring', damping: 26, stiffness: 320 }}
          className="bg-[#181822] border border-amber-500/30 rounded-t-3xl sm:rounded-3xl w-full max-w-[460px] p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto text-white"
        >
          {/* Top Bar / Header */}
          <div className="flex justify-between items-center mb-5 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              {step === 'method' ? (
                <button
                  onClick={handleBackToAmount}
                  className="w-9 h-9 rounded-xl bg-white/10 text-gray-200 hover:text-white hover:bg-white/20 flex items-center justify-center text-sm cursor-pointer transition mr-1"
                  title="Back to Amount"
                >
                  <i className="fas fa-arrow-left"></i>
                </button>
              ) : (
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-base shadow-sm">
                  <i className="fas fa-arrow-down"></i>
                </div>
              )}
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-wider">
                  {step === 'amount' ? 'Deposit Funds' : 'Select Payment Method'}
                </h3>
                <p className="text-[11px] text-gray-400 font-medium">
                  {step === 'amount'
                    ? 'Step 1: Choose or enter amount'
                    : 'Step 2: Choose bKash or Nagad'}
                </p>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="w-9 h-9 rounded-full bg-white/10 text-gray-300 hover:text-white hover:bg-white/20 flex items-center justify-center transition cursor-pointer"
            >
              <i className="fas fa-times text-sm"></i>
            </button>
          </div>

          {/* Stepper Indicator */}
          <div className="grid grid-cols-2 gap-2 mb-5">
            <div
              onClick={handleBackToAmount}
              className={`py-1.5 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer ${
                step === 'amount'
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                  : 'bg-[#22222e] border-white/10 text-gray-400 hover:text-gray-200'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-black/40 flex items-center justify-center text-[10px]">
                1
              </span>
              <span>1. Amount</span>
            </div>
            <div
              onClick={() => {
                const amt = parseFloat(String(selectedAmount));
                if (!isNaN(amt) && amt >= 30) setStep('method');
              }}
              className={`py-1.5 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer ${
                step === 'method'
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[#22222e] border-white/10 text-gray-400'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-black/40 flex items-center justify-center text-[10px]">
                2
              </span>
              <span>2. Payment Method</span>
            </div>
          </div>

          {/* STEP 1: AMOUNT SELECTION */}
          {step === 'amount' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
            >
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                    <i className="fas fa-coins text-xs"></i> Select Amount (BDT ৳)
                  </span>
                  <span className="text-[10px] text-gray-400 font-bold">
                    Fast Auto Credit
                  </span>
                </div>

                {/* Grid of Preset Amounts */}
                <div className="grid grid-cols-3 gap-2.5 mb-4">
                  {PRESET_AMOUNTS.map((amt) => {
                    const isSelected = Number(selectedAmount) === amt;
                    return (
                      <motion.button
                        key={amt}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => handlePresetClick(amt)}
                        className={`py-3.5 px-2 rounded-2xl border text-sm font-black font-mono transition cursor-pointer flex flex-col items-center justify-center relative shadow-sm ${
                          isSelected
                            ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 text-gray-950 border-amber-300 shadow-[0_0_18px_rgba(245,158,11,0.4)] scale-[1.02]'
                            : 'bg-[#22222e] border-white/10 text-gray-200 hover:border-amber-400/50 hover:bg-[#282838]'
                        }`}
                      >
                        <span className="text-[15px] font-mono tracking-tight">
                          ৳{amt.toLocaleString('en-BD')}
                        </span>
                        {amt === 500 && (
                          <span
                            className={`text-[8px] font-black uppercase tracking-wider mt-0.5 px-1.5 py-0.2 rounded-full ${
                              isSelected ? 'bg-black/20 text-gray-950' : 'bg-amber-500/20 text-amber-400'
                            }`}
                          >
                            Popular
                          </span>
                        )}
                        {amt === 1000 && (
                          <span
                            className={`text-[8px] font-black uppercase tracking-wider mt-0.5 px-1.5 py-0.2 rounded-full ${
                              isSelected ? 'bg-black/20 text-gray-950' : 'bg-emerald-500/20 text-emerald-400'
                            }`}
                          >
                            Best Value
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                {/* Custom Amount Input Box */}
                <div className="relative mt-2">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-400 font-black text-lg font-mono">
                    ৳
                  </span>
                  <input
                    type="number"
                    value={selectedAmount}
                    onChange={(e) => setSelectedAmount(e.target.value)}
                    placeholder="Enter custom amount (30 - 50,000)"
                    className="w-full p-4 pl-9 pr-10 rounded-2xl bg-[#22222e] border border-white/10 text-white font-black text-base font-mono focus:border-amber-400 outline-none shadow-inner"
                  />
                  {selectedAmount && (
                    <button
                      onClick={() => setSelectedAmount('')}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition p-1"
                    >
                      <i className="fas fa-times-circle text-base"></i>
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-gray-500 mt-1.5 pl-1 font-medium">
                  Min ৳100 • Max ৳50,000 • 24×7 Instant Deposit
                </p>
              </div>

              {/* Proceed to Payment Method Button */}
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={handleProceedToMethod}
                className={`w-full py-4 rounded-2xl font-black text-sm uppercase tracking-wider shadow-[0_8px_25px_rgba(245,158,11,0.35)] cursor-pointer transition border border-amber-300 flex items-center justify-center gap-2 ${
                  selectedAmount && Number(selectedAmount) >= 30
                    ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-gray-950'
                    : 'bg-gradient-to-r from-amber-500/80 via-amber-400/80 to-yellow-500/80 text-gray-950'
                }`}
              >
                <span>
                  {selectedAmount
                    ? `Select Payment Method (৳${Number(selectedAmount).toLocaleString('en-BD')})`
                    : 'Select Payment Method (Min ৳100)'}
                </span>
                <i className="fas fa-arrow-right text-xs"></i>
              </motion.button>
            </motion.div>
          )}

          {/* STEP 2: PAYMENT METHOD SELECTION (bKash & Nagad) */}
          {step === 'method' && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              {/* Selected Amount Summary Pill */}
              <div className="bg-[#14141c] border border-white/10 rounded-2xl p-3.5 mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-sm">
                    ৳
                  </div>
                  <div>
                    <span className="text-[11px] text-gray-400 uppercase tracking-wider font-semibold block">
                      Recharge Amount
                    </span>
                    <span className="text-lg font-black font-mono text-white">
                      ৳{Number(selectedAmount || 0).toLocaleString('en-BD')}
                    </span>
                  </div>
                </div>
                <button
                  onClick={handleBackToAmount}
                  className="text-xs text-amber-400 hover:text-amber-300 font-bold underline cursor-pointer"
                >
                  Change
                </button>
              </div>

              <div className="mb-5">
                <p className="text-xs font-black uppercase tracking-wider text-gray-300 mb-3 flex items-center gap-1.5">
                  <i className="fas fa-shield-check text-emerald-400"></i> Select Payment Method
                </p>

                <div className="space-y-3">
                  {/* bKash Option */}
                  <div
                    onClick={() => setSelectedMethod('bKash')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between relative shadow-md ${
                      selectedMethod === 'bKash'
                        ? 'bg-gradient-to-r from-[#e2136e]/30 to-[#1f1935] border-[#e2136e] shadow-[0_0_20px_rgba(226,19,110,0.3)] ring-1 ring-[#e2136e]'
                        : 'bg-[#22222e] border-white/10 hover:border-[#e2136e]/50 hover:bg-[#28283a]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-13 h-13 rounded-2xl bg-white flex items-center justify-center shadow-lg border border-[#e2136e]/50 flex-shrink-0 relative overflow-hidden p-1">
                        <PayLogo method="bkash" className="w-full h-full object-contain rounded-xl" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-black text-white tracking-wide">
                            bKash
                          </h4>
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#e2136e]/25 text-pink-300 border border-pink-400/30">
                            Mobile Banking
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-300 mt-0.5">
                          Send Money via bKash App / QR
                        </p>
                      </div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
                        selectedMethod === 'bKash'
                          ? 'border-[#e2136e] bg-[#e2136e]'
                          : 'border-gray-500 bg-transparent'
                      }`}
                    >
                      {selectedMethod === 'bKash' && (
                        <i className="fas fa-check text-xs text-white"></i>
                      )}
                    </div>
                  </div>

                  {/* Nagad Option */}
                  <div
                    onClick={() => setSelectedMethod('Nagad')}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between relative shadow-md ${
                      selectedMethod === 'Nagad'
                        ? 'bg-gradient-to-r from-[#f6921e]/30 to-[#1f1935] border-[#f6921e] shadow-[0_0_20px_rgba(246,146,30,0.3)] ring-1 ring-[#f6921e]'
                        : 'bg-[#22222e] border-white/10 hover:border-[#f6921e]/50 hover:bg-[#28283a]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div className="w-13 h-13 rounded-2xl bg-white flex items-center justify-center shadow-lg border border-[#f6921e]/50 flex-shrink-0 relative overflow-hidden p-1">
                        <PayLogo method="nagad" className="w-full h-full object-contain rounded-xl" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-base font-black text-white tracking-wide">
                            Nagad
                          </h4>
                          <span className="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#f6921e]/25 text-orange-300 border border-orange-400/30">
                            Mobile Banking
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-300 mt-0.5">
                          Send Money via Nagad App / QR
                        </p>
                      </div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
                        selectedMethod === 'Nagad'
                          ? 'border-[#f6921e] bg-[#f6921e]'
                          : 'border-gray-500 bg-transparent'
                      }`}
                    >
                      {selectedMethod === 'Nagad' && (
                        <i className="fas fa-check text-xs text-white"></i>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Safety Info */}
              <div className="bg-[#14141c] rounded-xl p-3 border border-white/5 mb-5 flex items-center gap-2.5">
                <i className="fas fa-lock text-emerald-400 text-xs"></i>
                <span className="text-[11px] text-gray-400">
                  100% Secure Gateway with Instant bKash / Nagad Verification
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleBackToAmount}
                  className="py-4 px-5 bg-white/10 hover:bg-white/15 text-gray-200 rounded-2xl font-bold text-xs uppercase tracking-wider transition cursor-pointer"
                >
                  Back
                </button>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={handleFinalProceed}
                  className={`flex-1 py-4 text-white rounded-2xl font-black text-sm uppercase tracking-wider shadow-lg cursor-pointer transition flex items-center justify-center gap-2 border ${
                    selectedMethod === 'bKash'
                      ? 'bg-gradient-to-r from-[#e2136e] to-[#a50f52] hover:opacity-90 border-pink-400/30 shadow-[0_8px_25px_rgba(226,19,110,0.4)]'
                      : 'bg-gradient-to-r from-[#f6921e] to-[#ed1c24] hover:opacity-90 border-orange-400/30 shadow-[0_8px_25px_rgba(237,28,36,0.4)]'
                  }`}
                >
                  <span>
                    Proceed with {selectedMethod} ৳{Number(selectedAmount || 0).toLocaleString('en-BD')}
                  </span>
                  <i className="fas fa-arrow-right text-xs"></i>
                </motion.button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
