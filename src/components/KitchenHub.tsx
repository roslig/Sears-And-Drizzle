import {
  LogIn,
  LogOut,
  MessageCircle,
  Save,
  BookOpen,
  ClipboardPaste,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { MENU_ITEMS, TIME_WINDOWS } from '../data/searDrizzleData';
import {
  db,
  generateOrderCode,
  handleFirestoreError,
  isOwnerUser,
  OWNER_EMAIL,
  sanitizePhone,
  signInWithGoogle,
  signOutUser,
} from '../firebase';
import {
  OperationType,
  type AppView,
  type FulfillmentMethod,
  type OrderLineItem,
  type OrderRecord,
  type OrderStatus,
  type PaymentMethod,
  type StoreConfig,
  type TimeSlot,
} from '../types';

interface KitchenHubProps {
  user: User | null;
  authReady: boolean;
  storeConfig: StoreConfig;
  onNavigate: (view: AppView) => void;
}

const STANDARD_COGS_PER_BOWL = 6.8;

const FILTER_TABS: { id: 'all' | OrderStatus; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

const NEXT_STATUS: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  pending: { next: 'preparing', label: 'Start Searing' },
  preparing: { next: 'ready', label: 'Mark Ready' },
  ready: { next: 'completed', label: 'Complete' },
};

export function KitchenHub({
  user,
  authReady,
  storeConfig,
  onNavigate,
}: KitchenHubProps) {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Editable store settings draft
  const [draft, setDraft] = useState<StoreConfig>(storeConfig);
  const [savingConfig, setSavingConfig] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  // WhatsApp order paste/import state
  const [showImport, setShowImport] = useState(false);
  const [waRawText, setWaRawText] = useState('');
  const [importError, setImportError] = useState('');
  const [importSuccess, setImportSuccess] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    setDraft(storeConfig);
  }, [storeConfig]);

  const owner = isOwnerUser(user);

  useEffect(() => {
    if (!authReady || !owner) {
      setOrders([]);
      setLoadingOrders(false);
      return;
    }

    setLoadingOrders(true);
    const q = query(collection(db, 'orders'), limit(100));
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
        setLoadingOrders(false);
      },
      (error) => {
        setLoadingOrders(false);
        handleFirestoreError(error, OperationType.LIST, 'orders');
      }
    );

    return unsubscribe;
  }, [authReady, owner]);

  const handleAdvanceStatus = async (order: OrderRecord, nextStatus: OrderStatus) => {
    setUpdatingId(order.id);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    setSaveMessage('');
    try {
      const cleanNumber = draft.whatsappNumber.replace(/[^0-9+\-\s]/g, '').trim();
      if (cleanNumber.length < 8) {
        setSaveMessage('Please enter a valid WhatsApp number (min 8 digits).');
        setSavingConfig(false);
        return;
      }

      await setDoc(doc(db, 'store', 'config'), {
        isOpen: Boolean(draft.isOpen),
        dailyCap: Math.min(200, Math.max(1, Math.round(Number(draft.dailyCap) || 45))),
        bowlsSoldToday: Math.min(500, Math.max(0, Math.round(Number(draft.bowlsSoldToday) || 0))),
        whatsappNumber: cleanNumber.slice(0, 20),
        pickupArea: draft.pickupArea.trim().slice(0, 120) || 'Subang Jaya',
        duitNowNote: draft.duitNowNote.trim().slice(0, 160),
        deliveryFee: Math.min(50, Math.max(0, Number(draft.deliveryFee) || 0)),
        soldOutItemIds: draft.soldOutItemIds.slice(0, 10),
        updatedAt: serverTimestamp(),
      });
      setSaveMessage('Store settings saved live.');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'store/config');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleImportWhatsappOrder = async () => {
    if (!user) return;
    setImportError('');
    setImportSuccess('');

    const raw = waRawText.trim();
    if (!raw) {
      setImportError('Paste a structured #SD-ORDER WhatsApp message first.');
      return;
    }

    const readField = (key: string): string => {
      const match = raw.match(new RegExp(`^${key}:\\s*(.*)$`, 'mi'));
      return match ? match[1].trim() : '';
    };

    const rawOrderId = readField('ORDER_ID');
    const orderCode = /^SD-[A-Z0-9]{4,10}$/.test(rawOrderId) ? rawOrderId : generateOrderCode();
    const customerName = readField('NAME').slice(0, 80);
    const customerPhone = sanitizePhone(readField('PHONE'));
    if (!customerName || customerPhone.length < 6) {
      setImportError('Could not read NAME or valid PHONE. Make sure the message follows the #SD-ORDER format.');
      return;
    }

    const itemLines = raw
      .split(/\r?\n/)
      .filter((line) => line.trim().toUpperCase().startsWith('ITEM:'));

    const parsedItems: OrderLineItem[] = [];
    for (const line of itemLines.slice(0, 15)) {
      const match = line.match(
        /^ITEM:\s*(\d+)x\s*\[([a-z0-9-]+)\]\s*([^|]+?)\s*\|\s*SAUCE=([^|]+?)\s*\|\s*ADDON=([^|]+?)\s*\|\s*NOTE=([^|]+?)\s*\|\s*RM([\d.]+)/i
      );
      if (match) {
        const qty = Math.min(50, Math.max(1, parseInt(match[1], 10) || 1));
        const lineTotal = Math.max(0.01, parseFloat(match[7]) || 0);
        const addons =
          match[5].trim().toLowerCase() === 'none'
            ? []
            : match[5]
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
        const note = match[6].trim().toLowerCase() === 'none' ? '' : match[6].trim().slice(0, 120);
        parsedItems.push({
          menuItemId: match[2].trim(),
          name: match[3].trim(),
          quantity: qty,
          unitPrice: Number((lineTotal / qty).toFixed(2)),
          sauceOption: match[4].trim(),
          addOns: addons,
          notes: note,
          lineTotal: Number(lineTotal.toFixed(2)),
        });
      }
    }

    if (parsedItems.length === 0) {
      setImportError('No valid ITEM: lines found in the pasted message.');
      return;
    }

    const bowlCount = Math.min(50, parsedItems.reduce((s, i) => s + i.quantity, 0));
    const subtotalField = parseFloat(readField('SUBTOTAL').replace(/[^0-9.]/g, ''));
    const computedSubtotal = parsedItems.reduce((s, i) => s + i.lineTotal, 0);
    const subtotal = Number((Number.isFinite(subtotalField) && subtotalField > 0 ? subtotalField : computedSubtotal).toFixed(2));
    const deliveryFeeField = parseFloat(readField('DELIVERY_FEE').replace(/[^0-9.]/g, ''));
    const deliveryFee = Number((Number.isFinite(deliveryFeeField) && deliveryFeeField >= 0 ? deliveryFeeField : 0).toFixed(2));
    const total = Number(Math.max(subtotal, subtotal + deliveryFee).toFixed(2));

    const fulfillmentRaw = readField('FULFILLMENT').toLowerCase();
    const fulfillment: FulfillmentMethod = fulfillmentRaw === 'delivery' ? 'delivery' : 'pickup';
    const windowRaw = readField('WINDOW').toLowerCase();
    const timeSlot: TimeSlot = windowRaw.startsWith('dinner') ? 'dinner' : 'lunch';
    const paymentRaw = readField('PAYMENT').toLowerCase();
    const paymentMethod: PaymentMethod = paymentRaw === 'cod' ? 'cod' : 'duitnow';
    const addressRaw = readField('ADDRESS');
    const notesRaw = readField('NOTES');

    setImporting(true);
    try {
      const orderRef = doc(collection(db, 'orders'));
      await setDoc(orderRef, {
        orderCode,
        customerUid: user.uid,
        customerName,
        customerPhone,
        fulfillment,
        deliveryZone: (readField('ZONE') || (fulfillment === 'pickup' ? 'Self-Pickup' : 'Subang Jaya')).slice(0, 60),
        address: addressRaw === 'N/A' ? '' : addressRaw.slice(0, 240),
        timeSlot,
        paymentMethod,
        items: parsedItems,
        subtotal,
        deliveryFee,
        total,
        bowlCount,
        status: 'pending' as const,
        notes: notesRaw.toLowerCase() === 'none' ? '' : notesRaw.slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setWaRawText('');
      setImportSuccess(`Imported ticket ${orderCode} (${bowlCount} bowls · RM${total.toFixed(2)}) into live queue.`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'orders');
    } finally {
      setImporting(false);
    }
  };

  const toggleSoldOut = (itemId: string) => {
    setDraft((prev) => ({
      ...prev,
      soldOutItemIds: prev.soldOutItemIds.includes(itemId)
        ? prev.soldOutItemIds.filter((id) => id !== itemId)
        : [...prev.soldOutItemIds, itemId],
    }));
  };

  if (!user || !owner) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-zinc-200 rounded-2xl p-8 sm:p-10">
          <p className="text-xs font-medium text-[#C2410C] mb-2">Owner Access</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 mb-3">
            Live Kitchen Queue &amp; Store Controls
          </h1>
          <p className="text-sm text-zinc-600 leading-relaxed mb-6">
            Customer order contact details and store pricing controls are locked exclusively to the verified Sear &amp; Drizzle owner account ({OWNER_EMAIL}).
            {user && !owner ? ` You are currently signed in as ${user.email}.` : ''}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {!user ? (
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#18181B] text-white text-sm font-semibold rounded-lg hover:bg-[#C2410C] transition-colors"
              >
                <LogIn className="w-4 h-4" />
                Sign In as Owner
              </button>
            ) : (
              <button
                type="button"
                onClick={() => signOutUser()}
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-zinc-300 text-zinc-800 text-sm font-medium rounded-lg hover:bg-zinc-50"
              >
                <LogOut className="w-4 h-4" />
                Switch Google Account
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="inline-flex items-center gap-2 px-5 py-2.5 border border-zinc-300 text-zinc-800 text-sm font-medium rounded-lg hover:bg-zinc-50"
            >
              <BookOpen className="w-4 h-4" />
              Open Step-by-Step Guide
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeOrders = orders.filter((o) =>
    ['pending', 'preparing', 'ready'].includes(o.status)
  );
  const nonCancelledOrders = orders.filter((o) => o.status !== 'cancelled');
  const totalBowlsOrdered = nonCancelledOrders.reduce((s, o) => s + o.bowlCount, 0);
  const directRevenue = nonCancelledOrders.reduce((s, o) => s + o.subtotal, 0);
  const estGrossProfit = directRevenue - totalBowlsOrdered * STANDARD_COGS_PER_BOWL;

  const filteredOrders =
    filter === 'all' ? orders : orders.filter((o) => o.status === filter);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C2410C] mb-1">
            Owner Operations · {user.email}
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900">
            Kitchen Queue &amp; Batch Controls
          </h1>
        </div>
        <button
          type="button"
          onClick={() => signOutUser()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-zinc-300 bg-white text-zinc-700 rounded-lg hover:bg-zinc-50 self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 mb-1">Active Tickets</p>
          <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
            {activeOrders.length}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Pending, preparing, or ready</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 mb-1">Bowls Ordered</p>
          <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
            {totalBowlsOrdered} <span className="text-sm font-normal text-zinc-400">/ {storeConfig.dailyCap}</span>
          </p>
          <p className="text-xs text-zinc-500 mt-1">Target cap: 15 Philips / 30 Panasonic</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 mb-1">Direct Revenue</p>
          <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
            RM{directRevenue.toFixed(2)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Excl. delivery fees &amp; cancelled</p>
        </div>
        <div className="bg-white border border-zinc-200 rounded-xl p-5">
          <p className="text-xs text-zinc-500 mb-1">Est. Gross Profit</p>
          <p className="font-mono text-2xl font-bold text-[#15803D] tabular-nums">
            RM{Math.max(0, estGrossProfit).toFixed(2)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Using RM6.80 avg COGS / bowl</p>
        </div>
      </div>

      {/* Main Split: Orders Queue + Store Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Live Orders Queue */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="font-display text-xl font-semibold text-zinc-900">
                Live Order Tickets
              </h2>
              <button
                type="button"
                onClick={() => {
                  setShowImport((v) => !v);
                  setImportError('');
                  setImportSuccess('');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-zinc-300 bg-white text-zinc-800 rounded-lg hover:bg-zinc-50 whitespace-nowrap shrink-0"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-[#C2410C]" />
                Paste WhatsApp Order
              </button>
            </div>
            <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto max-w-full">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    filter === tab.id
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {showImport && (
            <div className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-900">
                    Import Structured WhatsApp Order
                  </h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Copy any <span className="font-mono">#SD-ORDER</span> message from WhatsApp and paste it below to add it straight to your live kitchen queue.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close WhatsApp importer"
                  onClick={() => setShowImport(false)}
                  className="text-zinc-400 hover:text-zinc-700 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={6}
                value={waRawText}
                onChange={(e) => setWaRawText(e.target.value)}
                placeholder={'#SD-ORDER\nORDER_ID: SD-AB12CD\nNAME: Amir\nPHONE: 012-345 6789\n...'}
                className="w-full px-3 py-2 font-mono text-xs border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
              />
              {importError && (
                <p className="text-xs text-red-700">{importError}</p>
              )}
              {importSuccess && (
                <p className="text-xs text-[#15803D] font-medium">{importSuccess}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={importing}
                  onClick={handleImportWhatsappOrder}
                  className="px-4 py-2 text-xs font-semibold bg-[#C2410C] text-white rounded-lg hover:bg-[#9A3412] disabled:bg-zinc-300 transition-colors"
                >
                  {importing ? 'Importing...' : 'Create Kitchen Ticket'}
                </button>
              </div>
            </div>
          )}

          {loadingOrders ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 bg-white border border-zinc-200 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
              <p className="font-semibold text-zinc-900 mb-1">
                No {filter === 'all' ? '' : filter} tickets right now
              </p>
              <p className="text-sm text-zinc-500">
                New online orders submitted through the storefront appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const action = NEXT_STATUS[order.status];
                const cleanCustPhone = order.customerPhone.replace(/[^0-9]/g, '');
                const waCust = cleanCustPhone.startsWith('0')
                  ? `6${cleanCustPhone}`
                  : cleanCustPhone;

                return (
                  <div
                    key={order.id}
                    className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-sm font-bold text-zinc-900 tabular-nums">
                            {order.orderCode}
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">·</span>
                          <span className="text-xs font-semibold capitalize text-[#C2410C]">
                            {order.status}
                          </span>
                          <span className="text-zinc-300" aria-hidden="true">·</span>
                          <span className="text-xs text-zinc-500">
                            {TIME_WINDOWS[order.timeSlot].label}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-zinc-900 mt-1">
                          {order.customerName} · <span className="font-mono text-xs text-zinc-600">{order.customerPhone}</span>
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {order.fulfillment === 'pickup'
                            ? 'Self-Pickup'
                            : `Delivery (${order.deliveryZone}) — ${order.address}`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-base font-bold text-zinc-900 tabular-nums">
                          RM{order.total.toFixed(2)}
                        </p>
                        <p className="text-xs text-zinc-500 uppercase">
                          {order.paymentMethod}
                        </p>
                      </div>
                    </div>

                    <div className="py-2.5 border-y border-zinc-100 space-y-1 text-sm">
                      {order.items.map((item, idx) => (
                        <div key={`${order.id}-${idx}`} className="flex justify-between gap-2">
                          <p className="text-zinc-800">
                            <span className="font-mono font-semibold mr-1.5">{item.quantity}x</span>
                            {item.name}
                            <span className="text-xs text-zinc-500 ml-1.5">
                              ({item.sauceOption}{item.addOns.length ? ` + ${item.addOns.join(', ')}` : ''})
                            </span>
                            {item.notes && (
                              <span className="block text-xs text-[#9A3412] mt-0.5">
                                Note: {item.notes}
                              </span>
                            )}
                          </p>
                          <span className="font-mono text-xs text-zinc-600 tabular-nums shrink-0">
                            RM{Number(item.lineTotal).toFixed(2)}
                          </span>
                        </div>
                      ))}
                      {order.notes && (
                        <p className="text-xs text-[#9A3412] pt-1">Order Note: {order.notes}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <a
                        href={`https://wa.me/${waCust}?text=${encodeURIComponent(`Hi ${order.customerName}, update for your Sear & Drizzle order ${order.orderCode}: status is now ${order.status.toUpperCase()}.`)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50"
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                        Message Customer
                      </a>

                      <div className="flex items-center gap-2">
                        {order.status !== 'cancelled' && order.status !== 'completed' && (
                          <button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() => handleAdvanceStatus(order, 'cancelled')}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                        {action && (
                          <button
                            type="button"
                            disabled={updatingId === order.id}
                            onClick={() => handleAdvanceStatus(order, action.next)}
                            className="px-4 py-1.5 text-xs font-semibold bg-[#18181B] text-white rounded-lg hover:bg-[#C2410C] disabled:opacity-50 transition-colors"
                          >
                            {updatingId === order.id ? 'Updating...' : action.label}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Store Settings & Capacity Controls */}
        <aside className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-900">
              Live Storefront Controls
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Changes sync immediately to the customer ordering page.
            </p>
          </div>

          <div className="flex items-center justify-between py-3 border-y border-zinc-100">
            <div>
              <p className="text-sm font-medium text-zinc-900">Accept Online Orders</p>
              <p className="text-xs text-zinc-500">Pause anytime when sold out</p>
            </div>
            <button
              type="button"
              onClick={() => setDraft((p) => ({ ...p, isOpen: !p.isOpen }))}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                draft.isOpen
                  ? 'bg-[#15803D] text-white'
                  : 'bg-zinc-200 text-zinc-700'
              }`}
            >
              {draft.isOpen ? 'Open' : 'Paused'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                Daily Bowl Cap
              </label>
              <input
                type="number"
                min={1}
                max={200}
                value={draft.dailyCap}
                onChange={(e) => setDraft((p) => ({ ...p, dailyCap: Number(e.target.value) }))}
                className="w-full px-3 py-2 font-mono text-sm border border-zinc-200 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                Sold / Reserved Today
              </label>
              <input
                type="number"
                min={0}
                max={500}
                value={draft.bowlsSoldToday}
                onChange={(e) => setDraft((p) => ({ ...p, bowlsSoldToday: Number(e.target.value) }))}
                className="w-full px-3 py-2 font-mono text-sm border border-zinc-200 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-zinc-800 mb-2">Quick Rice Cooker Presets</p>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { label: 'Philips (15)', cap: 15 },
                { label: 'Panasonic (30)', cap: 30 },
                { label: 'Full Run (45)', cap: 45 },
              ].map((preset) => (
                <button
                  key={preset.cap}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, dailyCap: preset.cap }))}
                  className="px-2 py-1.5 text-[11px] font-medium border border-zinc-200 rounded-md hover:border-zinc-400 text-zinc-700"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-zinc-800 mb-2">Menu Availability</p>
            <div className="space-y-1.5">
              {MENU_ITEMS.map((item) => {
                const paused = draft.soldOutItemIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleSoldOut(item.id)}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs rounded-lg border border-zinc-200 hover:bg-zinc-50"
                  >
                    <span className="font-medium text-zinc-800">{item.shortName}</span>
                    <span className={paused ? 'text-red-700 font-semibold' : 'text-[#15803D] font-semibold'}>
                      {paused ? 'Sold Out' : 'Available'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-zinc-100">
            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                Business WhatsApp Number
              </label>
              <input
                type="text"
                maxLength={20}
                value={draft.whatsappNumber}
                onChange={(e) => setDraft((p) => ({ ...p, whatsappNumber: e.target.value }))}
                placeholder="60123456789"
                className="w-full px-3 py-2 font-mono text-sm border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                Est. Local Delivery Fee (RM)
              </label>
              <input
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={draft.deliveryFee}
                onChange={(e) => setDraft((p) => ({ ...p, deliveryFee: Number(e.target.value) }))}
                className="w-full px-3 py-2 font-mono text-sm border border-zinc-200 rounded-lg tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                Pickup Area Label
              </label>
              <input
                type="text"
                maxLength={120}
                value={draft.pickupArea}
                onChange={(e) => setDraft((p) => ({ ...p, pickupArea: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-800 mb-1">
                DuitNow Checkout Instruction
              </label>
              <textarea
                rows={2}
                maxLength={160}
                value={draft.duitNowNote}
                onChange={(e) => setDraft((p) => ({ ...p, duitNowNote: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg"
              />
            </div>
          </div>

          {saveMessage && (
            <p className="text-xs font-medium text-[#15803D]">{saveMessage}</p>
          )}

          <button
            type="button"
            disabled={savingConfig}
            onClick={handleSaveConfig}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#C2410C] text-white text-sm font-semibold rounded-lg hover:bg-[#9A3412] disabled:bg-zinc-300 transition-colors"
          >
            <Save className="w-4 h-4" />
            {savingConfig ? 'Saving...' : 'Save Store Settings'}
          </button>
        </aside>
      </div>
    </div>
  );
}
