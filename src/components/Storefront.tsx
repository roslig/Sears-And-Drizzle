import { ArrowRight, Plus, UtensilsCrossed } from 'lucide-react';
import { ADD_ONS, MENU_ITEMS, TIME_WINDOWS } from '../data/searDrizzleData';
import type { AppView, MenuItem, StoreConfig } from '../types';

interface StorefrontProps {
  storeConfig: StoreConfig;
  onSelectBowl: (item: MenuItem) => void;
  onNavigate: (view: AppView) => void;
}

export function Storefront({
  storeConfig,
  onSelectBowl,
  onNavigate,
}: StorefrontProps) {
  const remainingBowls = Math.max(0, storeConfig.dailyCap - storeConfig.bowlsSoldToday);

  const scrollToMenu = () => {
    const el = document.getElementById('menu-grid');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-[#FAFAFA]">
      {/* Slim optional notice banner (≤ 40px) when kitchen is paused */}
      {!storeConfig.isOpen && (
        <div className="bg-[#18181B] text-white text-xs sm:text-sm py-2 px-4 text-center">
          Online ordering is currently paused for the day. Browse our menu or open the Owner Guide.
        </div>
      )}

      {/* Split Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-2 lg:py-4">
            <div>
              <p className="text-xs font-medium text-[#C2410C] tracking-wide mb-4">
                Subang Jaya · Freshly Seared to Order · Direct Kitchen Pricing
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight leading-[1.08] text-zinc-900 text-balance mb-5">
                Hot-plate pepper corn rice, built to arrive sizzling.
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl mb-8">
                110g high-heat seared beef or marinated chicken thigh over al dente beef-stock jasmine rice, finished with a 10g cold unsalted butter cube and twin sealed house sauces.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToMenu}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#C2410C] text-white rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2"
                >
                  Order Bowls Now
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('guide')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-zinc-700 hover:text-zinc-900 underline underline-offset-4 decoration-zinc-300 hover:decoration-zinc-900 transition-colors whitespace-nowrap shrink-0"
                >
                  Step-by-step owner guide
                </button>
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-zinc-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-500">
              <span>{TIME_WINDOWS.lunch.label}: {TIME_WINDOWS.lunch.hours}</span>
              <span aria-hidden="true">·</span>
              <span>{TIME_WINDOWS.dinner.label}: {TIME_WINDOWS.dinner.hours}</span>
              <span aria-hidden="true">·</span>
              <span>{storeConfig.pickupArea}</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-full min-h-[280px] sm:min-h-[380px] rounded-2xl overflow-hidden bg-zinc-200 border border-zinc-200">
              <img
                src={MENU_ITEMS[0].cleanImage}
                alt="Classic Beef Pepper Corn Rice with shabu-shabu beef, butter cube, sweet corn, scallions, and twin sealed house sauces"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent p-5 sm:p-6 flex items-end justify-between gap-4">
                <div className="text-white">
                  <p className="text-xs text-zinc-200">Signature Bowl · Direct Price</p>
                  <p className="font-display text-lg font-semibold leading-snug">
                    Classic Beef Pepper Corn Rice
                  </p>
                </div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums shrink-0">
                  RM{MENU_ITEMS[0].directPrice.toFixed(2)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width 4-column proof/spec row below split hero */}
        <div className="mt-8 pt-6 border-t border-zinc-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-mono text-xl font-semibold text-zinc-900 tabular-nums">
              RM12.90–17.90
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Direct vs RM21.50–28.80 mall chains
            </p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-zinc-900 tabular-nums">
              110g
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Pre-weighed beef or chicken thigh
            </p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-zinc-900 tabular-nums">
              25 min
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              Sealed transit texture stress-tested
            </p>
          </div>
          <div>
            <p className="font-mono text-xl font-semibold text-zinc-900 tabular-nums">
              {remainingBowls} / {storeConfig.dailyCap}
            </p>
            <p className="text-xs text-zinc-500 mt-1">
              {storeConfig.isOpen ? 'Daily batch bowls remaining' : 'Kitchen closed for today'}
            </p>
          </div>
        </div>
      </section>

      {/* Featured Menu Grid */}
      <section
        id="menu-grid"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 border-t border-zinc-200"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900">
              Core Pepper Corn Rice Bowls
            </h2>
            <p className="text-sm text-zinc-600 mt-1.5">
              Every bowl includes seasoned jasmine rice, sweet corn, scallions, 10g cold unsalted butter, and both sealed 1oz house sauces.
            </p>
          </div>
          <p className="text-xs text-zinc-500 whitespace-nowrap shrink-0">
            Self-pickup free · Delivery RM{storeConfig.deliveryFee.toFixed(2)} est.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {MENU_ITEMS.map((item) => {
            const isSoldOut = storeConfig.soldOutItemIds.includes(item.id);
            const canOrder = storeConfig.isOpen && !isSoldOut;

            return (
              <article
                key={item.id}
                className="group bg-white border border-zinc-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="relative aspect-[4/3] w-full bg-zinc-100 overflow-hidden">
                  <img
                    src={item.cleanImage}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03] ${
                      isSoldOut ? 'grayscale opacity-60' : ''
                    }`}
                  />
                  {!isSoldOut ? null : (
                    <div className="absolute inset-0 bg-black/45 flex items-center justify-center">
                      <span className="px-3 py-1 bg-zinc-900 text-white text-xs font-semibold tracking-wide rounded">
                        Sold Out Today
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 mb-1.5">
                    <span>{item.tagline}</span>
                    <span className="tabular-nums">Grab/FP RM{item.platformPrice.toFixed(2)}</span>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-zinc-900 leading-snug mb-2">
                    {item.name}
                  </h3>

                  <p className="text-sm text-zinc-600 leading-relaxed mb-4 flex-1">
                    {item.description}
                  </p>

                  <p className="text-xs text-zinc-500 mb-5">
                    {item.proteinSpec}
                  </p>

                  <div className="pt-4 border-t border-zinc-100 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono text-lg font-semibold text-zinc-900 tabular-nums">
                        RM{item.directPrice.toFixed(2)}
                      </span>
                      <span className="text-xs text-zinc-400 ml-1.5">direct</span>
                    </div>

                    <button
                      type="button"
                      disabled={!canOrder}
                      onClick={() => onSelectBowl(item)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] ${
                        canOrder
                          ? 'bg-[#18181B] text-white hover:bg-[#C2410C]'
                          : 'bg-zinc-100 text-zinc-400 cursor-not-allowed'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {canOrder ? 'Customize' : isSoldOut ? 'Sold Out' : 'Closed'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* High-Margin Add-Ons Row */}
        <div className="mt-12 pt-8 border-t border-zinc-200">
          <div className="flex items-center justify-between gap-4 mb-5">
            <h3 className="font-display text-lg font-semibold text-zinc-900">
              Available Bowl Add-Ons
            </h3>
            <span className="text-xs text-zinc-500">
              Select add-ons when customizing any bowl
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ADD_ONS.map((addon) => (
              <div
                key={addon.id}
                className="bg-white border border-zinc-200 rounded-lg p-4 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-zinc-900 leading-snug">
                    {addon.name}
                  </p>
                  <span className="font-mono text-sm font-semibold text-[#C2410C] tabular-nums whitespace-nowrap shrink-0">
                    +RM{addon.price.toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-zinc-500">{addon.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How to Enjoy Ritual */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-zinc-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#C2410C] mb-3">
              <UtensilsCrossed className="w-4 h-4" />
              <span>Included Instruction Card</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-zinc-900 text-balance mb-3">
              How to get the full sizzle at home
            </h2>
            <p className="text-sm text-zinc-600 leading-relaxed">
              We never pre-pour sauces before delivery. Separating Garlic Soy and Sweet Brown Pepper keeps rice grains firm until you mix them.
            </p>
          </div>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="pt-4 border-t border-zinc-300">
              <p className="font-mono text-xs text-zinc-400 mb-2">01</p>
              <h3 className="font-display text-base font-semibold text-zinc-900 mb-2">
                Uncap &amp; Drizzle Both Sauces
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Pour the Signature Garlic Soy (Amakuchi) and Sweet Brown Pepper Glaze (Karakuchi) straight over the hot protein and rice.
              </p>
            </div>
            <div className="pt-4 border-t border-zinc-300">
              <p className="font-mono text-xs text-zinc-400 mb-2">02</p>
              <h3 className="font-display text-base font-semibold text-zinc-900 mb-2">
                Mix Vigorously for 20 Seconds
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Stir thoroughly while warm so the 10g butter cube emulsifies into every grain of black-pepper jasmine rice and sweet corn.
              </p>
            </div>
            <div className="pt-4 border-t border-zinc-300">
              <p className="font-mono text-xs text-zinc-400 mb-2">03</p>
              <h3 className="font-display text-base font-semibold text-zinc-900 mb-2">
                Optional 60–90s Reheat
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Arrived after a long ride? Microwave the black PP bowl with lid off for 60–90 seconds before drizzling and mixing.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
