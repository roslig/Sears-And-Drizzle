import { Clock, MessageCircle, LogIn } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { TIME_WINDOWS } from '../data/searDrizzleData';
import { db, handleFirestoreError, signInWithGoogle } from '../firebase';
import {
  OperationType,
  type OrderRecord,
  type OrderStatus,
  type StoreConfig,
} from '../types';

interface TrackOrderViewProps {
  user: User | null;
  authReady: boolean;
  storeConfig: StoreConfig;
  onBrowseMenu: () => void;
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Received — Awaiting Confirmation',
  preparing: 'Searing & Packing',
  ready: 'Ready for Pickup / Rider',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const PROGRESS_STEPS: OrderStatus[] = ['pending', 'preparing', 'ready', 'completed'];

export function TrackOrderView({
  user,
  authReady,
  storeConfig,
  onBrowseMenu,
}: TrackOrderViewProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [signInError, setSignInError] = useState('');

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid || !user?.emailVerified) {
      setOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'orders'),
      where('customerUid', '==', uid),
      limit(25)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list: OrderRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            orderCode: data.orderCode ?? '',
            customerUid: data.customerUid ?? '',
            customerName: data.customerName ?? '',
            customerPhone: data.customerPhone ?? '',
            fulfillment: data.fulfillment ?? 'pickup',
            deliveryZone: data.deliveryZone ?? '',
            address: data.address ?? '',
            timeSlot: data.timeSlot ?? 'lunch',
            paymentMethod: data.paymentMethod ?? 'duitnow',
            items: Array.isArray(data.items) ? data.items : [],
            subtotal: Number(data.subtotal ?? 0),
            deliveryFee: Number(data.deliveryFee ?? 0),
            total: Number(data.total ?? 0),
            bowlCount: Number(data.bowlCount ?? 0),
            status: data.status ?? 'pending',
            notes: data.notes ?? '',
            createdAt: data.createdAt?.toDate?.() ?? null,
            updatedAt: data.updatedAt?.toDate?.() ?? null,
          };
        });
        list.sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
        setOrders(list);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return unsubscribe;
  }, [authReady, uid, user?.emailVerified]);

  const handleCancelOrder = async (order: OrderRecord) => {
    setCancellingId(order.id);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setCancellingId(null);
    }
  };

  const handleSignIn = async () => {
    setSignInError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (!msg.includes('popup-closed')) {
        setSignInError(msg);
      }
    }
  };

  const waPhone = storeConfig.whatsappNumber.replace(/[^0-9]/g, '');

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900">
          Track Your Orders
        </h1>
        <p className="text-sm text-zinc-600 mt-1.5">
          Live status updates from the Sear &amp; Drizzle kitchen. Orders are private to your account.
        </p>
      </div>

      {!user ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-8 sm:p-10 text-center">
          <p className="font-display text-lg font-semibold text-zinc-900 mb-2">
            Sign in to view your order history
          </p>
          <p className="text-sm text-zinc-600 max-w-md mx-auto mb-6">
            Use the same Google account you ordered with to check live preparation progress, or message us on WhatsApp for direct updates.
          </p>
          {signInError && (
            <p className="text-xs text-red-700 mb-4">{signInError}</p>
          )}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleSignIn}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#18181B] text-white text-sm font-semibold rounded-lg hover:bg-[#C2410C] transition-colors"
            >
              <LogIn className="w-4 h-4" />
              Sign In with Google
            </button>
            <a
              href={`https://wa.me/${waPhone}?text=${encodeURIComponent('Hi Sear & Drizzle, checking status on my order.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-zinc-300 text-zinc-800 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#15803D]" />
              Ask on WhatsApp
            </a>
          </div>
        </div>
      ) : loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div key={n} className="h-36 bg-white border border-zinc-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
          <p className="font-display text-lg font-semibold text-zinc-900 mb-2">
            No online orders yet
          </p>
          <p className="text-sm text-zinc-500 mb-6">
            When you place an online order with {user.email}, your live kitchen ticket will appear right here.
          </p>
          <button
            type="button"
            onClick={onBrowseMenu}
            className="px-5 py-2.5 bg-[#C2410C] text-white text-sm font-semibold rounded-lg hover:bg-[#9A3412] transition-colors"
          >
            Browse Menu
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const activeIndex = PROGRESS_STEPS.indexOf(order.status);
            return (
              <div
                key={order.id}
                className="bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                        {order.orderCode}
                      </span>
                      <span className="text-zinc-300" aria-hidden="true">·</span>
                      <span className={`text-xs font-semibold ${
                        order.status === 'cancelled'
                          ? 'text-red-700'
                          : order.status === 'completed'
                          ? 'text-[#15803D]'
                          : 'text-[#C2410C]'
                      }`}>
                        {STATUS_LABEL[order.status]}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      <span>
                        {TIME_WINDOWS[order.timeSlot].label} ({TIME_WINDOWS[order.timeSlot].hours})
                        {' · '}
                        {order.fulfillment === 'pickup' ? 'Self-Pickup' : `Delivery (${order.deliveryZone})`}
                        {order.createdAt ? ` · ${order.createdAt.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}
                      </span>
                    </p>
                  </div>
                  <p className="font-mono text-lg font-semibold text-zinc-900 tabular-nums">
                    RM{order.total.toFixed(2)}
                  </p>
                </div>

                {/* Progress Bar (for non-cancelled orders) */}
                {order.status !== 'cancelled' && (
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {PROGRESS_STEPS.map((step, idx) => {
                      const done = idx <= activeIndex;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              done ? 'bg-[#C2410C]' : 'bg-zinc-200'
                            }`}
                          />
                          <p className={`text-[11px] capitalize ${
                            done ? 'font-semibold text-zinc-900' : 'text-zinc-400'
                          }`}>
                            {step === 'pending' ? 'Received' : step}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Items */}
                <div className="pt-3 border-t border-zinc-100 space-y-1.5 text-sm">
                  {order.items.map((item, i) => (
                    <div key={`${order.id}-${i}`} className="flex justify-between gap-4">
                      <div className="text-zinc-700">
                        <span className="font-mono font-semibold text-zinc-900 mr-1.5">
                          {item.quantity}x
                        </span>
                        {item.name}
                        <span className="text-xs text-zinc-500 ml-1.5">
                          ({item.sauceOption})
                          {item.addOns.length > 0 ? ` + ${item.addOns.join(', ')}` : ''}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-zinc-700 tabular-nums shrink-0">
                        RM{Number(item.lineTotal).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-zinc-500">
                    Payment: {order.paymentMethod === 'duitnow' ? 'DuitNow QR / Transfer' : 'Cash (COD / Pickup)'}
                  </p>
                  <div className="flex items-center gap-2">
                    <a
                      href={`https://wa.me/${waPhone}?text=${encodeURIComponent(`Hi Sear & Drizzle, following up on order ${order.orderCode} (RM${order.total.toFixed(2)}).`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                      WhatsApp Kitchen
                    </a>
                    {order.status === 'pending' && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancelOrder(order)}
                        className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                      >
                        {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
