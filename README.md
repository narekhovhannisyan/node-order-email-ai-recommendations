# Node E-commerce: Order Email with AI Recommendations

TypeScript + Express webhook service that verifies Stripe `checkout.session.completed` events, sends order confirmation emails, and adds OpenAI-generated product recommendations from a Prisma-seeded SQLite catalog.

## How It Works

1. Stripe sends event to `POST /api/stripe/webhook`.
2. App verifies Stripe signature using raw request body and webhook secret.
3. Non-`checkout.session.completed` events are ignored and duplicate IDs are skipped via in-memory cache.
4. For valid checkout completion, app fetches Stripe line items and parses order details.
5. App loads active seeded catalog products from Prisma and asks OpenAI for up to 3 recommendations constrained to that catalog.
6. If OpenAI fails, app continues with an empty recommendation list.
7. App sends order confirmation email (order details + optional recommendation section) via Mailtrap with category metadata.
8. If mail send fails, app logs error and returns `500` so Stripe retries, without crashing the process.

## Features

- Stripe webhook signature verification
- Handles `checkout.session.completed` events only
- In-memory dedup cache for duplicate event IDs
- Prisma + SQLite product catalog with seed script
- OpenAI recommendations constrained to catalog products
- HTML + text confirmation email with optional recommendation section
- Mailtrap delivery with `X-MT-Category` header
- Graceful fallback behavior:
  - OpenAI failures send confirmation without recommendations
  - Mail failures return `500` for Stripe retry without crashing process

## Tech stack

- TypeScript
- Express
- Prisma + SQLite
- Stripe npm SDK
- OpenAI npm SDK
- Mailtrap npm SDK

## Setup

```bash
npm install
cp .env.example .env
```

Set `.env` values:

```env
PORT=3000
APP_BASE_URL=http://localhost:3000
DATABASE_URL=file:./prisma/dev.db
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
OPENAI_API_KEY=<SECRET>
OPENAI_MODEL=gpt-4o-mini
MAILTRAP_API_TOKEN=<SECRET>
MAIL_FROM_ADDRESS=orders@example.com
MAIL_FROM_NAME=Order Desk
MAIL_ORDER_RECIPIENT=ops@example.com
```

## Database setup

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

## Run

```bash
npm run dev
```

## Build and start

```bash
npm run build
npm start
```

## Stripe local webhook testing

Install Stripe CLI and login:

```bash
stripe login
```

Forward events:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

Copy printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`.

Trigger event:

```bash
stripe trigger checkout.session.completed
```

## Endpoint behavior

`POST /api/stripe/webhook`

- `400` missing/invalid signature
- `200` ignored unsupported event type
- `200` already processed duplicate event
- `200` success
- `500` parse/mail failure (Stripe should retry)

## Recommendation behavior

- Recommendations are chosen from active seeded products only
- Purchased items are excluded from recommendation candidates
- Up to 3 recommendations are included
- If OpenAI fails, email still sends with no recommendation section

## Mailtrap metadata

Outgoing messages include:

- `category: "order_confirmation"`
- `X-MT-Category: order_confirmation`

## Project Structure

```text
.
├── prisma/
│   ├── schema.prisma             # Product catalog model
│   └── seed.ts                   # Seeded recommendation source data
├── src/
│   ├── app.ts                    # Express app bootstrap
│   ├── server.ts                 # HTTP server entry
│   ├── config/
│   │   └── env.ts                # Typed environment validation
│   ├── lib/
│   │   └── prisma.ts             # Prisma client singleton
│   ├── routes/
│   │   └── stripeWebhook.ts      # Stripe webhook verification and orchestration
│   ├── services/
│   │   ├── processedEventCache.ts # In-memory dedup cache
│   │   ├── orderParser.ts        # Stripe session + line-item parsing
│   │   ├── recommendationService.ts # OpenAI recommendations from seeded catalog
│   │   └── mailService.ts        # Mailtrap sender with category metadata
│   ├── templates/
│   │   └── orderConfirmationEmail.ts # HTML/text confirmation template
│   └── types/
│       └── order.ts              # Order and recommendation type contracts
├── README.md
└── package.json
```

