import {
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MailCheck,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ADMIN_EMAIL, ORDER_STATUSES } from '../../lib/constants';
import { auth, getReadableErrorMessage } from '../../lib/firebase';
import { formatNaira, formatOrderDate } from '../../lib/format';
import {
  checkIsAdmin,
  createProduct,
  deleteProduct,
  fetchOrders,
  saveBusinessSettings,
  seedInitialProducts,
  subscribeToOrders,
  updateOrderStatus,
  updateProduct,
} from '../../lib/storefrontService';
import type { BusinessSettings, Order, OrderStatus, Product, ProductInput } from '../../types';
import { FruitVisual } from '../FruitVisual';
import { ProductFormModal } from './ProductFormModal';

interface AdminDashboardProps {
  products: Product[];
  productsFromDatabase: boolean;
  settings: BusinessSettings;
  onRefreshStorefront: () => Promise<void>;
  onBackToStore: () => void;
}

type AdminTab = 'overview' | 'products' | 'orders' | 'settings';

const STATUS_STYLE: Record<OrderStatus, string> = {
  Pending: 'bg-amber-50 text-amber-900 border-amber-200',
  Confirmed: 'bg-sky-50 text-sky-900 border-sky-200',
  Preparing: 'bg-orange-50 text-orange-900 border-orange-200',
  'Out for Delivery': 'bg-indigo-50 text-indigo-900 border-indigo-200',
  Delivered: 'bg-green-50 text-green-900 border-green-200',
};

