import type { Category, CategoryCode, ProductDetail, ProductSummary } from '@procura/contracts/api';
import { createRandom } from './random.ts';

/**
 * Synthetic catalog for the fictional Kestrel Supply Co. Every supplier,
 * product and price is invented and generated from a fixed seed.
 */

interface Supplier {
  readonly id: string;
  readonly name: string;
}

const SUPPLIERS = {
  harrow: { id: 'sup-harrow', name: 'Harrowgate Electrical Supply' },
  corrin: { id: 'sup-corrin', name: 'Corrin Lighting & Power' },
  calder: { id: 'sup-calder', name: 'Calder Facility Goods' },
  halden: { id: 'sup-halden', name: 'Halden Building Hardware' },
  meridian: { id: 'sup-meridian', name: 'Meridel IT Wholesale' },
  varga: { id: 'sup-varga', name: 'Vargo Peripherals' },
  linden: { id: 'sup-linden', name: 'Lindenfield Janitorial' },
  pellow: { id: 'sup-pellow', name: 'Pellowmere Cleaning Supply' },
  quill: { id: 'sup-quill', name: 'Quillhaven Office Supply' },
  kessock: { id: 'sup-kessock', name: 'Kessock Stationers' },
  northgate: { id: 'sup-northgate', name: 'Northgale Packaging' },
  fenwick: { id: 'sup-fenwick', name: 'Fenmoor Pack & Ship' },
  bramwell: { id: 'sup-bramwell', name: 'Bramwell Safety Works' },
  ashby: { id: 'sup-ashby', name: 'Ashbury Protective Wear' },
  ostrander: { id: 'sup-ostrander', name: 'Ostravel Tool Supply' },
  tamsin: { id: 'sup-tamsin', name: 'Tamsworth Industrial Tools' },
} as const satisfies Record<string, Supplier>;

interface ItemTemplate {
  readonly name: string;
  readonly variants: readonly string[];
  /** Sales units, each with a price multiplier relative to a single unit. */
  readonly units: readonly (readonly [unit: string, multiplier: number])[];
  /** Base price range of one unit, in cents. */
  readonly price: readonly [min: number, max: number];
}

interface CategoryTemplate {
  readonly code: CategoryCode;
  readonly name: string;
  readonly suppliers: readonly Supplier[];
  readonly items: readonly ItemTemplate[];
}

const EACH = [['each', 1]] as const;
const CASES = [
  ['each', 1],
  ['case of 4', 3.8],
  ['case of 12', 10.8],
] as const;

