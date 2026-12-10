import { useEffect, useState } from 'react';
import { ref, onValue, set, get, push, update, increment, runTransaction } from 'firebase/database';
import { database } from './firebase';
import { UserData, Transaction } from './types';

import { SplashScreen } from './components/SplashScreen';
import { ActionLoader } from './components/ActionLoader';
import { AuthPage } from './components/AuthPage';
import { Header } from './components/Header';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { ActivityPage } from './components/ActivityPage';
import { PromotionPage } from './components/PromotionPage';
import { WalletPage } from './components/WalletPage';
import { AccountPage } from './components/AccountPage';
import { GamePage } from './components/GamePage';
import { AviatorPage } from './components/AviatorPage';
import { SupportChatModal } from './components/SupportChatModal';
import {
  SettingsModal,
  AvatarModal,
  PlatformNotifModal,
  BindWalletModal,
  GatewayModal,
  SubordinateModal,
  CommissionModal,
  HistoryModal,
  GiftCodePage,
} from './components/Modals';

export default function App() {
  const [currentUserPhone, setCurrentUserPhone] = useState<string | null>(
    localStorage.getItem('bd99_user')
  );
  const [user, setUser] = useState<UserData | null>(null);

  // Tab & View state
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [isGameOpen, setIsGameOpen] = useState<boolean>(false);
  const [isAviatorOpen, setIsAviatorOpen] = useState<boolean>(false);
  const [isCsChatOpen, setIsCsChatOpen] = useState<boolean>(false);

  // Modals state
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isAvatarOpen, setIsAvatarOpen] = useState<boolean>(false);
  const [isBindWalletOpen, setIsBindWalletOpen] = useState<boolean>(false);
  const [isSubordinatesOpen, setIsSubordinatesOpen] = useState<boolean>(false);
  const [isCommissionOpen, setIsCommissionOpen] = useState<boolean>(false);

  // Gateway Modal State
  const [gatewayData, setGatewayData] = useState<{
    isOpen: boolean;
    amount: number;
    method: 'bKash' | 'Nagad';
    onBack?: () => void;
  }>({
    isOpen: false,
    amount: 0,
    method: 'bKash',
  });

  // History Modal State
  const [historyModalData, setHistoryModalData] = useState<{
    isOpen: boolean;
    type: 'Deposit' | 'Withdraw';
  }>({
    isOpen: false,
    type: 'Deposit',
  });

  // Platform Notif State
  const [notifData, setNotifData] = useState<{
    isOpen: boolean;
    message: string;
  }>({
    isOpen: false,
    message: '',
  });

  // Settings from DB (Payment numbers, deposit logos, popup message)
  const [depositNumbers, setDepositNumbers] = useState<Record<string, string> | null>(null);
  const [depositLogos, setDepositLogos] = useState<Record<string, string> | null>(null);

  // Referral code from URL query params
  const [refCodeParam, setRefCodeParam] = useState<string | undefined>(undefined);

  // Splash & Loading States
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [actionLoading, setActionLoading] = useState<{
    isOpen: boolean;
    message?: string;
    submessage?: string;
  }>({
    isOpen: false,
  });

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const refParam = urlParams.get('ref');
    if (refParam) {
      setRefCodeParam(refParam);
    }
  }, []);

  // Sync current user data from Firebase
  useEffect(() => {
    if (!currentUserPhone) {
      setUser(null);
      return;
    }

    const userRef = ref(database, 'users/' + currentUserPhone);
    const unsubscribe = onValue(userRef, (snap) => {
      if (snap.exists()) {
        const u = snap.val() as UserData;
        // Lists may come back from Firebase as arrays or objects: always give the UI newest-first arrays
        const norm = (v: any): any[] =>
          (!v ? [] : Array.isArray(v) ? [...v] : Object.values(v))
            .filter(Boolean)
            .sort((x: any, y: any) => (y.timestamp || 0) - (x.timestamp || 0));
        u.betHistory = norm(u.betHistory);
        u.transactions = norm(u.transactions);
        u.giftHistory = norm(u.giftHistory);
        if (!u.avatar) u.avatar = `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.uid || u.phone}`;
        if (u.wager_left === undefined) u.wager_left = 0;

        // NOTE: deposit balance + turnover are credited by the admin panel in one atomic update.
        // The app never overwrites the whole user node any more (that overwrote fresh balances).

        // Referral commission -> balance (claimed atomically, credited exactly once)
        if (u.referrals && parseFloat(String(u.referrals.commission)) > 0) {
          const phone = u.phone;
          let taken = 0;
          runTransaction(ref(database, `users/${phone}/referrals/commission`), (cur: any) => {
            taken = parseFloat(String(cur)) || 0;
            return taken > 0 ? 0 : undefined;
          })
            .then((res) => {
              if (!res.committed || taken <= 0) return;
              const txKey = push(ref(database, `users/${phone}/transactions`)).key;
              return update(ref(database), {
                [`users/${phone}/balance`]: increment(taken),
                [`users/${phone}/transactions/${txKey}`]: {
                  type: 'Commission Bonus',
                  amount: taken,
                  method: 'System',
                  status: 'Complete',
                  date: new Date().toLocaleString(),
                  timestamp: Date.now(),
                  orderNum: 'COM' + Date.now(),
                },
              });
            })
            .catch((e) => console.error(e));
        }

        setUser(u);
      } else {
        localStorage.removeItem('bd99_user');
        setCurrentUserPhone(null);
        setUser(null);
      }
    });

    return () => unsubscribe();
  }, [currentUserPhone]);

  // Listen for admin payment methods, numbers and logos from payment_methods & admin_settings
  useEffect(() => {
    const paymentMethodsRef = ref(database, 'payment_methods');
    const unsubPaymentMethods = onValue(paymentMethodsRef, (snap) => {
      if (snap.exists()) {
        const methodsData = snap.val();
        const numbersMap: Record<string, string> = {};
        const logosMap: Record<string, string> = {};
        
        Object.keys(methodsData).forEach((key) => {
          const item = methodsData[key];
          if (item) {
            if (item.paymentId) {
              numbersMap[key] = item.paymentId;
              numbersMap[key.charAt(0).toUpperCase() + key.slice(1)] = item.paymentId;
            }
            if (item.qrUrl) {
              logosMap[key] = item.qrUrl;
              logosMap[key.charAt(0).toUpperCase() + key.slice(1)] = item.qrUrl;
            }
          }
        });
        
        setDepositNumbers(numbersMap);
        setDepositLogos(logosMap);
      }
    });

    const numbersRef = ref(database, 'admin_control/payment_numbers');
    const unsubNumbers = onValue(numbersRef, (snap) => {
      if (snap.exists()) {
        setDepositNumbers((prev) => ({ ...prev, ...snap.val() }));
      }
    });

    const logosRef = ref(database, 'admin_settings/deposit_logos');
    const unsubLogos = onValue(logosRef, (snap) => {
      if (snap.exists()) {
        setDepositLogos((prev) => ({ ...prev, ...snap.val() }));
      }
    });

    const settingsRef = ref(database, 'admin_settings');
    const unsubSettings = onValue(settingsRef, (snap) => {
      if (snap.exists()) {
        const s = snap.val();
        if (s.popup_active === true && s.popup_message && s.popup_message.trim() !== '') {
          setNotifData({ isOpen: true, message: s.popup_message });
        }
      }
    });

    return () => {
      unsubNumbers();
      unsubLogos();
      unsubSettings();
    };
  }, []);

  const handleRefreshBalance = async () => {
    if (currentUserPhone) {
      setActionLoading({
        isOpen: true,
        message: 'Syncing Balance...',
        submessage: 'Connecting to fast wallet gateway',
      });
      const snap = await get(ref(database, 'users/' + currentUserPhone));
      if (snap.exists()) {
        const u = snap.val();
        setUser(u);
      }
      setTimeout(() => {
        setActionLoading({ isOpen: false });
      }, 500);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('bd99_user');
    setCurrentUserPhone(null);
    setUser(null);
  };

  const handleSaveSettings = async (name: string, pass?: string) => {
    if (!user) return;
    const updated = { ...user, name };
    if (pass) updated.pass = pass;

    await update(ref(database, 'users/' + user.phone), pass ? { name, pass } : { name });
    setUser(updated);
    setIsSettingsOpen(false);
    alert('Settings Updated Successfully!');
  };

  const handleSaveAvatar = async (url: string) => {
    if (!user) return;
    await set(ref(database, `users/${user.phone}/avatar`), url);
    setUser({ ...user, avatar: url });
    setIsAvatarOpen(false);
  };

  const handleSaveWallet = async (type: string, num: string) => {
    if (!user) return;
    const wallet = { type, num };
    await set(ref(database, `users/${user.phone}/wallet`), wallet);
    setUser({ ...user, wallet });
    setIsBindWalletOpen(false);
    alert('Wallet Bound Successfully');
  };

  const handleSubmitGatewayTrx = async (trx: string) => {
    if (!user) return;

    const orderNum = 'RC' + Date.now() + Math.floor(Math.random() * 1000);
    const txKey = push(ref(database, `users/${user.phone}/transactions`)).key;
    // Only this one new transaction is written (the rest of the user record is never overwritten)
    await set(ref(database, `users/${user.phone}/transactions/${txKey}`), {
      type: 'Deposit',
      amount: gatewayData.amount,
      method: gatewayData.method,
      channel: 'CashPay-' + gatewayData.method,
      trx,
      status: 'Pending',
      date: new Date().toLocaleString(),
      timestamp: Date.now(),
      orderNum,
      wagerAdded: false,
    });

    alert('আপনার ডিপোজিট রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে। অ্যাডমিন যাচাই করার পর ব্যালেন্স যোগ হবে।');
    setGatewayData({ isOpen: false, amount: 500, method: 'bKash' });
    setHistoryModalData({ isOpen: true, type: 'Deposit' });
  };

  useEffect(() => {
    document.body.style.backgroundColor = '#0d0d11';
  }, []);

  return (
    <div className="relative min-h-screen bg-[#18181c] text-white max-w-[480px] mx-auto overflow-x-hidden shadow-[0_0_60px_rgba(0,0,0,0.9)] border-x border-white/5">
      {/* Dynamic 3D High-Tech Splash Screen */}
      {showSplash && (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      )}

      {/* Reusable In-App Micro Action Loader */}
      <ActionLoader
        isOpen={actionLoading.isOpen}
        message={actionLoading.message}
        submessage={actionLoading.submessage}
      />

      {/* Auth Page if not logged in */}
      {!user ? (
        <AuthPage
          onLoginSuccess={(userData) => {
            setCurrentUserPhone(userData.phone);
            setUser(userData);
          }}
          onOpenCsChat={() => setIsCsChatOpen(true)}
          initialRefCode={refCodeParam}
        />
      ) : (
        <>
          {/* Main App Layout */}
          <Header
            onOpenGift={() => setCurrentTab('gift')}
            onOpenCsChat={() => setIsCsChatOpen(true)}
          />

          {/* Dynamic Main View */}
          <main>
            {currentTab === 'home' && (
              <HomePage
                onOpenGame={() => setIsGameOpen(true)}
                onOpenAviator={() => setIsAviatorOpen(true)}
                onSwitchTab={(tab) => setCurrentTab(tab)}
              />
            )}

            {currentTab === 'activity' && <ActivityPage user={user} />}

            {currentTab === 'promotion' && (
              <PromotionPage
                user={user}
                onOpenSubordinates={() => setIsSubordinatesOpen(true)}
                onOpenCommission={() => setIsCommissionOpen(true)}
              />
            )}

            {currentTab === 'wallet' && (
              <WalletPage
                user={user}
                depositNumbers={depositNumbers}
                depositLogos={depositLogos}
                onRefreshBalance={handleRefreshBalance}
                onOpenGateway={(amount, method, onBack) =>
                  setGatewayData({ isOpen: true, amount, method, onBack })
                }
                onOpenBindWallet={() => setIsBindWalletOpen(true)}
                onOpenHistoryModal={(type) => setHistoryModalData({ isOpen: true, type })}
                onSwitchToActivityFinance={() => setCurrentTab('activity')}
              />
            )}

            {currentTab === 'account' && (
              <AccountPage
                user={user}
                onRefreshBalance={handleRefreshBalance}
                onOpenAvatarModal={() => setIsAvatarOpen(true)}
                onOpenSettingsModal={() => setIsSettingsOpen(true)}
                onOpenBindWallet={() => setIsBindWalletOpen(true)}
                onSwitchTab={(tab) => setCurrentTab(tab)}
                onOpenGateway={(amount, method, onBack) =>
                  setGatewayData({ isOpen: true, amount, method, onBack })
                }
                onLogout={handleLogout}
                onReplaySplash={() => setShowSplash(true)}
              />
            )}

            {currentTab === 'gift' && (
              <GiftCodePage
                user={user}
                onBack={() => setCurrentTab('account')}
                onRefreshUser={handleRefreshBalance}
              />
            )}
          </main>

          {/* Bottom Navigation */}
          <Navbar currentTab={currentTab} onSwitchTab={(tab) => setCurrentTab(tab)} />

          {/* WinGo Fullscreen Game Modal */}
          <GamePage
            user={user}
            isOpen={isGameOpen}
            onClose={() => setIsGameOpen(false)}
            onOpenCsChat={() => setIsCsChatOpen(true)}
            onRefreshBalance={handleRefreshBalance}
            onNavigateToWallet={() => {
              setCurrentTab('wallet');
            }}
          />

          {/* Aviator (full screen game) */}
          <AviatorPage
            user={user}
            isOpen={isAviatorOpen}
            onClose={() => setIsAviatorOpen(false)}
            onNavigate={(tab) => setCurrentTab(tab)}
          />

          {/* Support Chat Modal */}
          <SupportChatModal
            user={user}
            isOpen={isCsChatOpen}
            onClose={() => setIsCsChatOpen(!isCsChatOpen)}
          />

          {/* Settings Modal */}
          <SettingsModal
            isOpen={isSettingsOpen}
            user={user}
            onClose={() => setIsSettingsOpen(false)}
            onSave={handleSaveSettings}
          />

          {/* Avatar Selector Modal */}
          <AvatarModal
            isOpen={isAvatarOpen}
            onClose={() => setIsAvatarOpen(false)}
            onSelectAvatar={handleSaveAvatar}
          />

          {/* Platform Notification Modal */}
          <PlatformNotifModal
            isOpen={notifData.isOpen}
            message={notifData.message}
            onClose={() => setNotifData({ isOpen: false, message: '' })}
          />

          {/* Bind Wallet Modal */}
          <BindWalletModal
            isOpen={isBindWalletOpen}
            onClose={() => setIsBindWalletOpen(false)}
            onSaveWallet={handleSaveWallet}
          />

          {/* Payment Gateway Modal */}
          <GatewayModal
            isOpen={gatewayData.isOpen}
            amount={gatewayData.amount}
            method={gatewayData.method}
            depositNumbers={depositNumbers}
            depositLogos={depositLogos}
            onClose={() => setGatewayData({ ...gatewayData, isOpen: false, amount: 0 })}
            onBack={() => {
              const backFn = gatewayData.onBack;
              setGatewayData({ ...gatewayData, isOpen: false, amount: 0 });
              if (backFn) backFn();
            }}
            onSubmitTrx={handleSubmitGatewayTrx}
          />

          {/* Subordinate Data View */}
          <SubordinateModal
            isOpen={isSubordinatesOpen}
            user={user}
            onClose={() => setIsSubordinatesOpen(false)}
          />

          {/* Commission Detail View */}
          <CommissionModal
            isOpen={isCommissionOpen}
            user={user}
            onClose={() => setIsCommissionOpen(false)}
          />

          {/* Deposit/Withdraw History Modal */}
          <HistoryModal
            isOpen={historyModalData.isOpen}
            type={historyModalData.type}
            user={user}
            onClose={() => setHistoryModalData({ ...historyModalData, isOpen: false })}
          />
        </>
      )}
    </div>
  );
  }
