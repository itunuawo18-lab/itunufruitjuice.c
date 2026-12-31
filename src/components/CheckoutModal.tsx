import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Loader2,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useCart } from '../context/CartContext';
import { LIMITS, PATTERNS } from '../lib/constants';
import { getReadableErrorMessage } from '../lib/firebase';
import { formatNaira } from '../lib/format';
import { createCustomerOrder } from '../lib/storefrontService';
import type { BusinessSettings, CheckoutFormData, Order } from '../types';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: BusinessSettings;
}

export function CheckoutModal({ isOpen, onClose, settings }: CheckoutModalProps) {
  const { items, subtotal, clearCart } = useCart();

  const [form, setForm] = useState<CheckoutFormData>({
    customerName: '',
    phoneNumber: '',
    deliveryAddress: '',
    deliveryInstructions: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof CheckoutFormData, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedOrder, setSavedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen) return null;

  const isFreeDelivery =
    settings.freeDeliveryThreshold > 0 && subtotal >= settings.freeDeliveryThreshold;
  const deliveryFee = items.length === 0 ? 0 : isFreeDelivery ? 0 : settings.deliveryFee;
  const total = subtotal + deliveryFee;

  const handleClose = () => {
    if (isSubmitting) return;
    setSubmitError(null);
    setFieldErrors({});
    if (savedOrder) {
      setSavedOrder(null);
      setForm({
        customerName: '',
        phoneNumber: '',
        deliveryAddress: '',
        deliveryInstructions: '',
      });
    }
    onClose();
  };

  const validate = (): boolean => {
    const errors: Partial<Record<keyof CheckoutFormData, string>> = {};
    const name = form.customerName.trim();
    const phone = form.phoneNumber.trim();
    const address = form.deliveryAddress.trim();
    const instructions = form.deliveryInstructions.trim();

    if (name.length < LIMITS.CUSTOMER_NAME_MIN) {
      errors.customerName = 'Please enter your full name.';
    } else if (name.length > LIMITS.CUSTOMER_NAME_MAX) {
      errors.customerName = `Name must be under ${LIMITS.CUSTOMER_NAME_MAX} characters.`;
    }

    if (phone.length < LIMITS.PHONE_MIN || !PATTERNS.PHONE.test(phone)) {
      errors.phoneNumber = 'Please enter a valid phone number.';
    } else if (phone.length > LIMITS.PHONE_MAX) {
      errors.phoneNumber = `Phone number must be under ${LIMITS.PHONE_MAX} characters.`;
    }

    if (address.length < LIMITS.ADDRESS_MIN) {
      errors.deliveryAddress = 'Please enter your full delivery address and nearest landmark.';
    } else if (address.length > LIMITS.ADDRESS_MAX) {
      errors.deliveryAddress = `Address must be under ${LIMITS.ADDRESS_MAX} characters.`;
    }

    if (instructions.length > LIMITS.INSTRUCTIONS_MAX) {
      errors.deliveryInstructions = `Instructions must be under ${LIMITS.INSTRUCTIONS_MAX} characters.`;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (items.length === 0) {
      setSubmitError('Your cart is empty. Please add juices before ordering.');
      return;
    }

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const createdOrder = await createCustomerOrder(form, items, deliveryFee);
      setSavedOrder(createdOrder);
      clearCart();
    } catch (error) {
      setSubmitError(
        getReadableErrorMessage(
          error,
          'Could not save your order. Please check your internet connection and try again.'
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Checkout and Cash on Delivery ordering"
    >
      <div
        className="fixed inset-0 bg-stone-900/50 backdrop-blur-[2px] animate-fade-in"
        onClick={handleClose}
      />

      <div className="relative z-10 w-full max-w-2xl bg-[#FFFBF2] rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto max-h-[92vh] flex flex-col animate-fade-up">
        {/* Modal Header */}
        <div className="px-6 py-5 bg-white border-b border-stone-200/80 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900">
              {savedOrder ? 'Order Confirmed' : 'Complete Your Order'}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              {savedOrder
                ? `Reference: ${savedOrder.orderRef}`
                : 'Cash on Delivery · Pay when your order is delivered.'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="w-10 h-10 rounded-xl text-stone-600 hover:bg-stone-100 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {savedOrder ? (
            <div className="space-y-6">
              <div className="rounded-2xl bg-green-50 border border-green-200 p-5 flex items-start gap-3.5">
                <CheckCircle2 className="w-6 h-6 text-green-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-lg font-bold text-green-950">
                    Thank you! Your order has been received.
                  </h3>
                  <p className="text-sm text-green-900 mt-1 leading-relaxed">
                    Your order <strong className="tabular-nums">{savedOrder.orderRef}</strong> is now live on our order dashboard. Our team will prepare your juices fresh and reach out using your phone number when dispatching.
                  </p>
                </div>
              </div>

              {/* Saved Order Receipt Summary */}
              <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
                  <span className="text-xs font-semibold text-stone-500">Payment Method</span>
                  <span className="text-sm font-bold text-green-800">
                    Cash on Delivery (Pay when delivered)
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-stone-500">Customer</p>
                    <p className="font-semibold text-stone-900">{savedOrder.customerName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-stone-500">Phone</p>
                    <p className="font-semibold text-stone-900 tabular-nums">{savedOrder.phoneNumber}</p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="text-xs text-stone-500">Delivery Address</p>
                    <p className="font-medium text-stone-900">{savedOrder.deliveryAddress}</p>
                  </div>
                  {savedOrder.deliveryInstructions && (
                    <div className="sm:col-span-2">
                      <p className="text-xs text-stone-500">Instructions</p>
                      <p className="text-stone-700">{savedOrder.deliveryInstructions}</p>
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-stone-100 space-y-1.5 text-sm">
                  {savedOrder.items.map((item) => (
                    <div key={item.productId} className="flex justify-between gap-2 text-stone-700">
                      <span>
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-medium tabular-nums">{formatNaira(item.lineTotal)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-stone-600 pt-2 border-t border-stone-100">
                    <span>Delivery Fee</span>
                    <span className="tabular-nums">
                      {savedOrder.deliveryFee === 0 ? 'Free' : formatNaira(savedOrder.deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-stone-900 pt-1">
                    <span>Total Amount</span>
                    <span className="tabular-nums">{formatNaira(savedOrder.totalAmount)}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleClose}
                className="w-full px-6 py-3.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold transition-colors cursor-pointer min-h-[48px]"
              >
                Continue Browsing Juices
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6" noValidate>
              {/* Payment Method Disclosure */}
              <div className="rounded-2xl bg-amber-50 border border-amber-200/80 px-4 py-3.5 flex items-center gap-3">
                <Banknote className="w-5 h-5 text-orange-600 shrink-0" />
                <div className="text-sm">
                  <span className="font-bold text-stone-900">Cash on Delivery</span>
                  <span className="text-stone-700"> — Pay when your order is delivered.</span>
                </div>
              </div>

              {submitError && (
                <div
                  className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-sm text-red-900"
                  role="alert"
                >
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{submitError}</p>
                </div>
              )}

              {/* Customer Details */}
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-name" className="block text-sm font-semibold text-stone-800 mb-1.5">
                    Full Name <span className="text-orange-600">*</span>
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={LIMITS.CUSTOMER_NAME_MAX}
                    value={form.customerName}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, customerName: e.target.value }));
                      if (fieldErrors.customerName) setFieldErrors((p) => ({ ...p, customerName: undefined }));
                    }}
                    placeholder="e.g. Adebayo Okafor"
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                      fieldErrors.customerName ? 'border-red-400' : 'border-stone-300 focus:border-orange-500'
                    }`}
                  />
                  {fieldErrors.customerName && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.customerName}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="checkout-phone" className="block text-sm font-semibold text-stone-800 mb-1.5">
                    Phone Number <span className="text-orange-600">*</span>
                  </label>
                  <input
                    id="checkout-phone"
                    type="tel"
                    required
                    maxLength={LIMITS.PHONE_MAX}
                    value={form.phoneNumber}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, phoneNumber: e.target.value }));
                      if (fieldErrors.phoneNumber) setFieldErrors((p) => ({ ...p, phoneNumber: undefined }));
                    }}
                    placeholder="e.g. 0801 234 5678"
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 ${
                      fieldErrors.phoneNumber ? 'border-red-400' : 'border-stone-300 focus:border-orange-500'
                    }`}
                  />
                  {fieldErrors.phoneNumber && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.phoneNumber}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="checkout-address" className="block text-sm font-semibold text-stone-800 mb-1.5">
                    Delivery Address <span className="text-orange-600">*</span>
                  </label>
                  <textarea
                    id="checkout-address"
                    required
                    rows={2}
                    maxLength={LIMITS.ADDRESS_MAX}
                    value={form.deliveryAddress}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, deliveryAddress: e.target.value }));
                      if (fieldErrors.deliveryAddress) {
                        setFieldErrors((p) => ({ ...p, deliveryAddress: undefined }));
                      }
                    }}
                    placeholder="House number, street name, area, and nearest landmark"
                    className={`w-full px-4 py-3 rounded-xl bg-white border text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 resize-none ${
                      fieldErrors.deliveryAddress ? 'border-red-400' : 'border-stone-300 focus:border-orange-500'
                    }`}
                  />
                  {fieldErrors.deliveryAddress && (
                    <p className="text-xs text-red-600 mt-1">{fieldErrors.deliveryAddress}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="checkout-instructions" className="block text-sm font-semibold text-stone-800 mb-1.5">
                    Additional Delivery Instructions <span className="text-stone-400 font-normal">(Optional)</span>
                  </label>
                  <textarea
                    id="checkout-instructions"
                    rows={2}
                    maxLength={LIMITS.INSTRUCTIONS_MAX}
                    value={form.deliveryInstructions}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, deliveryInstructions: e.target.value }))
                    }
                    placeholder="Gate code, call upon arrival, preferred drop-off spot..."
                    className="w-full px-4 py-3 rounded-xl bg-white border border-stone-300 text-sm text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/30 resize-none"
                  />
                </div>
              </div>

              {/* Complete Order Summary */}
              <div className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3">
                <h3 className="font-display text-base font-bold text-stone-900">Order Summary</h3>
                <div className="space-y-2 text-sm max-h-44 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div key={item.productId} className="flex items-center justify-between gap-3 text-stone-700">
                      <span className="truncate">
                        {item.name} <span className="text-stone-400">× {item.quantity}</span>
                      </span>
                      <span className="font-semibold text-stone-900 tabular-nums shrink-0">
                        {formatNaira(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-stone-100 space-y-1.5 text-sm">
                  <div className="flex justify-between text-stone-600">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-medium">{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-stone-600">
                    <span>Delivery Fee</span>
                    <span className={`tabular-nums font-medium ${deliveryFee === 0 ? 'text-green-700' : ''}`}>
                      {deliveryFee === 0 ? 'Free' : formatNaira(deliveryFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-stone-900 pt-2 border-t border-stone-100">
                    <span>Total Amount</span>
                    <span className="tabular-nums">{formatNaira(total)}</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || items.length === 0}
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-green-700 hover:bg-green-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white text-sm font-extrabold tracking-wide transition-colors cursor-pointer min-h-[52px]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>PLACING ORDER...</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-5 h-5" />
                    <span>PLACE ORDER</span>
                  </>
                )}
              </button>
              <p className="text-xs text-stone-500 text-center">
                Your order goes straight to our team. Pay cash only when your juices are delivered.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
