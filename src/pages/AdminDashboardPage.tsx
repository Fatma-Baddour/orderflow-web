import { FormEvent, useEffect, useState } from 'react';
import { AlertTriangle, Boxes, DollarSign, PackageCheck, Plus, Trash2 } from 'lucide-react';
import { ApiError } from '../api/client';
import { fetchOrders, updateOrderStatus } from '../api/orders';
import { createProduct, deactivateProduct, fetchProducts, updateProduct } from '../api/products';
import { StatusBadge } from '../components/StatusBadge';
import { ALLOWED_STATUS_TRANSITIONS, Order, OrderStatus, Product } from '../types';
import { formatCents, formatDateTime } from '../utils/format';

export function AdminDashboardPage() {
  const [tab, setTab] = useState<'inventory' | 'orders'>('inventory');
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create Product Form
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Peripherals');
  const [priceDollars, setPriceDollars] = useState('');
  const [stockQuantity, setStockQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, ordRes] = await Promise.all([
        fetchProducts({ limit: 50 }),
        fetchOrders({ limit: 50 }),
      ]);
      setProducts(prodRes.data);
      setOrders(ordRes.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const priceCents = Math.round(Number(priceDollars) * 100);
    const stock = Number(stockQuantity);

    if (!Number.isFinite(priceCents) || priceCents < 1) {
      setError('Price must be greater than $0.00');
      return;
    }

    setCreating(true);
    try {
      const created = await createProduct({
        sku,
        name,
        category,
        description: description.trim() || undefined,
        priceCents,
        stockQuantity: stock,
      });
      setProducts((prev) => [created, ...prev]);
      setSku('');
      setName('');
      setPriceDollars('');
      setStockQuantity('');
      setDescription('');
      setNotice(`Created product ${created.sku}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create product');
    } finally {
      setCreating(false);
    }
  };

  const handleAdjustStock = async (product: Product, delta: number) => {
    setError(null);
    const nextStock = Math.max(0, product.stockQuantity + delta);
    try {
      const updated = await updateProduct(product.id, { stockQuantity: nextStock });
      setProducts((prev) => prev.map((p) => (p.id === product.id ? updated : p)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update stock');
    }
  };

  const handleDeactivate = async (product: Product) => {
    setError(null);
    try {
      await deactivateProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setNotice(`Deactivated product ${product.sku}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to deactivate product');
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setError(null);
    try {
      const updated = await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
      setNotice(`Order #${orderId.slice(0, 8)} updated to ${nextStatus}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to transition order status');
    }
  };

  const lowStockCount = products.filter((p) => p.stockQuantity <= 10).length;
  const nonCancelledRevenueCents = orders
    .filter((o) => o.status !== 'CANCELLED')
    .reduce((sum, o) => sum + o.totalCents, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Operations Dashboard</h1>
        <p className="text-sm text-slate-500">
          Manage inventory levels, create catalog items, and drive order fulfillment transitions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Active Products
            <Boxes className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{products.length}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Low Stock (&le;10)
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{lowStockCount}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Total Orders
            <PackageCheck className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">{orders.length}</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            Booked Revenue
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900">
            {formatCents(nonCancelledRevenueCents)}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setTab('inventory')}
          className={`border-b-2 px-4 py-2 text-sm font-semibold transition ${
            tab === 'inventory'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Inventory ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`border-b-2 px-4 py-2 text-sm font-semibold transition ${
            tab === 'orders'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Order Fulfillment ({orders.length})
        </button>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading dashboard data...
        </div>
      ) : tab === 'inventory' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateProduct}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <h2 className="text-base font-bold text-slate-900">Add New Product</h2>

            <input
              type="text"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU (e.g. WC-HD-005)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Product Name"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Category"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                placeholder="Price ($)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min="0"
                required
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                placeholder="Initial Stock"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Description (optional)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <button
              type="submit"
              disabled={creating}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" />
              {creating ? 'Creating...' : 'Create Product'}
            </button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Stock</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((product) => (
                    <tr key={product.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{product.name}</div>
                        <div className="font-mono text-xs text-slate-500">{product.sku}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{product.category}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {formatCents(product.priceCents)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(product, -1)}
                            className="rounded border border-slate-300 px-1.5 py-0.5 text-xs hover:bg-slate-100"
                          >
                            -1
                          </button>
                          <span className="min-w-[2rem] text-center font-semibold">
                            {product.stockQuantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleAdjustStock(product, 5)}
                            className="rounded border border-slate-300 px-1.5 py-0.5 text-xs hover:bg-slate-100"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeactivate(product)}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Deactivate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const nextStates = ALLOWED_STATUS_TRANSITIONS[order.status];
            return (
              <div
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-slate-500">
                      #{order.id.slice(0, 8)}
                    </span>
                    <StatusBadge status={order.status} />
                    <span className="text-sm font-bold text-slate-900">
                      {formatCents(order.totalCents)}
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {order.items.length} line item(s) &bull; {formatDateTime(order.createdAt)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {nextStates.length === 0 ? (
                    <span className="text-xs italic text-slate-400">Terminal status</span>
                  ) : (
                    nextStates.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => handleStatusChange(order.id, next)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                          next === 'CANCELLED'
                            ? 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        Mark {next}
                      </button>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
