# Digital Products Marketplace — Simplified Database Schema

> Inspired by `MODULES.md`. This version prioritizes **fewer tables and fewer joins**
> over strict normalization — the goal is that most common questions
> ("did this user buy this file?", "does this user have 2FA on?") are answerable
> with a single query against a single table, not a chain of joins.
> 7 core tables total. Adapt types to your ORM.

---

## 1. User
Everything about a person's account and identity lives in one place — including
auth extras, so you never need to join just to check login-related state.

```
User {
  id                  UUID       PK
  username            VARCHAR(30)  UNIQUE
  email               VARCHAR(255) UNIQUE
  password_hash       VARCHAR(255) NULL      // null if they only ever use OAuth
  display_name        VARCHAR(100)
  avatar_url          VARCHAR(500) NULL
  bio                 TEXT NULL
  is_seller           BOOLEAN DEFAULT false

  // --- OAuth (only needed if you support login-with-Google etc.) ---
  oauth_provider      VARCHAR(30) NULL       // "google", or null if using password
  oauth_id            VARCHAR(255) NULL      // the id Google gave this user

  // --- 2FA ---
  two_fa_secret       VARCHAR(255) NULL      // TOTP secret, null = 2FA not set up
  two_fa_enabled      BOOLEAN DEFAULT false

  // --- GDPR ---
  deletion_requested_at TIMESTAMP NULL       // set this, a background job handles the rest

  status              ENUM(active, suspended, deleted) DEFAULT active
  created_at          TIMESTAMP
}
```

**Why this is easier:** "is this user's 2FA on?" is `SELECT two_fa_enabled FROM User WHERE id = ?`.
No second table to remember, no join to get wrong.

*Trade-off:* if you ever need to support linking **more than one** OAuth provider to the
same account (Google *and* GitHub both), you'd need a separate table for that specific case.
Most projects don't need this.

---

## 2. Product

```
Product {
  id                  UUID   PK
  seller_id           UUID   FK -> User.id
  title               VARCHAR(200)
  description         TEXT
  price_cents         INTEGER                // money as integer cents, never a float
  category            VARCHAR(50)            // plain string: "fonts", "templates", "icons"...
  tags                TEXT[]                 // e.g. ["figma", "commercial-use"]
  cover_image_url     VARCHAR(500) NULL
  file_key            VARCHAR(500)           // storage path to the actual deliverable — never expose this raw
  status              ENUM(draft, published, archived) DEFAULT draft

  // denormalized counters — updated whenever the underlying event happens,
  // so the dashboard/search page never has to COUNT() across other tables
  view_count          INTEGER DEFAULT 0
  purchase_count      INTEGER DEFAULT 0
  avg_rating          DECIMAL(2,1) DEFAULT 0
  review_count        INTEGER DEFAULT 0

  created_at          TIMESTAMP
}
```

**Search example:** `WHERE category = 'fonts' AND price_cents < 1500 AND 'figma' = ANY(tags) ORDER BY purchase_count DESC` — one table, no joins, easy to read.

*Trade-off:* if a product ever needs to bundle *multiple* files (e.g. a font + a license PDF),
one `file_key` column won't fit — you'd need a small `ProductFile` side table just for that case.
Add it only if you actually hit that requirement.

---

## 3. Purchase
This one table replaces what would otherwise be `Order` + `OrderItem` + `Payment` + a
separate access-control table. One row = one thing bought = proof of payment =
permission to download.

```
Purchase {
  id                  UUID   PK
  buyer_id            UUID   FK -> User.id
  product_id          UUID   FK -> Product.id
  price_paid_cents    INTEGER                // snapshot of the price at purchase time
  payment_provider    VARCHAR(50)            // e.g. "stripe"
  payment_ref         VARCHAR(255)           // the provider's transaction id
  status              ENUM(paid, refunded) DEFAULT paid
  created_at          TIMESTAMP
}
```

**Can this user download this file?**
`SELECT 1 FROM Purchase WHERE buyer_id = ? AND product_id = ? AND status = 'paid'`
That's the entire access-control check — one query, one table.

**Has this user already reviewed this product?**
`SELECT 1 FROM Review WHERE purchase_id = ?` (see below) — also one query.

*Trade-off:* if you later want a real shopping cart (buy 5 things in one checkout,
one payment charge covering all of them), you'd want to split `payment` info out into
its own table shared by several `Purchase` rows. For "buy one thing, get it instantly,"
this single table is simpler and totally sufficient.

---

## 4. Review

```
Review {
  id                  UUID   PK
  purchase_id         UUID   FK -> Purchase.id  UNIQUE   // ties review to proof of purchase
  comment             TEXT NULL
  rating              SMALLINT   // 1-5
  seller_reply         TEXT NULL
  created_at          TIMESTAMP
}
```
`UNIQUE` on `purchase_id` means "one review per purchase" is enforced by the database
itself — you don't have to check for duplicates in your own code.

After inserting a review, update `Product.avg_rating` / `review_count` right there in
the same request — no need for a nightly job or a separate aggregation table.

---

## 5. Follow

```
Follow {
  follower_id         UUID   FK -> User.id   // the buyer
  seller_id           UUID   FK -> User.id   // the seller they follow

  PRIMARY KEY(follower_id, seller_id)        // a person can only follow someone once
}
```
Simplest table in the schema and it doesn't need simplifying further.

---

## 6. Conversation + Message
Chat genuinely needs two tables — a thread, and the messages inside it — there's no
simpler way to model "many messages belong to one conversation."

```
Conversation {
  id                  UUID   PK
  buyer_id            UUID   FK -> User.id
  seller_id           UUID   FK -> User.id
  updated_at          TIMESTAMP        // bump this on every new message, sort inbox by it

  UNIQUE(buyer_id, seller_id)          // one thread per pair of people, keep it simple
}

Message {
  id                  UUID   PK
  conversation_id     UUID   FK -> Conversation.id
  sender_id           UUID   FK -> User.id
  body                TEXT
  read_at             TIMESTAMP NULL
  created_at          TIMESTAMP
}
```

---

## 7. Notification (optional, but cheap to add)

```
Notification {
  id                  UUID   PK
  user_id             UUID   FK -> User.id      // who receives it
  type                VARCHAR(30)               // "new_message", "new_follower", "new_product"...
  message             TEXT                      // just pre-written text, e.g. "Alice sent you a message"
  read_at             TIMESTAMP NULL
  created_at          TIMESTAMP
}
```
Kept `type` as a plain string instead of a strict `ENUM` — adding a new notification
type later is then just a new string value, not a schema migration.

---

## The whole picture

```
User ──< Product              (seller owns products)
User ──< Purchase              (buyer buys products)
User ──< Follow (both sides)
User ──< Conversation (both sides)
User ──< Notification

Product ──< Purchase
Purchase ──< Review  (1:1)

Conversation ──< Message
```

7 tables. Every "can this user do X" or "has this user done Y" question above is a
single-table lookup, which is exactly what makes the code that queries this schema
easy to write and easy to read.

---

## When you'd actually need to add a table back

Only reach for the fuller version from before if you hit one of these concretely,
rather than pre-building for them:

- **Multi-item cart checkout** → split payment info out of `Purchase` into its own `Order`/`Payment` pair
- **Products with more than one file** → add a small `ProductFile` table
- **Linking two+ OAuth providers to one account** → add an `OAuthAccount` table
- **Need per-day analytics graphs, not just totals** → add a `ProductView` log table

Until then, this smaller schema will save you a lot of debugging time versus chasing
bugs across joins you don't strictly need.