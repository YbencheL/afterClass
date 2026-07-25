# Database Schema — ft_transcendence

## Overview
This database uses PostgreSQL with UUID primary keys and timestamps in UTC.

---

## Tables

### 1. users
Stores all user accounts.

- `id` — UUID, primary key
- `email` — unique, not null
- `password_hash` — not null
- `full_name` — not null
- `username` — unique, not null
- `avatar_url` — nullable
- `bio` — nullable
- `role` — enum: `BUYER`, `SELLER`, `BOTH`
- `is_verified` — boolean, default `false`
- `is_two_factor_enabled` — boolean, default `false`
- `two_factor_secret` — nullable
- `average_rating` — decimal, default `0.0`
- `created_at` — timestamp with timezone
- `updated_at` — timestamp with timezone

---

### 2. products
Stores items uploaded by sellers.

- `id` — UUID, primary key
- `seller_id` — UUID, foreign key → `users.id`
- `title` — not null
- `description` — not null
- `price` — decimal, not null
- `category` — enum: `TEMPLATE`, `FONT`, `ICON`, `PHOTO`, `VIDEO`, `AUDIO`, `CODE`, `OTHER`
- `tags` — nullable
- `preview_image_url` — nullable
- `file_url` — nullable
- `status` — enum: `DRAFT`, `PUBLISHED`, `REMOVED`
- `view_count` — integer, default `0`
- `sales_count` — integer, default `0`
- `created_at` — timestamp with timezone
- `updated_at` — timestamp with timezone

---

### 3. orders
Stores purchase records.

- `id` — UUID, primary key
- `buyer_id` — UUID, foreign key → `users.id`
- `product_id` — UUID, foreign key → `products.id`
- `amount` — decimal, not null
- `created_at` — timestamp with timezone

---

### 4. reviews
Stores reviews between users.

- `id` — UUID, primary key
- `reviewer_id` — UUID, foreign key → `users.id`
- `reviewee_id` — UUID, foreign key → `users.id`
- `product_id` — UUID, foreign key → `products.id`, nullable
- `rating` — integer, 1 to 5
- `comment` — text, not null
- `created_at` — timestamp with timezone

---

### 5. notifications
Stores user notifications.

- `id` — UUID, primary key
- `user_id` — UUID, foreign key → `users.id`
- `type` — enum: `NEW_MESSAGE`, `NEW_PURCHASE`, `NEW_REVIEW`, `PRODUCT_APPROVED`
- `payload` — JSONB, not null
- `is_read` — boolean, default `false`
- `created_at` — timestamp with timezone

---

## Relationships

- `users.id` → `products.seller_id`
- `users.id` → `orders.buyer_id`
- `products.id` → `orders.product_id`
- `users.id` → `reviews.reviewer_id`
- `users.id` → `reviews.reviewee_id`
- `products.id` → `reviews.product_id`
- `users.id` → `notifications.user_id`

---

## Notes

- Use UUIDs for all primary keys.
- Store passwords as hashes only.
- Keep all timestamps in UTC.
- Do not expose private fields like `password_hash` or `two_factor_secret` in API responses.
- `average_rating` on `users` should be updated when reviews change.