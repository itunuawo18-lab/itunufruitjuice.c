/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { StorefrontView } from './components/StorefrontView';
import { CartProvider, useCart } from './context/CartContext';
import { DEFAULT_BUSINESS_SETTINGS, INITIAL_PRODUCTS } from './lib/constants';
import { getReadableErrorMessage, testConnection } from './lib/firebase';
import { fetchBusinessSettings, fetchProducts } from './lib/storefrontService';
import type { BusinessSettings, Product } from './types';

function AppShell() {
  const { syncProductPrices } = useCart();

  const [view, setView] = useState<'store' | 'admin'>(() =>
    typeof window !== 'undefined' && window.location.hash === '#admin' ? 'admin' : 'store'
  );
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [productsFromDatabase, setProductsFromDatabase] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);

  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [isCheckoutOpen, setCheckoutOpen] = useState(false);

  const loadStorefrontData = useCallback(async () => {
    setLoadingProducts(true);
    setProductsError(null);
    try {
      const [productsResult, settingsResult] = await Promise.all([
        fetchProducts(),
        fetchBusinessSettings(),
      ]);

      if (productsResult.fromDatabase) {
        setProducts(productsResult.products);
        setProductsFromDatabase(true);
        syncProductPrices(productsResult.products);
      } else {
        setProducts(INITIAL_PRODUCTS);
        setProductsFromDatabase(false);
      }

      if (settingsResult.fromDatabase) {
        setSettings(settingsResult.settings);
      } else {
        setSettings(DEFAULT_BUSINESS_SETTINGS);
      }
    } catch (error) {
      setProductsError(
        getReadableErrorMessage(error, 'Could not load the latest juice menu from Firebase.')
      );
      setProducts(INITIAL_PRODUCTS);
      setProductsFromDatabase(false);
    } finally {
      setLoadingProducts(false);
    }
  }, [syncProductPrices]);

  useEffect(() => {
    void testConnection();
    void loadStorefrontData();
  }, [loadStorefrontData]);

  useEffect(() => {
    const onHashChange = () => {
      setView(window.location.hash === '#admin' ? 'admin' : 'store');
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const openAdmin = () => {
    setView((prev) => {
      const next = prev === 'admin' ? 'store' : 'admin';
      window.location.hash = next === 'admin' ? '#admin' : '';
      return next;
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSection = (sectionId: string) => {
    if (view !== 'store') {
      setView('store');
      window.location.hash = sectionId;
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#FFFBF2] text-stone-900 flex flex-col">
      <Header
        businessName={settings.businessName}
        onNavigateSection={handleNavigateSection}
        onOpenAdmin={openAdmin}
        isAdminView={view === 'admin'}
      />

      <div className="flex-1">
        {view === 'admin' ? (
          <AdminDashboard
            products={products}
            productsFromDatabase={productsFromDatabase}
            settings={settings}
            onRefreshStorefront={loadStorefrontData}
            onBackToStore={() => {
              setView('store');
              window.location.hash = '';
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : (
          <StorefrontView
            products={products}
            loadingProducts={loadingProducts}
            productsError={productsError}
            settings={settings}
            onRetryLoad={loadStorefrontData}
            onOpenAdmin={() => {
              setView('admin');
              window.location.hash = '#admin';
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}
      </div>

      <CartDrawer
        settings={settings}
        onProceedToCheckout={() => setCheckoutOpen(true)}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setCheckoutOpen(false)}
        settings={settings}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CartProvider>
        <AppShell />
      </CartProvider>
    </ErrorBoundary>
  );
}