const CATEGORIES: readonly CategoryTemplate[] = [
  {
    code: 'ELE',
    name: 'Electrical',
    suppliers: [SUPPLIERS.harrow, SUPPLIERS.corrin],
    items: [
      {
        name: 'LED shop light',
        variants: ['2 ft, 4000K', '4 ft, 4000K', '4 ft, 5000K', '8 ft, 5000K'],
        units: CASES,
        price: [1800, 6400],
      },
      {
        name: 'Extension cord',
        variants: ['12 AWG, 25 ft', '12 AWG, 50 ft', '14 AWG, 25 ft', '16 AWG, 10 ft'],
        units: CASES,
        price: [1200, 5600],
      },
      {
        name: 'Cable ties',
        variants: ['4 in, natural', '8 in, black', '11 in, black', '14 in, UV-rated'],
        units: [
          ['bag of 100', 1],
          ['bag of 1000', 8.5],
        ],
        price: [350, 1900],
      },
      {
        name: 'Electrical tape',
        variants: ['black', 'red', 'blue', 'green/yellow'],
        units: [
          ['roll', 1],
          ['pack of 10', 9],
        ],
        price: [180, 640],
      },
      {
        name: 'Surge protector',
        variants: ['6 outlet', '8 outlet', '12 outlet, rack mount'],
        units: EACH,
        price: [1900, 8900],
      },
      {
        name: 'Work light',
        variants: ['tripod, 5000 lm', 'clamp, 1500 lm', 'magnetic, 800 lm'],
        units: EACH,
        price: [2400, 11900],
      },
      {
        name: 'Junction box',
        variants: ['4 in square', 'weatherproof, 1-gang', 'weatherproof, 2-gang'],
        units: CASES,
        price: [260, 1450],
      },
    ],
  },
  {
    code: 'FAC',
    name: 'Facilities & maintenance',
    suppliers: [SUPPLIERS.calder, SUPPLIERS.halden],
    items: [
      {
        name: 'Pleated air filter',
        variants: ['16×20×1, MERV 8', '20×20×1, MERV 8', '20×25×2, MERV 11', '24×24×2, MERV 13'],
        units: CASES,
        price: [450, 2200],
      },
      {
        name: 'Door closer',
        variants: ['size 1–4', 'size 1–6, heavy duty', 'parallel arm'],
        units: EACH,
        price: [3800, 14500],
      },
      {
        name: 'Ceiling tile',
        variants: ['2×2 ft, fissured', '2×4 ft, fissured', '2×2 ft, washable'],
        units: [
          ['carton of 16', 1],
          ['carton of 8', 0.55],
        ],
        price: [5200, 11800],
      },
      {
        name: 'Padlock',
        variants: ['40 mm, keyed alike', '40 mm, keyed different', '50 mm, laminated'],
        units: CASES,
        price: [850, 3400],
      },
      {
        name: 'Caster wheel',
        variants: ['3 in, swivel', '4 in, swivel with brake', '5 in, rigid'],
        units: CASES,
        price: [620, 2900],
      },
      {
        name: 'Wire shelving unit',
        variants: ['48×18×72 in', '36×24×72 in', '60×24×74 in'],
        units: EACH,
        price: [11900, 32900],
      },
      {
        name: 'Wall anchor kit',
        variants: ['plastic, 200 pc', 'toggle bolt, 50 pc', 'concrete screw, 100 pc'],
        units: EACH,
        price: [790, 3200],
      },
    ],
  },
  {
    code: 'ITA',
    name: 'IT accessories',
    suppliers: [SUPPLIERS.meridian, SUPPLIERS.varga],
    items: [
      {
        name: 'USB-C cable',
        variants: ['1 m, 60 W', '2 m, 100 W', '2 m, 240 W braided'],
        units: CASES,
        price: [690, 2900],
      },
      {
        name: 'Wired keyboard',
        variants: ['US layout', 'US layout, low profile', 'compact, US layout'],
        units: CASES,
        price: [1900, 6900],
      },
      {
        name: 'Wireless mouse',
        variants: ['standard', 'ergonomic vertical', 'compact travel'],
        units: CASES,
        price: [1400, 5900],
      },
      {
        name: 'Monitor arm',
        variants: ['single, desk clamp', 'dual, desk clamp', 'single, wall mount'],
        units: EACH,
        price: [4900, 18900],
      },
      {
        name: 'HDMI cable',
        variants: ['1 m, 4K', '3 m, 4K', '5 m, 8K'],
        units: CASES,
        price: [590, 3400],
      },
      {
        name: 'Laptop stand',
        variants: ['aluminium, fixed', 'adjustable height', 'folding'],
        units: EACH,
        price: [2900, 8900],
      },
      {
        name: 'USB-C docking station',
        variants: ['dual display', 'triple display', 'travel, single display'],
        units: EACH,
        price: [8900, 29900],
      },
    ],
  },
  {
    code: 'JAN',
    name: 'Janitorial',
    suppliers: [SUPPLIERS.linden, SUPPLIERS.pellow],
    items: [
      {
        name: 'Trash liners',
        variants: ['33 gal, 1.2 mil', '45 gal, 1.5 mil', '56 gal, 2 mil', '13 gal, kitchen'],
        units: [
          ['case of 100', 1],
          ['case of 250', 2.3],
        ],
        price: [2400, 6800],
      },
      {
        name: 'Multifold paper towels',
        variants: ['white, 1-ply', 'natural, 1-ply', 'white, 2-ply'],
        units: [
          ['case of 4000', 1],
          ['case of 2000', 0.55],
        ],
        price: [2900, 6400],
      },
      {
        name: 'Neutral floor cleaner',
        variants: ['concentrate, 1 gal', 'concentrate, 2.5 gal', 'ready to use, 1 qt'],
        units: CASES,
        price: [890, 3900],
      },
      {
        name: 'Mop head',
        variants: ['cotton, medium', 'blended, large', 'microfiber, 18 in'],
        units: CASES,
        price: [690, 2400],
      },
      {
        name: 'Foaming hand soap',
        variants: ['unscented, 1000 ml', 'citrus, 1000 ml', 'antibacterial, 1200 ml'],
        units: CASES,
        price: [890, 2600],
      },
      {
        name: 'Disinfectant wipes',
        variants: ['canister of 80', 'canister of 160', 'bucket of 800'],
        units: CASES,
        price: [540, 4900],
      },
      {
        name: 'Microfiber cloths',
        variants: ['12×12 in, blue', '16×16 in, green', '16×16 in, mixed colours'],
        units: [
          ['pack of 12', 1],
          ['pack of 48', 3.6],
        ],
        price: [990, 2900],
      },
    ],
  },
  {
    code: 'OFF',
    name: 'Office',
    suppliers: [SUPPLIERS.quill, SUPPLIERS.kessock],
    items: [
      {
        name: 'Copy paper',
        variants: ['letter, 20 lb', 'letter, 24 lb', 'A4, 80 gsm', 'legal, 20 lb'],
        units: [
          ['ream of 500', 1],
          ['carton of 10 reams', 9.4],
        ],
        price: [690, 1290],
      },
      {
        name: 'Ballpoint pens',
        variants: ['medium, black', 'medium, blue', 'fine, black', 'retractable, assorted'],
        units: [
          ['box of 12', 1],
          ['box of 60', 4.6],
        ],
        price: [390, 1490],
      },
      {
        name: 'Sticky notes',
        variants: ['3×3 in, yellow', '3×3 in, assorted', '4×6 in, lined'],
        units: [
          ['pack of 12 pads', 1],
          ['pack of 24 pads', 1.85],
        ],
        price: [790, 2190],
      },
      {
        name: 'File folders',
        variants: ['letter, manila', 'letter, assorted colours', 'legal, manila'],
        units: [
          ['box of 100', 1],
          ['box of 50', 0.55],
        ],
        price: [1290, 3290],
      },
      {
        name: 'Binder clips',
        variants: ['small, 3/4 in', 'medium, 1-1/4 in', 'large, 2 in'],
        units: [
          ['box of 12', 1],
          ['box of 144', 10],
        ],
        price: [190, 890],
      },
      {
        name: 'Whiteboard markers',
        variants: ['chisel, black', 'chisel, assorted', 'fine, assorted'],
        units: [
          ['pack of 4', 1],
          ['pack of 12', 2.7],
        ],
        price: [490, 1590],
      },
      {
        name: 'Desktop stapler',
        variants: ['20 sheet', '40 sheet', 'heavy duty, 100 sheet'],
        units: EACH,
        price: [890, 4490],
      },
    ],
  },
  {
    code: 'PKG',
    name: 'Packaging',
    suppliers: [SUPPLIERS.northgate, SUPPLIERS.fenwick],
    items: [
      {
        name: 'Stretch film',
        variants: [
          '18 in × 1500 ft, 80 gauge',
          '18 in × 1500 ft, 63 gauge',
          '5 in × 1000 ft, hand',
        ],
        units: [
          ['roll', 1],
          ['case of 4', 3.8],
        ],
        price: [1690, 3490],
      },
      {
        name: 'Packing tape',
        variants: ['2 in × 110 yd, clear', '3 in × 110 yd, clear', '2 in × 55 yd, tan'],
        units: [
          ['case of 36', 1],
          ['pack of 6', 0.19],
        ],
        price: [3990, 8900],
      },
      {
        name: 'Corrugated box',
        variants: ['12×12×12 in', '16×12×8 in', '18×18×16 in', '24×18×18 in'],
        units: [
          ['bundle of 25', 1],
          ['bundle of 50', 1.9],
        ],
        price: [2290, 6900],
      },
      {
        name: 'Bubble wrap',
        variants: [
          '3/16 in × 12 in × 175 ft',
          '1/2 in × 12 in × 125 ft',
          '5/16 in × 24 in × 188 ft',
        ],
        units: [
          ['roll', 1],
          ['case of 4', 3.7],
        ],
        price: [1890, 4990],
      },
      {
        name: 'Shipping labels',
        variants: ['4×6 in, thermal', '2×4 in, laser', '8.5×11 in, laser'],
        units: [
          ['roll of 500', 1],
          ['case of 10 rolls', 9.2],
        ],
        price: [990, 2990],
      },
      {
        name: 'Poly mailers',
        variants: ['10×13 in', '12×15.5 in', '14.5×19 in'],
        units: [
          ['pack of 100', 1],
          ['pack of 500', 4.4],
        ],
        price: [1490, 3990],
      },
    ],
  },
  {
    code: 'SAF',
    name: 'Safety',
    suppliers: [SUPPLIERS.bramwell, SUPPLIERS.ashby],
    items: [
      {
        name: 'Nitrile gloves',
        variants: ['size S', 'size M', 'size L', 'size XL'],
        units: [
          ['box of 100', 1],
          ['case of 1000', 9.2],
        ],
        price: [1190, 1890],
      },
      {
        name: 'Safety glasses',
        variants: ['clear, anti-fog', 'tinted, anti-fog', 'over-glasses, clear'],
        units: CASES,
        price: [390, 1490],
      },
      {
        name: 'Hard hat',
        variants: ['type I, white', 'type I, yellow', 'type II, vented, white'],
        units: CASES,
        price: [1490, 4990],
      },
      {
        name: 'Foam ear plugs',
        variants: ['corded, NRR 32', 'uncorded, NRR 33', 'detectable, NRR 31'],
        units: [
          ['box of 100 pairs', 1],
          ['box of 200 pairs', 1.85],
        ],
        price: [1890, 4990],
      },
      {
        name: 'Hi-vis vest',
        variants: ['class 2, size M', 'class 2, size L', 'class 2, size XL', 'class 3, size L'],
        units: CASES,
        price: [690, 2490],
      },
      {
        name: 'First aid kit',
        variants: ['25 person', '50 person', '100 person, cabinet'],
        units: EACH,
        price: [2990, 14900],
      },
      {
        name: 'N95 respirator',
        variants: ['size regular', 'size small', 'with valve, regular'],
        units: [
          ['box of 20', 1],
          ['case of 240', 11],
        ],
        price: [1990, 4490],
      },
    ],
  },
  {
    code: 'TLS',
    name: 'Tools',
    suppliers: [SUPPLIERS.ostrander, SUPPLIERS.tamsin],
    items: [
      {
        name: 'Cordless drill',
        variants: ['18 V, kit with 2 batteries', '18 V, bare tool', '12 V, compact kit'],
        units: EACH,
        price: [7900, 22900],
      },
      {
        name: 'Screwdriver set',
        variants: ['6 piece', '10 piece, insulated', '32 piece, bit set'],
        units: EACH,
        price: [1490, 6900],
      },
      {
        name: 'Tape measure',
        variants: ['16 ft', '25 ft', '30 ft, magnetic hook'],
        units: CASES,
        price: [890, 2990],
      },
      {
        name: 'Utility knife',
        variants: ['retractable', 'folding', 'auto-retract safety'],
        units: CASES,
        price: [590, 2190],
      },
      {
        name: 'Socket set',
        variants: ['1/4 in drive, 40 piece', '3/8 in drive, 58 piece', 'mechanics, 120 piece'],
        units: EACH,
        price: [3490, 15900],
      },
      {
        name: 'Torpedo level',
        variants: ['9 in, magnetic', '12 in, magnetic', '24 in box level'],
        units: CASES,
        price: [990, 4490],
      },
      {
        name: 'Utility knife blades',
        variants: ['standard', 'heavy duty', 'hook'],
        units: [
          ['pack of 10', 1],
          ['pack of 100', 8.4],
        ],
        price: [390, 1290],
      },
    ],
  },
];

