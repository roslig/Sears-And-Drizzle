import type {
  AddOn,
  CostingRow,
  LaunchStep,
  MenuItem,
  SauceOption,
  StoreConfig,
  SupplierEntry,
} from '../types';

export const BRAND_LOGO_URL = '/assets/aistudio/Sear___Drizzle_Logo_5dcc5d3c.png';
export const STICKER_SHEET_PDF_URL = '/assets/aistudio/sear_and_drizzle_stickers_94479bd8.pdf';

export const DEFAULT_STORE_CONFIG: StoreConfig = {
  isOpen: true,
  dailyCap: 45,
  bowlsSoldToday: 0,
  whatsappNumber: '60129786188',
  pickupArea: 'Subang Jaya (SS15 / USJ)',
  duitNowNote: 'After placing your order, send your DuitNow transfer receipt via WhatsApp to confirm your kitchen slot.',
  deliveryFee: 5,
  soldOutItemIds: [],
};

export const MENU_ITEMS: MenuItem[] = [
  {
    id: 'classic-beef',
    name: 'Classic Beef Pepper Corn Rice',
    shortName: 'Classic Beef',
    tagline: 'Signature Bowl',
    description:
      'Thinly sliced shabu-shabu beef seared to 90% over beef-stock jasmine pepper rice, sweet kernel corn, scallions, 10g cold unsalted butter, and twin house sauces.',
    directPrice: 15.9,
    platformPrice: 20.9,
    mallBenchmark: 'RM21.50 – RM28.80',
    proteinSpec: '110g shabu-shabu beef · ~240g seasoned rice',
    searRule: '60–90s high-heat sear, finished by carryover heat',
    cleanImage: '/assets/aistudio/01_-_Classic_Beef_Pepper_Corn_Rice__Clean_Shot__2b1e9a7a.jpg',
    promoImage: '/assets/aistudio/04_-_Classic_Beef_Pepper_Corn_Rice__RM15.90_Promo__5bd9d86e.jpg',
    badgeText: 'Signature',
  },
  {
    id: 'chicken',
    name: 'Chicken Pepper Corn Rice',
    shortName: 'Chicken Thigh',
    tagline: 'Juicy Marinade',
    description:
      'Boneless skinless chicken thigh marinated in soy, oyster, garlic, sesame oil, and coarse pepper over seasoned jasmine rice with sweet corn, butter cube, and twin sauces.',
    directPrice: 12.9,
    platformPrice: 17.9,
    mallBenchmark: 'RM19.90 – RM24.90',
    proteinSpec: '110g marinated chicken thigh · ~240g seasoned rice',
    searRule: '2 min high-heat sear until golden and 100% cooked',
    cleanImage: '/assets/aistudio/02_-_Chicken_Pepper_Corn_Rice__Clean_Shot__9ad28281.jpg',
    promoImage: '/assets/aistudio/05_-_Chicken_Pepper_Corn_Rice__RM12.90_Promo__89449a8c.jpg',
    badgeText: 'Intro Price',
  },
  {
    id: 'combo',
    name: 'Combo Beef & Chicken Rice',
    shortName: 'Beef & Chicken Combo',
    tagline: 'Best Value',
    description:
      'Half portion shabu-shabu beef and half portion marinated chicken thigh on our seasoned pepper rice base with sweet corn, scallions, 10g cold butter, and twin sauces.',
    directPrice: 17.9,
    platformPrice: 22.9,
    mallBenchmark: 'RM25.90 – RM31.80',
    proteinSpec: '55g beef + 55g chicken thigh · ~240g seasoned rice',
    searRule: 'Two-zone sear with caramelized sliced white onions',
    cleanImage: '/assets/aistudio/03_-_Combo_Beef___Chicken_Pepper_Corn_Rice__Clean_Shot__511f7ee5.jpg',
    promoImage: '/assets/aistudio/06_-_Combo_Beef___Chicken_Pepper_Corn_Rice__RM17.90_Promo__62201656.jpg',
    badgeText: 'Best Value',
  },
];

