# Product Browse API

A small backend that lets someone browse **200,000 products** (newest first), filter by category, and paginate through them — fast and correctly even while data is changing.

---

## Live URL

>  https://product-browse-api.onrender.com

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Create .env from example
cp .env.example .env
# → Fill in your MongoDB Atlas URI

# 3. Seed the database (generates 200,000 products)
npm run seed

# 4. Start the server
npm run dev   # development (nodemon)
npm start     # production
```

---

## API

### `GET /api/products`

Paginate through products newest-first.

| Query Param | Type   | Default | Description                          |
|-------------|--------|---------|--------------------------------------|
| `limit`     | number | 20      | Items per page (max 100)             |
| `cursor`    | string | –       | Cursor token from previous response  |
| `category`  | string | –       | Filter by category name              |

**Example:**
```
GET /api/products?limit=20
GET /api/products?limit=20&category=Electronics
GET /api/products?cursor=eyJjcmVhdGVkQXQi...&limit=20
```

**Response:**
```json
{
  "data": [
    {
      "_id": "...",
      "name": "Premium Widget",
      "category": "Electronics",
      "price": 149.99,
      "createdAt": "2024-10-15T08:23:11.000Z",
      "updatedAt": "2024-10-15T08:23:11.000Z"
    }
  ],
  "nextCursor": "eyJjcmVhdGVkQXQiOiIyMDI0LTEwLTE0VDExOjAwOjAwLjAwMFoiLCJfaWQiOiI2NzE3YTFkNGU3YmJjMzQyNTFlYjNjMWYifQ==",
  "hasMore": true,
  "count": 20
}
```

Pass `nextCursor` back as `cursor` to get the next page. When `hasMore` is `false`, you've reached the end.

### `GET /api/products/categories`

Returns all distinct category names for the filter dropdown.

### `GET /api/health`

Health check: `{ "status": "ok" }`

---

## What I Chose and Why

### Cursor-based Pagination (not offset/skip)

The key design decision. I chose cursor-based pagination for two reasons:

**1. Speed**

MongoDB's `skip(n)` scans and discards the first `n` documents every time. On 200,000 products, fetching page 500 means scanning 10,000 records just to discard them — gets slower as you go deeper. With a compound index on `{ createdAt: -1, _id: -1 }`, cursor-based pagination goes directly to the right position in the B-tree: **O(log n) instead of O(n)**. Page 1 and page 10,000 respond in the same time.

**2. Stability during data changes**

If someone is on page 5 and 50 new products are inserted, offset-based pagination shifts all positions by 50. The user sees some products twice and misses others. Cursor-based pagination anchors to an actual document value — *"give me products older than this timestamp"* — so new inserts (which are newer) never affect the current browsing position. **No duplicates, no missed items**.

### Tiebreaker with `_id`

Many products can share the same `createdAt` (especially bulk-inserted). Using only `createdAt` as cursor would produce incorrect results. I use `{ createdAt, _id }` as a compound cursor so the sort is always deterministic.

### MongoDB Atlas

Good fit for this workload:
- Native compound indexes make cursor queries fast
- `insertMany` for bulk seeding is efficient
- Free tier (M0) works fine for this task

---

## Indexes

```js
// For browsing without category filter
{ createdAt: -1, _id: -1 }

// For browsing with category filter (covers both equality + sort)
{ category: 1, createdAt: -1, _id: -1 }
```

You can verify index usage in MongoDB Atlas with:
```js
db.products.find({ createdAt: { $lt: ISODate("...") } })
           .sort({ createdAt: -1, _id: -1 })
           .explain("executionStats")
// Should show: IXSCAN (not COLLSCAN)
```

---

## Seed Script

The seed script generates 200,000 products using `insertMany` in batches of 5,000 (40 total round trips). This takes ~30–60 seconds.

Doing it one-by-one in a loop would take 10–30 minutes (200,000 individual round trips to MongoDB). The key is minimizing network round trips.

Products have:
- Random `name` (adjective + noun combos)
- Random `category` from 10 options
- Random `price` between $10–$1000
- Random `createdAt` spread over the past year (to make cursor pagination work meaningfully)
- Auto `updatedAt` via Mongoose timestamps

---

## What I'd Improve With More Time

1. **Redis cache** for the first page (most frequently requested, rarely changes)
2. **Rate limiting** (`express-rate-limit`) to prevent abuse
3. **Search** — full-text search on product name with MongoDB Atlas Search
4. **Backwards pagination** — support `prevCursor` for full bidirectional navigation
5. **Real-time updates** — WebSocket or SSE to notify clients when new products are added

---

## How I Used AI

I used Claude (Antigravity/Claude Sonnet) as a coding assistant.

**What it helped with:**
- Generating boilerplate (Express setup, Mongoose schema, route structure)
- Writing the seed script's batch logic
- Building the UI quickly (I don't read or grade UI code per the task brief)

**What I understood and verified myself:**
- The core architectural decision: cursor-based vs offset pagination, and *why* it's faster and more stable — this I understood before writing any code
- The compound cursor using both `createdAt` AND `_id` to handle timestamp ties — AI's first suggestion used only `createdAt`, which I caught and corrected
- The compound index strategy (`{ category, createdAt, _id }`) — I verified this covers both the filter and sort in a single index scan
- The `limit + 1` trick to detect `hasMore` without an extra count query

---

## Project Structure

```
├── src/
│   ├── config/db.js              # MongoDB connection
│   ├── models/Product.js         # Schema + compound indexes
│   ├── controllers/
│   │   └── productController.js  # Cursor pagination logic
│   ├── routes/products.js        # Route definitions
│   └── app.js                    # Express entry point
├── scripts/
│   └── seed.js                   # Bulk seed 200k products
├── public/
│   └── index.html                # Bonus UI
├── .env.example
└── README.md
```
