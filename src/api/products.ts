import { PaginatedResponse, Product } from '../types';
import { apiRequest } from './client';

export interface QueryProductsParams {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  inStockOnly?: boolean;
  sortBy?: 'priceCents' | 'createdAt' | 'name';
  sortOrder?: 'asc' | 'desc';
}

export interface CreateProductPayload {
  sku: string;
  name: string;
  description?: string;
  category: string;
  priceCents: number;
  stockQuantity: number;
}

export type UpdateProductPayload = Partial<CreateProductPayload> & {
  isActive?: boolean;
};

export function fetchProducts(
  params: QueryProductsParams = {},
): Promise<PaginatedResponse<Product>> {
  const qs = new URLSearchParams();
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));
  if (params.category) qs.set('category', params.category);
  if (params.search) qs.set('search', params.search);
  if (params.inStockOnly) qs.set('inStockOnly', 'true');
  if (params.sortBy) qs.set('sortBy', params.sortBy);
  if (params.sortOrder) qs.set('sortOrder', params.sortOrder);

  const query = qs.toString();
  return apiRequest<PaginatedResponse<Product>>(`/products${query ? `?${query}` : ''}`);
}

export function createProduct(payload: CreateProductPayload): Promise<Product> {
  return apiRequest<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateProduct(id: string, payload: UpdateProductPayload): Promise<Product> {
  return apiRequest<Product>(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deactivateProduct(id: string): Promise<Product> {
  return apiRequest<Product>(`/products/${id}`, {
    method: 'DELETE',
  });
}