export const ADD_ONS: AddOn[] = [
  {
    id: 'onsen-egg',
    name: 'Onsen / Sunny-Side Egg',
    price: 2.0,
    note: 'Packed warm over rice or in separate cup',
  },
  {
    id: 'extra-cheese',
    name: 'Shredded Mozzarella / Cheddar',
    price: 3.0,
    note: 'Melted across proteins under the lid',
  },
  {
    id: 'extra-protein',
    name: 'Extra Protein (+60g)',
    price: 4.5,
    note: '+60g raw shabu-shabu beef or chicken thigh',
  },
  {
    id: 'chili-oil',
    name: 'House Chili Oil / Crispy Garlic',
    price: 1.5,
    note: 'Sealed 0.5–1oz cup for heat and crunch',
  },
];

export const SAUCE_OPTIONS: SauceOption[] = [
  'Standard (Both Separate)',
  'Less Salty (15ml Each)',
  'Extra Black Pepper',
];

export const DELIVERY_ZONES: string[] = [
  'SS15 Subang Jaya',
  'SS14 Subang Jaya',
  'USJ 1 – USJ 6',
  'USJ 7 – USJ 11',
  'Sunway / Bandar Sunway',
  'Other Subang Jaya Area',
];

export const TIME_WINDOWS = {
  lunch: { label: 'Lunch Rush', hours: '11:30 AM – 1:30 PM' },
  dinner: { label: 'Dinner Drop', hours: '5:30 PM – 8:00 PM' },
} as const;

export const EQUIPMENT_SPECS = [
  {
    name: 'Panasonic SR-WN36 (3.6L Commercial)',
    rawCapacity: '20 cups raw (~3.0–3.2 kg)',
    safeLimit: '2.7–2.9 kg rice + 3.0–3.2 L liquid',
    output: '30 – 32 bowls',
    role: 'Primary lunch & dinner peak workhorse',
  },
  {
    name: 'Philips HD4518/62 (1.8L Digital)',
    rawCapacity: '10 cups raw (~1.5–1.6 kg)',
    safeLimit: '1.25–1.45 kg rice + 1.4–1.6 L liquid',
    output: '14 – 16 bowls',
    role: 'Buffer, off-peak cycles & late orders',
  },
  {
    name: 'Combined Synchronized Run',
    rawCapacity: '5.4L total cooker volume',
    safeLimit: '3.95–4.35 kg raw rice combined',
    output: '44 – 48 bowls',
    role: 'Scheduled neighborhood fleet drops',
  },
];

export const LAUNCH_PHASES = [
  {
    phase: 1,
    title: 'Test Kitchen & 25-Min Delivery Stress Test',
    timeline: 'Days 1–3',
  },
  {
    phase: 2,
    title: 'Subang Jaya Compliance & Food Safety (MBSJ)',
    timeline: 'Week 1',
  },
  {
    phase: 3,
    title: 'Packaging Sourcing & Branded Sticker Prep',
    timeline: 'Week 1',
  },
  {
    phase: 4,
    title: 'Hyper-Local Soft Launch (Direct Pre-Orders)',
    timeline: 'Weeks 1–2',
  },
  {
    phase: 5,
    title: 'Platform Onboarding & Bulk Scaling',
    timeline: 'Week 3+',
  },
];

