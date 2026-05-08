export type OrderItem = {
  sku: string;
  name: string;
  quantity: number;
  price: string;
};

export type ShippingAddress = {
  name: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
};

export type ParsedOrder = {
  order_id: string;
  recipient_email: string;
  items: OrderItem[];
  total: string;
  shipping_address: ShippingAddress;
};

export type Recommendation = {
  productId: string;
  sku: string;
  name: string;
  category: string;
  price: string;
  reason: string;
};
