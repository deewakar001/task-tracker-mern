const express = require("express");
const router = express.Router();
const { getProducts, getCategories } = require("../controllers/productController");

// GET /api/products          — paginated product list
// GET /api/products/categories — distinct category list
router.get("/categories", getCategories);
router.get("/", getProducts);

module.exports = router;