export const LAUNCH_STEPS: LaunchStep[] = [
  {
    id: 'p1-rice-ratio',
    phase: 1,
    title: 'Dial in the 1:1.1 seasoned jasmine rice ratio',
    detail: 'Cook a 3-bowl taste test (270g raw rice + 295–300ml water + 1 beef cube + 1 tbsp light soy + 1 tbsp oyster sauce). Check grains stay firm, not mushy.',
  },
  {
    id: 'p1-sauces',
    phase: 1,
    title: 'Batch both house sauces (Halal-friendly)',
    detail: 'Simmer Signature Garlic Soy (Amakuchi) and Sweet Brown Pepper Sauce (Karakuchi). Cool completely and bottle; holds 2–3 weeks chilled.',
  },
  {
    id: 'p1-25min-test',
    phase: 1,
    title: 'Run the 25-minute sealed counter stress test',
    detail: 'Pack 1–2 sealed bowls with a 10g cold butter cube on the hot seared meat and two sealed 1oz sauce tubs. Wait 25 minutes, open, pour, mix 20s, and grade texture.',
  },
  {
    id: 'p1-salt-check',
    phase: 1,
    title: 'Calibrate salt level & sauce viscosity',
    detail: 'If 20–25ml per tub feels salty over seasoned rice, cut fill to 15–18ml each (saves ~25% sauce cost). Adjust Pepper Sauce thickness with 1–2 tsp warm water if needed.',
  },
  {
    id: 'p2-ssm',
    phase: 2,
    title: 'Register SSM Enterprise via EzBiz portal',
    detail: 'Sole proprietorship registration under food preparation and delivery services via Suruhanjaya Syarikat Malaysia.',
    costEstimate: '~RM30–RM60/yr',
  },
  {
    id: 'p2-lpm',
    phase: 2,
    title: 'Complete KKM Food Handler Course (LPM)',
    detail: 'One-time 3-hour Latihan Pengendali Makanan certified course (available online via accredited training providers).',
    costEstimate: '~RM50',
  },
  {
    id: 'p2-typhoid',
    phase: 2,
    title: 'Get Ty2 Typhoid Vaccination',
    detail: 'Mandatory for anyone handling food. Walk-in GP clinics across SS15, Taipan USJ, and SS14. Valid for 3 years.',
    costEstimate: 'RM70–RM90',
  },
  {
    id: 'p2-mbsj',
    phase: 2,
    title: 'Set up MBSJ Perniagaan Dari Rumah hygiene standard',
    detail: 'Maintain clean domestic kitchen prep zones, proper waste disposal, and non-disruptive rider pickup workflow.',
  },
  {
    id: 'p3-bowls',
    phase: 3,
    title: 'Buy microwave-safe black PP round bowls (850–1000ml)',
    detail: 'Pick up low-MOQ starter packs from Subang Packaging (SS15) — ~RM22.20 per 50 pcs (~RM0.44/unit).',
    costEstimate: '~RM0.44/unit',
  },
  {
    id: 'p3-sauce-tubs',
    phase: 3,
    title: 'Stock 1oz (30ml) PP snap-lid sauce cups',
    detail: 'Avoid brittle PET cups that crack under heat. Wholesale ~RM6.28 per 100 pcs (~RM0.06/unit).',
    costEstimate: '~RM0.06/unit',
  },
  {
    id: 'p3-bags',
    phase: 3,
    title: 'Source 120gsm kraft flat-bottom bags (18–20cm gusset)',
    detail: 'Ensures round bowls stay completely level during rider transit. ~RM18.00 per 20 pcs (~RM0.90/unit).',
    costEstimate: '~RM0.90/unit',
  },
  {
    id: 'p3-stickers',
    phase: 3,
    title: 'Print A4 sticker sheet & How-to-Enjoy card',
    detail: 'Print the uploaded Sear & Drizzle PDF at 100% scale: 58mm bowl lid stickers (Beef/Chicken/Combo checkboxes) + 30mm sauce cup & chili oil stickers.',
  },
  {
    id: 'p4-whatsapp',
    phase: 4,
    title: 'Set your live WhatsApp & DuitNow details in Kitchen Hub',
    detail: 'Update your phone number, pickup neighborhood, and DuitNow note so customer receipts route straight to you.',
  },
  {
    id: 'p4-launch-posts',
    phase: 4,
    title: 'Post promo cards to SS15, SS14, USJ 1–11 & Sunway groups',
    detail: 'Use your RM15.90 Beef, RM12.90 Chicken intro, and RM17.90 Combo promo images in neighborhood Facebook & WhatsApp groups.',
  },
  {
    id: 'p4-lunch-window',
    phase: 4,
    title: 'Cap initial fulfillment to Lunch Rush (11:30 AM – 1:30 PM)',
    detail: 'Accept pre-orders with Lalamove, GrabExpress, or scheduled self-pickup to dial in ticket speed and quality.',
  },
  {
    id: 'p5-speed',
    phase: 5,
    title: 'Hit under 5–7 minutes per bowl ticket time',
    detail: 'Pre-weigh 110g beef stacks, pre-marinate 110g chicken portions, cut 10g chilled butter cubes, and stage corn/scallions near the griddle.',
  },
  {
    id: 'p5-platforms',
    phase: 5,
    title: 'Onboard to GrabFood & Foodpanda at platform pricing',
    detail: 'Price Chicken RM17.90–18.90, Beef RM19.90–20.90, Combo RM22.90 to absorb ~30% commission while keeping RM7.50+ target gross profit.',
  },
  {
    id: 'p5-bulk',
    phase: 5,
    title: 'Switch packaging & proteins to wholesale cartons',
    detail: 'Contact Akah Marketing (free delivery >RM500) or Duta Pack Enterprise for T900/T1050i cartons and bulk protein sourcing.',
  },
];

