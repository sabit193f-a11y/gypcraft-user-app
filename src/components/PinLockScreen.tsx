import { useEffect, useState } from 'react';
import { Lock, Delete, LogOut, AlertCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { hashAppPin } from '../utils/ledger';

const MAX_PIN_ATTEMPTS = 5;
const COOLDOWN_SECONDS = 30;

interface PinLockScreenProps {
  storeName: string;
  ownerName: string;
  salt: string;
  expectedPinHash: string;
  onUnlock: () => void;
  onRecoverLogout: () => void;
}

export function PinLockScreen({
  storeName,
  ownerName,
  salt,
  expectedPinHash,
  onUnlock,
  onRecoverLogout,
}: PinLockScreenProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const verify = async (next: string) => {
    if (cooldown > 0) return;
    setChecking(true);
    setError('');
    try {
      const candidateHash = await hashAppPin(next, salt);
      if (candidateHash === expectedPinHash) {
        setAttempts(0);
        onUnlock();
      } else {
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        if (nextAttempts >= MAX_PIN_ATTEMPTS) {
          setCooldown(COOLDOWN_SECONDS);
          setAttempts(0);
          setError(`Too many wrong attempts. Try again in ${COOLDOWN_SECONDS}s or sign out.`);
        } else {
          setError(`Incorrect 6-digit PIN (${MAX_PIN_ATTEMPTS - nextAttempts} attempts left).`);
        }
        setDigits('');
      }
    } catch {
      setError('Unable to verify PIN right now.');
      setDigits('');
    } finally {
      setChecking(false);
    }
  };

  const handlePress = (digit: string) => {
    if (checking || cooldown > 0 || digits.length >= 6) return;
    const next = digits + digit;
    setDigits(next);
    setError('');
    if (next.length === 6) {
      void verify(next);
    }
  };

  const handleBackspace = () => {
    if (checking || cooldown > 0 || digits.length === 0) return;
    setDigits((prev) => prev.slice(0, -1));
    setError('');
  };

  return (
    <div className="min-h-dvh bg-[#FAF7F2] flex flex-col items-center justify-center px-4 pt-[calc(1.5rem+env(safe-area-inset-top,0px))] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-[calc(2.5rem+env(safe-area-inset-top,0px))] sm:pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))]">
      <div className="w-full max-w-sm bg-white border border-[#E5DDD0] rounded-2xl sm:rounded-3xl p-5 sm:p-7 text-center space-y-4 sm:space-y-6">
        <div className="flex flex-col items-center gap-2 sm:gap-3">
          <BrandLogo size="md" />
          <div>
            <p className="text-xs font-medium text-[#5A665F]">{storeName}</p>
            <h1 className="font-display text-2xl font-semibold text-[#1A241E] mt-0.5">
              Enter 6-Digit PIN
            </h1>
            <p className="text-xs text-[#5A665F] mt-1">Signed in as {ownerName}</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 py-2" aria-label={`Entered ${digits.length} of 6 digits`}>
          {Array.from({ length: 6 }).map((_, idx) => (
            <span
              key={idx}
              className={`w-3.5 h-3.5 rounded-full border transition-colors ${
                idx < digits.length
                  ? 'bg-[#1B4332] border-[#1B4332]'
                  : 'bg-[#FAF7F2] border-[#C9BFA9]'
              }`}
            />
          ))}
        </div>

        {(error || cooldown > 0) && (
          <div role="alert" className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#8B2E1E]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {cooldown > 0
                ? `Too many wrong attempts. Try again in ${cooldown}s or sign out.`
                : error}
            </span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              disabled={checking || cooldown > 0}
              onClick={() => handlePress(num)}
              className="h-14 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-xl font-semibold text-[#1A241E] tabular-nums hover:bg-[#F2ECE1] active:bg-[#E8F0EC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
            >
              {num}
            </button>
          ))}
          <div className="h-14 flex items-center justify-center text-[#B68D40]" aria-hidden="true">
            <Lock className="w-5 h-5" />
          </div>
          <button
            type="button"
            disabled={checking || cooldown > 0}
            onClick={() => handlePress('0')}
            className="h-14 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-xl font-semibold text-[#1A241E] tabular-nums hover:bg-[#F2ECE1] active:bg-[#E8F0EC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            0
          </button>
          <button
            type="button"
            disabled={checking || cooldown > 0}
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="h-14 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-[#1A241E] flex items-center justify-center hover:bg-[#F2ECE1] active:bg-[#E8F0EC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onRecoverLogout}
          className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#5A665F] hover:text-[#1B4332] transition-colors min-h-[40px]"
        >
          <LogOut className="w-3.5 h-3.5" />
          Forgot PIN? Sign out & recover with account
        </button>
      </div>
    </div>
  );
}
