import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User } from 'firebase/auth';
import {
  Bell,
  Clock,
  ClipboardCheck,
  Home,
  Loader2,
  Package,
  Truck,
  User as UserIcon,
} from 'lucide-react';
import { GYPCRAFT_CATALOG, GYPCRAFT_WHATSAPP_NUMBER } from './constants/catalog';
import { auth, testConnection } from './services/firebase';
import { sendOwnerPushEvent } from './services/messaging';
import {
  createCorrectionRequest,
  fetchCatalogWithFallback,
  getPendingStoreInit,
  initializeNewStoreAccount,
  logRestockOrderDraft,
  markNotificationRead,
  recordDamageTransaction,
  recordSaleTransaction,
  subscribeStoreData,
  updateStoreFcmToken,
  updateStorePin,
  updateStoreProfile,
} from './services/storeService';
import {
  loadDemoState,
  resetDemoState,
  saveDemoState,
  type DemoStoreState,
} from './services/demoData';
import type {
  CatalogProduct,
  CorrectionRequest,
  ProductWithStock,
  RestockOrder,
  StoreAccount,
  StoreInventoryItem,
  StoreNotification,
  StorePayment,
  StoreTransaction,
} from './types/models';
import { calculateDamageImpact, calculateSaleImpact, formatBDT } from './utils/ledger';
import { AuthScreen } from './components/AuthScreen';
import { BrandLogo } from './components/BrandLogo';
import { DamageModal } from './components/DamageModal';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HistoryView } from './components/HistoryView';
import { CorrectionRequestsView } from './components/CorrectionRequestsView';
import { NotificationsView } from './components/NotificationsView';
import { OfflineBanner } from './components/OfflineBanner';
import { PinLockScreen } from './components/PinLockScreen';
import { ProductsView } from './components/ProductsView';
import { ProfileView } from './components/ProfileView';
import { StoreInitial } from './components/StoreInitial';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RestockView } from './components/RestockView';
import { SellModal } from './components/SellModal';
import { Toast, type ToastMessage } from './components/Toast';

