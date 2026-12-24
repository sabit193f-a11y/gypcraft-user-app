import { useState } from 'react';
import { Lock, Delete, LogOut, AlertCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { hashAppPin } from '../utils/ledger';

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

  const verify = async (next: string) => {
    setChecking(true);
    setError('');
    try {
      const candidateHash = await hashAppPin(next, salt);
      if (candidateHash === expectedPinHash) {
        onUnlock();
      } else {
        setError('Incorrect 6-digit PIN. Please try again.');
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
    if (checking || digits.length >= 6) return;
    const next = digits + digit;
    setDigits(next);
    setError('');
    if (next.length === 6) {
      void verify(next);
    }
  };

  const handleBackspace = () => {
    if (checking || digits.length === 0) return;
    setDigits((prev) => prev.slice(0, -1));
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col items-center justify-center px-6 py-10">
      <div className="w-full max-w-sm bg-white border border-[#E5DDD0] rounded-3xl p-7 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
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

        {error && (
          <div role="alert" className="flex items-center justify-center gap-1.5 text-xs font-medium text-[#8B2E1E]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              disabled={checking}
              onClick={() => handlePress(num)}
              className="h-14 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-xl font-semibold text-[#1A241E] tabular-nums hover:bg-[#F2ECE1] active:bg-[#E8F0EC] transition-colors"
            >
              {num}
            </button>
          ))}
          <div className="h-14 flex items-center justify-center text-[#B68D40]" aria-hidden="true">
            <Lock className="w-5 h-5" />
          </div>
          <button
            type="button"
            disabled={checking}
            onClick={() => handlePress('0')}
            className="h-14 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-xl font-semibold text-[#1A241E] tabular-nums hover:bg-[#F2ECE1] active:bg-[#E8F0EC] transition-colors"
          >
            0
          </button>
          <button
            type="button"
            disabled={checking}
            onClick={handleBackspace}
            aria-label="Delete last digit"
            className="h-14 rounded-2xl bg-[#FAF7F2] border border-[#E5DDD0] text-[#1A241E] flex items-center justify-center hover:bg-[#F2ECE1] active:bg-[#E8F0EC] transition-colors"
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
