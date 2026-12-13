/**
 * Shared API and view types for the resident app.
 */

export type ApiCategory = {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  description?: string | null;
  _count?: { products: number };
};

export type ApiProduct = {
  id: string;
  name: string;
  description?: string | null;
  brand?: string | null;
  unit: string;
  price: number | string;
  mrp?: number | string | null;
  imageEmoji?: string;
  imageUrl?: string | null;
  active?: boolean;
  categoryId: string;
  category?: ApiCategory | null;
};

export type ProductView = {
  id: string;
  name: string;
  brand: string;
  unit: string;
  price: number;
  mrp: number;
  emoji: string;
  imageUrl?: string;
  description?: string | null;
  categorySlug?: string;
  categoryName?: string;
  tint: string;
  rating?: number;
  reviews?: number;
  seller?: string;
  distance?: string;
};

export type ApiCartItem = {
  id: string;
  productId: string;
  quantity: number;
  product: ApiProduct;
};

export type ApiCart = {
  items: ApiCartItem[];
  subtotal: number;
  count: number;
};

export type ApiAddress = {
  id: string;
  label: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
  phone?: string | null;
  isDefault: boolean;
};

export type ApiOrderItem = {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice: number | string;
  lineTotal: number | string;
};

export type ApiOrder = {
  id: string;
  code: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  totalAmount: number | string;
  deliveryAddress: string;
  notes?: string | null;
  placedAt: string;
  items: ApiOrderItem[];
  delivery?: {
    status: string;
    trackingNote?: string | null;
    scheduledFor?: string | null;
    deliveredAt?: string | null;
  } | null;
  payment?: {
    id: string;
    amount: number | string;
    method: string;
    status: string;
    reference?: string | null;
  } | null;
  user?: { name: string; username?: string } | null;
  community?: { name: string; pinCode: string } | null;
};

export type ApiCampaign = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  targetQuantity: number;
  unitPrice: number | string;
  status: string;
  deadline: string;
  totalQuantity: number;
  participantCount: number;
  progress: number;
  joinedQuantity: number;
  isJoined: boolean;
  shortfall: number;
  product: ApiProduct;
  community: { id: string; name: string; pinCode: string; area?: string | null; city?: string | null };
  selectedQuotation?: { unitPrice: number | string; supplier?: { name: string } } | null;
};

export type ApiService = {
  id: string;
  name: string;
  category: string;
  description?: string | null;
  basePrice: number | string;
  unit: string;
  imageUrl?: string | null;
  rating?: number | string | null;
};

export type ApiEnquiry = {
  id: string;
  status: string;
  contactPhone: string;
  addressText?: string | null;
  preferredDate?: string | null;
  notes?: string | null;
  createdAt: string;
  service?: { id: string; name: string; category: string } | null;
};

const TINTS: Record<string, string> = {
  staples: '#fef3c7',
  'fresh-produce': '#dcfce7',
  'dairy-eggs': '#e0f2fe',
  snacks: '#ffedd5',
  household: '#ede9fe',
  'personal-care': '#fce7f3',
};

export function tintForSlug(slug?: string | null): string {
  return (slug && TINTS[slug]) || '#eef2f7';
}

export function toProductView(product: ApiProduct): ProductView {
  const price = Number(product.price);
  const mrpValue = product.mrp === null || product.mrp === undefined ? price : Number(product.mrp);
  return {
    id: product.id,
    name: product.name,
    brand: product.brand ?? '',
    unit: product.unit,
    price,
    mrp: mrpValue,
    emoji: product.imageEmoji || '🛒',
    imageUrl: product.imageUrl ?? undefined,
    description: product.description ?? null,
    categorySlug: product.category?.slug,
    categoryName: product.category?.name,
    tint: tintForSlug(product.category?.slug),
  };
}

export function statusLabel(value?: string | null): string {
  if (!value) return '—';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
