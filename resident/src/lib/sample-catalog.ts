/**
 * Sample catalogue for the Module R1 welcome screen.
 * Mirrors the seeded backend catalogue; Module R2 replaces these reads
 * with GET /api/categories and GET /api/products.
 */

export type SampleCategory = {
  slug: string;
  name: string;
  emoji: string;
  tint: string;
};

export type SampleProduct = {
  id: string;
  name: string;
  brand: string;
  unit: string;
  price: number;
  mrp: number;
  emoji: string;
  categorySlug: string;
  rating: number;
  reviews: number;
  seller: string;
  distance: string;
  tint: string;
};

export const SAMPLE_CATEGORIES: SampleCategory[] = [
  { slug: 'staples', name: 'Staples', emoji: '🌾', tint: '#fef3c7' },
  { slug: 'fresh-produce', name: 'Fresh produce', emoji: '🥬', tint: '#dcfce7' },
  { slug: 'dairy-eggs', name: 'Dairy & eggs', emoji: '🥛', tint: '#e0f2fe' },
  { slug: 'snacks', name: 'Snacks', emoji: '🍪', tint: '#ffedd5' },
  { slug: 'household', name: 'Household', emoji: '🧴', tint: '#ede9fe' },
  { slug: 'personal-care', name: 'Personal care', emoji: '🧼', tint: '#fce7f3' },
];

export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    id: 'rice',
    name: 'Sona Masoori Rice',
    brand: 'India Gate',
    unit: '25 kg bag',
    price: 1299,
    mrp: 1450,
    emoji: '🍚',
    categorySlug: 'staples',
    rating: 4.7,
    reviews: 128,
    seller: 'Sri Balaji Traders',
    distance: '2 km',
    tint: '#fef3c7',
  },
  {
    id: 'atta',
    name: 'Whole Wheat Atta',
    brand: 'Aashirvaad',
    unit: '10 kg pack',
    price: 420,
    mrp: 475,
    emoji: '🌾',
    categorySlug: 'staples',
    rating: 4.6,
    reviews: 96,
    seller: 'Annai Wholesale',
    distance: '4 km',
    tint: '#fef9c3',
  },
  {
    id: 'oil',
    name: 'Sunflower Oil',
    brand: 'Fortune',
    unit: '5 L can',
    price: 720,
    mrp: 810,
    emoji: '🌻',
    categorySlug: 'staples',
    rating: 4.5,
    reviews: 74,
    seller: 'Metro Distributors',
    distance: '3 km',
    tint: '#fef3c7',
  },
  {
    id: 'milk',
    name: 'Toned Milk',
    brand: 'Aavin',
    unit: '1 L pouch',
    price: 58,
    mrp: 62,
    emoji: '🥛',
    categorySlug: 'dairy-eggs',
    rating: 4.8,
    reviews: 212,
    seller: 'Aavin Depot',
    distance: '1 km',
    tint: '#e0f2fe',
  },
  {
    id: 'eggs',
    name: 'Farm Eggs',
    brand: 'Local farms',
    unit: '30 pack',
    price: 210,
    mrp: 240,
    emoji: '🥚',
    categorySlug: 'dairy-eggs',
    rating: 4.6,
    reviews: 61,
    seller: 'Farm Fresh',
    distance: '5 km',
    tint: '#fef3c7',
  },
  {
    id: 'tomatoes',
    name: 'Tomatoes',
    brand: 'Local farm',
    unit: '1 kg',
    price: 38,
    mrp: 45,
    emoji: '🍅',
    categorySlug: 'fresh-produce',
    rating: 4.7,
    reviews: 143,
    seller: 'Koyambedu Market',
    distance: '3 km',
    tint: '#fee2e2',
  },
  {
    id: 'bananas',
    name: 'Robusta Bananas',
    brand: 'Local farm',
    unit: '1 dozen',
    price: 60,
    mrp: 70,
    emoji: '🍌',
    categorySlug: 'fresh-produce',
    rating: 4.5,
    reviews: 58,
    seller: 'Local Store',
    distance: '1 km',
    tint: '#fef9c3',
  },
  {
    id: 'detergent',
    name: 'Detergent Powder',
    brand: 'Surf Excel',
    unit: '4 kg pack',
    price: 380,
    mrp: 430,
    emoji: '🧺',
    categorySlug: 'household',
    rating: 4.6,
    reviews: 87,
    seller: 'Metro Distributors',
    distance: '3 km',
    tint: '#ede9fe',
  },
];

export function filterProducts(
  query: string,
  categorySlug: string | null
): SampleProduct[] {
  const needle = query.trim().toLowerCase();
  return SAMPLE_PRODUCTS.filter((product) => {
    const matchesCategory = categorySlug ? product.categorySlug === categorySlug : true;
    const matchesQuery = needle
      ? `${product.name} ${product.brand} ${product.unit}`.toLowerCase().includes(needle)
      : true;
    return matchesCategory && matchesQuery;
  });
}
