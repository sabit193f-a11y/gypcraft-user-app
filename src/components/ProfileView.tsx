import React, { useState } from 'react';
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  MessageCircle,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  GYPCRAFT_WHATSAPP_DISPLAY,
  PAYMENT_ARRANGEMENT_LABELS,
} from '../constants/catalog';
import type { StoreAccount } from '../types/models';
import { formatBDT, hashAppPin, isValidPin } from '../utils/ledger';
import { PWAInstallButton } from './PWAInstallButton';

interface ProfileViewProps {
  store: StoreAccount;
  isDemo: boolean;
  onSaveProfile: (updates: {
    storeName: string;
    ownerName: string;
    phone: string;
    address: string;
  }) => Promise<void>;
  onSavePin: (pinHash: string, pinEnabled: boolean) => Promise<void>;
  onSaveLogo: (file: File | null) => Promise<void>;
  onResetDemo?: () => void;
  onLockNow: () => void;
  onLogout: () => void;
}

export function ProfileView({
  store,
  isDemo,
  onSaveProfile,
  onSavePin,
  onSaveLogo,
  onResetDemo,
  onLockNow,
  onLogout,
}: ProfileViewProps) {
  const [storeName, setStoreName] = useState(store.storeName);
  const [ownerName, setOwnerName] = useState(store.ownerName);
  const [phone, setPhone] = useState(store.phone);
  const [address, setAddress] = useState(store.address);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [savingLogo, setSavingLogo] = useState(false);
  const [logoError, setLogoError] = useState('');
  const [logoPreviewFailed, setLogoPreviewFailed] = useState(false);

  // PIN form state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState('');

  const arrangement = PAYMENT_ARRANGEMENT_LABELS[store.paymentArrangement];
  const storeInitial = store.storeName.trim().split(/\\s+/)[0]?.charAt(0).toUpperCase() || 'S';

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoError('');
    setSavingLogo(true);
    try {
      await onSaveLogo(file);
      setLogoPreviewFailed(false);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to upload logo.');
    } finally {
      setSavingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    setLogoError('');
    setSavingLogo(true);
    try {
      await onSaveLogo(null);
      setLogoPreviewFailed(false);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to remove logo.');
    } finally {
      setSavingLogo(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    if (storeName.trim().length < 2) {
      setProfileError('Store name must be at least 2 characters.');
      return;
    }
    if (ownerName.trim().length < 2) {
      setProfileError('Owner name must be at least 2 characters.');
      return;
    }
    if (phone.trim().length < 6) {
      setProfileError('Enter a valid phone number.');
      return;
    }
    if (address.trim().length < 3) {
      setProfileError('Enter your store address.');
      return;
    }
    setSavingProfile(true);
    try {
      await onSaveProfile({
        storeName: storeName.trim(),
        ownerName: ownerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
      });
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleEnableOrUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError('');
    if (!isValidPin(newPin)) {
      setPinError('PIN must be exactly 6 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('PIN confirmation does not match.');
      return;
    }
    setSavingPin(true);
    try {
      const digest = await hashAppPin(newPin, store.storeId);
      await onSavePin(digest, true);
      setNewPin('');
      setConfirmPin('');
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Unable to update PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleDisablePin = async () => {
    setSavingPin(true);
    setPinError('');
    try {
      await onSavePin('', false);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Unable to disable PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-3 sm:space-y-6 max-w-3xl">
      <div className="flex items-center gap-3 sm:gap-4">
        <div className="w-11 h-11 rounded-full border border-[#DFC99B] bg-[#1B4332] overflow-hidden shrink-0 flex items-center justify-center">
          {store.logoUrl && !logoPreviewFailed ? (
            <img src={store.logoUrl} alt={`${store.storeName} logo`} className="w-full h-full object-contain bg-white" onError={() => setLogoPreviewFailed(true)} />
          ) : (
            <span className="text-lg font-bold text-white">{storeInitial}</span>
          )}
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-3xl font-semibold text-[#1A241E] truncate leading-tight">
            {store.storeName}
          </h1>
          <p className="text-xs sm:text-sm text-[#5A665F] truncate selectable-text">
            {store.ownerName} · {store.email}
          </p>
        </div>
      </div>

      {/* Payment Arrangement Card (Read-only for store owner) */}
      <section className="bg-[#F7F1E3]/70 border border-[#DFC99B] rounded-xl sm:rounded-2xl p-3.5 sm:p-5 space-y-1.5 sm:space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base sm:text-lg font-semibold text-[#1A241E]">
            Payment Arrangement
          </h2>
          <span className="text-[11px] sm:text-xs font-semibold text-[#7F5D1D]">
            Managed by GypCraft
          </span>
        </div>
        <p className="text-xs sm:text-sm font-semibold text-[#1B4332]">{arrangement.label}</p>
        <p className="text-[11px] sm:text-xs text-[#3F4A44] leading-relaxed">{arrangement.description}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] sm:text-xs text-[#5A665F] pt-0.5 tabular-nums">
          <span>Outstanding due: <strong className="text-[#1A241E]">{formatBDT(store.outstandingDue)}</strong></span>
          <span>Advance balance: <strong className="text-[#1A241E]">{formatBDT(store.advanceBalance)}</strong></span>
        </div>
      </section>

      {/* Edit Profile */}
      <section className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-3 sm:space-y-4">
        <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1A241E]">
          Store Profile
        </h2>

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3">
          <div className="w-16 h-16 rounded-xl overflow-hidden border border-[#DFC99B] bg-[#1B4332] flex items-center justify-center shrink-0">
            {store.logoUrl && !logoPreviewFailed ? (
              <img
                src={store.logoUrl}
                alt={`${store.storeName} logo`}
                className="w-full h-full object-contain bg-white"
                onError={() => setLogoPreviewFailed(true)}
              />
            ) : (
              <span className="text-2xl font-bold text-white">{storeInitial}</span>
            )}
          </div>
          <div className="flex-1 min-w-[150px]">
            <p className="text-sm font-semibold text-[#1A241E]">Store Logo</p>
            <p className="text-xs text-[#5A665F] mt-0.5">Upload a PNG, JPG, WEBP, or GIF (max 2 MB).</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <label className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg bg-[#1B4332] text-white text-xs font-semibold cursor-pointer ${savingLogo || isDemo ? 'opacity-50 pointer-events-none' : ''}`}>
                {savingLogo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ImagePlus className="w-3.5 h-3.5" />}
                {store.logoUrl ? 'Change Logo' : 'Upload Logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => void handleLogoChange(e)}
                  disabled={savingLogo || isDemo}
                  className="sr-only"
                />
              </label>
              {store.logoUrl && (
                <button
                  type="button"
                  onClick={() => void handleRemoveLogo()}
                  disabled={savingLogo || isDemo}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg border border-[#E5B9B0] text-[#8B2E1E] text-xs font-semibold disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>
        {logoError && <p role="alert" className="text-xs text-[#8B2E1E]">{logoError}</p>}
        {isDemo && <p className="text-xs text-[#7F5D1D]">Logo upload is available for registered stores.</p>}

        {profileError && (
          <div role="alert" className="rounded-xl bg-[#FDF2F0] border border-[#F2C7BF] p-2.5 sm:p-3 flex items-start gap-2 text-xs sm:text-sm text-[#7A271A]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{profileError}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-4">
            <div className="space-y-1">
              <label htmlFor="prof-store-name" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                Store Name
              </label>
              <input
                id="prof-store-name"
                type="text"
                maxLength={100}
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-owner-name" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                Owner Name
              </label>
              <input
                id="prof-owner-name"
                type="text"
                maxLength={100}
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-phone" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
                Phone Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                maxLength={24}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
              />
            </div>

            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#1A241E]">
                <MessageCircle className="w-3.5 h-3.5 text-[#1B4332]" />
                GypCraft WhatsApp Orders
              </p>
              <div className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#E5DDD0] bg-[#F2ECE1]/60 px-3 sm:px-3.5 font-mono text-sm text-[#3F4A44] flex items-center selectable-text">
                {GYPCRAFT_WHATSAPP_DISPLAY}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-address" className="block text-xs sm:text-sm font-medium text-[#1A241E]">
              Store Address
            </label>
            <input
              id="prof-address"
              type="text"
              maxLength={250}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 text-sm text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] sm:min-h-[46px] px-5 sm:px-6 rounded-xl bg-[#1B4332] text-white text-sm font-semibold hover:bg-[#133024] disabled:opacity-50 transition-colors"
          >
            {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Profile
          </button>
        </form>
      </section>

      {/* 6-Digit App PIN Security */}
      <section className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-3 sm:space-y-4">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1A241E] flex items-center gap-1.5 sm:gap-2">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#1B4332]" />
              6-Digit App PIN
            </h2>
            <p className="text-[11px] sm:text-xs text-[#5A665F] mt-0.5">
              Optional quick lock stored securely as a salted SHA-256 hash — never as plain text.
            </p>
          </div>
          <span className={`text-xs font-semibold shrink-0 ${store.pinEnabled ? 'text-[#1B4332]' : 'text-[#5A665F]'}`}>
            {store.pinEnabled ? 'Active' : 'Off'}
          </span>
        </div>

        {pinError && (
          <div role="alert" className="rounded-xl bg-[#FDF2F0] border border-[#F2C7BF] p-2.5 sm:p-3 text-xs sm:text-sm text-[#7A271A]">
            {pinError}
          </div>
        )}

        <form onSubmit={handleEnableOrUpdatePin} className="grid grid-cols-2 gap-2.5 sm:gap-3">
          <div className="space-y-1">
            <label htmlFor="pin-new" className="block text-[11px] sm:text-xs font-medium text-[#1A241E]">
              {store.pinEnabled ? 'New 6-Digit PIN' : 'Set 6-Digit PIN'}
            </label>
            <input
              id="pin-new"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 font-mono text-base tracking-[0.28em] sm:tracking-[0.35em] text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="pin-confirm" className="block text-[11px] sm:text-xs font-medium text-[#1A241E]">
              Confirm PIN
            </label>
            <input
              id="pin-confirm"
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="••••••"
              className="w-full min-h-[40px] sm:min-h-[44px] rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] px-3 sm:px-3.5 font-mono text-base tracking-[0.28em] sm:tracking-[0.35em] text-[#1A241E] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/25"
            />
          </div>
          <div className="col-span-2 flex flex-wrap gap-2 sm:gap-2.5 pt-0.5 sm:pt-1">
            <button
              type="submit"
              disabled={savingPin}
              className="inline-flex items-center justify-center gap-1.5 sm:gap-2 min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 rounded-xl bg-[#1B4332] text-white text-xs sm:text-sm font-semibold hover:bg-[#133024] disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              {store.pinEnabled ? 'Update PIN' : 'Enable 6-Digit PIN'}
            </button>
            {store.pinEnabled && (
              <>
                <button
                  type="button"
                  onClick={onLockNow}
                  className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] text-xs sm:text-sm font-semibold text-[#1A241E] hover:bg-[#F2ECE1]"
                >
                  Lock App Now
                </button>
                <button
                  type="button"
                  disabled={savingPin}
                  onClick={() => void handleDisablePin()}
                  className="min-h-[40px] sm:min-h-[44px] px-3.5 sm:px-4 rounded-xl border border-[#F2C7BF] text-xs sm:text-sm font-semibold text-[#8B2E1E] hover:bg-[#FDF2F0]"
                >
                  Disable PIN
                </button>
              </>
            )}
          </div>
        </form>
      </section>

      {/* Install & Account Actions */}
      <section className="bg-white border border-[#E5DDD0] rounded-xl sm:rounded-2xl p-3.5 sm:p-5 space-y-2.5 sm:space-y-3">
        <PWAInstallButton />
        {isDemo && onResetDemo && (
          <button
            type="button"
            onClick={onResetDemo}
            className="w-full min-h-[42px] sm:min-h-[46px] rounded-xl border border-[#DFC99B] bg-[#F7F1E3] text-[#7F5D1D] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#efe6d2]"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Demo Sample Data
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[42px] sm:min-h-[46px] rounded-xl border border-[#F2C7BF] bg-white text-[#8B2E1E] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#FDF2F0] transition-colors"
        >
          <LogOut className="w-4 h-4" />
          {isDemo ? 'Exit Demo Preview' : 'Sign Out'}
        </button>
      </section>
    </div>
  );
}
