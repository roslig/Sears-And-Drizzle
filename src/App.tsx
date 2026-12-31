import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { Navbar } from './components/Navbar';
import { Storefront } from './components/Storefront';
import { CustomizeModal } from './components/CustomizeModal';
import { CartDrawer } from './components/CartDrawer';
import { TrackOrderView } from './components/TrackOrderView';
import { KitchenHub } from './components/KitchenHub';
import { OwnerGuideView } from './components/OwnerGuideView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_STORE_CONFIG } from './data/searDrizzleData';
import { auth, db, testFirestoreConnection } from './firebase';
import type { AppView, CartItem, MenuItem, StoreConfig } from './types';

const CART_STORAGE_KEY = 'sd_cart_v1';

function AppShell() {
  const [activeView, setActiveView] = useState<AppView>('menu');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [storeConfig, setStoreConfig] = useState<StoreConfig>(DEFAULT_STORE_CONFIG);
  const [selectedBowl, setSelectedBowl] = useState<MenuItem | null>(null);
  const [bagOpen, setBagOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  useEffect(() => {
    testFirestoreConnection();
    const unsubAuth = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsubAuth;
  }, []);

  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, 'store', 'config'),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setStoreConfig({
            isOpen: typeof d.isOpen === 'boolean' ? d.isOpen : DEFAULT_STORE_CONFIG.isOpen,
            dailyCap: typeof d.dailyCap === 'number' ? d.dailyCap : DEFAULT_STORE_CONFIG.dailyCap,
            bowlsSoldToday:
              typeof d.bowlsSoldToday === 'number'
                ? d.bowlsSoldToday
                : DEFAULT_STORE_CONFIG.bowlsSoldToday,
            whatsappNumber:
              typeof d.whatsappNumber === 'string'
                ? d.whatsappNumber
                : DEFAULT_STORE_CONFIG.whatsappNumber,
            pickupArea:
              typeof d.pickupArea === 'string'
                ? d.pickupArea
                : DEFAULT_STORE_CONFIG.pickupArea,
            duitNowNote:
              typeof d.duitNowNote === 'string'
                ? d.duitNowNote
                : DEFAULT_STORE_CONFIG.duitNowNote,
            deliveryFee:
              typeof d.deliveryFee === 'number'
                ? d.deliveryFee
                : DEFAULT_STORE_CONFIG.deliveryFee,
            soldOutItemIds: Array.isArray(d.soldOutItemIds) ? d.soldOutItemIds : [],
          });
        }
      },
      (error) => {
        console.warn('Using default store config:', error.message);
      }
    );
    return unsubConfig;
  }, []);

  const handleAddToBag = (item: CartItem) => {
    setCart((prev) => [...prev, item]);
    setBagOpen(true);
  };

  const handleUpdateQty = (cartId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartId === cartId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const handleRemoveItem = (cartId: string) => {
    setCart((prev) => prev.filter((c) => c.cartId !== cartId));
  };

  const handleClearCart = () => setCart([]);

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const bagSubtotal = cart.reduce((sum, item) => {
    const addOnSum = item.addOns.reduce((a, x) => a + x.price, 0);
    return sum + (item.unitPrice + addOnSum) * item.quantity;
  }, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#18181B]">
      <Navbar
        activeView={activeView}
        onNavigate={(v) => {
          setActiveView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        bagCount={bagCount}
        bagSubtotal={bagSubtotal}
        onOpenBag={() => setBagOpen(true)}
      />

      <main className="flex-1">
        {activeView === 'menu' && (
          <Storefront
            storeConfig={storeConfig}
            onSelectBowl={(item) => setSelectedBowl(item)}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'track' && (
          <TrackOrderView
            user={user}
            authReady={authReady}
            storeConfig={storeConfig}
            onBrowseMenu={() => setActiveView('menu')}
          />
        )}

        {activeView === 'guide' && (
          <OwnerGuideView user={user} authReady={authReady} />
        )}

        {activeView === 'kitchen' && (
          <KitchenHub
            user={user}
            authReady={authReady}
            storeConfig={storeConfig}
            onNavigate={setActiveView}
          />
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <p>Sear &amp; Drizzle · Freshly Seared Bowls &amp; House Sauces · Subang Jaya, Selangor</p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('menu')}
              className="hover:text-zinc-900 transition-colors"
            >
              Order Menu
            </button>
            <button
              type="button"
              onClick={() => setActiveView('guide')}
              className="hover:text-zinc-900 transition-colors"
            >
              Owner Guide
            </button>
            <button
              type="button"
              onClick={() => setActiveView('kitchen')}
              className="hover:text-zinc-900 transition-colors"
            >
              Kitchen Hub
            </button>
          </div>
        </div>
      </footer>

      {selectedBowl && (
        <CustomizeModal
          item={selectedBowl}
          onClose={() => setSelectedBowl(null)}
          onAddToBag={handleAddToBag}
        />
      )}

      <CartDrawer
        isOpen={bagOpen}
        onClose={() => setBagOpen(false)}
        cart={cart}
        storeConfig={storeConfig}
        user={user}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
        onViewTrackedOrders={() => setActiveView('track')}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
