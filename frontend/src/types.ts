export type Category = 'eletrica' | 'freios' | 'revisao' | 'rodagem' | 'acessorios';

export interface Product {
  sku: string;
  name: string;
  description: string;
  /** Preço em centavos, para não errar conta com vírgula. */
  priceCents: number;
  category: Category;
  rating: number;
  /** Última quantidade que a Oficina contou. Quem decide se tem é ela, na hora do pedido. */
  available: number;
}

export interface CartItem {
  sku: string;
  quantity: number;
}

export type PaymentMethod = 'pix' | 'cartao' | 'boleto';

export interface Customer {
  name: string;
  email: string;
  cep: string;
  address: string;
  city: string;
  payment: PaymentMethod;
}

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'REJECTED' | 'CANCELLED';

export interface Order {
  id: string;
  code: string;
  status: OrderStatus;
  cancelReason: 'customer' | 'timeout' | null;
  createdAt: string;
  updatedAt: string;
  couponCode: string | null;
  customer: Customer;
  items: Array<CartItem & { name: string; unitPriceCents: number }>;
  missing: Array<{ sku: string; name: string; requested: number; available: number }>;
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  totalCents: number;
}

export interface OrderRequest {
  items: CartItem[];
  couponCode: string | null;
  customer: Customer;
}
