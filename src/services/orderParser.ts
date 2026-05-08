import Stripe from "stripe";

import { env } from "../config/env";
import type { OrderItem, ParsedOrder, ShippingAddress } from "../types/order";

export const stripe = new Stripe(env.STRIPE_SECRET_KEY);

/**
 * Formats minor currency amounts to user-friendly strings.
 */
export function formatMoney(amountMinor: number | null, currency: string | null): string {
  const safeAmount = amountMinor ?? 0;
  const safeCurrency = (currency ?? "usd").toUpperCase();
  return `${safeCurrency} ${(safeAmount / 100).toFixed(2)}`;
}

/**
 * Parses Stripe checkout session data into confirmation email variables.
 */
export async function parseOrderFromSession(
  session: Record<string, unknown>,
): Promise<ParsedOrder> {
  const sessionId = String(session.id ?? "");
  if (!sessionId) {
    throw new Error("Checkout session id is missing.");
  }

  const lineItems = await stripe.checkout.sessions.listLineItems(sessionId, {
    limit: 100,
    expand: ["data.price.product"],
  });

  const items: OrderItem[] = lineItems.data.map((item) => {
    const product = item.price?.product;
    const sku =
      typeof product === "object" && product && "metadata" in product
        ? String((product.metadata as Record<string, string>).sku ?? item.description ?? "unknown")
        : item.description ?? "unknown";

    return {
      sku,
      name: item.description ?? "Item",
      quantity: item.quantity ?? 1,
      price: formatMoney(item.amount_total, item.currency),
    };
  });

  const shipping = (session as {
    shipping_details?: {
      name?: string;
      address?: {
        line1?: string;
        line2?: string;
        city?: string;
        state?: string;
        postal_code?: string;
        country?: string;
      };
    };
  }).shipping_details;

  const shippingAddress: ShippingAddress = {
    name: shipping?.name ?? "N/A",
    line1: shipping?.address?.line1 ?? "N/A",
    line2: shipping?.address?.line2 ?? "",
    city: shipping?.address?.city ?? "N/A",
    state: shipping?.address?.state ?? "",
    postal_code: shipping?.address?.postal_code ?? "",
    country: shipping?.address?.country ?? "N/A",
  };

  const recipientEmail =
    (session as { customer_details?: { email?: string } }).customer_details?.email ??
    (session as { customer_email?: string }).customer_email ??
    env.MAIL_ORDER_RECIPIENT;

  if (!recipientEmail) {
    throw new Error("No recipient email available for order confirmation.");
  }

  return {
    order_id: sessionId,
    recipient_email: recipientEmail,
    items,
    total: formatMoney(
      (session as { amount_total?: number | null }).amount_total ?? null,
      (session as { currency?: string | null }).currency ?? null,
    ),
    shipping_address: shippingAddress,
  };
}
