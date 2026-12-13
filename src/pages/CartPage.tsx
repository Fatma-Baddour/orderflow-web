import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound, RefreshCw, ShoppingBag, Trash2 } from 'lucide-react';
import { ApiError } from '../api/client';
import { createOrder } from '../api/orders';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatCents } from '../utils/format';

export function CartPage() {
  const { user } = useAuth();
  const { items, totalCents, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  const [shippingNotes, setShippingNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    if (!user) {
      navigate('/login', { state: { from: '/cart' } });
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const order = await createOrder(
        {
          items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
          shippingNotes: shippingNotes.trim() || undefined,
        },
        idempotencyKey,
      );
      clearCart();
      setIdempotencyKey(crypto.randomUUID());
      navigate('/orders', { state: { createdOrderId: order.id } });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Checkout failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
        <h1 className="mt-3 text-lg font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse the product catalog to add items and test idempotent checkout.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Browse Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-3 lg:col-span-2">
        <h1 className="text-xl font-bold text-slate-900">Shopping Cart</h1>

        {items.map(({ product, quantity }) => (
          <div
            key={product.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
          >
            <div>
              <span className="font-mono text-xs text-slate-500">{product.sku}</span>
              <h2 className="text-base font-bold text-slate-900">{product.name}</h2>
              <p className="text-sm text-slate-600">
                {formatCents(product.priceCents)} each &bull; {product.stockQuantity} available
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-lg border border-slate-300">
                <button
                  type="button"
                  onClick={() => updateQuantity(product.id, quantity - 1)}
                  className="px-2.5 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100"
                >
                  -
                </button>
                <span className="min-w-[2rem] text-center text-sm font-semibold">{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= product.stockQuantity}
                  onClick={() => updateQuantity(product.id, quantity + 1)}
                  className="px-2.5 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  +
                </button>
              </div>

              <div className="min-w-[5rem] text-right font-bold text-slate-900">
                {formatCents(product.priceCents * quantity)}
              </div>

              <button
                type="button"
                onClick={() => removeItem(product.id)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                aria-label="Remove item"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="mt-4">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
            Shipping Notes (Optional)
          </label>
          <textarea
            rows={2}
            maxLength={300}
            value={shippingNotes}
            onChange={(e) => setShippingNotes(e.target.value)}
            placeholder="Delivery instructions..."
            className="w-full rounded-lg border border-slate-300 p-2 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/70 p-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-900">
              <KeyRound className="h-3.5 w-3.5" />
              Idempotency-Key
            </span>
            <button
              type="button"
              onClick={() => setIdempotencyKey(crypto.randomUUID())}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
            >
              <RefreshCw className="h-3 w-3" />
              Regenerate
            </button>
          </div>
          <p className="mt-1 break-all font-mono text-[11px] text-blue-800">{idempotencyKey}</p>
          <p className="mt-1 text-[11px] text-blue-700">
            Prevents duplicate orders and double stock deductions if a request is retried.
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-sm font-medium text-slate-600">Estimated Total</span>
          <span className="text-xl font-bold text-slate-900">{formatCents(totalCents)}</span>
        </div>

        <button
          type="button"
          disabled={submitting}
          onClick={handleCheckout}
          className="mt-4 w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting
            ? 'Submitting Order...'
            : user
              ? 'Place Order'
              : 'Sign In to Checkout'}
        </button>
      </div>
    </div>
  );
}
