// Deterministic fake product catalog — no network needed, same data every run
// so performance comparisons between the two modes are apples-to-apples.

export interface Product {
  id: number;
  name: string;
  category: Category;
  price: number;
  rating: number; // 1..5
  stock: number;
  /** SVG data-URI so the lazy-image demo works offline */
  image: string;
}

export type Category = 'audio' | 'computers' | 'phones' | 'gaming' | 'home';

export const CATEGORIES: readonly Category[] = [
  'audio',
  'computers',
  'phones',
  'gaming',
  'home',
];

const ADJECTIVES = ['Pro', 'Ultra', 'Max', 'Lite', 'Air', 'Neo', 'Prime', 'Core'];
const NOUNS: Record<Category, string[]> = {
  audio: ['Headphones', 'Speaker', 'Earbuds', 'Soundbar'],
  computers: ['Laptop', 'Monitor', 'Keyboard', 'SSD Drive'],
  phones: ['Smartphone', 'Charger', 'Phone Case', 'Power Bank'],
  gaming: ['Controller', 'Console', 'Gaming Mouse', 'Headset'],
  home: ['Smart Bulb', 'Camera', 'Thermostat', 'Vacuum'],
};

// Tiny seeded PRNG (mulberry32) — deterministic data without Math.random.
function mulberry32(seed: number): () => number {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function svgFor(name: string, hue: number): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200">` +
    `<rect width="320" height="200" fill="hsl(${hue},60%,45%)"/>` +
    `<circle cx="260" cy="40" r="60" fill="hsl(${(hue + 40) % 360},70%,60%)" opacity="0.6"/>` +
    `<text x="16" y="110" font-family="sans-serif" font-size="20" fill="white">${name}</text>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateProducts(count: number): Product[] {
  const rand = mulberry32(42);
  const products: Product[] = [];
  for (let i = 0; i < count; i++) {
    const category = CATEGORIES[i % CATEGORIES.length] as Category;
    const nouns = NOUNS[category];
    const name = `${ADJECTIVES[Math.floor(rand() * ADJECTIVES.length)]} ${
      nouns[Math.floor(rand() * nouns.length)]
    } ${i + 1}`;
    products.push({
      id: i + 1,
      name,
      category,
      price: Math.round(rand() * 1500 * 100) / 100 + 9.99,
      rating: Math.round((1 + rand() * 4) * 10) / 10,
      stock: Math.floor(rand() * 200),
      image: svgFor(name, Math.floor(rand() * 360)),
    });
  }
  return products;
}

/** Shared catalog: 400 products is enough to make the unoptimized grid hurt. */
export const PRODUCTS: readonly Product[] = generateProducts(400);