export function AdminDashboard({
  products,
  productsFromDatabase,
  settings,
  onRefreshStorefront,
  onBackToStore,
}: AdminDashboardProps) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [sendingVerification, setSendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'All' | OrderStatus>('All');
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [isProductModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const [settingsForm, setSettingsForm] = useState<BusinessSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setOrders([]);
        setAuthReady(true);
        return;
      }
      setCheckingAdmin(true);
      try {
        const allowed = await checkIsAdmin(nextUser.uid, nextUser.email, nextUser.emailVerified);
        setIsAdmin(allowed);
      } finally {
        setCheckingAdmin(false);
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const list = await fetchOrders();
      setOrders(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: getReadableErrorMessage(err, 'Failed to load orders from Firestore.'),
      });
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!authReady || !isAdmin) return;
    setLoadingOrders(true);
    const unsubscribe = subscribeToOrders(
      (list) => {
        setOrders(list);
        setLoadingOrders(false);
      },
      (err) => {
        setLoadingOrders(false);
        setFeedback({
          type: 'error',
          message: getReadableErrorMessage(err, 'Failed to sync live orders from Firestore.'),
        });
      }
    );
    return unsubscribe;
  }, [authReady, isAdmin]);

  const showToast = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const handleEmailLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const email = loginEmail.trim();
    if (!email || !loginPassword) {
      setAuthError('Please enter both your email address and password.');
      return;
    }
    setSigningIn(true);
    try {
      await signInWithEmailAndPassword(auth, email, loginPassword);
      setLoginPassword('');
    } catch (err) {
      setAuthError(getReadableErrorMessage(err, 'Sign-in failed. Please check your email and password.'));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSendVerification = async () => {
    if (!user) return;
    setSendingVerification(true);
    setVerificationMessage(null);
    try {
      await sendEmailVerification(user);
      setVerificationMessage(`Verification email sent to ${user.email}. Click the link in your inbox, then tap "Check Verification Status".`);
    } catch (err) {
      setVerificationMessage(getReadableErrorMessage(err, 'Could not send verification email.'));
    } finally {
      setSendingVerification(false);
    }
  };

  const handleCheckVerification = async () => {
    if (!user) return;
    setCheckingVerification(true);
    setVerificationMessage(null);
    try {
      await user.reload();
      await user.getIdToken(true);
      const refreshed = auth.currentUser;
      if (refreshed?.emailVerified) {
        setUser(refreshed);
        const allowed = await checkIsAdmin(refreshed.uid, refreshed.email, refreshed.emailVerified);
        setIsAdmin(allowed);
      } else {
        setVerificationMessage('Your email is still not verified yet. Please click the link sent to your inbox first.');
      }
    } catch (err) {
      setVerificationMessage(getReadableErrorMessage(err, 'Could not refresh verification status.'));
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setIsAdmin(false);
    setOrders([]);
    setLoginPassword('');
  };

  const handleSeedProducts = async () => {
    setSeeding(true);
    try {
      await seedInitialProducts();
      await onRefreshStorefront();
      showToast('success', 'All 10 starter fruit juices have been saved to Firestore.');
    } catch (err) {
      showToast('error', getReadableErrorMessage(err, 'Could not seed starter juices.'));
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveProduct = async (input: ProductInput, existingId?: string) => {
    if (existingId) {
      await updateProduct(existingId, input);
      showToast('success', `Updated "${input.name}" successfully.`);
    } else {
      await createProduct(input);
      showToast('success', `Added "${input.name}" to your catalog.`);
    }
    await onRefreshStorefront();
  };

  const handleToggleAvailability = async (product: Product) => {
    if (!productsFromDatabase) {
      showToast('error', 'Seed the 10 starter juices to Firestore first before editing availability.');
      return;
    }
    setTogglingProductId(product.id);
    try {
      await updateProduct(product.id, {
        name: product.name,
        description: product.description,
        price: product.price,
        imageUrl: product.imageUrl,
        illustrationKey: product.illustrationKey,
        category: product.category,
        sizeLabel: product.sizeLabel,
        available: !product.available,
        featured: product.featured,
        sortOrder: product.sortOrder,
      });
      await onRefreshStorefront();
      showToast(
        'success',
        `"${product.name}" marked as ${!product.available ? 'Available' : 'Unavailable'}.`
      );
    } catch (err) {
      showToast('error', getReadableErrorMessage(err, 'Could not update availability.'));
    } finally {
      setTogglingProductId(null);
    }
  };

  const handleDeleteProduct = async (product: Product) => {
    if (!productsFromDatabase) return;
    setDeletingProductId(product.id);
    try {
      await deleteProduct(product.id);
      setConfirmDeleteId(null);
      await onRefreshStorefront();
      showToast('success', `Deleted "${product.name}".`);
    } catch (err) {
      showToast('error', getReadableErrorMessage(err, 'Could not delete product.'));
    } finally {
      setDeletingProductId(null);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: OrderStatus) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, status);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
      showToast('success', `Order status updated to "${status}".`);
    } catch (err) {
      showToast('error', getReadableErrorMessage(err, 'Failed to update order status.'));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await saveBusinessSettings(settingsForm);
      await onRefreshStorefront();
      showToast('success', 'Business settings saved to Firestore.');
    } catch (err) {
      showToast('error', getReadableErrorMessage(err, 'Could not save business settings.'));
    } finally {
      setSavingSettings(false);
    }
  };

  // Real statistics calculated strictly from Firestore orders
  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
    const activeOrders = orders.filter(
      (o) => o.status === 'Confirmed' || o.status === 'Preparing' || o.status === 'Out for Delivery'
    ).length;
    const deliveredOrders = orders.filter((o) => o.status === 'Delivered');
    const deliveredRevenue = deliveredOrders.reduce((sum, o) => sum + o.totalAmount, 0);
    const totalOrderValue = orders.reduce((sum, o) => sum + o.totalAmount, 0);
    const availableProducts = products.filter((p) => p.available).length;
    return {
      totalOrders,
      pendingOrders,
      activeOrders,
      deliveredCount: deliveredOrders.length,
      deliveredRevenue,
      totalOrderValue,
      availableProducts,
    };
  }, [orders, products]);

  const filteredOrders = useMemo(() => {
    if (orderStatusFilter === 'All') return orders;
    return orders.filter((o) => o.status === orderStatusFilter);
  }, [orders, orderStatusFilter]);

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="flex items-center gap-3 text-stone-600 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-orange-600" />
          <span>Verifying administrator session...</span>
        </div>
      </div>
    );
  }

  // Login Gate (Firebase Email & Password — never hardcoded in source)
  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-16">
        <button
          type="button"
          onClick={onBackToStore}
          className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-900 mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Storefront</span>
        </button>

        <div className="bg-white rounded-3xl p-8 border border-stone-200/80 shadow-sm space-y-6">
          <div className="text-center space-y-2">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-orange-600 flex items-center justify-center mx-auto mb-3">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-stone-900">Admin Login</h1>
            <p className="text-sm text-stone-600 leading-relaxed">
              Sign in with your administrator email and password to manage juices, prices, and incoming customer orders.
            </p>
          </div>

          {authError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 leading-relaxed">
              {authError}
            </div>
          )}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={ADMIN_EMAIL}
                className="w-full px-4 py-3 rounded-xl bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-white border border-stone-300 text-sm text-stone-900 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700 cursor-pointer p-1"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-sm font-bold transition-colors cursor-pointer min-h-[48px]"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In</span>
              )}
            </button>
          </form>

          <p className="text-xs text-stone-500 text-center">
            Customers do not need an account to browse or place orders.
          </p>
        </div>
      </div>
    );
  }

  // Signed in, but email not yet verified (required by Firestore security rules)
  if (!user.emailVerified) {
    return (
      <div className="max-w-md mx-auto px-6 py-20">
        <div className="bg-white rounded-3xl p-8 border border-amber-200 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-amber-100 text-orange-600 flex items-center justify-center mx-auto">
            <MailCheck className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-stone-900">Verify Your Email</h1>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed">
              Signed in as <strong>{user.email}</strong>. For security, please verify this email address once before accessing orders and product controls.
            </p>
          </div>

          {verificationMessage && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed">
              {verificationMessage}
            </div>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleSendVerification}
              disabled={sendingVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-sm font-semibold cursor-pointer"
            >
              {sendingVerification && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Send Verification Email</span>
            </button>
            <button
              type="button"
              onClick={handleCheckVerification}
              disabled={checkingVerification}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-green-700 hover:bg-green-800 disabled:bg-stone-300 text-white text-sm font-semibold cursor-pointer"
            >
              {checkingVerification && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>I&apos;ve Verified — Check Status</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full px-6 py-2.5 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated & verified, but unauthorized
  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto px-6 py-20">
        <div className="bg-white rounded-3xl p-8 border border-red-200 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-stone-900">Access Restricted</h1>
            <p className="text-sm text-stone-600 mt-2 leading-relaxed">
              Signed in as <strong>{user.email}</strong>, which does not have administrator access. Please sign in with the authorized administrator account ({ADMIN_EMAIL}).
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={handleLogout}
              className="w-full px-6 py-3 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-sm font-semibold cursor-pointer"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={onBackToStore}
              className="w-full px-6 py-2.5 text-sm font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
            >
              Return to Storefront
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 space-y-8">
      {/* Top Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
        <div>
          <button
            type="button"
            onClick={onBackToStore}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 hover:text-orange-800 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Storefront</span>
          </button>
          <h1 className="font-display text-3xl font-bold text-stone-900">
            Admin Dashboard
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Signed in as {user.email}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-stone-300 hover:bg-stone-50 text-sm font-semibold text-stone-700 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`rounded-2xl p-4 flex items-center gap-3 text-sm font-medium border ${
            feedback.type === 'success'
              ? 'bg-green-50 text-green-900 border-green-200'
              : 'bg-red-50 text-red-900 border-red-200'
          }`}
          role="status"
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-green-700 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#F6E9CE]/70 rounded-2xl w-fit">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'products', label: `Products (${products.length})` },
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'settings', label: 'Business Settings' },
          ] as { id: AdminTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-white text-stone-900 shadow-sm'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Seed Banner when Firestore products collection is empty */}
      {!productsFromDatabase && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Database className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-stone-900">
                Initialize your Firestore product catalog
              </h2>
              <p className="text-sm text-stone-600 mt-0.5">
                The storefront is showing the 10 starter juices. Save them to Firestore so you can edit prices, upload photos, and manage availability.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSeedProducts}
            disabled={seeding}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{seeding ? 'Saving...' : 'Save 10 Starter Juices'}</span>
          </button>
        </div>
      )}

      {/* TAB 1: OVERVIEW (Genuine Firestore Statistics) */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-white rounded-2xl p-6 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Total Orders</p>
              <p className="font-display text-3xl font-bold text-stone-900 tabular-nums mt-2">
                {stats.totalOrders}
              </p>
              <p className="text-xs text-stone-500 mt-1.5 tabular-nums">
                {stats.pendingOrders} pending · {stats.activeOrders} in progress
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Delivered Orders</p>
              <p className="font-display text-3xl font-bold text-green-800 tabular-nums mt-2">
                {stats.deliveredCount}
              </p>
              <p className="text-xs text-stone-500 mt-1.5">Completed Cash on Delivery</p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Delivered Revenue</p>
              <p className="font-display text-3xl font-bold text-stone-900 tabular-nums mt-2">
                {formatNaira(stats.deliveredRevenue)}
              </p>
              <p className="text-xs text-stone-500 mt-1.5 tabular-nums">
                {formatNaira(stats.totalOrderValue)} total order value
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 border border-stone-200/80">
              <p className="text-xs font-medium text-stone-500">Available Juices</p>
              <p className="font-display text-3xl font-bold text-stone-900 tabular-nums mt-2">
                {stats.availableProducts}
              </p>
              <p className="text-xs text-stone-500 mt-1.5 tabular-nums">
                of {products.length} total menu items
              </p>
            </div>
          </div>

          {/* Recent real orders preview */}
          <div className="bg-white rounded-3xl border border-stone-200/80 overflow-hidden">
            <div className="px-6 py-5 border-b border-stone-100 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-bold text-stone-900">Recent Orders</h2>
                <p className="text-xs text-stone-500 mt-0.5">Live data from Firestore orders collection</p>
              </div>
              <button
                type="button"
                onClick={loadOrders}
                disabled={loadingOrders}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-stone-700 hover:bg-stone-100 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {loadingOrders ? (
              <div className="p-10 text-center text-sm text-stone-500">Loading real orders...</div>
            ) : orders.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-display text-lg font-bold text-stone-900">No orders yet</p>
                <p className="text-sm text-stone-500 mt-1">
                  When customers place a Cash on Delivery order on the storefront, it will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-stone-50 text-xs font-semibold text-stone-500 border-b border-stone-100">
                    <tr>
                      <th className="py-3 px-6">Order Ref</th>
                      <th className="py-3 px-6">Customer</th>
                      <th className="py-3 px-6">Items</th>
                      <th className="py-3 px-6 text-right">Total</th>
                      <th className="py-3 px-6">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {orders.slice(0, 6).map((order) => (
                      <tr key={order.id} className="hover:bg-amber-50/40">
                        <td className="py-3.5 px-6 font-semibold text-stone-900 tabular-nums whitespace-nowrap">
                          {order.orderRef}
                        </td>
                        <td className="py-3.5 px-6">
                          <div className="font-medium text-stone-900">{order.customerName}</div>
                          <div className="text-xs text-stone-500 tabular-nums">{order.phoneNumber}</div>
                        </td>
                        <td className="py-3.5 px-6 text-stone-600 tabular-nums">
                          {order.items.reduce((s, i) => s + i.quantity, 0)} bottles
                        </td>
                        <td className="py-3.5 px-6 text-right font-bold text-stone-900 tabular-nums whitespace-nowrap">
                          {formatNaira(order.totalAmount)}
                        </td>
                        <td className="py-3.5 px-6">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap ${STATUS_STYLE[order.status]}`}
                          >
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PRODUCTS */}
      {activeTab === 'products' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold text-stone-900">Juice Menu</h2>
              <p className="text-sm text-stone-500">
                Add new juices, update prices in Naira, upload photos, or toggle availability.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Juice</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#FFF5E1] overflow-hidden">
                  <FruitVisual
                    imageUrl={product.imageUrl}
                    illustrationKey={product.illustrationKey}
                    alt={product.name}
                    className={product.available ? '' : 'grayscale opacity-70'}
                  />
                </div>
                <div className="p-4 flex-1 flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-stone-500">
                        {product.category} · {product.sizeLabel}
                      </p>
                      <h3 className="font-display text-lg font-bold text-stone-900">{product.name}</h3>
                    </div>
                    <span className="font-display text-lg font-bold text-stone-900 tabular-nums shrink-0">
                      {formatNaira(product.price)}
                    </span>
                  </div>

                  <p className="text-xs text-stone-600 line-clamp-2 flex-1">{product.description}</p>

                  <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(product)}
                      disabled={togglingProductId === product.id}
                      className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer transition-colors disabled:opacity-50 ${
                        product.available
                          ? 'bg-green-50 text-green-800 border-green-200 hover:bg-green-100'
                          : 'bg-red-50 text-red-800 border-red-200 hover:bg-red-100'
                      }`}
                    >
                      {togglingProductId === product.id
                        ? 'Updating...'
                        : product.available
                        ? 'Available'
                        : 'Unavailable'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(product);
                          setProductModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      {productsFromDatabase &&
                        (confirmDeleteId === product.id ? (
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(product)}
                            disabled={deletingProductId === product.id}
                            className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {deletingProductId === product.id ? 'Deleting...' : 'Confirm'}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(product.id)}
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ORDERS */}
      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', ...ORDER_STATUSES] as ('All' | OrderStatus)[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOrderStatusFilter(status)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    orderStatusFilter === status
                      ? 'bg-stone-900 text-white'
                      : 'bg-white border border-stone-200 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={loadOrders}
              disabled={loadingOrders}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50 self-start cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingOrders ? 'animate-spin' : ''}`} />
              <span>Refresh Orders</span>
            </button>
          </div>

          {loadingOrders ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-stone-200 text-sm text-stone-500">
              Loading customer orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-stone-200">
              <h3 className="font-display text-xl font-bold text-stone-900">
                {orders.length === 0 ? 'No customer orders yet' : 'No orders match this status'}
              </h3>
              <p className="text-sm text-stone-500 mt-1.5">
                {orders.length === 0
                  ? 'Real customer orders placed through checkout will appear here immediately.'
                  : 'Try switching the status filter above.'}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-stone-200/80 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-stone-100">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-stone-900 tabular-nums">
                          {order.orderRef}
                        </h3>
                        <span className="text-xs text-stone-500">
                          {formatOrderDate(order.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-green-800 mt-1">
                        Payment Method: Cash on Delivery
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <label htmlFor={`status-${order.id}`} className="text-xs font-medium text-stone-500">
                        Status
                      </label>
                      <select
                        id={`status-${order.id}`}
                        value={order.status}
                        disabled={updatingOrderId === order.id}
                        onChange={(e) => handleOrderStatusChange(order.id, e.target.value as OrderStatus)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer focus:outline-none disabled:opacity-60 ${STATUS_STYLE[order.status]}`}
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st} className="bg-white text-stone-900">
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2 text-sm">
                      <h4 className="text-xs font-semibold text-stone-500">Delivery Information</h4>
                      <p className="font-bold text-stone-900">{order.customerName}</p>
                      <p className="text-stone-700 tabular-nums">{order.phoneNumber}</p>
                      <p className="text-stone-700 leading-relaxed">{order.deliveryAddress}</p>
                      {order.deliveryInstructions && (
                        <p className="text-xs text-stone-600 bg-amber-50/70 rounded-xl px-3 py-2 border border-amber-100">
                          Instructions: {order.deliveryInstructions}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 text-sm">
                      <h4 className="text-xs font-semibold text-stone-500">Ordered Juices</h4>
                      <div className="space-y-1.5">
                        {order.items.map((item, idx) => (
                          <div key={`${item.productId}-${idx}`} className="flex justify-between gap-2 text-stone-700">
                            <span>
                              {item.name} × {item.quantity}{' '}
                              <span className="text-stone-400 text-xs tabular-nums">
                                ({formatNaira(item.unitPrice)})
                              </span>
                            </span>
                            <span className="font-semibold text-stone-900 tabular-nums">
                              {formatNaira(item.lineTotal)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 border-t border-stone-100 space-y-1">
                        <div className="flex justify-between text-xs text-stone-500">
                          <span>Subtotal</span>
                          <span className="tabular-nums">{formatNaira(order.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-stone-500">
                          <span>Delivery Fee</span>
                          <span className="tabular-nums">
                            {order.deliveryFee === 0 ? 'Free' : formatNaira(order.deliveryFee)}
                          </span>
                        </div>
                        <div className="flex justify-between text-base font-bold text-stone-900 pt-1">
                          <span>Total Due on Delivery</span>
                          <span className="tabular-nums">{formatNaira(order.totalAmount)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: BUSINESS SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="max-w-2xl bg-white rounded-3xl border border-stone-200/80 p-6 sm:p-8 space-y-5"
        >
          <div>
            <h2 className="font-display text-xl font-bold text-stone-900">Business Settings</h2>
            <p className="text-sm text-stone-500 mt-0.5">
              Update your WhatsApp order number, contact details, opening hours, and delivery fees.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="set-name" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Business Name
              </label>
              <input
                id="set-name"
                type="text"
                required
                value={settingsForm.businessName}
                onChange={(e) => setSettingsForm((p) => ({ ...p, businessName: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label htmlFor="set-whatsapp" className="block text-sm font-semibold text-stone-800 mb-1.5">
                WhatsApp Number
              </label>
              <input
                id="set-whatsapp"
                type="text"
                value={settingsForm.whatsappNumber}
                onChange={(e) => setSettingsForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
                placeholder="e.g. 2348012345678"
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-orange-500"
              />
              <p className="text-xs text-stone-500 mt-1">Include country code without spaces (e.g. 234...).</p>
            </div>

            <div>
              <label htmlFor="set-phone" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Contact Phone Number
              </label>
              <input
                id="set-phone"
                type="text"
                value={settingsForm.phoneNumber}
                onChange={(e) => setSettingsForm((p) => ({ ...p, phoneNumber: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="set-location" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Business Location
              </label>
              <input
                id="set-location"
                type="text"
                value={settingsForm.businessLocation}
                onChange={(e) => setSettingsForm((p) => ({ ...p, businessLocation: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="set-hours" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Opening Hours
              </label>
              <input
                id="set-hours"
                type="text"
                value={settingsForm.openingHours}
                onChange={(e) => setSettingsForm((p) => ({ ...p, openingHours: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="set-delivery-info" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Delivery Information Copy
              </label>
              <textarea
                id="set-delivery-info"
                rows={2}
                value={settingsForm.deliveryInfo}
                onChange={(e) => setSettingsForm((p) => ({ ...p, deliveryInfo: e.target.value }))}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
              />
            </div>

            <div>
              <label htmlFor="set-fee" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Standard Delivery Fee (₦)
              </label>
              <input
                id="set-fee"
                type="number"
                min={0}
                max={100000}
                step={100}
                value={settingsForm.deliveryFee}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, deliveryFee: Number(e.target.value) || 0 }))
                }
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label htmlFor="set-threshold" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Free Delivery Threshold (₦)
              </label>
              <input
                id="set-threshold"
                type="number"
                min={0}
                max={1000000}
                step={500}
                value={settingsForm.freeDeliveryThreshold}
                onChange={(e) =>
                  setSettingsForm((p) => ({
                    ...p,
                    freeDeliveryThreshold: Number(e.target.value) || 0,
                  }))
                }
                className="w-full px-4 py-2.5 rounded-xl border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-orange-500"
              />
              <p className="text-xs text-stone-500 mt-1">Set to 0 to disable free delivery.</p>
            </div>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-sm font-bold cursor-pointer"
            >
              {savingSettings && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{savingSettings ? 'Saving...' : 'Save Business Settings'}</span>
            </button>
          </div>
        </form>
      )}

      <ProductFormModal
        isOpen={isProductModalOpen}
        editingProduct={editingProduct}
        nextSortOrder={products.length + 1}
        onClose={() => setProductModalOpen(false)}
        onSave={handleSaveProduct}
      />
    </div>
  );
}
