import { Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { formatNaira } from '../lib/format';
import type { Product } from '../types';
import { FruitVisual } from './FruitVisual';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { items, addToCart, updateQuantity } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const cartItem = items.find((item) => item.productId === product.id);
  const qtyInCart = cartItem?.quantity ?? 0;

  const handleAdd = () => {
    if (!product.available) return;
    addToCart(product, 1);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 900);
  };

  return (
    <article className="group bg-white rounded-3xl overflow-hidden border border-stone-200/75 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
      {/* Image Container — uniform 4:3 aspect ratio */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FFF5E1]">
        <FruitVisual
          imageUrl={product.imageUrl}
          illustrationKey={product.illustrationKey}
          alt={`${product.name} bottle from ItunusFruitJuice`}
          className={`transition-transform duration-300 ${
            product.available ? 'group-hover:scale-[1.03]' : 'grayscale opacity-75'
          }`}
        />
      </div>

      {/* Product Details */}
      <div className="p-5 flex flex-col flex-1">
        {/* Quiet unboxed metadata line (Zero-Pill discipline) */}
        <div className="flex items-center gap-2 text-xs text-stone-500 mb-1.5">
          <span>{product.category}</span>
          <span aria-hidden="true">·</span>
          <span>{product.sizeLabel}</span>
        </div>

        <h3 className="font-display text-xl font-bold text-stone-900 leading-snug mb-1.5">
          {product.name}
        </h3>

        <p className="text-sm text-stone-600 leading-relaxed mb-5 flex-1">
          {product.description}
        </p>

        {/* Bottom Price + Availability + Action Row */}
        <div className="pt-4 border-t border-stone-100 flex items-end justify-between gap-3">
          <div>
            <div className="font-display text-xl font-bold text-stone-900 tabular-nums leading-tight">
              {formatNaira(product.price)}
            </div>
            <div
              className={`text-xs font-medium mt-1 ${
                product.available ? 'text-green-700' : 'text-red-700'
              }`}
            >
              {product.available ? 'Available' : 'Out of stock'}
            </div>
          </div>

          {!product.available ? (
            <button
              type="button"
              disabled
              className="px-4 py-2.5 rounded-xl bg-stone-100 text-stone-400 text-xs font-semibold cursor-not-allowed whitespace-nowrap shrink-0 min-h-[40px]"
            >
              Unavailable
            </button>
          ) : qtyInCart > 0 ? (
            <div className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-xl p-1 shrink-0">
              <button
                type="button"
                onClick={() => updateQuantity(product.id, qtyInCart - 1)}
                className="w-8 h-8 rounded-lg bg-white text-stone-800 hover:bg-orange-50 hover:text-orange-700 flex items-center justify-center transition-colors cursor-pointer"
                aria-label={`Decrease quantity of ${product.name}`}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-bold text-stone-900 tabular-nums">
                {qtyInCart}
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(product.id, qtyInCart + 1)}
                className="w-8 h-8 rounded-lg bg-orange-600 text-white hover:bg-orange-700 flex items-center justify-center transition-colors cursor-pointer"
                aria-label={`Increase quantity of ${product.name}`}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAdd}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                justAdded
                  ? 'bg-green-700 text-white'
                  : 'bg-orange-600 hover:bg-orange-700 text-white'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-4 h-4 shrink-0" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>Add to Cart</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
