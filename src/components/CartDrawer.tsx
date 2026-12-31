import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { collection, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { DELIVERY_ZONES, TIME_WINDOWS } from '../data/searDrizzleData';
import {
  db,
  generateOrderCode,
  handleFirestoreError,
  sanitizePhone,
  signInWithGoogle,
} from '../firebase';
import {
  OperationType,
  type CartItem,
  type FulfillmentMethod,
  type OrderLineItem,
  type PaymentMethod,
  type StoreConfig,
  type TimeSlot,
} from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  storeConfig: StoreConfig;
  user: User | null;
  onUpdateQty: (cartId: string, delta: number) => void;
  onRemoveItem: (cartId: string) => void;
  onClearCart: () => void;
  onViewTrackedOrders: () => void;
}

interface PlacedOrderReceipt {
  orderCode: string;
  total: number;
  fulfillment: FulfillmentMethod;
  timeSlot: TimeSlot;
  paymentMethod: PaymentMethod;
  whatsappUrl: string;
}

export function CartDrawer({
  isOpen,
  onClose,
  cart,
  storeConfig,
  user,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onViewTrackedOrders,
}: CartDrawerProps) {
  const [fulfillment, setFulfillment] = useState<FulfillmentMethod>('pickup');
  const [timeSlot, setTimeSlot] = useState<TimeSlot>('lunch');
  const [deliveryZone, setDeliveryZone] = useState<string>(DELIVERY_ZONES[0]);
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('duitnow');
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldError, setFieldError] = useState<'name' | 'phone' | 'address' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<PlacedOrderReceipt | null>(null);

  const nameInputRef = useRef<HTMLInputElement>(null);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const addressInputRef = useRef<HTMLTextAreaElement>(null);
  const hasPrefilledNameRef = useRef(Boolean(user?.displayName));

  useEffect(() => {
    if (user?.displayName && !hasPrefilledNameRef.current) {
      hasPrefilledNameRef.current = true;
      setCustomerName((prev) => (prev ? prev : user.displayName || ''));
    }
  }, [user?.displayName]);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg('');
      setFieldError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const subtotal = cart.reduce((sum, item) => {
    const addOnTotal = item.addOns.reduce((aSum, a) => aSum + a.price, 0);
    return sum + (item.unitPrice + addOnTotal) * item.quantity;
  }, 0);

  const bowlCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const deliveryFee = fulfillment === 'delivery' && cart.length > 0 ? storeConfig.deliveryFee : 0;
  const total = subtotal + deliveryFee;

  const buildWhatsappUrl = (code: string) => {
    const cleanPhone = sanitizePhone(customerPhone) || '-';
    const itemsLines = cart.map((item) => {
      const addOnUnit = item.addOns.reduce((s, a) => s + a.price, 0);
      const lineTotal = ((item.unitPrice + addOnUnit) * item.quantity).toFixed(2);
      const addonsText = item.addOns.length ? item.addOns.map((a) => a.name).join(',') : 'none';
      const noteText = item.notes.trim().replace(/[|\n]/g, ' ') || 'none';
      return `ITEM: ${item.quantity}x [${item.menuItemId}] ${item.name} | SAUCE=${item.sauceOption} | ADDON=${addonsText} | NOTE=${noteText} | RM${lineTotal}`;
    });

    const lines = [
      '#SD-ORDER',
      `ORDER_ID: ${code}`,
      `NAME: ${customerName.trim().replace(/\n/g, ' ') || 'Guest'}`,
      `PHONE: ${cleanPhone}`,
      `FULFILLMENT: ${fulfillment.toUpperCase()}`,
      `ZONE: ${fulfillment === 'pickup' ? 'Self-Pickup' : deliveryZone}`,
      `ADDRESS: ${fulfillment === 'delivery' ? address.trim().replace(/\n/g, ', ') : 'N/A'}`,
      `WINDOW: ${timeSlot.toUpperCase()} (${TIME_WINDOWS[timeSlot].hours})`,
      `PAYMENT: ${paymentMethod.toUpperCase()}`,
      ...itemsLines,
      `BOWL_COUNT: ${bowlCount}`,
      `SUBTOTAL: RM${subtotal.toFixed(2)}`,
      `DELIVERY_FEE: RM${deliveryFee.toFixed(2)}`,
      `TOTAL: RM${total.toFixed(2)}`,
      `NOTES: ${orderNotes.trim().replace(/\n/g, ' ') || 'none'}`,
      '#END-SD-ORDER',
    ];

    const waPhone = storeConfig.whatsappNumber.replace(/[^0-9]/g, '');
    return `https://wa.me/${waPhone}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  const validateForm = (): { message: string; field: 'name' | 'phone' | 'address' | null } | null => {
    if (cart.length === 0) return { message: 'Your bag is empty.', field: null };
    if (!storeConfig.isOpen) {
      return { message: 'Online ordering is currently paused by the kitchen.', field: null };
    }
    if (bowlCount > 50) {
      return {
        message: 'Maximum 50 bowls per online order. Please contact us via WhatsApp for catering.',
        field: null,
      };
    }
    if (customerName.trim().length < 1) {
      return { message: 'Please enter your name.', field: 'name' };
    }
    const cleanPhone = sanitizePhone(customerPhone);
    if (cleanPhone.length < 6) {
      return { message: 'Please enter a valid WhatsApp phone number.', field: 'phone' };
    }
    if (fulfillment === 'delivery' && address.trim().length < 5) {
      return { message: 'Please enter your delivery unit/street address.', field: 'address' };
    }
    return null;
  };

  const showValidationError = (err: { message: string; field: 'name' | 'phone' | 'address' | null }) => {
    setErrorMsg(err.message);
    setFieldError(err.field);
    setSubmitting(false);

    requestAnimationFrame(() => {
      const target =
        err.field === 'name'
          ? nameInputRef.current
          : err.field === 'phone'
          ? phoneInputRef.current
          : err.field === 'address'
          ? addressInputRef.current
          : null;
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.focus({ preventScroll: true });
      }
    });
  };

  const handlePlaceOnlineOrder = async () => {
    const validationError = validateForm();
    if (validationError) {
      showValidationError(validationError);
      return;
    }

    setErrorMsg('');
    setFieldError(null);
    setSubmitting(true);

    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await signInWithGoogle();
      }

      if (!activeUser.emailVerified) {
        setErrorMsg('Please use a verified Google account to place an online order, or send via WhatsApp below.');
        setSubmitting(false);
        return;
      }

      const orderCode = generateOrderCode();
      const orderRef = doc(collection(db, 'orders'));

      const itemsPayload: OrderLineItem[] = cart.slice(0, 15).map((item) => {
        const addOnUnit = item.addOns.reduce((s, a) => s + a.price, 0);
        const unit = Number((item.unitPrice + addOnUnit).toFixed(2));
        return {
          menuItemId: item.menuItemId,
          name: item.name,
          quantity: item.quantity,
          unitPrice: unit,
          sauceOption: item.sauceOption,
          addOns: item.addOns.map((a) => a.name),
          notes: item.notes.slice(0, 120),
          lineTotal: Number((unit * item.quantity).toFixed(2)),
        };
      });

      const payload = {
        orderCode,
        customerUid: activeUser.uid,
        customerName: customerName.trim().slice(0, 80),
        customerPhone: sanitizePhone(customerPhone),
        fulfillment,
        deliveryZone: fulfillment === 'delivery' ? deliveryZone.slice(0, 60) : 'Self-Pickup',
        address: fulfillment === 'delivery' ? address.trim().slice(0, 240) : '',
        timeSlot,
        paymentMethod,
        items: itemsPayload,
        subtotal: Number(subtotal.toFixed(2)),
        deliveryFee: Number(deliveryFee.toFixed(2)),
        total: Number(total.toFixed(2)),
        bowlCount,
        status: 'pending' as const,
        notes: orderNotes.trim().slice(0, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      try {
        await setDoc(orderRef, payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `orders/${orderRef.id}`);
      }

      setReceipt({
        orderCode,
        total,
        fulfillment,
        timeSlot,
        paymentMethod,
        whatsappUrl: buildWhatsappUrl(orderCode),
      });
      onClearCart();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to submit order.';
      setErrorMsg(msg.includes('popup-closed') ? 'Sign-in was cancelled. You can also send your order via WhatsApp.' : msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsappOrder = () => {
    const validationError = validateForm();
    if (validationError) {
      showValidationError(validationError);
      return;
    }
    setErrorMsg('');
    setFieldError(null);
    const code = generateOrderCode();
    const url = buildWhatsappUrl(code);
    setReceipt({
      orderCode: code,
      total,
      fulfillment,
      timeSlot,
      paymentMethod,
      whatsappUrl: url,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label="Order Bag"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col border-l border-zinc-200"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-zinc-900">
              {receipt ? 'Order Ready to Confirm' : 'Your Order Bag'}
            </h2>
            {!receipt && (
              <p className="text-xs text-zinc-500 tabular-nums">
                {bowlCount} {bowlCount === 1 ? 'bowl' : 'bowls'} · Subang Jaya direct pricing
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              onClose();
            }}
            aria-label="Close bag"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-zinc-600 hover:bg-zinc-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {receipt ? (
          <div className="p-6 flex-1 overflow-y-auto space-y-6">
            <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-5">
              <div className="flex items-center gap-2 text-[#16A34A] mb-2">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-sm font-semibold">Ticket Created</span>
              </div>
              <p className="font-mono text-2xl font-bold text-zinc-900 tabular-nums">
                {receipt.orderCode}
              </p>
              <p className="text-sm text-zinc-600 mt-2">
                {receipt.fulfillment === 'pickup' ? 'Self-Pickup' : 'Local Delivery'} · {TIME_WINDOWS[receipt.timeSlot].label} ({TIME_WINDOWS[receipt.timeSlot].hours})
              </p>
              <p className="font-mono text-lg font-semibold text-zinc-900 tabular-nums mt-3 pt-3 border-t border-zinc-200">
                Total: RM{receipt.total.toFixed(2)}
              </p>
            </div>

            {receipt.paymentMethod === 'duitnow' && (
              <div className="text-sm text-zinc-600 leading-relaxed bg-white border border-zinc-200 rounded-lg p-4">
                <p className="font-semibold text-zinc-900 mb-1">DuitNow Payment Step</p>
                <p>{storeConfig.duitNowNote}</p>
              </div>
            )}

            <div className="space-y-3">
              <a
                href={receipt.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#15803D] text-white text-sm font-semibold rounded-lg hover:bg-[#166534] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Send Order Receipt on WhatsApp
              </a>

              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  onClose();
                  onViewTrackedOrders();
                }}
                className="w-full px-5 py-2.5 border border-zinc-300 text-zinc-900 text-sm font-medium rounded-lg hover:bg-zinc-50 transition-colors"
              >
                View Live Order Status
              </button>
            </div>
          </div>
        ) : cart.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <p className="font-display text-lg font-semibold text-zinc-900 mb-2">
              Your bag is empty
            </p>
            <p className="text-sm text-zinc-500 max-w-xs mb-6">
              Choose Classic Beef, Chicken Thigh, or Combo Pepper Corn Rice to build your order.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-[#18181B] text-white text-sm font-semibold rounded-lg hover:bg-zinc-800 transition-colors"
            >
              Browse Menu
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
              {/* Itemized List */}
              <div className="divide-y divide-zinc-100">
                {cart.map((item) => {
                  const addOnSum = item.addOns.reduce((s, a) => s + a.price, 0);
                  const lineTotal = (item.unitPrice + addOnSum) * item.quantity;
                  return (
                    <div key={item.cartId} className="py-3.5 first:pt-0 flex gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-16 h-16 rounded-lg object-cover border border-zinc-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-zinc-900 leading-snug truncate">
                            {item.name}
                          </p>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => onRemoveItem(item.cartId)}
                            className="text-zinc-400 hover:text-red-600 p-0.5 shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-xs text-zinc-500 mt-0.5">{item.sauceOption}</p>
                        {item.addOns.length > 0 && (
                          <p className="text-xs text-zinc-500 mt-0.5">
                            + {item.addOns.map((a) => a.name).join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-[#9A3412] mt-0.5">Note: {item.notes}</p>
                        )}
                        <div className="mt-2.5 flex items-center justify-between">
                          <div className="inline-flex items-center border border-zinc-200 rounded-md">
                            <button
                              type="button"
                              aria-label="Decrease item quantity"
                              onClick={() => onUpdateQty(item.cartId, -1)}
                              className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-50"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              aria-label="Increase item quantity"
                              onClick={() => onUpdateQty(item.cartId, 1)}
                              className="w-7 h-7 flex items-center justify-center text-zinc-600 hover:bg-zinc-50"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="font-mono text-sm font-semibold text-zinc-900 tabular-nums">
                            RM{lineTotal.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Fulfillment Details */}
              <div className="pt-4 border-t border-zinc-200 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-zinc-900 mb-2">Fulfillment</p>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setFulfillment('pickup')}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                        fulfillment === 'pickup'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Self-Pickup (Free)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFulfillment('delivery')}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                        fulfillment === 'delivery'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Delivery (+RM{storeConfig.deliveryFee.toFixed(2)})
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-zinc-900 mb-2">Pre-Order Window</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(['lunch', 'dinner'] as TimeSlot[]).map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTimeSlot(slot)}
                        className={`p-2.5 text-left rounded-lg border transition-colors ${
                          timeSlot === slot
                            ? 'border-[#C2410C] bg-[#C2410C]/5'
                            : 'border-zinc-200 hover:border-zinc-300'
                        }`}
                      >
                        <p className="text-xs font-semibold text-zinc-900">
                          {TIME_WINDOWS[slot].label}
                        </p>
                        <p className="text-[11px] text-zinc-500 tabular-nums">
                          {TIME_WINDOWS[slot].hours}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                {fulfillment === 'delivery' && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-900 mb-1.5">
                        Subang Jaya / USJ Zone
                      </label>
                      <select
                        value={deliveryZone}
                        onChange={(e) => setDeliveryZone(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                      >
                        {DELIVERY_ZONES.map((z) => (
                          <option key={z} value={z}>
                            {z}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="checkout-address" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                        Delivery Address / Unit No. <span className="text-[#C2410C]">*</span>
                      </label>
                      <textarea
                        ref={addressInputRef}
                        id="checkout-address"
                        rows={2}
                        maxLength={240}
                        value={address}
                        aria-invalid={fieldError === 'address'}
                        onChange={(e) => {
                          setAddress(e.target.value);
                          if (fieldError === 'address') {
                            setFieldError(null);
                            setErrorMsg('');
                          }
                        }}
                        placeholder="Block, unit, street name, landmark"
                        className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                          fieldError === 'address'
                            ? 'border-red-500 bg-red-50/40 focus:ring-red-500'
                            : 'border-zinc-200 focus:ring-[#C2410C]'
                        }`}
                      />
                      {fieldError === 'address' && (
                        <p className="text-[11px] text-red-700 mt-1">Please enter your delivery address.</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="checkout-name" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                      Your Name <span className="text-[#C2410C]">*</span>
                    </label>
                    <input
                      ref={nameInputRef}
                      id="checkout-name"
                      type="text"
                      autoComplete="name"
                      maxLength={80}
                      value={customerName}
                      aria-invalid={fieldError === 'name'}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (fieldError === 'name') {
                          setFieldError(null);
                          setErrorMsg('');
                        }
                      }}
                      placeholder="e.g., Amir"
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                        fieldError === 'name'
                          ? 'border-red-500 bg-red-50/40 focus:ring-red-500'
                          : 'border-zinc-200 focus:ring-[#C2410C]'
                      }`}
                    />
                    {fieldError === 'name' && (
                      <p className="text-[11px] text-red-700 mt-1">Name is required.</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="checkout-phone" className="block text-xs font-semibold text-zinc-900 mb-1.5">
                      WhatsApp Number <span className="text-[#C2410C]">*</span>
                    </label>
                    <input
                      ref={phoneInputRef}
                      id="checkout-phone"
                      type="tel"
                      autoComplete="tel"
                      maxLength={24}
                      value={customerPhone}
                      aria-invalid={fieldError === 'phone'}
                      onChange={(e) => {
                        setCustomerPhone(e.target.value);
                        if (fieldError === 'phone') {
                          setFieldError(null);
                          setErrorMsg('');
                        }
                      }}
                      placeholder="e.g., 012-345 6789"
                      className={`w-full px-3 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 ${
                        fieldError === 'phone'
                          ? 'border-red-500 bg-red-50/40 focus:ring-red-500'
                          : 'border-zinc-200 focus:ring-[#C2410C]'
                      }`}
                    />
                    {fieldError === 'phone' && (
                      <p className="text-[11px] text-red-700 mt-1">Valid phone number required.</p>
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-zinc-900 mb-2">Payment Method</p>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('duitnow')}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                        paymentMethod === 'duitnow'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      DuitNow QR / Transfer
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('cod')}
                      className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                        paymentMethod === 'cod'
                          ? 'bg-white text-zinc-900 shadow-xs'
                          : 'text-zinc-600 hover:text-zinc-900'
                      }`}
                    >
                      Cash (COD / Pickup)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-900 mb-1.5">
                    Delivery / Pickup Note (Optional)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    placeholder="e.g., Leave at guardhouse, extra spoons"
                    className="w-full px-3 py-2 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C]"
                  />
                </div>
              </div>
            </div>

            {/* Footer Totals & Submit */}
            <div className="p-5 border-t border-zinc-200 bg-zinc-50 space-y-3 shrink-0">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal ({bowlCount} bowls)</span>
                  <span className="font-mono tabular-nums">RM{subtotal.toFixed(2)}</span>
                </div>
                {fulfillment === 'delivery' && (
                  <div className="flex justify-between text-zinc-600">
                    <span>Est. Delivery ({deliveryZone})</span>
                    <span className="font-mono tabular-nums">RM{deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between font-semibold text-zinc-900 text-base pt-1.5 border-t border-zinc-200">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">RM{total.toFixed(2)}</span>
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={handlePlaceOnlineOrder}
                className="w-full px-5 py-3 bg-[#C2410C] text-white text-sm font-semibold rounded-lg hover:bg-[#9A3412] disabled:bg-zinc-300 transition-colors"
              >
                {submitting
                  ? 'Placing Order...'
                  : user
                  ? `Place Online Order · RM${total.toFixed(2)}`
                  : 'Sign In & Place Online Order'}
              </button>

              <button
                type="button"
                onClick={handleWhatsappOrder}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-zinc-700 border border-zinc-300 bg-white rounded-lg hover:bg-zinc-100 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#15803D]" />
                Or order directly via WhatsApp (no sign-in)
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