export interface ScalableIngredient {
  name: string;
  amountPerBowl: number;
  unit: string;
  displayRounding?: number;
  category: 'rice' | 'beef_toppings' | 'chicken_marinade' | 'garlic_soy' | 'brown_pepper';
  notes: string;
}

export const SCALABLE_INGREDIENTS: ScalableIngredient[] = [
  // Rice Base
  { name: 'Jasmine Rice (raw)', amountPerBowl: 90, unit: 'g', displayRounding: 0, category: 'rice', notes: 'Rinse well & drain thoroughly (~240g cooked)' },
  { name: 'Water (reduced 1:1.1)', amountPerBowl: 99, unit: 'ml', displayRounding: 0, category: 'rice', notes: 'Keeps grains firm & non-mushy' },
  { name: 'Beef Stock Cube', amountPerBowl: 1 / 3, unit: 'cube', displayRounding: 1, category: 'rice', notes: 'Dissolve in warm water before adding' },
  { name: 'Light Soy Sauce (rice)', amountPerBowl: 5, unit: 'ml', displayRounding: 0, category: 'rice', notes: 'Mix into cooking water' },
  { name: 'Oyster Sauce (rice)', amountPerBowl: 5, unit: 'ml', displayRounding: 0, category: 'rice', notes: 'Mix into cooking water' },
  { name: 'Sesame Oil (rice)', amountPerBowl: 1.7, unit: 'ml', displayRounding: 0, category: 'rice', notes: 'Drizzle after cooking & fluffing' },
  // Beef & Toppings
  { name: 'Shabu-Shabu Beef (raw)', amountPerBowl: 110, unit: 'g', displayRounding: 0, category: 'beef_toppings', notes: 'Pre-weigh 110g stacks (55g for Combo)' },
  { name: 'White Onion (sliced)', amountPerBowl: 32, unit: 'g', displayRounding: 0, category: 'beef_toppings', notes: '~30g seared with protein per bowl' },
  { name: 'Unsalted Butter (chilled)', amountPerBowl: 10, unit: 'g', displayRounding: 0, category: 'beef_toppings', notes: '1 cold 10g cube directly on hot meat' },
  { name: 'Sweet Kernel Corn (drained)', amountPerBowl: 40, unit: 'g', displayRounding: 0, category: 'beef_toppings', notes: 'Keep chilled (~2 cans per 15 bowls)' },
  { name: 'Green Onions / Scallions', amountPerBowl: 8, unit: 'g', displayRounding: 0, category: 'beef_toppings', notes: 'Thinly sliced, right quadrant' },
  { name: 'Coarse Black Pepper (16-mesh)', amountPerBowl: 2, unit: 'g', displayRounding: 1, category: 'beef_toppings', notes: '1.5–2g per bowl finished crack' },
  // Chicken Marinade
  { name: 'Boneless Chicken Thigh', amountPerBowl: 110, unit: 'g', displayRounding: 0, category: 'chicken_marinade', notes: 'Slice ~3–4mm against grain (55g for Combo)' },
  { name: 'Light Soy Sauce (marinade)', amountPerBowl: 5, unit: 'ml', displayRounding: 0, category: 'chicken_marinade', notes: 'Marinate chilled 30 min or overnight' },
  { name: 'Oyster Sauce (marinade)', amountPerBowl: 2.5, unit: 'ml', displayRounding: 1, category: 'chicken_marinade', notes: 'Savory depth & caramelization' },
  { name: 'Sesame Oil (marinade)', amountPerBowl: 1.5, unit: 'ml', displayRounding: 1, category: 'chicken_marinade', notes: 'Locks moisture on high-heat griddle' },
  { name: 'Garlic Powder', amountPerBowl: 0.5, unit: 'tsp', displayRounding: 1, category: 'chicken_marinade', notes: 'Prevents burning on hot skillet' },
  { name: 'Cornstarch (velvet optional)', amountPerBowl: 0.33, unit: 'tsp', displayRounding: 1, category: 'chicken_marinade', notes: 'Keeps thin slices tender' },
  // Sauce 1: Signature Garlic Soy (Amakuchi)
  { name: 'Light Soy Sauce', amountPerBowl: 15, unit: 'ml', displayRounding: 0, category: 'garlic_soy', notes: 'Kikkoman or Lee Kum Kee' },
  { name: 'Water or Dashi Stock', amountPerBowl: 10, unit: 'ml', displayRounding: 0, category: 'garlic_soy', notes: 'Balances saltiness' },
  { name: 'Honey or Soft Brown Sugar', amountPerBowl: 5, unit: 'g', displayRounding: 0, category: 'garlic_soy', notes: 'Caramel note or gloss' },
  { name: 'Fresh Garlic (finely grated)', amountPerBowl: 3.3, unit: 'g', displayRounding: 0, category: 'garlic_soy', notes: 'Paste consistency so tub pours cleanly' },
  { name: 'Fresh Ginger (grated, opt.)', amountPerBowl: 1.3, unit: 'g', displayRounding: 1, category: 'garlic_soy', notes: 'Cuts beef richness' },
  { name: 'Sesame Oil (off heat)', amountPerBowl: 0.8, unit: 'ml', displayRounding: 1, category: 'garlic_soy', notes: 'Stir in after cooling' },
  // Sauce 2: Sweet Brown Pepper (Karakuchi)
  { name: 'Water or Beef Stock', amountPerBowl: 15, unit: 'ml', displayRounding: 0, category: 'brown_pepper', notes: 'Balanced glossy base' },
  { name: 'Oyster Sauce', amountPerBowl: 7.3, unit: 'ml', displayRounding: 0, category: 'brown_pepper', notes: 'Body & savory richness' },
  { name: 'Light Soy Sauce', amountPerBowl: 5, unit: 'ml', displayRounding: 0, category: 'brown_pepper', notes: 'Balances sweetness' },
  { name: 'Dark Caramel Soy Sauce', amountPerBowl: 0.8, unit: 'ml', displayRounding: 1, category: 'brown_pepper', notes: 'Deep steakhouse brown color' },
  { name: 'Honey / Brown Sugar', amountPerBowl: 7.3, unit: 'g', displayRounding: 0, category: 'brown_pepper', notes: 'Sweet-savory contrast' },
  { name: 'Cornstarch Slurry (starch)', amountPerBowl: 0.25, unit: 'tsp', displayRounding: 2, category: 'brown_pepper', notes: 'Light maple-syrup glaze' },
];

