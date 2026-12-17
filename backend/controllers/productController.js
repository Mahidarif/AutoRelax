import Product from '../models/Product.js';

const escapeRegex = (value) =>
  String(value).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidProductImage = (img) => {
  if (img === undefined || img === null || img === '') return true;
  if (typeof img !== 'string') return false;
  if (/^(https?:\/\/|\/)/i.test(img)) return img.length <= 2048;
  // Allow only raster base64 data URIs (JPEG, PNG, WebP) capped at ~2.8 MB base64 (~2 MB binary)
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(img)) {
    return img.length <= 2_900_000;
  }
  return false;
};

export const getProducts = async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const rawKeyword = typeof req.query.keyword === 'string' ? req.query.keyword.trim() : '';
  const keyword = rawKeyword
    ? { name: { $regex: escapeRegex(rawKeyword), $options: 'i' } }
    : {};
  const rawCategory = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const category = rawCategory
    ? { category: { $regex: new RegExp(`^${escapeRegex(rawCategory)}$`, 'i') } }
    : {};

  const filter = { ...keyword, ...category };
  const count = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .select('-purchasePrice')
    .limit(limit)
    .skip(limit * (page - 1))
    .sort({ createdAt: -1 });

  res.json({ products, page, pages: Math.ceil(count / limit), total: count });
};

export const getProductById = async (req, res) => {
  const product = await Product.findById(req.params.id).select('-purchasePrice');
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }
  res.json(product);
};

export const createProduct = async (req, res) => {
  const { name, description, price, purchasePrice, category, brand, image, countInStock } = req.body;
  if (purchasePrice !== undefined && price !== undefined && Number(purchasePrice) >= Number(price)) {
    return res.status(400).json({ message: 'Purchase cost must be less than the retail price' });
  }
  if (!isValidProductImage(image)) {
    return res.status(400).json({
      message: 'Invalid image. Only JPEG, PNG, or WebP images under 2 MB (or valid image URLs) are allowed.',
    });
  }

  const product = new Product({
    name: name || 'Sample Product',
    price: price ?? 0,
    purchasePrice: purchasePrice ?? 0,
    description: description || 'Sample description',
    category: category || 'Uncategorized',
    brand: brand || '',
    image: image || '/images/placeholder.png',
    countInStock: countInStock ?? 0,
  });

  const createdProduct = await product.save();
  res.status(201).json(createdProduct);
};

export const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return res.status(404).json({ message: 'Product not found' });
  }

  const { name, description, price, purchasePrice, category, brand, image, countInStock } = req.body;

  if (image !== undefined && !isValidProductImage(image)) {
    return res.status(400).json({
      message: 'Invalid image. Only JPEG, PNG, or WebP images under 2 MB (or valid image URLs) are allowed.',
    });
  }

  const newPrice = price !== undefined ? Number(price) : product.price;
  const newPurchasePrice = purchasePrice !== undefined ? Number(purchasePrice) : product.purchasePrice;

  if (newPurchasePrice >= newPrice) {
    return res.status(400).json({ message: 'Purchase cost must be less than the retail price' });
  }

  if (name !== undefined) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = newPrice;
  if (purchasePrice !== undefined) product.purchasePrice = newPurchasePrice;
  if (category !== undefined) product.category = category;
  if (brand !== undefined) product.brand = brand;
  if (image !== undefined) product.image = image;
  if (countInStock !== undefined) product.countInStock = Number(countInStock);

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
