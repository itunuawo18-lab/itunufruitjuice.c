import { AlertCircle, ImagePlus, Loader2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ILLUSTRATION_KEYS, LIMITS, PRODUCT_CATEGORIES } from '../../lib/constants';
import { getReadableErrorMessage } from '../../lib/firebase';
import { uploadProductImage } from '../../lib/storefrontService';
import type { IllustrationKey, Product, ProductCategory, ProductInput } from '../../types';
import { FruitVisual } from '../FruitVisual';

interface ProductFormModalProps {
  isOpen: boolean;
  editingProduct: Product | null;
  nextSortOrder: number;
  onClose: () => void;
  onSave: (input: ProductInput, existingId?: string) => Promise<void>;
}

export function ProductFormModal({
  isOpen,
  editingProduct,
  nextSortOrder,
  onClose,
  onSave,
}: ProductFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('2000');
  const [sizeLabel, setSizeLabel] = useState('500ml Bottle');
  const [category, setCategory] = useState<ProductCategory>('Classic');
  const [illustrationKey, setIllustrationKey] = useState<IllustrationKey>('orange');
  const [imageUrl, setImageUrl] = useState('');
  const [available, setAvailable] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [sortOrder, setSortOrder] = useState(String(nextSortOrder));

  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingProduct) {
      setName(editingProduct.name);
      setDescription(editingProduct.description);
      setPrice(String(editingProduct.price));
      setSizeLabel(editingProduct.sizeLabel);
      setCategory(editingProduct.category);
      setIllustrationKey(editingProduct.illustrationKey);
      setImageUrl(editingProduct.imageUrl);
      setAvailable(editingProduct.available);
      setFeatured(editingProduct.featured);
      setSortOrder(String(editingProduct.sortOrder));
    } else {
      setName('');
      setDescription('');
      setPrice('2000');
      setSizeLabel('500ml Bottle');
      setCategory('Classic');
      setIllustrationKey('orange');
      setImageUrl('');
      setAvailable(true);
      setFeatured(false);
      setSortOrder(String(nextSortOrder));
    }
  }, [isOpen, editingProduct, nextSortOrder]);

  if (!isOpen) return null;

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploadingImage(true);
    try {
      const downloadUrl = await uploadProductImage(file);
      setImageUrl(downloadUrl);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Failed to upload product image.'));
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Math.round(Number(price));
    if (name.trim().length < LIMITS.NAME_MIN) {
      setError('Product name must be at least 2 characters.');
      return;
    }
    if (description.trim().length < LIMITS.DESC_MIN) {
      setError('Description must be at least 5 characters.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < LIMITS.PRICE_MIN || parsedPrice > LIMITS.PRICE_MAX) {
      setError(`Enter a valid price between ₦0 and ₦${LIMITS.PRICE_MAX.toLocaleString('en-NG')}.`);
      return;
    }

    setSaving(true);
    try {
      await onSave(
        {
          name: name.trim(),
          description: description.trim(),
          price: parsedPrice,
          sizeLabel: sizeLabel.trim() || '500ml Bottle',
          category,
          illustrationKey,
          imageUrl: imageUrl.trim(),
          available,
          featured,
          sortOrder: Number(sortOrder) || nextSortOrder,
        },
        editingProduct?.id
      );
      onClose();
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Failed to save juice product.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={editingProduct ? 'Edit juice product' : 'Add new juice product'}
    >
      <div
        className="fixed inset-0 bg-stone-900/50 backdrop-blur-[2px]"
        onClick={() => !saving && !uploadingImage && onClose()}
      />

      <div className="relative z-10 w-full max-w-2xl bg-[#FFFBF2] rounded-3xl shadow-2xl border border-stone-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        <div className="px-6 py-5 bg-white border-b border-stone-200 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-stone-900">
            {editingProduct ? 'Edit Juice' : 'Add New Juice'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving || uploadingImage}
            className="w-9 h-9 rounded-xl text-stone-500 hover:bg-stone-100 flex items-center justify-center cursor-pointer disabled:opacity-50"
            aria-label="Close form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-sm text-red-900">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Image Preview & Upload */}
          <div className="grid sm:grid-cols-12 gap-5 items-center bg-white rounded-2xl p-4 border border-stone-200/80">
            <div className="sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-[#FFF5E1] border border-stone-200/60">
              <FruitVisual
                imageUrl={imageUrl}
                illustrationKey={illustrationKey}
                alt={name || 'Product preview'}
              />
            </div>

            <div className="sm:col-span-7 space-y-3">
              <div>
                <p className="text-sm font-semibold text-stone-900">Product Image</p>
                <p className="text-xs text-stone-500 mt-0.5">
                  Upload a photo to Firebase Storage (JPG, PNG, WebP under 5MB) or keep the botanical illustration.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {uploadingImage ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" />
                      <span>Upload Photo</span>
                    </>
                  )}
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="px-3 py-2 rounded-xl border border-stone-300 bg-white text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    Remove Photo
                  </button>
                )}
              </div>

              <div>
                <label htmlFor="product-image-url" className="block text-xs font-medium text-stone-600 mb-1">
                  Or paste image URL
                </label>
                <input
                  id="product-image-url"
                  type="text"
                  maxLength={LIMITS.IMAGE_URL_MAX}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://... or /src/assets/images/..."
                  className="w-full px-3 py-2 rounded-lg bg-[#FFFBF2] border border-stone-300 text-xs text-stone-800 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="product-name" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Juice Name
              </label>
              <input
                id="product-name"
                type="text"
                required
                maxLength={LIMITS.NAME_MAX}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Orange Juice"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="product-desc" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Description
              </label>
              <textarea
                id="product-desc"
                rows={3}
                required
                maxLength={LIMITS.DESC_MAX}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the flavor, freshness, and fruit ingredients..."
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm focus:outline-none focus:border-orange-500 resize-none"
              />
            </div>

            <div>
              <label htmlFor="product-price" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Price (₦)
              </label>
              <input
                id="product-price"
                type="number"
                required
                min={0}
                max={LIMITS.PRICE_MAX}
                step={50}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label htmlFor="product-size" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Bottle Size
              </label>
              <input
                id="product-size"
                type="text"
                required
                maxLength={LIMITS.SIZE_LABEL_MAX}
                value={sizeLabel}
                onChange={(e) => setSizeLabel(e.target.value)}
                placeholder="e.g. 500ml Bottle"
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label htmlFor="product-category" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Category
              </label>
              <select
                id="product-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProductCategory)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm focus:outline-none focus:border-orange-500"
              >
                {PRODUCT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="product-illustration" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Fallback Illustration
              </label>
              <div className="relative">
                <select
                  id="product-illustration"
                  value={illustrationKey}
                  onChange={(e) => setIllustrationKey(e.target.value as IllustrationKey)}
                  className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm capitalize focus:outline-none focus:border-orange-500"
                >
                  {ILLUSTRATION_KEYS.map((key) => (
                    <option key={key} value={key} className="capitalize">
                      {key}
                    </option>
                  ))}
                </select>
                <ImagePlus className="hidden" />
              </div>
            </div>

            <div>
              <label htmlFor="product-sort" className="block text-sm font-semibold text-stone-800 mb-1.5">
                Display Order
              </label>
              <input
                id="product-sort"
                type="number"
                min={0}
                max={1000}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-white border border-stone-300 text-sm tabular-nums focus:outline-none focus:border-orange-500"
              />
            </div>

            <div className="flex flex-col justify-end gap-2.5 pb-1">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-green-700 focus:ring-green-600"
                />
                <span>Available for customers to order</span>
              </label>
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-stone-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-stone-300 text-orange-600 focus:ring-orange-500"
                />
                <span>Highlight in Featured Juices</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving || uploadingImage}
              className="px-5 py-2.5 rounded-xl bg-white border border-stone-300 text-sm font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploadingImage}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-stone-300 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingProduct ? 'Save Changes' : 'Add Juice'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
