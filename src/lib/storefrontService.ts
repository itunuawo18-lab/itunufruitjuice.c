import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import type {
  BusinessSettings,
  CartItem,
  CheckoutFormData,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductInput,
} from '../types';
import {
  ADMIN_EMAIL,
  DEFAULT_BUSINESS_SETTINGS,
  INITIAL_PRODUCTS,
  LIMITS,
  PATTERNS,
} from './constants';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import { buildOrderReference, slugifyProductId } from './format';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  return null;
}

function mapProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: String(data.name ?? ''),
    description: String(data.description ?? ''),
    price: Number(data.price ?? 0),
    imageUrl: String(data.imageUrl ?? ''),
    illustrationKey: (data.illustrationKey as Product['illustrationKey']) ?? 'custom',
    category: (data.category as Product['category']) ?? 'Classic',
    sizeLabel: String(data.sizeLabel ?? '500ml Bottle'),
    available: Boolean(data.available),
    featured: Boolean(data.featured),
    sortOrder: Number(data.sortOrder ?? 100),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

function mapOrder(id: string, data: Record<string, unknown>): Order {
  const rawItems = Array.isArray(data.items) ? data.items : [];
  const items: OrderItem[] = rawItems.map((entry) => {
    const item = entry as Record<string, unknown>;
    const unitPrice = Number(item.unitPrice ?? 0);
    const quantity = Number(item.quantity ?? 1);
    return {
      productId: String(item.productId ?? ''),
      name: String(item.name ?? ''),
      quantity,
      unitPrice,
      lineTotal: Number(item.lineTotal ?? unitPrice * quantity),
    };
  });

  return {
    id,
    orderRef: String(data.orderRef ?? id),
    customerName: String(data.customerName ?? ''),
    phoneNumber: String(data.phoneNumber ?? ''),
    deliveryAddress: String(data.deliveryAddress ?? ''),
    deliveryInstructions: String(data.deliveryInstructions ?? ''),
    items,
    subtotal: Number(data.subtotal ?? 0),
    deliveryFee: Number(data.deliveryFee ?? 0),
    totalAmount: Number(data.totalAmount ?? 0),
    paymentMethod: 'Cash on Delivery',
    status: (data.status as OrderStatus) ?? 'Pending',
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

export async function fetchProducts(): Promise<{ products: Product[]; fromDatabase: boolean }> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return { products: [], fromDatabase: false };
    }
    const products = snapshot.docs
      .map((d) => mapProduct(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
    return { products, fromDatabase: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function seedInitialProducts(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const product of INITIAL_PRODUCTS) {
      const refDoc = doc(db, path, product.id);
      batch.set(refDoc, {
        name: product.name,
        description: product.description,
        price: Math.round(product.price),
        imageUrl: product.imageUrl,
        illustrationKey: product.illustrationKey,
        category: product.category,
        sizeLabel: product.sizeLabel,
        available: product.available,
        featured: product.featured,
        sortOrder: product.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function validateProductInput(input: ProductInput): ProductInput {
  const name = input.name.trim().slice(0, LIMITS.NAME_MAX);
  const description = input.description.trim().slice(0, LIMITS.DESC_MAX);
  const sizeLabel = input.sizeLabel.trim().slice(0, LIMITS.SIZE_LABEL_MAX);
  const imageUrl = input.imageUrl.trim().slice(0, LIMITS.IMAGE_URL_MAX);
  const price = Math.round(Number(input.price));
  const sortOrder = Math.max(0, Math.min(1000, Math.round(Number(input.sortOrder || 10))));

  if (name.length < LIMITS.NAME_MIN) {
    throw new Error(`Product name must be at least ${LIMITS.NAME_MIN} characters.`);
  }
  if (description.length < LIMITS.DESC_MIN) {
    throw new Error(`Description must be at least ${LIMITS.DESC_MIN} characters.`);
  }
  if (!Number.isFinite(price) || price < LIMITS.PRICE_MIN || price > LIMITS.PRICE_MAX) {
    throw new Error(`Price must be between ₦${LIMITS.PRICE_MIN} and ₦${LIMITS.PRICE_MAX.toLocaleString('en-NG')}.`);
  }
  if (sizeLabel.length < LIMITS.SIZE_LABEL_MIN) {
    throw new Error('Bottle size label must be at least 2 characters.');
  }

  return {
    name,
    description,
    price,
    imageUrl,
    illustrationKey: input.illustrationKey,
    category: input.category,
    sizeLabel,
    available: Boolean(input.available),
    featured: Boolean(input.featured),
    sortOrder,
  };
}

export async function createProduct(input: ProductInput): Promise<string> {
  const clean = validateProductInput(input);
  const id = slugifyProductId(clean.name);
  const path = `products/${id}`;
  try {
    await setDoc(doc(db, 'products', id), {
      name: clean.name,
      description: clean.description,
      price: clean.price,
      imageUrl: clean.imageUrl,
      illustrationKey: clean.illustrationKey,
      category: clean.category,
      sizeLabel: clean.sizeLabel,
      available: clean.available,
      featured: clean.featured,
      sortOrder: clean.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(id: string, input: ProductInput): Promise<void> {
  const clean = validateProductInput(input);
  const path = `products/${id}`;
  try {
    await updateDoc(doc(db, 'products', id), {
      name: clean.name,
      description: clean.description,
      price: clean.price,
      imageUrl: clean.imageUrl,
      illustrationKey: clean.illustrationKey,
      category: clean.category,
      sizeLabel: clean.sizeLabel,
      available: clean.available,
      featured: clean.featured,
      sortOrder: clean.sortOrder,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(id: string): Promise<void> {
  const path = `products/${id}`;
  try {
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function uploadProductImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size >= 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5MB.');
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 60);
  const storageRef = ref(storage, `products/${Date.now()}-${safeName}`);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return getDownloadURL(storageRef);
}

export async function fetchBusinessSettings(): Promise<{
  settings: BusinessSettings;
  fromDatabase: boolean;
}> {
  const path = 'settings/business';
  try {
    const snap = await getDoc(doc(db, 'settings', 'business'));
    if (!snap.exists()) {
      return { settings: DEFAULT_BUSINESS_SETTINGS, fromDatabase: false };
    }
    const data = snap.data();
    return {
      fromDatabase: true,
      settings: {
        businessName: String(data.businessName ?? DEFAULT_BUSINESS_SETTINGS.businessName),
        whatsappNumber: String(data.whatsappNumber ?? DEFAULT_BUSINESS_SETTINGS.whatsappNumber),
        phoneNumber: String(data.phoneNumber ?? DEFAULT_BUSINESS_SETTINGS.phoneNumber),
        businessLocation: String(data.businessLocation ?? DEFAULT_BUSINESS_SETTINGS.businessLocation),
        openingHours: String(data.openingHours ?? DEFAULT_BUSINESS_SETTINGS.openingHours),
        deliveryInfo: String(data.deliveryInfo ?? DEFAULT_BUSINESS_SETTINGS.deliveryInfo),
        deliveryFee: Number(data.deliveryFee ?? DEFAULT_BUSINESS_SETTINGS.deliveryFee),
        freeDeliveryThreshold: Number(
          data.freeDeliveryThreshold ?? DEFAULT_BUSINESS_SETTINGS.freeDeliveryThreshold
        ),
        updatedAt: toDate(data.updatedAt),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBusinessSettings(settings: BusinessSettings): Promise<void> {
  const path = 'settings/business';
  const whatsappNumber = settings.whatsappNumber.trim().slice(0, LIMITS.PHONE_MAX);
  if (!PATTERNS.WHATSAPP_OPT.test(whatsappNumber)) {
    throw new Error('WhatsApp number can only include digits, +, -, spaces, or parentheses.');
  }
  const deliveryFee = Math.max(
    0,
    Math.min(LIMITS.DELIVERY_FEE_MAX, Math.round(Number(settings.deliveryFee || 0)))
  );
  const freeDeliveryThreshold = Math.max(
    0,
    Math.min(LIMITS.FREE_THRESHOLD_MAX, Math.round(Number(settings.freeDeliveryThreshold || 0)))
  );

  try {
    await setDoc(doc(db, 'settings', 'business'), {
      businessName: settings.businessName.trim().slice(0, LIMITS.NAME_MAX) || 'ItunusFruitJuice',
      whatsappNumber,
      phoneNumber: settings.phoneNumber.trim().slice(0, 30),
      businessLocation: settings.businessLocation.trim().slice(0, 200),
      openingHours: settings.openingHours.trim().slice(0, 120),
      deliveryInfo: settings.deliveryInfo.trim().slice(0, 300),
      deliveryFee,
      freeDeliveryThreshold,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCustomerOrder(
  form: CheckoutFormData,
  cartItems: CartItem[],
  deliveryFee: number
): Promise<Order> {
  const customerName = form.customerName.trim().slice(0, LIMITS.CUSTOMER_NAME_MAX);
  const phoneNumber = form.phoneNumber.trim().slice(0, LIMITS.PHONE_MAX);
  const deliveryAddress = form.deliveryAddress.trim().slice(0, LIMITS.ADDRESS_MAX);
  const deliveryInstructions = form.deliveryInstructions.trim().slice(0, LIMITS.INSTRUCTIONS_MAX);

  if (customerName.length < LIMITS.CUSTOMER_NAME_MIN) {
    throw new Error('Please enter your full name.');
  }
  if (phoneNumber.length < LIMITS.PHONE_MIN || !PATTERNS.PHONE.test(phoneNumber)) {
    throw new Error('Please enter a valid phone number.');
  }
  if (deliveryAddress.length < LIMITS.ADDRESS_MIN) {
    throw new Error('Please enter your complete delivery address.');
  }
  if (cartItems.length === 0) {
    throw new Error('Your cart is empty. Please add at least one juice.');
  }
  if (cartItems.length > LIMITS.MAX_ORDER_ITEMS) {
    throw new Error(`Orders are limited to ${LIMITS.MAX_ORDER_ITEMS} distinct juices.`);
  }

  const items: OrderItem[] = cartItems.map((ci) => {
    const unitPrice = Math.max(0, Math.round(ci.unitPrice));
    const quantity = Math.max(1, Math.min(LIMITS.MAX_ITEM_QTY, Math.round(ci.quantity)));
    return {
      productId: ci.productId.slice(0, 128),
      name: ci.name.slice(0, LIMITS.NAME_MAX),
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const safeDeliveryFee = Math.max(0, Math.min(LIMITS.DELIVERY_FEE_MAX, Math.round(deliveryFee)));
  const totalAmount = subtotal + safeDeliveryFee;
  const orderRef = buildOrderReference();
  const orderId = orderRef.toLowerCase();
  const path = `orders/${orderId}`;

  try {
    await setDoc(doc(db, 'orders', orderId), {
      orderRef,
      customerName,
      phoneNumber,
      deliveryAddress,
      deliveryInstructions,
      items,
      subtotal,
      deliveryFee: safeDeliveryFee,
      totalAmount,
      paymentMethod: 'Cash on Delivery',
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      id: orderId,
      orderRef,
      customerName,
      phoneNumber,
      deliveryAddress,
      deliveryInstructions,
      items,
      subtotal,
      deliveryFee: safeDeliveryFee,
      totalAmount,
      paymentMethod: 'Cash on Delivery',
      status: 'Pending',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => mapOrder(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeToOrders(
  onData: (orders: Order[]) => void,
  onError: (error: Error) => void
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => mapOrder(d.id, d.data()));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsAdmin(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<boolean> {
  if (!emailVerified) return false;
  if (email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    console.warn('Admin check failed:', path, error);
    return false;
  }
}
