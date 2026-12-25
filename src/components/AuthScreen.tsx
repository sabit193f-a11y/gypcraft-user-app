import React, { useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { AlertCircle, ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, Store } from 'lucide-react';
import { auth } from '../services/firebase';
import { initializeNewStoreAccount, trackStoreInit } from '../services/storeService';
import { validateRegistrationFields } from '../utils/ledger';
import { BrandLogo } from './BrandLogo';
import { GYPCRAFT_CATALOG } from '../constants/catalog';
import { ProductImage } from './ProductImage';

type AuthMode = 'login' | 'register' | 'forgot';

interface AuthScreenProps {
  onEnterDemo: () => void;
  onAuthComplete: () => void;
}

function readableAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const msg = err instanceof Error ? err.message : '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled yet in Firebase Console. Please enable Email/Password under Authentication → Sign-in method, or use Google Sign-In below.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Email or password is incorrect. Please check and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account already exists with this email. Please sign in instead.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters long.';
  }
  if (code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in window was closed before completing.';
  }
  if (code === 'auth/popup-blocked' || code === 'auth/cancelled-popup-request') {
    return 'Pop-up blocked by your browser. Allow pop-ups for this site or sign in with email and password.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return msg || 'Authentication failed. Please try again.';
}

export function AuthScreen({ onEnterDemo, onAuthComplete }: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Login / Forgot fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register extra fields
  const [storeName, setStoreName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim() || !password) {
      setError('Enter both your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      setPassword('');
      onAuthComplete();
    } catch (err) {
      setError(readableAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    const validationErr = validateRegistrationFields({
      storeName,
      ownerName,
      email,
      phone,
      address,
      password,
    });
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setBusy(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: ownerName.trim() });
      await trackStoreInit(
        cred.user.uid,
        initializeNewStoreAccount({
          uid: cred.user.uid,
          storeName,
          ownerName,
          email: email.trim(),
          phone,
          address,
        })
      );
      setPassword('');
      onAuthComplete();
    } catch (err) {
      setError(readableAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Enter the email address registered to your store.');
      return;
    }
    setBusy(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setNotice('Password reset instructions have been sent to your email.');
    } catch (err) {
      setError(readableAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      const provider = new GoogleAuthProvider();
      const cred = await signInWithPopup(auth, provider);
      await trackStoreInit(
        cred.user.uid,
        initializeNewStoreAccount({
          uid: cred.user.uid,
          storeName: cred.user.displayName ? `${cred.user.displayName}'s Store` : 'GypCraft Partner Store',
          ownerName: cred.user.displayName || 'Store Owner',
          email: cred.user.email || '',
          phone: 'Not set',
          address: 'Update address in Profile',
        })
      );
      onAuthComplete();
    } catch (err) {
      setError(readableAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#FAF7F2] flex flex-col lg:flex-row">
      {/* Desktop Brand Showcase Panel */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[48%] bg-[#1B4332] text-[#FAF7F2] flex-col justify-between p-12 relative overflow-hidden">
        <div className="flex items-center gap-3.5">
          <BrandLogo size="md" />
          <span className="font-display text-2xl font-semibold tracking-tight text-[#FAF7F2]">
            GypCraft
          </span>
        </div>

        <div className="space-y-8 my-auto py-8 max-w-lg">
          <div className="space-y-3">
            <p className="text-sm font-medium text-[#DFC99B]">Retail Partner Portal</p>
            <h1 className="font-display text-4xl xl:text-5xl font-semibold leading-[1.15] text-balance text-white">
              Simple stock & wholesale ledger for your shop.
            </h1>
            <p className="text-[#D4E2DA] text-base leading-relaxed">
              Track your 11 GypCraft product lines, submit sales and damaged items in seconds, view confirmed payments, and send restock orders directly on WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[GYPCRAFT_CATALOG[0], GYPCRAFT_CATALOG[6], GYPCRAFT_CATALOG[9]].map((item) => (
              <div key={item.id} className="rounded-2xl overflow-hidden bg-[#133024] border border-white/10">
                <div className="aspect-square">
                  <ProductImage src={item.imagePath} alt={item.name} />
                </div>
                <div className="px-2.5 py-2">
                  <p className="text-xs font-medium text-[#FAF7F2] truncate">{item.name}</p>
                  <p className="text-xs font-mono text-[#DFC99B] tabular-nums">৳{item.wholesalePrice}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#BFD3C7]">
          <span>11 Wholesale Categories</span>
          <span aria-hidden="true">·</span>
          <span>Secure Multi-Store Ledger</span>
          <span aria-hidden="true">·</span>
          <span>WhatsApp Restock</span>
        </div>
      </aside>

      {/* Main Auth Form Area */}
      <main className="flex-1 flex flex-col items-center justify-center px-3.5 py-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:py-8 lg:px-12">
        <div className="w-full max-w-md space-y-3.5 sm:space-y-6">
          <div className="flex flex-col items-center text-center gap-2 lg:hidden">
            <BrandLogo size="md" />
            <div>
              <h1 className="font-display text-2xl font-semibold text-[#1B4332] leading-tight">
                GypCraft Store Owner
              </h1>
              <p className="text-xs text-[#5A665F] mt-0.5">
                Wholesale stock, sales, dues & restock ordering
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#E5DDD0] rounded-2xl sm:rounded-3xl p-4 sm:p-8 space-y-3.5 sm:space-y-5">
            {mode !== 'forgot' ? (
              <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2ECE1] rounded-xl" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => { setMode('login'); setPassword(''); setError(''); setNotice(''); }}
                  className={`min-h-[38px] sm:min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === 'login'
                      ? 'bg-white text-[#1B4332] shadow-xs'
                      : 'text-[#5A665F] hover:text-[#1A241E]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => { setMode('register'); setPassword(''); setError(''); setNotice(''); }}
                  className={`min-h-[38px] sm:min-h-[42px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                    mode === 'register'
                      ? 'bg-white text-[#1B4332] shadow-xs'
                      : 'text-[#5A665F] hover:text-[#1A241E]'
                  }`}
                >
                  Register Store
                </button>
              </div>
            ) : (
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => { setMode('login'); setPassword(''); setError(''); setNotice(''); }}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B4332] hover:underline min-h-[36px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Sign In
                </button>
                <h2 className="font-display text-2xl font-semibold text-[#1A241E]">
                  Reset Password
                </h2>
                <p className="text-sm text-[#5A665F]">
                  Enter your store email and we will send a recovery link.
                </p>
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-xl bg-[#FDF2F0] border border-[#F2C7BF] p-3.5 flex items-start gap-2.5 text-sm text-[#7A271A]">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="leading-snug">{error}</span>
              </div>
            )}

            {notice && (
              <div role="status" className="rounded-xl bg-[#E8F0EC] border border-[#BFD5CA] p-3.5 flex items-start gap-2.5 text-sm text-[#1B4332]">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="leading-snug">{notice}</span>
              </div>
            )}

            {mode === 'login' && (
              <form key="login" onSubmit={handleLogin} className="space-y-3 sm:space-y-4 gc-fade-in">
                <div className="space-y-1 sm:space-y-1.5">
                  <label htmlFor="login-email" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="shop@example.com"
                    className="w-full min-h-[42px] sm:min-h-[46px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-base text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                  />
                </div>

                <div className="space-y-1 sm:space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => { setMode('forgot'); setError(''); setNotice(''); }}
                      className="text-xs font-semibold text-[#1B4332] hover:underline"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[42px] sm:min-h-[46px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] pl-3 sm:pl-3.5 pr-11 text-base text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#5A665F] hover:text-[#1A241E]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] sm:min-h-[48px] rounded-xl bg-[#1B4332] text-white text-sm sm:text-base font-semibold hover:bg-[#133024] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Sign In to Store
                </button>
              </form>
            )}

            {mode === 'register' && (
              <form key="register" onSubmit={handleRegister} className="space-y-2.5 sm:space-y-3.5 gc-fade-in">
                <div className="space-y-0.5 sm:space-y-1">
                  <label htmlFor="reg-store-name" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                    Store Name
                  </label>
                  <input
                    id="reg-store-name"
                    type="text"
                    required
                    maxLength={100}
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Heritage Home Decor"
                    className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                  />
                </div>

                <div className="space-y-0.5 sm:space-y-1">
                  <label htmlFor="reg-owner-name" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                    Owner Name
                  </label>
                  <input
                    id="reg-owner-name"
                    type="text"
                    required
                    maxLength={100}
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Your full name"
                    className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
                  <div className="space-y-0.5 sm:space-y-1">
                    <label htmlFor="reg-email" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      maxLength={120}
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="owner@shop.com"
                      className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                    />
                  </div>
                  <div className="space-y-0.5 sm:space-y-1">
                    <label htmlFor="reg-phone" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                      Phone Number
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      maxLength={24}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01XXXXXXXXX"
                      className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                    />
                  </div>
                </div>

                <div className="space-y-0.5 sm:space-y-1">
                  <label htmlFor="reg-address" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                    Store Address
                  </label>
                  <input
                    id="reg-address"
                    type="text"
                    required
                    maxLength={250}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Road, area, city"
                    className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                  />
                </div>

                <div className="space-y-0.5 sm:space-y-1">
                  <label htmlFor="reg-password" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] pl-3 sm:pl-3.5 pr-11 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center text-[#5A665F]"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[44px] sm:min-h-[48px] rounded-xl bg-[#1B4332] text-white text-sm sm:text-base font-semibold hover:bg-[#133024] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create Store Account
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form key="forgot" onSubmit={handleForgot} className="space-y-4 gc-fade-in">
                <div className="space-y-1.5">
                  <label htmlFor="forgot-email" className="block text-sm font-medium text-[#1A241E]">
                    Email Address
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="shop@example.com"
                    className="w-full min-h-[46px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3.5 text-base text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25 focus:border-[#1B4332]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full min-h-[48px] rounded-xl bg-[#1B4332] text-white text-base font-semibold hover:bg-[#133024] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  Send Reset Link
                </button>
              </form>
            )}

            {mode !== 'forgot' && (
              <>
                <div className="flex items-center gap-3 text-xs text-[#7D8780]">
                  <span className="h-px flex-1 bg-[#E5DDD0]" />
                  <span>or continue with</span>
                  <span className="h-px flex-1 bg-[#E5DDD0]" />
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogleSignIn}
                  className="w-full min-h-[46px] rounded-xl border border-[#D8CEBE] bg-white text-[#1A241E] text-sm font-semibold hover:bg-[#FAF7F2] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  </svg>
                  Continue with Google
                </button>
              </>
            )}
          </div>

          <div className="rounded-xl sm:rounded-2xl border border-[#DFC99B] bg-[#F7F1E3]/70 p-3 sm:p-4 flex items-center justify-between gap-2.5 sm:gap-3">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-semibold text-[#1A241E]">Preview with sample data</p>
              <p className="text-[11px] sm:text-xs text-[#5A665F]">Try sales, damage & WhatsApp restock.</p>
            </div>
            <button
              type="button"
              onClick={onEnterDemo}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl bg-white border border-[#C9A45C] text-xs font-semibold text-[#1B4332] hover:bg-[#FAF7F2] whitespace-nowrap shrink-0 min-h-[36px] sm:min-h-[40px]"
            >
              <Store className="w-3.5 h-3.5" />
              Try Demo
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
