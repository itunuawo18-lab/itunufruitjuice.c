import type { Order } from '../types';

export function formatNaira(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `₦${safe.toLocaleString('en-NG')}`;
}

export function sanitizeWhatsappDigits(input: string): string {
  return input.replace(/[^\d]/g, '');
}

export function isPlaceholderWhatsapp(whatsappNumber: string): boolean {
  const digits = sanitizeWhatsappDigits(whatsappNumber);
  return digits.length < 10 || digits === '2348000000000';
}

export function buildOrderReference(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let rand = '';
  for (let i = 0; i < 4; i++) {
    rand += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `IFJ-${y}${m}${d}-${rand}`;
}

export function formatWhatsAppOrderMessage(order: Order, businessName: string): string {
  const itemLines = order.items.map(
    (item) =>
      `- ${item.name} x${item.quantity} (${formatNaira(item.unitPrice)} each) = ${formatNaira(item.lineTotal)}`
  );

  const lines: string[] = [
    `Hello ${businessName}! I would like to place a fresh juice order.`,
    '',
    `Order Reference: ${order.orderRef}`,
    `Payment Method: Cash on Delivery (Pay when order is delivered)`,
    '',
    'Customer Details:',
    `- Name: ${order.customerName}`,
    `- Phone: ${order.phoneNumber}`,
    `- Delivery Address: ${order.deliveryAddress}`,
  ];

  if (order.deliveryInstructions.trim()) {
    lines.push(`- Delivery Instructions: ${order.deliveryInstructions.trim()}`);
  }

  lines.push(
    '',
    'Ordered Juices:',
    ...itemLines,
    '',
    `Subtotal: ${formatNaira(order.subtotal)}`,
    `Delivery Fee: ${order.deliveryFee === 0 ? 'Free' : formatNaira(order.deliveryFee)}`,
    `Total Amount: ${formatNaira(order.totalAmount)}`,
    '',
    'Please confirm my order and estimated delivery time. Thank you!'
  );

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = sanitizeWhatsappDigits(whatsappNumber);
  const encoded = encodeURIComponent(message);
  if (digits.length >= 10) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function formatOrderDate(date?: Date | null): string {
  if (!date) return 'Just now';
  try {
    return new Intl.DateTimeFormat('en-NG', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function slugifyProductId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'juice'}-${suffix}`;
}
