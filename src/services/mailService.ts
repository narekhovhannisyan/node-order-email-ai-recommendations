import { MailtrapClient } from "mailtrap";

import { env } from "../config/env";
import type { ParsedOrder, Recommendation } from "../types/order";
import { orderConfirmationEmail } from "../templates/orderConfirmationEmail";

const mailtrapClient = new MailtrapClient({
  token: env.MAILTRAP_API_TOKEN,
});

/**
 * Sends order confirmation email with optional recommendation section.
 */
export async function sendOrderConfirmationEmail(
  order: ParsedOrder,
  recommendations: Recommendation[],
): Promise<void> {
  const template = orderConfirmationEmail(order, recommendations);

  await mailtrapClient.send({
    from: {
      email: env.MAIL_FROM_ADDRESS,
      name: env.MAIL_FROM_NAME,
    },
    to: [{ email: order.recipient_email }],
    subject: template.subject,
    text: template.text,
    html: template.html,
    category: "order_confirmation",
    headers: {
      "X-MT-Category": "order_confirmation",
    },
  });
}
