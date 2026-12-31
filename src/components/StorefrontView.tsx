import {
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Truck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { HERO_IMAGE_PATH, PRODUCT_CATEGORIES } from '../lib/constants';
import { buildWhatsAppUrl, formatNaira } from '../lib/format';
import type { BusinessSettings, Product, ProductCategory } from '../types';
import { BrandLogoMark } from './Header';
import { ProductCard } from './ProductCard';

interface StorefrontViewProps {
  products: Product[];
  loadingProducts: boolean;
  productsError: string | null;
  settings: BusinessSettings;
  onRetryLoad: () => void;
  onOpenAdmin: () => void;
}

export function StorefrontView({
  products,
  loadingProducts,
  productsError,
  settings,
  onRetryLoad,
  onOpenAdmin,
}: StorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const featuredProducts = useMemo(() => {
    const flagged = products.filter((p) => p.featured);
    return (flagged.length >= 3 ? flagged : products).slice(0, 3);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesCategory = selectedCategory === 'All' || product.category === selectedCategory;
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const scrollToJuices = () => {
    document.getElementById('juices')?.scrollIntoView({ behavior: 'smooth' });
  };

  const whatsappContactUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.businessName}! I would like to ask about your fresh fruit juices.`
  );

  return (
    <main>
      {/* 1. HERO SECTION */}
      <section id="home" className="relative overflow-hidden bg-[#FFFBF2] pt-8 pb-16 sm:pt-12 sm:pb-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-5 flex flex-col justify-center animate-fade-up">
              <p className="text-sm font-semibold text-green-700 mb-3">
                Freshly pressed fruit juices
              </p>

              <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-stone-900 leading-[1.06] text-balance">
                Freshness in Every Sip!
              </h1>

              <p className="mt-5 text-lg text-stone-600 leading-relaxed max-w-lg">
                Taste the goodness of fresh, delicious fruit juices. Pressed chilled from vibrant ripe fruits and delivered straight to your doorstep.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToJuices}
                  className="px-7 py-3.5 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white text-base font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[48px]"
                >
                  Order Now
                </button>
                <a
                  href="#about"
                  className="px-5 py-3.5 rounded-2xl border border-stone-300 bg-white hover:bg-amber-50/70 text-stone-800 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[48px] inline-flex items-center"
                >
                  Our Story
                </a>
              </div>

              {/* Clean unboxed metadata summary */}
              <div className="mt-8 pt-6 border-t border-stone-200/80 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-stone-600">
                <span className="font-medium text-stone-800">Pay when delivered</span>
                <span aria-hidden="true" className="text-stone-300">·</span>
                <span>Zero added preservatives</span>
                <span aria-hidden="true" className="text-stone-300">·</span>
                <span>Easy online ordering</span>
              </div>
            </div>

            {/* Right Hero Photography */}
            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[300px] sm:min-h-[420px] lg:min-h-[480px] rounded-[2rem] overflow-hidden bg-[#F6E9CE] shadow-md">
                <img
                  src={HERO_IMAGE_PATH}
                  alt="Chilled glass bottles of orange, mango, watermelon, and pineapple juice surrounded by fresh ripe fruits"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED HIGHLIGHTS STRIP */}
      {!loadingProducts && featuredProducts.length > 0 && (
        <section className="bg-[#FFF5E1] border-y border-amber-200/60 py-14 sm:py-16">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">
                  Customer Favorites
                </h2>
                <p className="text-stone-600 mt-1.5">
                  Our most loved freshly pressed bottles, chilled and ready for delivery.
                </p>
              </div>
              <button
                type="button"
                onClick={scrollToJuices}
                className="text-sm font-semibold text-orange-700 hover:text-orange-800 underline underline-offset-4 self-start sm:self-auto cursor-pointer whitespace-nowrap"
              >
                View full menu ({products.length})
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={`featured-${product.id}`} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. FULL JUICE CATALOG */}
      <section id="juices" className="py-16 sm:py-24 bg-[#FFFBF2] scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight text-balance">
                Our Fresh Juice Menu
              </h2>
              <p className="text-stone-600 mt-2 max-w-xl">
                Pick your favorites, add them to your cart, and place your order in seconds. Pay cash only when your bottles arrive.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search juices..."
                aria-label="Search fruit juices"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          {/* Interactive Category Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2 mb-8" role="tablist" aria-label="Filter juices by category">
            {(['All', ...PRODUCT_CATEGORIES] as ('All' | ProductCategory)[]).map((cat) => (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={selectedCategory === cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                  selectedCategory === cat
                    ? 'bg-green-700 text-white'
                    : 'bg-white border border-stone-200 text-stone-700 hover:bg-amber-50 hover:text-stone-900'
                }`}
              >
                {cat === 'All' ? 'All Juices' : cat}
              </button>
            ))}
          </div>

          {/* Error State */}
          {productsError && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-6 text-center mb-8">
              <p className="text-sm font-semibold text-red-900 mb-3">{productsError}</p>
              <button
                type="button"
                onClick={onRetryLoad}
                className="px-5 py-2 rounded-xl bg-red-700 text-white text-xs font-semibold hover:bg-red-800 cursor-pointer"
              >
                Try Again
              </button>
            </div>
          )}

          {/* Product Grid */}
          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-3xl overflow-hidden border border-stone-200/70 animate-pulse"
                >
                  <div className="aspect-[4/3] bg-amber-100/70" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-24 bg-stone-200 rounded" />
                    <div className="h-5 w-40 bg-stone-200 rounded" />
                    <div className="h-10 w-full bg-stone-100 rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200 p-12 text-center">
              <h3 className="font-display text-xl font-bold text-stone-900">No juices found</h3>
              <p className="text-sm text-stone-600 mt-2">
                Try clearing your search or choosing a different category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-orange-600 text-white text-sm font-semibold hover:bg-orange-700 cursor-pointer"
              >
                Show All Juices
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 4. WHY CHOOSE US & DELIVERY INFO */}
      <section className="bg-[#FFF5E1] border-y border-amber-200/60 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">
              Why Choose ItunusFruitJuice
            </h2>
            <p className="text-stone-600 mt-2 leading-relaxed">
              Every bottle is crafted for bright natural flavor, honest freshness, and effortless doorstep ordering.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-10 lg:gap-12">
            <div className="pt-6 border-t border-amber-900/15">
              <span className="font-display text-sm font-bold text-orange-700">01</span>
              <h3 className="font-display text-xl font-bold text-stone-900 mt-2 mb-2">
                Fresh, Ripe Fruit Only
              </h3>
              <p className="text-sm text-stone-700 leading-relaxed">
                We press hand-picked oranges, sweet mangoes, juicy watermelons, pineapples, and crisp apples fresh in small daily batches so every sip tastes vibrant and real.
              </p>
            </div>

            <div className="pt-6 border-t border-amber-900/15">
              <span className="font-display text-sm font-bold text-green-800">02</span>
              <h3 className="font-display text-xl font-bold text-stone-900 mt-2 mb-2">
                Chilled Doorstep Delivery
              </h3>
              <p className="text-sm text-stone-700 leading-relaxed">
                {settings.deliveryInfo}{' '}
                <span className="font-semibold text-stone-900 tabular-nums">
                  Standard delivery: {formatNaira(settings.deliveryFee)}.
                </span>
                {settings.freeDeliveryThreshold > 0 && (
                  <span className="tabular-nums">
                    {' '}
                    Free delivery on orders from {formatNaira(settings.freeDeliveryThreshold)}.
                  </span>
                )}
              </p>
            </div>

            <div className="pt-6 border-t border-amber-900/15">
              <span className="font-display text-sm font-bold text-amber-700">03</span>
              <h3 className="font-display text-xl font-bold text-stone-900 mt-2 mb-2">
                Cash on Delivery Only
              </h3>
              <p className="text-sm text-stone-700 leading-relaxed">
                No cards, no online payment forms, and no checkout stress. Pay when your order is delivered and enjoy complete peace of mind with every order.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ABOUT US */}
      <section id="about" className="py-16 sm:py-24 bg-[#FFFBF2] scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <p className="text-sm font-semibold text-orange-700">About Us</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight text-balance">
                Made with care for genuine fruit lovers.
              </h2>
              <p className="text-stone-600 leading-relaxed">
                At <strong>{settings.businessName}</strong>, we believe a great glass of fruit juice should taste just like the ripe fruit it came from. Every morning begins with selecting juicy, flavorful produce, washing it thoroughly, and pressing it fresh to preserve its natural brightness and color.
              </p>
              <p className="text-stone-600 leading-relaxed">
                Whether you crave a classic glass of sweet Orange Juice, velvety Mango Juice, crisp Watermelon Juice, or our signature Tropical Delight blend, our commitment is simple: delicious, refreshing bottles delivered chilled straight to you—with simple online ordering and Cash on Delivery.
              </p>
              <div className="pt-4 flex items-center gap-3 text-sm font-semibold text-green-800">
                <Truck className="w-5 h-5 shrink-0" />
                <span>Order online in seconds · Pay cash when delivered</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-[2rem] bg-gradient-to-br from-[#FDE69C] via-[#FDE2B8] to-[#DCF2C6] p-8 sm:p-10 border border-amber-200/70">
                <div className="grid grid-cols-2 gap-6">
                  <div className="bg-[#FFFBF2]/90 rounded-2xl p-5">
                    <div className="font-display text-3xl font-extrabold text-orange-600 tabular-nums">
                      10+
                    </div>
                    <p className="text-sm font-semibold text-stone-900 mt-1">Fresh Flavors</p>
                    <p className="text-xs text-stone-600 mt-1">From citrus classics to tropical house blends.</p>
                  </div>
                  <div className="bg-[#FFFBF2]/90 rounded-2xl p-5">
                    <div className="font-display text-3xl font-extrabold text-green-700">
                      COD
                    </div>
                    <p className="text-sm font-semibold text-stone-900 mt-1">Cash on Delivery</p>
                    <p className="text-xs text-stone-600 mt-1">Pay only when your fresh bottles arrive.</p>
                  </div>
                  <div className="bg-[#FFFBF2]/90 rounded-2xl p-5 col-span-2">
                    <p className="font-display text-lg font-bold text-stone-900">
                      Zero account required to order
                    </p>
                    <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                      Add your favorite juices to the cart, enter your delivery address, and place your order directly with our team.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CONTACT US */}
      <section id="contact" className="bg-[#FFF5E1] border-t border-amber-200/60 py-16 sm:py-20 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-sm font-semibold text-green-700">Contact Us</p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight">
                Ready for a chilled bottle?
              </h2>
              <p className="text-stone-600 leading-relaxed">
                Have a question about flavors, bulk event orders, or delivery timing? Reach out to our team directly on WhatsApp or phone.
              </p>
              <a
                href={whatsappContactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-green-700 hover:bg-green-800 text-white text-sm font-bold transition-colors mt-2 min-h-[48px]"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-3 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-stone-200/70 space-y-2.5">
                <Phone className="w-5 h-5 text-orange-600" />
                <h3 className="font-display text-base font-bold text-stone-900">Phone</h3>
                <p className="text-sm text-stone-600 leading-relaxed break-words">
                  {settings.phoneNumber}
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-stone-200/70 space-y-2.5">
                <MapPin className="w-5 h-5 text-green-700" />
                <h3 className="font-display text-base font-bold text-stone-900">Location</h3>
                <p className="text-sm text-stone-600 leading-relaxed break-words">
                  {settings.businessLocation}
                </p>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-stone-200/70 space-y-2.5">
                <Clock className="w-5 h-5 text-amber-600" />
                <h3 className="font-display text-base font-bold text-stone-900">Opening Hours</h3>
                <p className="text-sm text-stone-600 leading-relaxed break-words">
                  {settings.openingHours}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="bg-[#1C1917] text-stone-300 py-12">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <BrandLogoMark className="w-7 h-7" />
              <span className="font-display text-lg font-bold text-white">
                {settings.businessName}
              </span>
            </div>
            <p className="text-sm text-stone-400">
              Freshness in Every Sip · Pay when your order is delivered.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
            <a href="#home" className="hover:text-white transition-colors">
              Home
            </a>
            <a href="#juices" className="hover:text-white transition-colors">
              Our Juices
            </a>
            <a href="#about" className="hover:text-white transition-colors">
              About Us
            </a>
            <a href="#contact" className="hover:text-white transition-colors">
              Contact
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-stone-400 hover:text-amber-300 transition-colors cursor-pointer"
            >
              Admin
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-5 sm:px-8 mt-8 pt-6 border-t border-stone-800 text-xs text-stone-500 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</span>
          <span>Cash on Delivery · Fresh Daily</span>
        </div>
      </footer>
    </main>
  );
}
