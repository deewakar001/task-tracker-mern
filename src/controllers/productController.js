const Product = require("../models/Product");

// -----------------------------------------------------------------------
// GET /api/products
//
// Query params:
//   cursor   — opaque token from previous response (base64 encoded JSON)
//   limit    — number of products per page (default 20, max 100)
//   category — filter by category name (optional)
//
// How cursor-based pagination works here:
//   We sort products by createdAt DESC, _id DESC.
//   The cursor encodes the { createdAt, _id } of the LAST item on the
//   current page. For the next page we query:
//     "give me products where createdAt is older than cursor.createdAt,
//      OR createdAt equals cursor.createdAt but _id is smaller"
//   This is O(log n) via the compound index — same speed on page 1 or page 10,000.
//   And because we're anchoring to actual values (not an offset count),
//   new inserts never shift our position or cause duplicates/misses.
// -----------------------------------------------------------------------

const getProducts = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 20, 100);
    const { cursor, category } = req.query;

    // Base filter — add category if provided
    const filter = {};
    if (category) {
      filter.category = category;
    }

    // If cursor exists, decode it and add cursor condition
    if (cursor) {
      let cursorData;
      try {
        cursorData = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
      } catch {
        return res.status(400).json({ error: "Invalid cursor" });
      }

      const { createdAt, _id } = cursorData;

      // This $or condition handles ties in createdAt correctly:
      // - Products strictly older than cursor → first branch
      // - Products with same createdAt but smaller _id → second branch
      filter.$or = [
        { createdAt: { $lt: new Date(createdAt) } },
        { createdAt: new Date(createdAt), _id: { $lt: _id } },
      ];
    }

    // Fetch limit+1 to know if there's a next page (without an extra count query)
    const products = await Product.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit + 1)
      .lean(); // .lean() returns plain JS objects — faster than full Mongoose docs

    const hasMore = products.length > limit;
    if (hasMore) products.pop(); // Remove the extra item we fetched

    // Build next cursor from the last item in the current page
    let nextCursor = null;
    if (hasMore && products.length > 0) {
      const lastItem = products[products.length - 1];
      nextCursor = Buffer.from(
        JSON.stringify({ createdAt: lastItem.createdAt, _id: lastItem._id })
      ).toString("base64");
    }

    return res.json({
      data: products,
      nextCursor,
      hasMore,
      count: products.length,
    });
  } catch (error) {
    console.error("getProducts error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// GET /api/products/categories
// Returns distinct categories for the UI dropdown
const getCategories = async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    return res.json({ categories: categories.sort() });
  } catch (error) {
    console.error("getCategories error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = { getProducts, getCategories };