function stockLevel(random: ReturnType<typeof createRandom>): number {
  const roll = random.next();
  if (roll < 0.08) return 0;
  if (roll < 0.22) return random.int(1, 19);
  return random.int(20, 900);
}

/** Rounds to a shelf-price ending in 9 cents, e.g. 1,234 → 1,229. */
function priceEnding(cents: number): number {
  return Math.max(99, Math.round(cents / 10) * 10 - 1);
}

export interface CatalogData {
  readonly products: readonly ProductDetail[];
  readonly categories: readonly Category[];
  readonly supplierCount: number;
}

export function generateCatalog(seed = 20_260_101): CatalogData {
  const random = createRandom(seed);
  const products: ProductDetail[] = [];
  const supplierIds = new Set<string>();

  CATEGORIES.forEach((category, categoryIndex) => {
    let sequence = 0;
    for (const item of category.items) {
      item.variants.forEach((variant, variantIndex) => {
        const basePrice =
          item.price[0] +
          ((item.price[1] - item.price[0]) * variantIndex) / Math.max(1, item.variants.length - 1);
        for (const [unit, multiplier] of item.units) {
          for (const supplier of category.suppliers) {
            // Not every supplier stocks every variant.
            if (random.next() < 0.18) continue;
            sequence += 1;
            supplierIds.add(supplier.id);
            const sku = `KS-${String(categoryIndex + 1)}${String(sequence).padStart(4, '0')}`;
            const jitter = 0.92 + random.next() * 0.16;
            const leadTimeDays = random.pick([1, 2, 3, 5, 7, 10, 14, 21]);
            const minOrderQuantity = multiplier > 1 ? 1 : random.pick([1, 1, 1, 2, 5]);
            products.push({
              id: sku.toLowerCase(),
              sku,
              name: `${item.name}, ${variant}`,
              category: category.code,
              supplier,
              unit,
              unitPrice: {
                amountMinor: priceEnding(basePrice * multiplier * jitter),
                currency: 'USD',
              },
              stock: stockLevel(random),
              leadTimeDays,
              description: `${item.name} (${variant}) supplied by ${supplier.name}, sold ${unit}. Synthetic demo listing.`,
              minOrderQuantity,
              specs: [
                { label: 'Variant', value: variant },
                { label: 'Sold as', value: unit },
                { label: 'Minimum order', value: String(minOrderQuantity) },
                { label: 'Lead time', value: `${String(leadTimeDays)} business days` },
              ],
            });
          }
        }
      });
    }
  });

  const categories = CATEGORIES.map((category) => ({
    code: category.code,
    name: category.name,
    productCount: products.filter((product) => product.category === category.code).length,
  }));

  return { products, categories, supplierCount: supplierIds.size };
}

/** Strips detail-only fields for list responses. */
export function toSummary({
  description: _description,
  minOrderQuantity: _minOrderQuantity,
  specs: _specs,
  ...summary
}: ProductDetail): ProductSummary {
  return summary;
}
