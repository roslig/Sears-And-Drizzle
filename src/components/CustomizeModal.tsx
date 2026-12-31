import { Minus, Plus, X, Check } from 'lucide-react';
import { useState } from 'react';
import { ADD_ONS, SAUCE_OPTIONS } from '../data/searDrizzleData';
import type { CartItem, MenuItem, SauceOption } from '../types';

interface CustomizeModalProps {
  item: MenuItem;
  onClose: () => void;
  onAddToBag: (cartItem: CartItem) => void;
}

export function CustomizeModal({
  item,
  onClose,
  onAddToBag,
}: CustomizeModalProps) {
  const [selectedAddOns, setSelectedAddOns] = useState<string[]>([]);
  const [sauceOption, setSauceOption] = useState<SauceOption>(SAUCE_OPTIONS[0]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [imageMode, setImageMode] = useState<'clean' | 'promo'>('clean');

  const toggleAddOn = (id: string) => {
    setSelectedAddOns((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  };

  const chosenAddOns = ADD_ONS.filter((a) => selectedAddOns.includes(a.id));
  const addOnsUnitSum = chosenAddOns.reduce((sum, a) => sum + a.price, 0);
  const unitPrice = item.directPrice + addOnsUnitSum;
  const lineTotal = unitPrice * quantity;

  const handleConfirm = () => {
    const cartItem: CartItem = {
      cartId: `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      menuItemId: item.id,
      name: item.name,
      unitPrice: item.directPrice,
      quantity,
      sauceOption,
      addOns: chosenAddOns.map((a) => ({ id: a.id, name: a.name, price: a.price })),
      notes: notes.trim().slice(0, 120),
      image: item.cleanImage,
    };
    onAddToBag(cartItem);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Customize ${item.name}`}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white sm:rounded-2xl rounded-t-2xl overflow-hidden max-h-[92vh] flex flex-col border border-zinc-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Photo Area */}
        <div className="relative aspect-[16/9] sm:aspect-[2/1] bg-zinc-100 shrink-0 overflow-hidden">
          <img
            src={imageMode === 'clean' ? item.cleanImage : item.promoImage}
            alt={item.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization modal"
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 text-zinc-900 flex items-center justify-center hover:bg-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="absolute bottom-3 left-3 flex items-center gap-1 bg-black/65 backdrop-blur-sm p-1 rounded-lg">
            <button
              type="button"
              onClick={() => setImageMode('clean')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                imageMode === 'clean' ? 'bg-white text-zinc-900' : 'text-zinc-200 hover:text-white'
              }`}
            >
              Bowl Photo
            </button>
            <button
              type="button"
              onClick={() => setImageMode('promo')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                imageMode === 'promo' ? 'bg-white text-zinc-900' : 'text-zinc-200 hover:text-white'
              }`}
            >
              Promo Poster
            </button>
          </div>
        </div>

        {/* Scrollable Options */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#C2410C] font-medium mb-1">{item.tagline}</p>
                <h2 className="font-display text-xl font-bold text-zinc-900">{item.name}</h2>
              </div>
              <p className="font-mono text-lg font-semibold text-zinc-900 tabular-nums shrink-0">
                RM{item.directPrice.toFixed(2)}
              </p>
            </div>
            <p className="text-sm text-zinc-600 mt-2 leading-relaxed">{item.description}</p>
            <p className="text-xs text-zinc-500 mt-2">{item.searRule}</p>
          </div>

          {/* Sauce Preference */}
          <div className="pt-4 border-t border-zinc-200">
            <p className="text-sm font-semibold text-zinc-900 mb-2.5">
              Sauce &amp; Pepper Preference
            </p>
            <div className="grid grid-cols-1 gap-2">
              {SAUCE_OPTIONS.map((opt) => {
                const active = sauceOption === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSauceOption(opt)}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-sm text-left transition-colors ${
                      active
                        ? 'border-[#C2410C] bg-[#C2410C]/5 text-zinc-900 font-medium'
                        : 'border-zinc-200 text-zinc-700 hover:border-zinc-300'
                    }`}
                  >
                    <span>{opt}</span>
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        active ? 'border-[#C2410C] bg-[#C2410C] text-white' : 'border-zinc-300'
                      }`}
                    >
                      {active && <Check className="w-2.5 h-2.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add-Ons */}
          <div className="pt-4 border-t border-zinc-200">
            <p className="text-sm font-semibold text-zinc-900 mb-2.5">
              Add-Ons (Optional)
            </p>
            <div className="space-y-2">
              {ADD_ONS.map((addon) => {
                const checked = selectedAddOns.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    onClick={() => toggleAddOn(addon.id)}
                    className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border text-left transition-colors ${
                      checked
                        ? 'border-zinc-900 bg-zinc-50'
                        : 'border-zinc-200 hover:border-zinc-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          checked
                            ? 'bg-zinc-900 border-zinc-900 text-white'
                            : 'border-zinc-300 bg-white'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-zinc-900">{addon.name}</p>
                        <p className="text-xs text-zinc-500">{addon.note}</p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-zinc-700 tabular-nums shrink-0">
                      +RM{addon.price.toFixed(2)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Special Kitchen Note */}
          <div className="pt-4 border-t border-zinc-200">
            <label
              htmlFor="bowl-notes"
              className="block text-sm font-semibold text-zinc-900 mb-2"
            >
              Special Request (Optional)
            </label>
            <input
              id="bowl-notes"
              type="text"
              maxLength={120}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., No scallions, extra well-done beef"
              className="w-full px-3.5 py-2.5 text-sm border border-zinc-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#C2410C] focus:border-transparent"
            />
          </div>
        </div>

        {/* Sticky Footer Action */}
        <div className="p-4 sm:p-5 border-t border-zinc-200 bg-zinc-50 flex items-center justify-between gap-4 shrink-0">
          <div className="inline-flex items-center border border-zinc-300 rounded-lg bg-white">
            <button
              type="button"
              aria-label="Decrease quantity"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-10 h-10 flex items-center justify-center text-zinc-700 hover:bg-zinc-50 rounded-l-lg"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-10 text-center font-mono text-sm font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              aria-label="Increase quantity"
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="w-10 h-10 flex items-center justify-center text-zinc-700 hover:bg-zinc-50 rounded-r-lg"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#C2410C] text-white text-sm font-semibold rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap"
          >
            <span>Add to Bag</span>
            <span className="font-mono tabular-nums">· RM{lineTotal.toFixed(2)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
