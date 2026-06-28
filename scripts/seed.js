/**
 * Seed Script — generates 200,000 products fast using bulk insertMany
 *
 * How it works:
 *   - We generate data in batches of 5,000 and call insertMany() per batch.
 *   - This is MUCH faster than inserting one-by-one in a loop:
 *       One-by-one: ~200,000 round trips to MongoDB (could take 10-30 min)
 *       Batch insert: ~40 round trips (takes ~30-60 seconds)
 *   - { ordered: false } lets MongoDB continue inserting even if one doc fails
 *     (helpful if you run the script twice accidentally)
 *
 * Run with:  npm run seed
 */

require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../src/models/Product");

// ---------------------------------------------------------------
// Sample data pools — many products intentionally share values
// (as specified in the task)
// ---------------------------------------------------------------
const CATEGORIES = [
  "Electronics",
  "Clothing",
  "Books",
  "Home & Kitchen",
  "Sports",
  "Beauty",
  "Toys",
  "Automotive",
  "Garden",
  "Food",
];

const ADJECTIVES = [
  "Premium", "Classic", "Deluxe", "Professional", "Smart",
  "Eco", "Ultra", "Compact", "Portable", "Advanced",
  "Wireless", "Digital", "Modern", "Essential", "Vintage",
];

const NOUNS = [
  "Gadget", "Widget", "Device", "Tool", "Kit",
  "Set", "Pack", "Bundle", "System", "Unit",
  "Controller", "Sensor", "Module", "Adapter", "Charger",
  "Sleeve", "Case", "Stand", "Mount", "Cable",
];

// Random helpers
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randPrice = () => parseFloat((Math.random() * 990 + 10).toFixed(2));

// Generate a random date within the past year
const randDate = () => {
  const now = Date.now();
  const oneYearAgo = now - 365 * 24 * 60 * 60 * 1000;
  return new Date(oneYearAgo + Math.random() * (now - oneYearAgo));
};

// Build one product document
const makeProduct = () => {
  const createdAt = randDate();
  return {
    name: `${pick(ADJECTIVES)} ${pick(NOUNS)}`,
    category: pick(CATEGORIES),
    price: randPrice(),
    createdAt,
    updatedAt: createdAt,
  };
};

// ---------------------------------------------------------------
// Main seed function
// ---------------------------------------------------------------
const TOTAL = 200_000;
const BATCH_SIZE = 5_000; // 40 batches total

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ Connected to MongoDB");

    // Optional: clear existing data before seeding
    const existing = await Product.countDocuments();
    if (existing > 0) {
      console.log(`⚠️  Found ${existing} existing products. Dropping collection...`);
      await Product.deleteMany({});
      console.log("🗑️  Collection cleared.");
    }

    console.log(`📦 Seeding ${TOTAL.toLocaleString()} products in batches of ${BATCH_SIZE.toLocaleString()}...`);
    const startTime = Date.now();

    let inserted = 0;
    for (let i = 0; i < TOTAL; i += BATCH_SIZE) {
      // Generate one batch
      const batch = Array.from({ length: BATCH_SIZE }, makeProduct);

      // Bulk insert — single round trip per batch
      await Product.insertMany(batch, { ordered: false });

      inserted += BATCH_SIZE;
      const pct = ((inserted / TOTAL) * 100).toFixed(0);
      process.stdout.write(`\r   Progress: ${inserted.toLocaleString()} / ${TOTAL.toLocaleString()} (${pct}%)`);
    }

    const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
    console.log(`\n✅ Done! Inserted ${TOTAL.toLocaleString()} products in ${elapsed}s`);

    // Verify count
    const count = await Product.countDocuments();
    console.log(`📊 Total documents in collection: ${count.toLocaleString()}`);

  } catch (err) {
    console.error("❌ Seed failed:", err.message);
  } finally {
    await mongoose.disconnect();
    console.log("🔌 Disconnected from MongoDB");
    process.exit(0);
  }
};

seed();