export const DEFAULT_COSTING_ROWS: CostingRow[] = [
  {
    id: 'beef',
    item: 'Shabu-Shabu Beef',
    bulkUnit: 'per kg (2.2 kg / 20 bowls)',
    qtyPer20: 2.2,
    defaultLow: 70.4,
    defaultHigh: 83.6,
    note: 'RM32.00 – RM38.00 / kg',
  },
  {
    id: 'rice',
    item: 'Jasmine Rice',
    bulkUnit: 'RM4.50/kg (1.8 kg)',
    qtyPer20: 1.8,
    defaultLow: 8.1,
    defaultHigh: 8.1,
    note: '90g raw per bowl',
  },
  {
    id: 'butter',
    item: 'Unsalted Butter',
    bulkUnit: 'RM10.50/250g (200g)',
    qtyPer20: 200,
    defaultLow: 8.4,
    defaultHigh: 8.4,
    note: '10g cold cube per bowl',
  },
  {
    id: 'corn',
    item: 'Sweet Corn (canned, drained)',
    bulkUnit: 'RM3.80/can (3 cans)',
    qtyPer20: 3,
    defaultLow: 11.4,
    defaultHigh: 11.4,
    note: '40g drained per bowl',
  },
  {
    id: 'aromatics',
    item: 'White Onion & Scallions',
    bulkUnit: 'Market bulk (850g)',
    qtyPer20: 850,
    defaultLow: 7.0,
    defaultHigh: 7.0,
    note: 'Sliced fresh daily',
  },
  {
    id: 'pantry',
    item: 'Stock Cubes, Soy, Oyster, Sesame Oil',
    bulkUnit: 'Pantry bulk (1 batch)',
    qtyPer20: 1,
    defaultLow: 6.0,
    defaultHigh: 6.0,
    note: 'Rice seasoning & twin sauces',
  },
  {
    id: 'pepper',
    item: 'Coarse Black Pepper',
    bulkUnit: 'RM40.00/kg (40g)',
    qtyPer20: 40,
    defaultLow: 1.6,
    defaultHigh: 1.6,
    note: '16-mesh Tellicherry style',
  },
  {
    id: 'packaging',
    item: 'Packaging (bowl, lid, 2 tubs, spoon, bag)',
    bulkUnit: 'Wholesale pack (20 sets)',
    qtyPer20: 20,
    defaultLow: 17.0,
    defaultHigh: 17.0,
    note: 'RM0.85 per bowl target bundle',
  },
];

