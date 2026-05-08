import type { ParsedOrder, Recommendation } from "../types/order";

type EmailTemplateResult = {
  subject: string;
  html: string;
  text: string;
};

/**
 * Builds order confirmation email content including optional recommendations.
 */
export function orderConfirmationEmail(
  order: ParsedOrder,
  recommendations: Recommendation[],
): EmailTemplateResult {
  const recommendationHtml =
    recommendations.length > 0
      ? `<h2 style="margin-top:24px;">You may also like</h2>
<ul>
${recommendations
  .map(
    (rec) =>
      `<li><strong>${escapeHtml(rec.name)}</strong> (${escapeHtml(rec.price)}) - ${escapeHtml(rec.reason)}</li>`,
  )
  .join("")}
</ul>`
      : "";

  const recommendationText =
    recommendations.length > 0
      ? `\nYou may also like:\n${recommendations
          .map((rec) => `- ${rec.name} (${rec.price}) - ${rec.reason}`)
          .join("\n")}`
      : "";

  return {
    subject: "Your order is confirmed",
    html: `<!doctype html>
<html>
  <body style="font-family:Arial,sans-serif;line-height:1.5;">
    <h1>Your order is confirmed</h1>
    <p>Order ID: <strong>${escapeHtml(order.order_id)}</strong></p>
    <h2>Items</h2>
    <table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse;">
      <thead><tr><th align="left">Item</th><th align="left">Qty</th><th align="left">Price</th></tr></thead>
      <tbody>
        ${order.items
          .map(
            (item) =>
              `<tr><td>${escapeHtml(item.name)}</td><td>${item.quantity}</td><td>${escapeHtml(item.price)}</td></tr>`,
          )
          .join("")}
      </tbody>
    </table>
    <p><strong>Total:</strong> ${escapeHtml(order.total)}</p>
    <h2>Shipping address</h2>
    <p>
      ${escapeHtml(order.shipping_address.name)}<br/>
      ${escapeHtml(order.shipping_address.line1)} ${escapeHtml(order.shipping_address.line2)}<br/>
      ${escapeHtml(order.shipping_address.city)}, ${escapeHtml(order.shipping_address.state)} ${
      order.shipping_address.postal_code
    }<br/>
      ${escapeHtml(order.shipping_address.country)}
    </p>
    ${recommendationHtml}
  </body>
</html>`,
    text: `Your order is confirmed
Order ID: ${order.order_id}

Items:
${order.items.map((item) => `- ${item.name} x${item.quantity} (${item.price})`).join("\n")}

Total: ${order.total}

Shipping address:
${order.shipping_address.name}
${order.shipping_address.line1} ${order.shipping_address.line2}
${order.shipping_address.city}, ${order.shipping_address.state} ${order.shipping_address.postal_code}
${order.shipping_address.country}${recommendationText}`,
  };
}

/**
 * Escapes unsafe strings for safe HTML output.
 */
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
