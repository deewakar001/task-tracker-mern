const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true },
    category: { type: String, required: true },
    price:    { type: Number, required: true },
  },
  {
    timestamps: true, // auto-creates createdAt and updatedAt
  }
);

// -------------------------------------------------------------------
// Indexes — this is the key to fast pagination
//
// Index 1: For browsing all products newest-first (no category filter)
//   Covers: sort by createdAt DESC, then _id DESC as tiebreaker
productSchema.index({ createdAt: -1, _id: -1 });

// Index 2: For browsing with category filter (category + sort)
//   MongoDB will use this when ?category=X is passed.
//   The compound index covers both the equality match AND the sort,
//   so MongoDB never does a full collection scan.
productSchema.index({ category: 1, createdAt: -1, _id: -1 });
// -------------------------------------------------------------------

const Product = mongoose.model("Product", productSchema);

module.exports = Product;
