import express from "express";

import { handleStripeWebhook } from "./routes/stripeWebhook";

export const app = express();

app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), handleStripeWebhook);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/health", (_request, response) => {
  response.status(200).json({ ok: true });
});
