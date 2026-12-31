import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { formatNaira } from '../lib/format';
import type { BusinessSettings } from '../types';
import { FruitVisual } from './FruitVisual';

interface CartDrawerProps {
  settings: BusinessSettings;
  onProceedToCheckout: () => void;
}

export function CartDrawer({ settings, onProceedToCheckout }: CartDrawerProps) {
  const { items, subtotal, totalItems, isCartOpen, setCartOpen, updateQuantity, removeItem } = useCart();

  useEffect(() => {
    if (!isCartOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isCartOpen, setCartOpen]);

  if (!isCartOpen) return null;

  const isFreeDelivery =
    settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold;
  const deliveryFee = items.length === 0 ? 0 : isFreeDelivery ? 0 : settings.deliveryFee;
  const total = subtotal + deliveryFee;
  const amountToFree = Math.max(0, settings.freeDeliveryThreshold - subtotal);

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <div
        className="absolute inset-0 bg-stone-900/45 backdrop-blur-[2px] animate-fade-in"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-[#FFFBF2] h-full shadow-2xl flex flex-col animate-slide-in-right">
        {/* Drawer Header */}
        <div className="px-6 py-5 border-b border-stone-200/80 flex items-center justify-between gap-4 bg-white">
          <div>
            <h2 className="font-display text-xl font-bold text-stone-900">Your Cart</h2>
            <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
              {totalItems} {totalItems === 1 ? 'bottle' : 'bottles'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            className="w-10 h-10 rounded-xl text-stone-600 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cart Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 text-orange-600 flex items-center justify-center mb-4">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="font-display text-xl font-bold text-stone-900 mb-2">
                Your cart is empty
              </h3>
              <p className="text-sm text-stone-600 leading-relaxed max-w-xs mb-6">
                Explore our fresh orange, mango, watermelon, and tropical fruit juices to start building your order.
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Browse Our Juices
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {settings.freeDeliveryThreshold > 0 && (
                <div className="rounded-2xl bg-green-50 border border-green-200/70 px-4 py-3 text-xs text-green-900">
                  {isFreeDelivery ? (
                    <span className="font-semibold">You have unlocked free delivery on this order.</span>
                  ) : (
                    <span>
                      Add <strong className="tabular-nums">{formatNaira(amountToFree)}</strong> more for free delivery.
                    </span>
                  )}
                </div>
              )}

              {items.map((item) => (
                <div
                  key={item.productId}
                  className="bg-white rounded-2xl p-3.5 border border-stone-200/70 flex gap-3.5 items-center"
                >
                  <div className="w-20 h-16 rounded-xl overflow-hidden bg-[#FFF5E1] shrink-0">
                    <FruitVisual
                      imageUrl={item.imageUrl}
                      illustrationKey={item.illustrationKey}
                      alt={item.name}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-stone-900 truncate">
                          {item.name}
                        </h3>
                        <p className="text-xs text-stone-500 tabular-nums">
                          {item.sizeLabel} · {formatNaira(item.unitPrice)} each
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        className="p-1.5 text-stone-400 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                        aria-label={`Remove ${item.name} from cart`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 bg-stone-100 rounded-lg p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          className="w-7 h-7 rounded-md bg-white text-stone-800 hover:text-orange-700 flex items-center justify-center transition-colors cursor-pointer"
                          aria-label={`Decrease ${item.name} quantity`}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-semibold tabular-nums text-stone-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          className="w-7 h-7 rounded-md bg-white text-stone-800 hover:text-orange-700 flex items-center justify-center transition-colors cursor-pointer"
                          aria-label={`Increase ${item.name} quantity`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-sm font-bold text-stone-900 tabular-nums">
                        {formatNaira(item.unitPrice * item.quantity)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cart Footer Summary */}
        {items.length > 0 && (
          <div className="px-6 py-5 bg-white border-t border-stone-200/80 space-y-4">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-medium text-stone-900 tabular-nums">{formatNaira(subtotal)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Delivery fee</span>
                <span className={`font-medium tabular-nums ${deliveryFee === 0 ? 'text-green-700' : 'text-stone-900'}`}>
                  {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-stone-900 pt-2 border-t border-stone-100">
                <span>Total</span>
                <span className="tabular-nums">{formatNaira(total)}</span>
              </div>
            </div>

            <p className="text-xs text-stone-500 text-center">
              Cash on Delivery only — Pay when your order is delivered.
            </p>

            <button
              type="button"
              onClick={() => {
                setCartOpen(false);
                onProceedToCheckout();
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold transition-colors cursor-pointer min-h-[48px]"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
