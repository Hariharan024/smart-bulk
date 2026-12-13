import { apiRequest } from '@/lib/api';
import type { ApiCategory, ApiProduct, ProductView } from '@/lib/types';
import { toProductView } from '@/lib/types';

export type ProductQuery = {
  search?: string;
  category?: string | null;
  brand?: string | null;
  minPrice?: number | null;
  maxPrice?: number | null;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'name' | 'newest';
  page?: number;
  pageSize?: number;
};

type ProductPageResponse = {
  items: ApiProduct[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
};

export async function fetchProducts(query: ProductQuery = {}): Promise<{
  items: ProductView[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}> {
  const params = new URLSearchParams();
  if (query.search?.trim()) params.set('search', query.search.trim());
  if (query.category) params.set('category', query.category);
  if (query.brand?.trim()) params.set('brand', query.brand.trim());
  if (typeof query.minPrice === 'number') params.set('minPrice', String(query.minPrice));
  if (typeof query.maxPrice === 'number') params.set('maxPrice', String(query.maxPrice));
  if (query.sort) params.set('sort', query.sort);
  if (query.page) params.set('page', String(query.page));
  if (query.pageSize) params.set('pageSize', String(query.pageSize));

  const suffix = params.toString();
  const data = await apiRequest<ProductPageResponse>(`/products${suffix ? `?${suffix}` : ''}`);
  return { ...data, items: data.items.map(toProductView) };
}

export async function fetchCategories(): Promise<ApiCategory[]> {
  const data = await apiRequest<{ categories: ApiCategory[] }>('/categories');
  return data.categories;
}

export async function fetchProduct(id: string): Promise<ProductView> {
  const data = await apiRequest<{ product: ApiProduct }>(`/products/${encodeURIComponent(id)}`);
  return toProductView(data.product);
}

export async function fetchBrands(): Promise<string[]> {
  const data = await apiRequest<ProductPageResponse>('/products?pageSize=60&sort=name');
  const brands = new Set<string>();
  for (const product of data.items) {
    if (product.brand) brands.add(product.brand);
  }
  return [...brands].sort((a, b) => a.localeCompare(b));
}
