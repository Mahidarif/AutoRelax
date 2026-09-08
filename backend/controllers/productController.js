import Product from '../models/Product.js';

export const getProducts = async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 12;
  const keyword = req.query.keyword
    ? { name: { $regex: req.query.keyword, $options: 'i' } }
    : {};
  const category = req.query.category
    ? { category: { $regex: new RegExp(`^${req.query.category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
    : {};

  const filter = { ...keyword, ...category };
  const count = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .limit(limit)
    .skip(limit * (page - 1))
    .sort({ createdAt: -1 });

  res.json({ products, page, pages: Math.ceil(count / limit), total: count });
};

export const getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(product);
};

export const createProduct = async (req, res) => {
  const { price, purchasePrice } = req.body;
  if (purchasePrice !== undefined && price !== undefined && Number(purchasePrice) >= Number(price)) {
    return res.status(400).json({ message: 'Purchase cost must be less than the retail price' });
  }

  const product = new Product({
    name: 'Sample Product',
    price: 0,
    description: 'Sample description',
    category: 'Uncategorized',
    countInStock: 0,
    ...req.body,
  });

  const createdProduct = await product.save();
  res.status(201).json(createdProduct);
};

export const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const newPrice = req.body.price !== undefined ? Number(req.body.price) : product.price;
  const newPurchasePrice = req.body.purchasePrice !== undefined ? Number(req.body.purchasePrice) : product.purchasePrice;

  if (newPurchasePrice !== undefined && newPrice !== undefined && newPurchasePrice >= newPrice) {
    return res.status(400).json({ message: 'Purchase cost must be less than the retail price' });
  }

  Object.assign(product, req.body);
  const updatedProduct = await product.save();
  res.json(updatedProduct);
};

export const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  await product.deleteOne();
  res.json({ message: 'Product removed' });
};

export const createProductReview = async (req, res) => {
  const { rating, comment } = req.body;
  const product = await Product.findById(req.params.id);

  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const alreadyReviewed = product.reviews.find(
    (review) => review.user.toString() === req.user._id.toString()
  );

  if (alreadyReviewed) {
    return res.status(400).json({ message: 'Product already reviewed' });
  }

  const review = {
    user: req.user._id,
    name: req.user.name,
    rating: Number(rating),
    comment,
  };

  product.reviews.push(review);
  product.numReviews = product.reviews.length;
  product.rating =
    product.reviews.reduce((acc, item) => acc + item.rating, 0) / product.reviews.length;

  await product.save();
  res.status(201).json({ message: 'Review added' });
};

export const getCategories = async (req, res) => {
  const defaultCategories = [
    'Oil & Additives',
    'Brake Oil',
    'Coolants',
    'Transmission Oil',
    'Car Shampoo and Cleaning items',
    'Car Maintenance Items',
  ];
  const dbCategories = await Product.distinct('category');

  const normalize = (cat) => {
    const lower = (cat || '').toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ').trim();
    if (lower === 'oil additives' || lower === 'oil and additives' || lower === 'engine oil') return 'Oil & Additives';
    if (lower === 'brake oil' || lower === 'brake oils') return 'Brake Oil';
    if (lower === 'coolant' || lower === 'coolants') return 'Coolants';
    if (lower === 'transmission oil' || lower === 'transmission oils') return 'Transmission Oil';
    if (lower.includes('shampoo') || lower.includes('cleaning')) return 'Car Shampoo and Cleaning items';
    if (lower.includes('maintenance')) return 'Car Maintenance Items';
    return cat.trim();
  };

  const seen = new Set();
  const categories = [];
  for (const cat of [...defaultCategories, ...dbCategories.filter(Boolean)]) {
    const norm = normalize(cat);
    if (norm && !seen.has(norm.toLowerCase())) {
      seen.add(norm.toLowerCase());
      categories.push(norm);
    }
  }
  res.json(categories);
};