export const SUPPLIERS: SupplierEntry[] = [
  {
    name: 'Subang Packaging (PackagingHub.my)',
    location: 'B3-G, Jalan SS15/8A, 47500 Subang Jaya',
    hours: 'Daily 9:00 AM – 6:00 PM',
    whatsapp: '60129786188',
    focus: 'Walk-in retail/wholesale PP round bowls, 1oz sauce tubs, kraft bags, cutlery. Low MOQ.',
  },
  {
    name: 'Packaging Mart',
    location: 'USJ Branch, Subang Jaya',
    hours: 'Standard retail hours',
    focus: 'Takeaway containers, kraft paper bags, custom label printing services.',
  },
  {
    name: 'OS House of Packaging',
    location: '3, Jalan USJ 8/2B, USJ 8, 47610 Subang Jaya',
    hours: 'Mon–Sat (Taipan area)',
    focus: 'Rapid restocking for takeaway boxes, cups, and carrier sacks.',
  },
  {
    name: 'Akah Marketing Sdn Bhd',
    location: 'Jalan Subang 4, Taman Industri Subang Penaga',
    hours: 'Wholesale hours',
    whatsapp: '60126502903',
    focus: 'Bulk cartons for T750/T900/T1050i PP bowls & 1oz tubs. Free delivery >RM500.',
  },
  {
    name: 'Duta Pack Enterprise',
    location: 'Lot 774 (SL B7), Jalan Subang 4, Subang Penaga',
    hours: 'Wholesale hours',
    whatsapp: '601133754299',
    focus: 'Industrial wholesale supplier for rigid plastic food containers & bulk films.',
  },
  {
    name: 'My Packaging Sdn Bhd',
    location: '6, Jalan SS13/3D, Subang Jaya Industrial Estate',
    hours: 'Commercial office hours',
    focus: 'Bulk plastic/glass sauce jars & kitchen prep storage containers.',
  },
];

export const PACKAGING_BENCHMARKS = [
  { item: 'Black Round PP Bowl + Clear Lid (850–1000ml)', pack: '50 pcs', packPrice: 'RM22.20', unitCost: 'RM0.44' },
  { item: 'Clear 1oz (30ml) PP Snap Sauce Cups', pack: '100 pcs', packPrice: 'RM6.28', unitCost: 'RM0.06' },
  { item: '120gsm Kraft Flat-Bottom Carry Bag (18–20cm)', pack: '20 pcs', packPrice: 'RM18.00', unitCost: 'RM0.90' },
];
