import type { Request, Response } from "express";
import Stripe from "stripe";

import { env } from "../config/env";
import { sendOrderConfirmationEmail } from "../services/mailService";
import { parseOrderFromSession } from "../services/orderParser";
import { hasProcessedEvent, markProcessedEvent } from "../services/processedEventCache";
import { generateRecommendations } from "../services/recommendationService";

export const stripe = new Stripe(env.STRIPE_SECRET_KEY);

/**
 * Handles Stripe webhook events for order confirmation and recommendations.
 */
export async function handleStripeWebhook(request: Request, response: Response): Promise<Response> {
  const signature = request.header("stripe-signature");

  if (!signature) {
    return response.status(400).json({ message: "Missing Stripe signature header." });
  }

  let event: ReturnType<typeof stripe.webhooks.constructEvent>;
  try {
    event = stripe.webhooks.constructEvent(
      request.body as Buffer,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid signature.";
    return response.status(400).json({ message: `Invalid webhook signature: ${message}` });
  }

  if (event.type !== "checkout.session.completed") {
    return response.status(200).json({ status: "ignored", event_type: event.type });
  }

  if (hasProcessedEvent(event.id)) {
    return response.status(200).json({ status: "already_processed", event_id: event.id });
  }

  try {
    const session = event.data.object as unknown as Record<string, unknown>;
    const order = await parseOrderFromSession(session);
    const recommendations = await generateRecommendations(order);

    await sendOrderConfirmationEmail(order, recommendations);
    markProcessedEvent(event.id);

    return response.status(200).json({
      status: "success",
      event_id: event.id,
      recommendations_count: recommendations.length,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown processing error.";
    console.error("Webhook processing failed", {
      eventId: event.id,
      message,
    });
    return response.status(500).json({
      message: "Webhook processing failed. Stripe should retry this event.",
    });
  }
}
