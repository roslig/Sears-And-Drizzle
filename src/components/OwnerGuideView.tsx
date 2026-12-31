import { Check, ExternalLink, FileText, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  DEFAULT_COSTING_ROWS,
  EQUIPMENT_SPECS,
  LAUNCH_PHASES,
  LAUNCH_STEPS,
  MENU_ITEMS,
  PACKAGING_BENCHMARKS,
  SCALABLE_INGREDIENTS,
  STICKER_SHEET_PDF_URL,
  SUPPLIERS,
} from '../data/searDrizzleData';
import { db, handleFirestoreError } from '../firebase';
import { OperationType } from '../types';

type GuideTab = 'checklist' | 'recipes' | 'costing' | 'suppliers';

const LOCAL_CHECKLIST_KEY = 'sd_launch_checklist_v1';

interface OwnerGuideViewProps {
  user: User | null;
  authReady: boolean;
}

export function OwnerGuideView({ user, authReady }: OwnerGuideViewProps) {
  const [activeTab, setActiveTab] = useState<GuideTab>('checklist');

  // Launch checklist state (cloud-synced when signed in & verified, else localStorage)
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_CHECKLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [syncing, setSyncing] = useState(false);

  // Scaling calculator state
  const [batchBowls, setBatchBowls] = useState<number>(20);
  const [recipeCategory, setRecipeCategory] = useState<
    'rice' | 'beef_toppings' | 'chicken_marinade' | 'garlic_soy' | 'brown_pepper'
  >('rice');

  // Costing calculator state (20-bowl baseline editable)
  const [costOverrides, setCostOverrides] = useState<Record<string, { low: number; high: number }>>(() => {
    const init: Record<string, { low: number; high: number }> = {};
    DEFAULT_COSTING_ROWS.forEach((row) => {
      init[row.id] = { low: row.defaultLow, high: row.defaultHigh };
    });
    return init;
  });
  const [platformCommissionPct, setPlatformCommissionPct] = useState<number>(30);

  const uid = user?.uid;
  const emailVerified = user?.emailVerified;

  useEffect(() => {
    if (!authReady || !uid || !emailVerified) return;

    let cancelled = false;
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'checklists', uid));
        if (!cancelled && snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.completedSteps)) {
            setCompletedIds(data.completedSteps);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `checklists/${uid}`);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authReady, uid, emailVerified]);

  const toggleStep = async (stepId: string) => {
    const next = completedIds.includes(stepId)
      ? completedIds.filter((id) => id !== stepId)
      : [...completedIds, stepId];

    setCompletedIds(next);
    try {
      localStorage.setItem(LOCAL_CHECKLIST_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }

    if (uid && emailVerified) {
      setSyncing(true);
      try {
        await setDoc(doc(db, 'checklists', uid), {
          ownerUid: uid,
          completedSteps: next.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `checklists/${uid}`);
      } finally {
        setSyncing(false);
      }
    }
  };

  const resetCosting = () => {
    const init: Record<string, { low: number; high: number }> = {};
    DEFAULT_COSTING_ROWS.forEach((row) => {
      init[row.id] = { low: row.defaultLow, high: row.defaultHigh };
    });
    setCostOverrides(init);
  };

  const batchTotalLow = DEFAULT_COSTING_ROWS.reduce(
    (s, r) => s + (costOverrides[r.id]?.low ?? r.defaultLow),
    0
  );
  const batchTotalHigh = DEFAULT_COSTING_ROWS.reduce(
    (s, r) => s + (costOverrides[r.id]?.high ?? r.defaultHigh),
    0
  );
  const cogsLowPerBowl = batchTotalLow / 20;
  const cogsHighPerBowl = batchTotalHigh / 20;
  const cogsMidPerBowl = (cogsLowPerBowl + cogsHighPerBowl) / 2;

  const progressPct = Math.round((completedIds.length / LAUNCH_STEPS.length) * 100);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#C2410C] mb-1">
            Subang Jaya Homebase Playbook
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-900">
            Step-by-Step Owner Launch Guide
          </h1>
          <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl">
            Every workflow, scaling table, costing benchmark, supplier, and printable sticker asset extracted directly from your uploaded Sear &amp; Drizzle documents.
          </p>
        </div>

        {/* Segmented Tab Bar */}
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg overflow-x-auto max-w-full shrink-0">
          {[
            { id: 'checklist', label: 'Launch Checklist' },
            { id: 'recipes', label: 'Recipes & Scaling' },
            { id: 'costing', label: 'Costing & Profit' },
            { id: 'suppliers', label: 'Suppliers & Stickers' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as GuideTab)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 transition-colors ${
                activeTab === tab.id
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: LAUNCH CHECKLIST */}
      {activeTab === 'checklist' && (
        <div className="space-y-8">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="text-xs text-zinc-500 mb-1">
                Overall Readiness {syncing ? '· Saving...' : uid && emailVerified ? '· Synced to your account' : '· Saved in this browser'}
              </p>
              <p className="font-mono text-3xl font-bold text-zinc-900 tabular-nums">
                {completedIds.length} / {LAUNCH_STEPS.length}{' '}
                <span className="text-base font-normal text-zinc-500">({progressPct}%)</span>
              </p>
            </div>
            <div className="w-full sm:w-80">
              <div className="h-2.5 bg-zinc-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C2410C] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-xs text-zinc-500 mt-2">
                Follow phases 1 to 5 in order before onboarding onto GrabFood / Foodpanda.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {LAUNCH_PHASES.map((phase) => {
              const steps = LAUNCH_STEPS.filter((s) => s.phase === phase.phase);
              const doneInPhase = steps.filter((s) => completedIds.includes(s.id)).length;
              return (
                <section
                  key={phase.phase}
                  className="bg-white border border-zinc-200 rounded-xl overflow-hidden"
                >
                  <div className="px-5 py-4 bg-zinc-50 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-display text-base font-bold text-zinc-900">
                        {phase.phase}. {phase.title}
                      </h2>
                    </div>
                    <p className="font-mono text-xs text-zinc-500 tabular-nums">
                      {phase.timeline} · {doneInPhase}/{steps.length} done
                    </p>
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {steps.map((step) => {
                      const done = completedIds.includes(step.id);
                      return (
                        <button
                          key={step.id}
                          type="button"
                          onClick={() => toggleStep(step.id)}
                          className="w-full text-left px-5 py-4 flex items-start gap-3.5 hover:bg-zinc-50/70 transition-colors"
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              done
                                ? 'bg-[#15803D] border-[#15803D] text-white'
                                : 'border-zinc-300 bg-white'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <p
                                className={`text-sm font-semibold ${
                                  done ? 'line-through text-zinc-400' : 'text-zinc-900'
                                }`}
                              >
                                {step.title}
                              </p>
                              {step.costEstimate && (
                                <span className="font-mono text-xs text-zinc-500 tabular-nums shrink-0">
                                  {step.costEstimate}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-zinc-600 mt-1 leading-relaxed">
                              {step.detail}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: RECIPES & SCALING */}
      {activeTab === 'recipes' && (
        <div className="space-y-8">
          <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-900">
                  Batch Scaling Calculator
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Baseline: 90g raw jasmine rice yields ~230–250g cooked seasoned rice per bowl.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {[3, 15, 20, 30, 45].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBatchBowls(preset)}
                    className={`px-3 py-1.5 font-mono text-xs font-semibold rounded-lg border transition-colors tabular-nums ${
                      batchBowls === preset
                        ? 'bg-[#18181B] text-white border-[#18181B]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                    }`}
                  >
                    {preset} Bowls
                  </button>
                ))}
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={batchBowls}
                  onChange={(e) => setBatchBowls(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
                  aria-label="Custom bowl count"
                  className="w-20 px-2.5 py-1.5 font-mono text-xs border border-zinc-300 rounded-lg text-center tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-zinc-100 rounded-lg w-fit">
              {[
                { id: 'rice', label: 'Rice Base' },
                { id: 'beef_toppings', label: 'Beef & Toppings' },
                { id: 'chicken_marinade', label: 'Chicken Marinade' },
                { id: 'garlic_soy', label: 'Sauce 1: Garlic Soy' },
                { id: 'brown_pepper', label: 'Sauce 2: Brown Pepper' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setRecipeCategory(cat.id as typeof recipeCategory)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                    recipeCategory === cat.id
                      ? 'bg-white text-zinc-900 shadow-xs'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
                    <th className="py-2.5 pr-4 font-semibold">Ingredient</th>
                    <th className="py-2.5 px-4 font-semibold text-right whitespace-nowrap">
                      For {batchBowls} Bowls
                    </th>
                    <th className="py-2.5 pl-4 font-semibold">Prep Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {SCALABLE_INGREDIENTS.filter((i) => i.category === recipeCategory).map((ing) => {
                    const rawQty = ing.amountPerBowl * batchBowls;
                    const decimals = ing.displayRounding ?? 1;
                    const formatted =
                      ing.unit === 'g' && rawQty >= 1000
                        ? `${(rawQty / 1000).toFixed(2)} kg`
                        : ing.unit === 'ml' && rawQty >= 1000
                        ? `${(rawQty / 1000).toFixed(2)} L`
                        : `${rawQty.toFixed(decimals).replace(/\.0+$/, '')} ${ing.unit}`;
                    return (
                      <tr key={ing.name} className="hover:bg-zinc-50/70">
                        <td className="py-3 pr-4 font-medium text-zinc-900">{ing.name}</td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#C2410C] text-right tabular-nums whitespace-nowrap">
                          {formatted}
                        </td>
                        <td className="py-3 pl-4 text-xs text-zinc-600">{ing.notes}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Equipment Specs */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6">
            <h3 className="font-display text-lg font-bold text-zinc-900 mb-4">
              Rice Cooker Capacity Planning
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
                    <th className="py-2.5 pr-4 font-semibold">Equipment</th>
                    <th className="py-2.5 px-4 font-semibold">Safe Working Limit</th>
                    <th className="py-2.5 px-4 font-semibold">Output / Cycle</th>
                    <th className="py-2.5 pl-4 font-semibold">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {EQUIPMENT_SPECS.map((eq) => (
                    <tr key={eq.name}>
                      <td className="py-3 pr-4 font-medium text-zinc-900">{eq.name}</td>
                      <td className="py-3 px-4 text-xs text-zinc-600">{eq.safeLimit}</td>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-zinc-900 tabular-nums whitespace-nowrap">
                        {eq.output}
                      </td>
                      <td className="py-3 pl-4 text-xs text-zinc-600">{eq.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Key SOP Reminders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-2">
              <h3 className="font-display text-base font-bold text-zinc-900">
                High-Heat Sear Rules (Beef vs Chicken)
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                <strong>Beef (110g):</strong> Smoking hot cast-iron or griddle. Sear 60–90 seconds spread flat; pull at ~90% cooked so carryover heat finishes inside the sealed bowl.
              </p>
              <p className="text-sm text-zinc-600 leading-relaxed">
                <strong>Chicken Thigh (110g):</strong> Sear thinly sliced marinated thigh ~2 minutes until golden edges form and <strong>100% cooked through</strong>. Add 30g white onion in the final 30 seconds.
              </p>
              <p className="text-sm text-zinc-600 leading-relaxed">
                <strong>Combo:</strong> 55g shabu-shabu beef + 55g marinated chicken thigh per bowl.
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-2">
              <h3 className="font-display text-base font-bold text-zinc-900">
                Sauce Holding &amp; Portion Rules
              </h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Both <strong>Signature Garlic Soy (Amakuchi)</strong> and <strong>Sweet Brown Pepper (Karakuchi)</strong> are Halal-friendly and hold 2–3 weeks chilled in squeeze bottles.
              </p>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Standard portion is 20–25ml per 1oz PP snap-lid tub. If the 25-minute stress test tastes too salty over seasoned rice, reduce to 15–18ml per tub (saves ~25% sauce cost).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COSTING & PROFIT */}
      {activeTab === 'costing' && (
        <div className="space-y-8">
          {/* Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 mb-1">20-Bowl Batch Cost</p>
              <p className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                RM{batchTotalLow.toFixed(2)} – {batchTotalHigh.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 mb-1">COGS per Bowl</p>
              <p className="font-mono text-xl font-bold text-zinc-900 tabular-nums">
                RM{cogsLowPerBowl.toFixed(2)} – {cogsHighPerBowl.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 mb-1">Midpoint COGS / Bowl</p>
              <p className="font-mono text-xl font-bold text-[#C2410C] tabular-nums">
                RM{cogsMidPerBowl.toFixed(2)}
              </p>
            </div>
            <div className="bg-white border border-zinc-200 rounded-xl p-5">
              <p className="text-xs text-zinc-500 mb-1">Beef Direct Margin</p>
              <p className="font-mono text-xl font-bold text-[#15803D] tabular-nums">
                RM{(15.9 - cogsMidPerBowl).toFixed(2)} / bowl
              </p>
            </div>
          </div>

          {/* Editable 20-Bowl Costing Table */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-900">
                  20-Bowl Beef Costing Sheet (Editable)
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Adjust any wholesale cost below when supplier prices change to recalculate margins instantly.
                </p>
              </div>
              <button
                type="button"
                onClick={resetCosting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-zinc-300 text-zinc-700 rounded-lg hover:bg-zinc-50 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Defaults
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
                    <th className="py-2.5 pr-4 font-semibold">Ingredient / Item</th>
                    <th className="py-2.5 px-3 font-semibold">Bulk Basis</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Low (RM / 20)</th>
                    <th className="py-2.5 px-3 font-semibold text-right">High (RM / 20)</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Per Bowl (Mid)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {DEFAULT_COSTING_ROWS.map((row) => {
                    const vals = costOverrides[row.id] ?? { low: row.defaultLow, high: row.defaultHigh };
                    const midUnit = (vals.low + vals.high) / 2 / 20;
                    return (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-4">
                          <p className="font-medium text-zinc-900">{row.item}</p>
                          <p className="text-xs text-zinc-500">{row.note}</p>
                        </td>
                        <td className="py-2.5 px-3 text-xs text-zinc-600">{row.bulkUnit}</td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            step={0.1}
                            value={vals.low}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value) || 0);
                              setCostOverrides((p) => ({
                                ...p,
                                [row.id]: { ...vals, low: v },
                              }));
                            }}
                            className="w-24 px-2 py-1 text-right font-mono text-xs border border-zinc-200 rounded tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <input
                            type="number"
                            min={0}
                            step={0.1}
                            value={vals.high}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value) || 0);
                              setCostOverrides((p) => ({
                                ...p,
                                [row.id]: { ...vals, high: v },
                              }));
                            }}
                            className="w-24 px-2 py-1 text-right font-mono text-xs border border-zinc-200 rounded tabular-nums"
                          />
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono text-xs font-semibold text-zinc-900 tabular-nums">
                          RM{midUnit.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Direct vs Platform Margin Simulator */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-bold text-zinc-900">
                  Direct vs GrabFood / Foodpanda Profit Comparison
                </h3>
                <p className="text-xs text-zinc-500">
                  Compares direct sales against delivery apps after commission (using midpoint RM{cogsMidPerBowl.toFixed(2)} beef COGS).
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-700">
                <span>Platform Commission (%)</span>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={platformCommissionPct}
                  onChange={(e) => setPlatformCommissionPct(Math.min(50, Math.max(0, Number(e.target.value) || 0)))}
                  className="w-16 px-2 py-1 font-mono border border-zinc-300 rounded text-center tabular-nums"
                />
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
                    <th className="py-2.5 pr-4 font-semibold">Menu Item</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Direct Price</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Direct Net / Bowl</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Platform Price</th>
                    <th className="py-2.5 px-3 font-semibold text-right">After {platformCommissionPct}% Fee</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Platform Net / Bowl</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {MENU_ITEMS.map((item) => {
                    const directNet = item.directPrice - cogsMidPerBowl;
                    const afterComm = item.platformPrice * (1 - platformCommissionPct / 100);
                    const platformNet = afterComm - cogsMidPerBowl;
                    return (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-medium text-zinc-900">{item.name}</td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">RM{item.directPrice.toFixed(2)}</td>
                        <td className="py-3 px-3 text-right font-mono font-semibold text-[#15803D] tabular-nums">
                          RM{directNet.toFixed(2)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums">RM{item.platformPrice.toFixed(2)}</td>
                        <td className="py-3 px-3 text-right font-mono text-zinc-600 tabular-nums">
                          RM{afterComm.toFixed(2)}
                        </td>
                        <td className="py-3 pl-3 text-right font-mono font-semibold text-[#18181B] tabular-nums">
                          RM{platformNet.toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SUPPLIERS & STICKERS */}
      {activeTab === 'suppliers' && (
        <div className="space-y-8">
          {/* Sticker Sheet & Promo Assets */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-zinc-900">
                  Printable Sticker Sheet &amp; Launch Posters
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Print at 100% scale (Actual Size) on A4 matte or glossy sticker paper. Includes 9× 58mm bowl lid stickers &amp; 30mm sauce cup stickers.
                </p>
              </div>
              <a
                href={STICKER_SHEET_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C2410C] text-white text-xs font-semibold rounded-lg hover:bg-[#9A3412] transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-4 h-4" />
                Open Sticker Sheet PDF
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {MENU_ITEMS.map((item) => (
                <a
                  key={item.id}
                  href={item.promoImage}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block border border-zinc-200 rounded-xl overflow-hidden hover:border-zinc-400 transition-colors"
                >
                  <div className="aspect-[3/4] bg-zinc-100 overflow-hidden">
                    <img
                      src={item.promoImage}
                      alt={`${item.name} promo poster`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-900 truncate">{item.shortName} Promo</span>
                    <span className="font-mono text-[#C2410C] tabular-nums shrink-0">RM{item.directPrice.toFixed(2)}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Subang Jaya Suppliers */}
          <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-zinc-900">
              Subang Jaya &amp; USJ Packaging Suppliers
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-zinc-200 text-left text-xs text-zinc-500">
                    <th className="py-2.5 pr-4 font-semibold">Supplier</th>
                    <th className="py-2.5 px-3 font-semibold">Location &amp; Hours</th>
                    <th className="py-2.5 px-3 font-semibold">Recommended SKUs</th>
                    <th className="py-2.5 pl-3 font-semibold text-right">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {SUPPLIERS.map((s) => (
                    <tr key={s.name} className="align-top">
                      <td className="py-3 pr-4 font-semibold text-zinc-900">{s.name}</td>
                      <td className="py-3 px-3 text-xs text-zinc-600">
                        <p>{s.location}</p>
                        <p className="text-zinc-400 mt-0.5">{s.hours}</p>
                      </td>
                      <td className="py-3 px-3 text-xs text-zinc-600 max-w-xs">{s.focus}</td>
                      <td className="py-3 pl-3 text-right whitespace-nowrap">
                        {s.whatsapp ? (
                          <a
                            href={`https://wa.me/${s.whatsapp}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                          >
                            WhatsApp
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-xs text-zinc-400">Walk-in</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-4 border-t border-zinc-100">
              <h3 className="text-sm font-semibold text-zinc-900 mb-3">
                Unit Cost Procurement Benchmarks
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {PACKAGING_BENCHMARKS.map((b) => (
                  <div key={b.item} className="border border-zinc-200 rounded-lg p-3.5">
                    <p className="text-xs font-medium text-zinc-900 mb-1">{b.item}</p>
                    <p className="font-mono text-sm font-semibold text-[#C2410C] tabular-nums">
                      ~{b.unitCost} / unit
                    </p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      {b.packPrice} per {b.pack}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