type NavTab = 'home' | 'products' | 'history' | 'corrections' | 'notifications' | 'profile';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'history', label: 'History', icon: Clock },
  { id: 'corrections', label: 'Corrections', icon: ClipboardCheck },
  { id: 'notifications', label: 'Alerts', icon: Bell },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isDemo, setIsDemo] = useState(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('demo') === '1';
  });

  const [demoState, setDemoState] = useState<DemoStoreState>(() => loadDemoState());
  const [catalog, setCatalog] = useState<CatalogProduct[]>([...GYPCRAFT_CATALOG]);

  // Live Firestore store data
  const [store, setStore] = useState<StoreAccount | null>(null);
  const [inventory, setInventory] = useState<StoreInventoryItem[]>([]);
  const [transactions, setTransactions] = useState<StoreTransaction[]>([]);
  const [payments, setPayments] = useState<StorePayment[]>([]);
  const [notifications, setNotifications] = useState<StoreNotification[]>([]);
  const [orders, setOrders] = useState<RestockOrder[]>([]);
  const [correctionRequests, setCorrectionRequests] = useState<CorrectionRequest[]>([]);
  const [dataLoading, setDataLoading] = useState(false);

  // Navigation & overlays
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [showRestock, setShowRestock] = useState(false);
  const [sellProductId, setSellProductId] = useState<string | null | undefined>(undefined);
  const [damageProductId, setDamageProductId] = useState<string | null | undefined>(undefined);
  const [pinLocked, setPinLocked] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((tone: 'success' | 'error', text: string) => {
    setToast({ id: `${Date.now()}`, tone, text });
  }, []);

  const handleOrderPrepared = useCallback(() => {
    showToast('success', 'Order message prepared. Please send it on WhatsApp.');
  }, [showToast]);

  const lastUidRef = useRef<string | null>(null);

  const clearAccountState = useCallback(() => {
    setStore(null);
    setInventory([]);
    setTransactions([]);
    setPayments([]);
    setNotifications([]);
    setOrders([]);
    setCorrectionRequests([]);
    setCatalog([...GYPCRAFT_CATALOG]);
    setActiveTab('home');
    setShowRestock(false);
    setSellProductId(undefined);
    setDamageProductId(undefined);
    setPinLocked(false);
    setToast(null);
  }, []);

  // Boot Firebase connection check + auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      if (nextUid !== lastUidRef.current) {
        clearAccountState();
        lastUidRef.current = nextUid;
      }
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        setIsDemo(false);
        // Strip demo query flag so a real signed-in session never shows sample mode
        if (typeof window !== 'undefined' && window.location.search.includes('demo=1')) {
          const url = new URL(window.location.href);
          url.searchParams.delete('demo');
          window.history.replaceState({}, '', url.pathname + url.search + url.hash);
        }
      }
    });
    return unsub;
  }, [clearAccountState]);

  // Load Firestore catalog & subscribe store data when authenticated
  useEffect(() => {
    if (!authReady || !firebaseUser || isDemo) {
      setDataLoading(false);
      return;
    }

    let cancelled = false;
    let unsubscribeStore: (() => void) | null = null;
    clearAccountState();
    setDataLoading(true);

    const start = async () => {
      try {
        const remoteCatalog = await fetchCatalogWithFallback();
        if (!cancelled) setCatalog(remoteCatalog);

        // If AuthScreen email/Google registration is actively creating this store doc,
        // wait for it instead of racing with placeholder profile values.
        const inFlightInit = getPendingStoreInit(firebaseUser.uid);
        if (inFlightInit) {
          await inFlightInit;
        } else {
          await initializeNewStoreAccount({
            uid: firebaseUser.uid,
            storeName: firebaseUser.displayName ? `${firebaseUser.displayName}'s Store` : 'GypCraft Partner Store',
            ownerName: firebaseUser.displayName || 'Store Owner',
            email: firebaseUser.email || '',
            phone: 'Not set',
            address: 'Update address in Profile',
          });
        }

        if (cancelled) return;
        void sendOwnerPushEvent('registration', firebaseUser.uid);
        let firstLoad = true;
        unsubscribeStore = subscribeStoreData(firebaseUser.uid, {
          onStore: (s) => {
            if (cancelled) return;
            // Defense-in-depth: never accept a store document belonging to another UID
            if (s && (s.storeId !== firebaseUser.uid || s.ownerUid !== firebaseUser.uid)) {
              setStore(null);
              setDataLoading(false);
              return;
            }
            setStore(s);
            if (firstLoad && s?.pinEnabled && s.pinHash) {
              setPinLocked(true);
            }
            firstLoad = false;
            setDataLoading(false);
          },
          onInventory: (items) => {
            if (!cancelled) setInventory(items.filter((i) => i.storeId === firebaseUser.uid));
          },
          onTransactions: (items) => {
            if (!cancelled) setTransactions(items.filter((i) => i.storeId === firebaseUser.uid));
          },
          onPayments: (items) => {
            if (!cancelled) setPayments(items.filter((i) => i.storeId === firebaseUser.uid));
          },
          onNotifications: (items) => {
            if (!cancelled) setNotifications(items.filter((i) => i.storeId === firebaseUser.uid));
          },
          onOrders: (items) => {
            if (!cancelled) setOrders(items.filter((i) => i.storeId === firebaseUser.uid));
          },
          onCorrectionRequests: (items) => {
            if (!cancelled) setCorrectionRequests(items.filter((i) => i.storeId === firebaseUser.uid));
          },
        });
      } catch (err) {
        if (!cancelled) {
          setDataLoading(false);
          showToast('error', err instanceof Error ? err.message : 'Failed to load store data.');
        }
      }
    };

    void start();
    return () => {
      cancelled = true;
      if (unsubscribeStore) unsubscribeStore();
    };
  }, [authReady, firebaseUser, isDemo, showToast, clearAccountState]);

  // Persist demo state whenever changed
  useEffect(() => {
    if (isDemo) {
      saveDemoState(demoState);
    }
  }, [isDemo, demoState]);

  const matchedLiveStore =
    firebaseUser && store && store.storeId === firebaseUser.uid && store.ownerUid === firebaseUser.uid
      ? store
      : null;

  const activeStore = isDemo ? demoState.store : matchedLiveStore;
  const activeInventory = isDemo ? demoState.inventory : matchedLiveStore ? inventory : [];
  const activeTransactions = isDemo ? demoState.transactions : matchedLiveStore ? transactions : [];
  const activePayments = isDemo ? demoState.payments : matchedLiveStore ? payments : [];
  const activeNotifications = isDemo ? demoState.notifications : matchedLiveStore ? notifications : [];

  const productsWithStock: ProductWithStock[] = useMemo(() => {
    const invMap = new Map(activeInventory.map((i) => [i.productId, i]));
    return catalog.map((p) => {
      const inv = invMap.get(p.id);
      return {
        ...p,
        currentStock: inv?.currentStock ?? 0,
        totalSupplied: inv?.totalSupplied ?? 0,
        totalSold: inv?.totalSold ?? 0,
        totalDamaged: inv?.totalDamaged ?? 0,
      };
    });
  }, [catalog, activeInventory]);

  const unreadCount = useMemo(
    () => activeNotifications.filter((n) => !n.read).length,
    [activeNotifications]
  );

  // Handlers
  const handleSellSubmit = async (params: {
    product: ProductWithStock;
    quantity: number;
    idempotencyKey: string;
  }) => {
    if (isDemo) {
      const calc = calculateSaleImpact({
        quantity: params.quantity,
        unitPrice: params.product.wholesalePrice,
        availableStock: params.product.currentStock,
        paymentArrangement: demoState.store.paymentArrangement,
        currentOutstandingDue: demoState.store.outstandingDue,
        currentAdvanceBalance: demoState.store.advanceBalance,
      });
      if (!calc.ok) throw new Error(calc.error);

      setDemoState((prev) => {
        if (prev.transactions.some((t) => t.id === params.idempotencyKey)) return prev;
        return {
          ...prev,
          store: {
            ...prev.store,
            totalStock: Math.max(0, prev.store.totalStock - params.quantity),
            totalSold: prev.store.totalSold + params.quantity,
            totalSalesAmount: prev.store.totalSalesAmount + calc.totalAmount,
            outstandingDue: calc.newOutstandingDue,
            advanceBalance: calc.newAdvanceBalance,
            updatedAt: new Date(),
          },
          inventory: prev.inventory.map((i) =>
            i.productId === params.product.id
              ? { ...i, currentStock: calc.newStock, totalSold: i.totalSold + params.quantity, updatedAt: new Date() }
              : i
          ),
          transactions: [
            {
              id: params.idempotencyKey,
              storeId: prev.store.storeId,
              type: 'sale',
              productId: params.product.id,
              productName: params.product.name,
              quantity: params.quantity,
              unitPrice: params.product.wholesalePrice,
              totalAmount: calc.totalAmount,
              dueDelta: calc.dueDelta,
              advanceUsed: calc.advanceUsed,
              paymentArrangement: prev.store.paymentArrangement,
              note: '',
              createdBy: prev.store.storeId,
              createdAt: new Date(),
            },
            ...prev.transactions,
          ],
        };
      });
      showToast(
        'success',
        `Sale recorded: ${params.quantity} × ${params.product.name} (${formatBDT(calc.totalAmount)}).`
      );
      return;
    }

    if (!firebaseUser) return;
    const res = await recordSaleTransaction({
      storeId: firebaseUser.uid,
      product: params.product,
      quantity: params.quantity,
      idempotencyKey: params.idempotencyKey,
    });
    showToast(
      'success',
      `Sale recorded: ${params.quantity} × ${params.product.name} (${formatBDT(res.totalAmount)}).`
    );
  };

  const handleDamageSubmit = async (params: {
    product: ProductWithStock;
    quantity: number;
    note: string;
    idempotencyKey: string;
  }) => {
    if (isDemo) {
      const calc = calculateDamageImpact(
        params.quantity,
        params.product.currentStock,
        params.product.totalDamaged
      );
      if (!calc.ok) throw new Error(calc.error);

      setDemoState((prev) => {
        if (prev.transactions.some((t) => t.id === params.idempotencyKey)) return prev;
        return {
          ...prev,
          store: {
            ...prev.store,
            totalStock: Math.max(0, prev.store.totalStock - params.quantity),
            totalDamaged: prev.store.totalDamaged + params.quantity,
            updatedAt: new Date(),
          },
          inventory: prev.inventory.map((i) =>
            i.productId === params.product.id
              ? { ...i, currentStock: calc.newStock, totalDamaged: calc.newTotalDamaged, updatedAt: new Date() }
              : i
          ),
          transactions: [
            {
              id: params.idempotencyKey,
              storeId: prev.store.storeId,
              type: 'damage',
              productId: params.product.id,
              productName: params.product.name,
              quantity: params.quantity,
              unitPrice: params.product.wholesalePrice,
              totalAmount: 0,
              dueDelta: 0,
              advanceUsed: 0,
              paymentArrangement: prev.store.paymentArrangement,
              note: params.note,
              createdBy: prev.store.storeId,
              createdAt: new Date(),
            },
            ...prev.transactions,
          ],
        };
      });
      showToast('success', `Reported ${params.quantity} damaged ${params.product.name}.`);
      return;
    }

    if (!firebaseUser) return;
    await recordDamageTransaction({
      storeId: firebaseUser.uid,
      product: params.product,
      quantity: params.quantity,
      note: params.note,
      idempotencyKey: params.idempotencyKey,
    });
    showToast('success', `Reported ${params.quantity} damaged ${params.product.name}.`);
  };

  const handleLogRestockDraft = async (params: {
    itemsSummary: string;
    totalUnits: number;
    estimatedTotal: number;
  }) => {
    if (isDemo) {
      const order: RestockOrder = {
        id: `demo_ord_${Date.now()}`,
        storeId: demoState.store.storeId,
        storeName: demoState.store.storeName,
        itemsSummary: params.itemsSummary,
        totalUnits: params.totalUnits,
        estimatedTotal: params.estimatedTotal,
        status: 'whatsapp_draft',
        whatsappNumber: GYPCRAFT_WHATSAPP_NUMBER,
        createdAt: new Date(),
      };
      setDemoState((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
      return;
    }
    if (!firebaseUser || !activeStore) return;
    const orderId = await logRestockOrderDraft({
      storeId: firebaseUser.uid,
      storeName: activeStore.storeName,
      itemsSummary: params.itemsSummary,
      totalUnits: params.totalUnits,
      estimatedTotal: params.estimatedTotal,
    });
    void sendOwnerPushEvent('restock', orderId);
  };

  const handleSaveProfile = async (updates: {
    storeName: string;
    ownerName: string;
    phone: string;
    address: string;
  }) => {
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        store: {
          ...prev.store,
          ...updates,
          whatsappNumber: GYPCRAFT_WHATSAPP_NUMBER,
          updatedAt: new Date(),
        },
      }));
      showToast('success', 'Store profile updated.');
      return;
    }
    if (!firebaseUser) return;
    await updateStoreProfile(firebaseUser.uid, updates);
    showToast('success', 'Store profile updated.');
  };

  const handleSavePin = async (pinHash: string, pinEnabled: boolean) => {
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        store: { ...prev.store, pinHash, pinEnabled, updatedAt: new Date() },
      }));
      showToast('success', pinEnabled ? '6-digit PIN enabled.' : '6-digit PIN disabled.');
      return;
    }
    if (!firebaseUser) return;
    await updateStorePin(firebaseUser.uid, pinHash, pinEnabled);
    showToast('success', pinEnabled ? '6-digit PIN enabled.' : '6-digit PIN disabled.');
  };

  const handleMarkRead = async (notifId: string) => {
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
      }));
      return;
    }
    if (!firebaseUser) return;
    await markNotificationRead(firebaseUser.uid, notifId);
  };

  const handleMarkAllRead = async () => {
    const unread = activeNotifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    if (isDemo) {
      setDemoState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }));
      return;
    }
    if (!firebaseUser) return;
    await Promise.all(unread.map((n) => markNotificationRead(firebaseUser.uid, n.id)));
  };

  const handleSaveFcmToken = async (token: string) => {
    if (isDemo || !firebaseUser) return;
    await updateStoreFcmToken(firebaseUser.uid, token);
  };

  const handleLogout = async () => {
    clearAccountState();
    lastUidRef.current = null;
    if (isDemo) {
      setIsDemo(false);
      return;
    }
    try {
      await signOut(auth);
    } finally {
      clearAccountState();
    }
  };

  // Loading gate
  if (!authReady || (!isDemo && firebaseUser && dataLoading)) {
    return (
      <div className="min-h-dvh pt-safe pb-safe bg-[#FAF7F2] flex flex-col items-center justify-center gap-3 p-6">
        <BrandLogo size="lg" />
        <div className="flex items-center gap-2 text-sm font-medium text-[#1B4332]">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading your store…
        </div>
      </div>
    );
  }

  // Auth screen
  if (!isDemo && !firebaseUser) {
    return (
      <ErrorBoundary>
        <AuthScreen
          onEnterDemo={() => {
            setDemoState(loadDemoState());
            setIsDemo(true);
            setActiveTab('home');
          }}
          onAuthComplete={() => setActiveTab('home')}
        />
      </ErrorBoundary>
    );
  }

  // PIN lock screen
  if (activeStore && activeStore.pinEnabled && activeStore.pinHash && pinLocked) {
    return (
      <ErrorBoundary>
        <PinLockScreen
          storeName={activeStore.storeName}
          ownerName={activeStore.ownerName}
          salt={activeStore.storeId}
          expectedPinHash={activeStore.pinHash}
          onUnlock={() => setPinLocked(false)}
          onRecoverLogout={() => void handleLogout()}
        />
      </ErrorBoundary>
    );
  }

  if (activeStore?.accountStatus === 'disabled') {
    return (
      <div className="min-h-dvh bg-[#FAF7F2] flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-[#E5DDD0] bg-white p-7 text-center shadow-sm">
          <BrandLogo size="lg" />
          <h1 className="mt-5 text-xl font-semibold text-[#1A241E]">Account Disabled</h1>
          <p className="mt-3 text-sm leading-6 text-[#5A665F]">
            Your store account has been disabled. Please contact GypCraft Admin.
          </p>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="mt-6 rounded-xl bg-[#1B4332] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  if (!activeStore) {
    return (
      <div className="min-h-dvh pt-safe pb-safe bg-[#FAF7F2] flex items-center justify-center p-6">
        <Loader2 className="w-6 h-6 animate-spin text-[#1B4332]" />
      </div>
    );
  }

  const navigateTab = (tab: NavTab) => {
    setShowRestock(false);
    setActiveTab(tab);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-dvh bg-[#FAF7F2] text-[#1A241E] flex">
        <Toast toast={toast} onDismiss={() => setToast(null)} elevated={showRestock} />
        <OfflineBanner />

        {/* Desktop Left Sidebar */}
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E5DDD0] px-4 py-6 z-30">
          <div className="flex items-center gap-3 px-2 mb-8">
            <BrandLogo size="sm" />
            <span className="font-display text-xl font-semibold text-[#1B4332] whitespace-nowrap">
              GypCraft
            </span>
          </div>

          <nav className="flex-1 space-y-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = !showRestock && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    active
                      ? 'bg-[#1B4332] text-white'
                      : 'text-[#5A665F] hover:bg-[#F2ECE1] hover:text-[#1A241E]'
                  }`}
                >
                  <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-[#DFC99B]' : ''}`} />
                  <span className="flex-1 text-left">
                    {item.id === 'notifications' ? 'Notifications' : item.label}
                  </span>
                  {item.id === 'notifications' && unreadCount > 0 && (
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-[#DFC99B]' : 'text-[#1B4332]'
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setShowRestock(true)}
              className={`w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors mt-3 ${
                showRestock
                  ? 'bg-[#F7F1E3] border border-[#C9A45C] text-[#1A241E]'
                  : 'text-[#7F5D1D] hover:bg-[#F7F1E3]/70'
              }`}
            >
              <Truck className="w-5 h-5 shrink-0" />
              <span className="flex-1 text-left">Restock Order</span>
            </button>
          </nav>

          <div className="pt-4 border-t border-[#EFEAE0] space-y-3">
            <PWAInstallButton compact />
            <div className="px-2 flex items-center gap-2.5 min-w-0">
              <StoreInitial storeName={activeStore.storeName} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#1A241E] truncate">{activeStore.storeName}</p>
                <p className="text-[11px] text-[#5A665F] truncate">
                  {orders.length > 0 ? `${orders.length} restock drafts` : activeStore.ownerName}
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
          {/* Mobile Compact Sticky Top Bar (52px + safe-area top) */}
          <header className="lg:hidden sticky top-0 z-30 pt-safe px-safe bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E5DDD0]">
            <div className="h-[48px] px-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => navigateTab('home')}
                className="flex items-center gap-2 min-w-0"
              >
                <BrandLogo size="sm" />
                <span className="font-display text-base font-semibold text-[#1B4332] whitespace-nowrap">
                  GypCraft
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowRestock(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F7F1E3] border border-[#DFC99B] text-xs font-semibold text-[#1A241E] whitespace-nowrap shrink-0 min-h-[34px]"
              >
                <Truck className="w-3.5 h-3.5 text-[#7F5D1D]" />
                Restock
              </button>
            </div>
          </header>

          {/* Clearly Labeled Demo Mode Notice */}
          {isDemo && (
            <div className="bg-[#F7F1E3] border-b border-[#DFC99B] px-3 py-1.5 sm:px-6 sm:py-2 flex items-center justify-between gap-2 text-[11px] sm:text-xs text-[#6B4E16]">
              <span className="font-medium truncate sm:whitespace-normal">
                Demo Mode — Sample preview data only
              </span>
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="font-semibold underline whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            </div>
          )}

          {/* Main Scrollable Content */}
          <main className="flex-1 px-3 py-3 sm:px-6 sm:py-7 lg:px-10 pb-[calc(5.25rem+env(safe-area-inset-bottom,0px))] lg:pb-10 max-w-6xl w-full mx-auto">
            <div key={showRestock ? 'restock' : activeTab} className="gc-page-in">
              {showRestock ? (
                <RestockView
                  store={activeStore}
                  products={productsWithStock}
                  onBack={() => setShowRestock(false)}
                  onLogDraft={handleLogRestockDraft}
                  onOrderPrepared={handleOrderPrepared}
                />
              ) : activeTab === 'home' ? (
                <DashboardView
                  store={activeStore}
                  products={productsWithStock}
                  transactions={activeTransactions}
                  onOpenSell={(pid) => setSellProductId(pid ?? '')}
                  onOpenDamage={(pid) => setDamageProductId(pid ?? '')}
                  onOpenRestock={() => setShowRestock(true)}
                  onGoHistory={() => navigateTab('history')}
                  onGoProducts={() => navigateTab('products')}
                />
              ) : activeTab === 'products' ? (
                <ProductsView
                  products={productsWithStock}
                  onOpenSell={(pid) => setSellProductId(pid)}
                  onOpenDamage={(pid) => setDamageProductId(pid)}
                  onOpenRestock={() => setShowRestock(true)}
                />
              ) : activeTab === 'history' ? (
                <HistoryView
                  transactions={activeTransactions}
                  payments={activePayments}
                  outstandingDue={activeStore.outstandingDue}
                  advanceBalance={activeStore.advanceBalance}
                  totalPaymentsReceived={activeStore.totalPaymentsReceived}
                />
              ) : activeTab === 'corrections' ? (
                <CorrectionRequestsView
                  transactions={activeTransactions}
                  requests={isDemo ? [] : correctionRequests}
                  isDemo={isDemo}
                  onCreateRequest={async (transaction, reason) => {
                    if (isDemo || !firebaseUser) throw new Error('Please sign in to send a correction request.');
                    await createCorrectionRequest({ storeId: firebaseUser.uid, storeName: activeStore.storeName, transaction, reason });
                    void sendOwnerPushEvent('correction', `cor_${transaction.id}`);
                    showToast('success', 'Correction request sent to Admin.');
                  }}
                />
              ) : activeTab === 'notifications' ? (
                <NotificationsView
                  notifications={activeNotifications}
                  onMarkRead={handleMarkRead}
                  onMarkAllRead={handleMarkAllRead}
                  onSaveFcmToken={handleSaveFcmToken}
                />
              ) : (
                <ProfileView
                  store={activeStore}
                  isDemo={isDemo}
                  onSaveProfile={handleSaveProfile}
                  onSavePin={handleSavePin}
                  onResetDemo={() => {
                    setDemoState(resetDemoState());
                    showToast('success', 'Demo sample data reset.');
                  }}
                  onLockNow={() => setPinLocked(true)}
                  onLogout={() => void handleLogout()}
                />
              )}
            </div>
          </main>
        </div>

        {/* Mobile Fixed Bottom Navigation (64px row + safe-area bottom) — 5 exact requested tabs */}
        <nav
          aria-label="Mobile bottom navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe px-safe bg-white/95 backdrop-blur-md border-t border-[#E5DDD0]"
        >
          <div className="h-16 grid grid-cols-6 items-center">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = !showRestock && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`h-full flex flex-col items-center justify-center gap-0.5 relative transition-all duration-200 ${
                    active ? 'text-[#1B4332]' : 'text-[#6A756E]'
                  }`}
                >
                  <span className="relative">
                    <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.8} />
                    {item.id === 'notifications' && unreadCount > 0 && (
                      <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-[#B68D40] text-white font-mono text-[10px] font-semibold flex items-center justify-center leading-none">
                        {unreadCount}
                      </span>
                    )}
                  </span>
                  <span className={`text-[11px] leading-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Modals */}
        {sellProductId !== undefined && (
          <SellModal
            store={activeStore}
            products={productsWithStock}
            initialProductId={sellProductId || undefined}
            onClose={() => setSellProductId(undefined)}
            onSubmitSale={handleSellSubmit}
          />
        )}

        {damageProductId !== undefined && (
          <DamageModal
            products={productsWithStock}
            initialProductId={damageProductId || undefined}
            onClose={() => setDamageProductId(undefined)}
            onSubmitDamage={handleDamageSubmit}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
