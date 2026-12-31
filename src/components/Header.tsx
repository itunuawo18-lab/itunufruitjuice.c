import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';

interface HeaderProps {
  businessName: string;
  onNavigateSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
  isAdminView: boolean;
}

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'juices', label: 'Our Juices' },
  { id: 'about', label: 'About Us' },
  { id: 'contact', label: 'Contact' },
];

export function BrandLogoMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
      <circle cx="18" cy="20" r="13" fill="#EA580C" />
      <circle cx="18" cy="20" r="9.5" fill="#F59E0B" />
      <path d="M18 10.5V29.5M8.5 20H27.5M11.3 13.3L24.7 26.7M24.7 13.3L11.3 26.7" stroke="#FFFBF2" strokeWidth="1.4" opacity="0.85" />
      <path d="M18 9C18 4.5 22.5 2 27.5 3.5C26.5 8 22.5 10.5 18 9Z" fill="#15803D" />
      <path d="M18 9C16 6.2 13 5 10.5 6" stroke="#14532D" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function Header({ businessName, onNavigateSection, onOpenAdmin, isAdminView }: HeaderProps) {
  const { totalItems, setCartOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FFFBF2]/95 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line brand mark */}
        <button
          type="button"
          onClick={() => handleLinkClick('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-orange-600"
        >
          <BrandLogoMark className="w-7 h-7 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-stone-900">
            {businessName}
          </span>
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-stone-600" aria-label="Primary navigation">
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="py-1 border-b-2 border-transparent hover:border-orange-500 hover:text-stone-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isAdminView
                ? 'border-orange-600 text-orange-700 font-semibold'
                : 'border-transparent hover:border-orange-500 hover:text-stone-900'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            aria-label={`Open shopping cart with ${totalItems} items`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" />
            <span>Cart</span>
            <span className="tabular-nums opacity-95">({totalItems})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-stone-700 hover:bg-amber-100/70 transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          className="md:hidden bg-[#FFFBF2] border-b border-stone-200 px-5 py-4 flex flex-col gap-1 animate-fade-in"
          aria-label="Mobile navigation"
        >
          {NAV_LINKS.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => handleLinkClick(link.id)}
              className="w-full text-left py-3 px-3 rounded-xl text-base font-medium text-stone-800 hover:bg-amber-100/60 transition-colors cursor-pointer"
            >
              {link.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenAdmin();
            }}
            className="w-full text-left py-3 px-3 rounded-xl text-sm font-medium text-stone-500 hover:bg-amber-100/60 hover:text-stone-800 transition-colors cursor-pointer border-t border-stone-200/70 mt-2 pt-3"
          >
            {isAdminView ? 'Back to Storefront' : 'Admin Dashboard'}
          </button>
        </nav>
      )}
    </header>
  );
}
