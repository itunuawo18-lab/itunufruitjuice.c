export type ProductCategory = 'Classic' | 'Tropical' | 'Berry & Crisp' | 'Signature Blend';

export type IllustrationKey =
  | 'orange'
  | 'mango'
  | 'watermelon'
  | 'pineapple'
  | 'strawberry'
  | 'apple'
  | 'mixed'
  | 'passion'
  | 'lemon'
  | 'tropical'
  | 'custom';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Preparing'
  | 'Out for Delivery'
  | 'Delivered';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  illustrationKey: IllustrationKey;
  category: ProductCategory;
  sizeLabel: string;
  available: boolean;
  featured: boolean;
  sortOrder: number;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  illustrationKey: IllustrationKey;
  category: ProductCategory;
  sizeLabel: string;
  available: boolean;
  featured: boolean;
  sortOrder: number;
}

export interface CartItem {
  productId: string;
  name: string;
  unitPrice: number;
  sizeLabel: string;
  imageUrl: string;
  illustrationKey: IllustrationKey;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderRef: string;
  customerName: string;
  phoneNumber: string;
  deliveryAddress: string;
  deliveryInstructions: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  paymentMethod: 'Cash on Delivery';
  status: OrderStatus;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface CheckoutFormData {
  customerName: string;
  phoneNumber: string;
  deliveryAddress: string;
  deliveryInstructions: string;
}

export interface BusinessSettings {
  businessName: string;
  whatsappNumber: string;
  phoneNumber: string;
  businessLocation: string;
  openingHours: string;
  deliveryInfo: string;
  deliveryFee: number;
  freeDeliveryThreshold: number;
  updatedAt?: Date | null;
}
