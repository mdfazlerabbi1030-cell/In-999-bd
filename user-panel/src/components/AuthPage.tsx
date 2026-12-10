import React, { useState, useEffect } from 'react';
import { BrandLogo, useBrand } from '../brand';
import { ref, get, set, query, orderByChild, equalTo } from 'firebase/database';
import {
  signInWithPopup,
  GoogleAuthProvider,
  signInAnonymously,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { auth, database } from '../firebase';
import { UserData } from '../types';

interface AuthPageProps {
  onLoginSuccess: (user: UserData) => void;
  onOpenCsChat: () => void;
  initialRefCode?: string;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onLoginSuccess, onOpenCsChat, initialRefCode }) => {
  const { brand } = useBrand();
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [inviteCode, setInviteCode] = useState(initialRefCode || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    // Ensure an initial session is active if needed
    if (!auth.currentUser) {
      signInAnonymously(auth).catch(() => {
        // Handled silently
      });
    }
  }, []);

  const getDeviceId = () => {
    let did = localStorage.getItem('bd99_deviceId');
    if (!did) {
      did = 'dev_' + Math.random().toString(36).substring(2, 9) + Date.now();
      localStorage.setItem('bd99_deviceId', did);
    }
    return did;
  };

  const getStandardDateStr = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const sanitizeEmailKey = (rawEmail: string) => {
    return rawEmail.trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, '_');
  };

  // Helper to handle master admin setup or check
  const syncAdminStatus = async (uid: string, userEmail: string) => {
    try {
      const adminConfigSnap = await get(ref(database, 'adminConfig'));
      if (adminConfigSnap.exists()) {
        const cfg = adminConfigSnap.val();
        if (cfg?.adminUid === uid) {
          return true;
        }
      } else {
        // If adminConfig does not exist yet, first authenticated user initiates Admin Account Setup!
        await set(ref(database, 'adminConfig'), {
          adminUid: uid,
          adminEmail: userEmail,
          setupDone: true,
          setupTimestamp: Date.now(),
        });
        return true;
      }
    } catch (e) {
      console.warn('adminConfig check notice:', e);
    }
    return false;
  };

  // Email/Password Authentication Submit Handler
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    if (authMode === 'register' && password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    const userKey = sanitizeEmailKey(cleanEmail);

    try {
      if (authMode === 'login') {
        // Sign In with Firebase Email and Password
        const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = userCredential.user;
        const isUserAdmin = await syncAdminStatus(fbUser.uid, cleanEmail);

        // Fetch or create profile in Realtime Database
        const userSnap = await get(ref(database, 'users/' + userKey));
        if (userSnap.exists()) {
          const userData = userSnap.val();
          userData.uid = fbUser.uid;
          userData.email = cleanEmail;
          if (isUserAdmin) {
            userData.isAdmin = true;
            userData.role = 'admin';
            set(ref(database, `users/${userKey}/isAdmin`), true);
            set(ref(database, `users/${userKey}/role`), 'admin');
            set(ref(database, `admins/${fbUser.uid}`), true);
            set(ref(database, 'adminConfig/adminUid'), fbUser.uid);
            set(ref(database, 'adminConfig/adminEmail'), cleanEmail);
          }
          localStorage.setItem('bd99_user', userKey);
          onLoginSuccess(userData);
        } else {
          // Document didn't exist yet, create initial profile
          const displayUid = Math.floor(100000 + Math.random() * 900000);
          const newUser: UserData = {
            phone: userKey,
            name: cleanEmail.split('@')[0] || (isUserAdmin ? 'Master Admin' : 'Member'),
            email: cleanEmail,
            pass: password,
            uid: displayUid,
            balance: 0,
            deviceId: getDeviceId(),
            wager_left: 0,
            referrer: null,
            joinDate: getStandardDateStr(new Date()),
            last_commission_date: getStandardDateStr(new Date()),
            isAdmin: isUserAdmin,
            role: isUserAdmin ? 'admin' : 'user',
            referrals: { count: 0, depSum: 0, betSum: 0, commission: 0 },
            giftHistory: [],
            betHistory: [],
            transactions: [],
            avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayUid}`,
          };

          await set(ref(database, 'users/' + userKey), newUser);
          if (isUserAdmin) {
            set(ref(database, `admins/${fbUser.uid}`), true);
            set(ref(database, 'adminConfig/adminUid'), fbUser.uid);
            set(ref(database, 'adminConfig/adminEmail'), cleanEmail);
          }
          localStorage.setItem('bd99_user', userKey);
          onLoginSuccess(newUser);
        }
      } else {
        // Register New User with Firebase Email and Password
        const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        const fbUser = userCredential.user;
        const isUserAdmin = await syncAdminStatus(fbUser.uid, cleanEmail);

        const displayUid = Math.floor(100000 + Math.random() * 900000);
        const newUser: UserData = {
          phone: userKey,
          name: cleanEmail.split('@')[0] || (isUserAdmin ? 'Master Admin' : 'Member'),
          email: cleanEmail,
          pass: password,
          uid: displayUid,
          balance: 0,
          deviceId: getDeviceId(),
          wager_left: 0,
          referrer: inviteCode || null,
          joinDate: getStandardDateStr(new Date()),
          last_commission_date: getStandardDateStr(new Date()),
          isAdmin: isUserAdmin,
          role: isUserAdmin ? 'admin' : 'user',
          referrals: { count: 0, depSum: 0, betSum: 0, commission: 0 },
          giftHistory: [],
          betHistory: [],
          transactions: [],
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayUid}`,
        };

        if (inviteCode) {
          try {
            const refQuery = query(ref(database, 'users'), orderByChild('uid'), equalTo(parseInt(inviteCode)));
            const rs = await get(refQuery);
            if (rs.exists()) {
              rs.forEach((c) => {
                const rKey = c.key;
                const cnt = c.val().referrals?.count || 0;
                set(ref(database, `users/${rKey}/referrals/count`), cnt + 1);
              });
            }
          } catch (e) {
            console.warn('Referral check error', e);
          }
        }

        await set(ref(database, 'users/' + userKey), newUser);
        if (isUserAdmin) {
          set(ref(database, `admins/${fbUser.uid}`), true);
          set(ref(database, 'adminConfig/adminUid'), fbUser.uid);
          set(ref(database, 'adminConfig/adminEmail'), cleanEmail);
        }
        localStorage.setItem('bd99_user', userKey);
        onLoginSuccess(newUser);
      }
    } catch (err: any) {
      console.error('Email Auth Error:', err);
      if (err?.code === 'auth/user-not-found') {
        setErrorMessage('No account found with this email. Please switch to Register to create one.');
      } else if (err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-credential') {
        setErrorMessage('Incorrect password. Please verify and try again.');
      } else if (err?.code === 'auth/email-already-in-use') {
        setErrorMessage('An account with this email already exists. Please switch to Sign In.');
      } else if (err?.code === 'auth/invalid-email') {
        setErrorMessage('The email address format is not valid.');
      } else if (err?.code === 'auth/weak-password') {
        setErrorMessage('Password is too weak. Please use at least 6 characters.');
      } else {
        setErrorMessage(err?.message || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Google Login Handler
  const handleGoogleLogin = async () => {
    setIsGoogleLoading(true);
    setErrorMessage('');
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const gUser = result.user;
      const gEmail = gUser.email || '';

      if (!gEmail) {
        throw new Error('Unable to retrieve email from Google account.');
      }

      const userKey = sanitizeEmailKey(gEmail);
      const isUserAdmin = await syncAdminStatus(gUser.uid, gEmail);

      // Verify if already registered in Realtime Database
      const userSnap = await get(ref(database, 'users/' + userKey));

      if (userSnap.exists()) {
        const userData = userSnap.val();
        userData.uid = gUser.uid;
        if (!userData.email) {
          userData.email = gEmail;
          set(ref(database, `users/${userKey}/email`), gEmail);
        }
        if (isUserAdmin) {
          userData.isAdmin = true;
          userData.role = 'admin';
          set(ref(database, `users/${userKey}/isAdmin`), true);
          set(ref(database, `users/${userKey}/role`), 'admin');
          set(ref(database, `admins/${gUser.uid}`), true);
          set(ref(database, 'adminConfig/adminUid'), gUser.uid);
          set(ref(database, 'adminConfig/adminEmail'), gEmail);
        }
        localStorage.setItem('bd99_user', userKey);
        onLoginSuccess(userData);
        return;
      }

      // Otherwise, create new user document
      const displayUid = Math.floor(100000 + Math.random() * 900000);
      const newUser: UserData = {
        phone: userKey,
        name: gUser.displayName || gEmail.split('@')[0] || (isUserAdmin ? 'Master Admin' : 'Member'),
        email: gEmail,
        pass: 'google_oauth',
        uid: displayUid,
        balance: 0,
        deviceId: getDeviceId(),
        wager_left: 0,
        referrer: inviteCode || null,
        joinDate: getStandardDateStr(new Date()),
        last_commission_date: getStandardDateStr(new Date()),
        isAdmin: isUserAdmin,
        role: isUserAdmin ? 'admin' : 'user',
        referrals: { count: 0, depSum: 0, betSum: 0, commission: 0 },
        giftHistory: [],
        betHistory: [],
        transactions: [],
        avatar: gUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayUid}`,
      };

      if (inviteCode) {
        try {
          const refQuery = query(ref(database, 'users'), orderByChild('uid'), equalTo(parseInt(inviteCode)));
          const rs = await get(refQuery);
          if (rs.exists()) {
            rs.forEach((c) => {
              const rKey = c.key;
              const cnt = c.val().referrals?.count || 0;
              set(ref(database, `users/${rKey}/referrals/count`), cnt + 1);
            });
          }
        } catch (e) {
          console.warn('Referral check error', e);
        }
      }

      await set(ref(database, 'users/' + userKey), newUser);
      if (isUserAdmin) {
        set(ref(database, `admins/${gUser.uid}`), true);
        set(ref(database, 'adminConfig/adminUid'), gUser.uid);
        set(ref(database, 'adminConfig/adminEmail'), gEmail);
      }
      localStorage.setItem('bd99_user', userKey);
      onLoginSuccess(newUser);
    } catch (err: any) {
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        console.log('Google Sign-In popup closed.');
      } else if (err?.code === 'auth/popup-blocked') {
        setErrorMessage('Popup blocked by browser. Please allow popups or open in a new tab.');
      } else if (err?.code === 'auth/unauthorized-domain') {
        setErrorMessage('This domain is not added to Firebase Authentication Authorized Domains.');
      } else {
        console.error('Google Sign-In Error:', err);
        setErrorMessage(err?.message || 'Google Login failed.');
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[2000] bg-[#18181c] text-gray-100 overflow-y-auto max-w-[480px] mx-auto flex flex-col justify-between">
      {/* Top Header */}
      <div className="bg-gradient-to-b from-[#2a2a35] via-[#22222a] to-[#18181c] text-white px-5 pt-5 pb-6 rounded-b-[2rem] border-b border-white/10 shadow-2xl relative z-10">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg overflow-hidden flex items-center justify-center bg-[#1c1c24] border border-amber-400/40 shadow-sm p-0.5">
              <BrandLogo className="w-full h-full object-contain" />
            </div>
            <span className="text-xs font-black tracking-widest text-amber-300 uppercase">OFFICIAL</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onOpenCsChat}
              className="w-8 h-8 rounded-full bg-[#18181c] border border-white/10 flex items-center justify-center text-amber-400 hover:scale-105 active:scale-95 transition"
              title="Customer Support"
            >
              <i className="fas fa-headset text-sm"></i>
            </button>
            <div className="flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 bg-[#18181c] border border-white/10 rounded-full text-amber-400">
              <img
                src="https://upload.wikimedia.org/wikipedia/en/a/a4/Flag_of_the_United_States.svg"
                className="w-4 h-2.5 shadow-sm rounded-sm"
                alt="US Flag"
              />
              <span>EN</span>
            </div>
          </div>
        </div>

        {/* Brand Banner */}
        <div className="text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-b from-[#2a2a38] to-[#181822] border-2 border-amber-400/40 p-2 shadow-[0_8px_25px_rgba(245,158,11,0.35)] mb-2.5 flex items-center justify-center">
            <BrandLogo className="w-full h-full object-contain drop-shadow-[0_4px_12px_rgba(245,158,11,0.6)]" />
          </div>
          <h1 className="text-3xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-yellow-200 via-amber-400 to-amber-500 flex items-center justify-center gap-2 drop-shadow-md mb-1">
            {brand.name}
          </h1>
          <p className="text-[11px] text-gray-300 font-semibold uppercase tracking-wider">
            {brand.tagline}
          </p>
        </div>
      </div>

      {/* Main Container */}
      <div className="px-5 py-5 flex-1 flex flex-col justify-center">
        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-4 p-3.5 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-xs flex items-start gap-2.5 shadow-lg">
            <i className="fas fa-circle-exclamation text-sm mt-0.5 flex-shrink-0"></i>
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {/* Auth Box Container */}
        <div className="bg-[#22222a] border border-white/10 rounded-3xl p-6 shadow-2xl">
          {/* Tabs: Sign In / Register */}
          <div className="flex bg-[#18181c] p-1.5 rounded-2xl border border-white/10 mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition ${
                authMode === 'login'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-950 shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setErrorMessage('');
              }}
              className={`flex-1 py-2.5 rounded-xl font-black text-xs uppercase tracking-wider transition ${
                authMode === 'register'
                  ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-gray-950 shadow-md'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          <h2 className="text-lg font-black text-white mb-1 tracking-wide text-center">
            {authMode === 'login' ? 'Email Password Login' : 'Create New Account'}
          </h2>
          <p className="text-xs text-gray-400 leading-relaxed text-center mb-5">
            {authMode === 'login'
              ? 'Enter your registered email and password to access your wallet.'
              : 'Create an account to start playing and managing your wallet.'}
          </p>

          {/* Email & Password Form */}
          <form onSubmit={handleEmailAuth} className="space-y-4 text-left">
            {/* Email Field */}
            <div>
              <label className="text-[11px] text-gray-400 font-bold flex items-center gap-1.5 mb-1.5 uppercase tracking-wider">
                <i className="fas fa-envelope text-amber-400"></i> Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full p-3 pl-10 rounded-xl font-medium text-white text-sm placeholder-gray-500 bg-[#18181c] border border-white/10 shadow-inner outline-none transition focus:border-amber-400"
                />
                <i className="fas fa-at absolute left-3.5 top-3.5 text-gray-500 text-sm"></i>
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="text-[11px] text-gray-400 font-bold flex items-center gap-1.5 mb-1.5 uppercase tracking-wider">
                <i className="fas fa-lock text-amber-400"></i> Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password (min 6 chars)"
                  className="w-full p-3 pl-10 pr-10 rounded-xl font-medium text-white text-sm placeholder-gray-500 bg-[#18181c] border border-white/10 shadow-inner outline-none transition focus:border-amber-400"
                />
                <i className="fas fa-key absolute left-3.5 top-3.5 text-gray-500 text-sm"></i>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-gray-400 hover:text-white"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-sm`}></i>
                </button>
              </div>
            </div>

            {/* Confirm Password in Register Mode */}
            {authMode === 'register' && (
              <div>
                <label className="text-[11px] text-gray-400 font-bold flex items-center gap-1.5 mb-1.5 uppercase tracking-wider">
                  <i className="fas fa-shield-halved text-amber-400"></i> Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter your password"
                    className="w-full p-3 pl-10 rounded-xl font-medium text-white text-sm placeholder-gray-500 bg-[#18181c] border border-white/10 shadow-inner outline-none transition focus:border-amber-400"
                  />
                  <i className="fas fa-check-double absolute left-3.5 top-3.5 text-gray-500 text-sm"></i>
                </div>
              </div>
            )}

            {/* Optional Referral Code in Register Mode */}
            {authMode === 'register' && (
              <div>
                <label className="text-[11px] text-gray-400 font-bold flex items-center gap-1.5 mb-1.5 uppercase tracking-wider">
                  <i className="fas fa-gift text-amber-400"></i> Referral Code (Optional)
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                  readOnly={!!initialRefCode}
                  placeholder="Enter invitation code"
                  className={`w-full p-3 rounded-xl font-bold text-white text-sm placeholder-gray-500 bg-[#18181c] border border-white/10 shadow-inner outline-none transition focus:border-amber-400 ${
                    initialRefCode ? 'opacity-60 cursor-not-allowed' : ''
                  }`}
                />
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-400 text-gray-950 font-black p-3.5 rounded-xl shadow-lg flex items-center justify-center gap-2 active:scale-95 transition cursor-pointer disabled:opacity-50 mt-2 uppercase tracking-wider text-xs"
            >
              {isSubmitting ? (
                <>
                  <i className="fas fa-spinner fa-spin text-sm"></i>
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <i className={`fas ${authMode === 'login' ? 'fa-arrow-right-to-bracket' : 'fa-user-plus'}`}></i>
                  <span>{authMode === 'login' ? 'Sign In with Email' : 'Create Account'}</span>
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="relative my-6 text-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10"></div>
            </div>
            <span className="relative bg-[#22222a] px-3 text-[11px] uppercase tracking-wider text-gray-400 font-bold">
              Or Fast Access
            </span>
          </div>

          {/* Google 1-Tap Button */}
          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={isGoogleLoading}
            className="w-full bg-white hover:bg-gray-100 active:bg-gray-200 text-gray-900 font-black p-3.5 rounded-xl shadow-md flex items-center justify-center gap-3 active:scale-95 transition cursor-pointer disabled:opacity-50"
          >
            {isGoogleLoading ? (
              <i className="fas fa-spinner fa-spin text-lg text-gray-700"></i>
            ) : (
              <>
                <svg className="w-5 h-5 flex-shrink-0" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span className="text-xs uppercase tracking-wider">Continue with Google</span>
              </>
            )}
          </button>
        </div>

        {/* Feature Badges */}
        <div className="mt-5 grid grid-cols-3 gap-2 text-center text-gray-400 text-[11px] py-3 px-2 bg-[#22222a]/50 rounded-2xl border border-white/5">
          <div className="flex flex-col items-center gap-1">
            <i className="fas fa-shield-halved text-emerald-400 text-sm"></i>
            <span className="font-bold text-gray-300">256-bit SSL</span>
          </div>
          <div className="flex flex-col items-center gap-1 border-x border-white/5">
            <i className="fas fa-lock text-amber-400 text-sm"></i>
            <span className="font-bold text-gray-300">Encrypted</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <i className="fas fa-bolt text-amber-400 text-sm"></i>
            <span className="font-bold text-gray-300">Instant bKash / Nagad</span>
          </div>
        </div>
      </div>

      {/* Footer Support */}
      <div className="px-5 pb-5 text-center">
        <button
          onClick={onOpenCsChat}
          className="text-gray-400 hover:text-amber-400 text-xs flex items-center justify-center gap-1.5 mx-auto transition"
        >
          <i className="fas fa-headset text-amber-400"></i>
          <span>Need help? Contact 24/7 Support</span>
        </button>
      </div>
    </div>
  );
};
