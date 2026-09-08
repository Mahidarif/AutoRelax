import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import ReturnDamage from '../models/ReturnDamage.js';

// GET /api/admin/stats — Dashboard summary cards
export const getDashboardStats = async (req, res, next) => {
  try {
    const totalOrders = await Order.countDocuments();
    const orders = await Order.find({});
    const products = await Product.find({});
    const returnDamages = await ReturnDamage.find({});
    
    // Map of product ID -> purchasePrice
    const costMap = {};
    products.forEach(p => {
      costMap[p._id.toString()] = p.purchasePrice || 0;
    });

    const totalSales = orders.reduce((s, o) => s + o.totalPrice, 0);
    
    let totalPurchases = 0;
    orders.forEach(o => {
      o.orderItems.forEach(item => {
        const costPrice = costMap[item.product?.toString()] || 0;
        totalPurchases += costPrice * item.qty;
      });
    });

    const totalReturnDamageLoss = returnDamages.reduce((s, r) => s + (r.totalLoss || 0), 0);
    const totalDeliveryLoss = returnDamages.reduce((s, r) => s + (r.deliveryFeePaidBySeller || 0), 0);
    const totalReturnsCount = returnDamages.filter(r => r.type === 'Returned').reduce((s, r) => s + r.qty, 0);
    const totalDamagedCount = returnDamages.filter(r => r.type === 'Damaged' || r.condition === 'Scrapped/Damaged').reduce((s, r) => s + r.qty, 0);

    const totalExpenses = orders.reduce((s, o) => s + o.shippingPrice, 0) + totalReturnDamageLoss;
    const invoiceDue = orders.filter(o => !o.isPaid).reduce((s, o) => s + o.totalPrice, 0);

    const totalProducts = await Product.countDocuments();
    const lowStock = await Product.countDocuments({ countInStock: { $gt: 0, $lte: 5 } });
    const outOfStock = await Product.countDocuments({ countInStock: 0 });
    const totalUsers = await User.countDocuments();

    res.json({
      totalSales,
      totalPurchases,
      totalExpenses,
      invoiceDue,
      totalOrders,
      totalProducts,
      lowStock,
      outOfStock,
      totalUsers,
      totalReturnDamageLoss,
      totalDeliveryLoss,
      totalReturnsCount,
      totalDamagedCount,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/inventory — Inventory table data
export const getInventory = async (req, res, next) => {
  try {
    const keyword = req.query.keyword
      ? { name: { $regex: req.query.keyword, $options: 'i' } }
      : {};
    const products = await Product.find(keyword).sort({ updatedAt: -1 });

    const inventory = products.map(p => ({
      _id: p._id,
      name: p.name,
      image: p.image,
      category: p.category,
      brand: p.brand,
      price: p.price,
      purchasePrice: p.purchasePrice || 0,
      countInStock: p.countInStock,
      lastUpdated: p.updatedAt,
      status:
        p.countInStock === 0 ? 'Out of Stock'
        : p.countInStock <= 5 ? 'Low Stock'
        : 'In Stock',
    }));

    res.json({
      items: inventory,
      totalItems: inventory.length,
      lowStockItems: inventory.filter(i => i.status === 'Low Stock').length,
      outOfStockItems: inventory.filter(i => i.status === 'Out of Stock').length,
      inStockItems: inventory.filter(i => i.status === 'In Stock').length,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/reports — Monthly sales/profit data
export const getReports = async (req, res, next) => {
  try {
    const orders = await Order.find({}).sort({ createdAt: 1 });
    const products = await Product.find({});
    const returnDamages = await ReturnDamage.find({});
    
    // Map of product ID -> purchasePrice
    const costMap = {};
    products.forEach(p => {
      costMap[p._id.toString()] = p.purchasePrice || 0;
    });

    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    // Monthly revenue breakdown
    const monthlyData = months.map((m, i) => {
      const monthOrders = orders.filter(o => new Date(o.createdAt).getMonth() === i);
      const revenue = monthOrders.reduce((s, o) => s + o.totalPrice, 0);
      const monthReturnsDamages = returnDamages.filter(r => new Date(r.createdAt).getMonth() === i);
      const monthRDLoss = monthReturnsDamages.reduce((s, r) => s + (r.totalLoss || 0), 0);
      const expenses = monthOrders.reduce((s, o) => s + o.shippingPrice, 0) + monthRDLoss;
      
      let totalCostOfItems = 0;
      monthOrders.forEach(o => {
        o.orderItems.forEach(item => {
          const costPrice = costMap[item.product?.toString()] || 0;
          totalCostOfItems += costPrice * item.qty;
        });
      });

      const profit = revenue - expenses - totalCostOfItems;
      return { month: m, revenue, expenses, profit, loss: profit < 0 ? Math.abs(profit) : 0 };
    });

    const totalRevenue = orders.reduce((s, o) => s + o.totalPrice, 0);
    const totalExpenses = orders.reduce((s, o) => s + o.shippingPrice, 0);
    
    let totalItemsCost = 0;
    orders.forEach(o => {
      o.orderItems.forEach(item => {
        const costPrice = costMap[item.product?.toString()] || 0;
        totalItemsCost += costPrice * item.qty;
      });
    });

    const totalReturnLoss = returnDamages.reduce((s, r) => s + (r.totalLoss || 0), 0);
    const totalProfit = totalRevenue - totalExpenses - totalItemsCost - totalReturnLoss;

    // Recent expenses list
    const orderExpenses = orders.slice(-10).map(o => ({
      _id: o._id,
      description: `Order #${o._id.toString().slice(-6)}`,
      amount: o.shippingPrice,
      total: o.totalPrice,
      date: o.createdAt,
    }));

    const rdExpenses = returnDamages.slice(-10).map(r => ({
      _id: r._id,
      description: `${r.type} (${r.productName}) - ${r.condition}`,
      amount: r.totalLoss,
      total: r.totalLoss,
      date: r.createdAt,
    }));

    const recentExpenses = [...orderExpenses, ...rdExpenses]
      .sort((a, b) => new Date(b.date) - new Date(a.date))
      .slice(0, 10);

    res.json({
      monthlyData,
      totalRevenue,
      totalExpenses,
      totalProfit,
      totalReturnLoss,
      recentExpenses,
    });
  } catch (err) {
    next(err);
  }
};

// GET /api/admin/returns-damages — List return and damage records with summary
export const getReturnDamages = async (req, res, next) => {
  try {
    const keyword = req.query.keyword
      ? { productName: { $regex: req.query.keyword, $options: 'i' } }
      : {};
    const filterType = req.query.type ? { type: req.query.type } : {};
    const query = { ...keyword, ...filterType };

    const records = await ReturnDamage.find(query).sort({ createdAt: -1 });

    const allRecords = await ReturnDamage.find({});
    const summary = {
      totalReturns: allRecords.filter(r => r.type === 'Returned').reduce((s, r) => s + r.qty, 0),
      totalDamaged: allRecords.filter(r => r.type === 'Damaged' || r.condition === 'Scrapped/Damaged').reduce((s, r) => s + r.qty, 0),
      totalDeliveryLoss: allRecords.reduce((s, r) => s + (r.deliveryFeePaidBySeller || 0), 0),
      totalNetLoss: allRecords.reduce((s, r) => s + (r.totalLoss || 0), 0),
    };

    res.json({ records, summary });
  } catch (err) {
    next(err);
  }
};

// POST /api/admin/returns-damages — Create a return or damage record
export const createReturnDamage = async (req, res, next) => {
  try {
    const {
      type, // 'Returned' | 'Damaged'
      productId,
      qty = 1,
      condition, // 'Restocked' | 'Scrapped/Damaged'
      deliveryFeePaidBySeller = 0,
      reason = '',
      orderIdDisplay = '',
    } = req.body;

    if (!productId) {
      res.status(400);
      throw new Error('Product is required');
    }

    const quantity = Number(qty);
    if (isNaN(quantity) || quantity <= 0) {
      res.status(400);
      throw new Error('Quantity must be at least 1');
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      throw new Error('Product not found');
    }

    const costPrice = product.purchasePrice || 0;
    const deliveryLoss = Number(deliveryFeePaidBySeller) || 0;
    let itemLoss = 0;

    // Logic:
    // If type === 'Returned':
    //   - If condition === 'Restocked': stock += qty, itemLoss = 0
    //   - If condition === 'Scrapped/Damaged': stock unchanged, itemLoss = costPrice * qty
    // If type === 'Damaged' (e.g. warehouse or direct damage):
    //   - stock -= qty (ensure not negative, or decrement), itemLoss = costPrice * qty
    //   - condition = 'Scrapped/Damaged'

    let finalCondition = condition;
    if (type === 'Damaged') {
      finalCondition = 'Scrapped/Damaged';
      product.countInStock = Math.max(0, product.countInStock - quantity);
      itemLoss = costPrice * quantity;
      await product.save();
    } else if (type === 'Returned') {
      if (condition === 'Restocked') {
        product.countInStock += quantity;
        itemLoss = 0;
        await product.save();
      } else {
        // Scrapped / Damaged return
        finalCondition = 'Scrapped/Damaged';
        itemLoss = costPrice * quantity;
      }
    }

    const totalLoss = itemLoss + deliveryLoss;

    const record = await ReturnDamage.create({
      type,
      product: product._id,
      productName: product.name,
      orderIdDisplay,
      qty: quantity,
      condition: finalCondition,
      inventoryAdjusted: true,
      purchasePrice: costPrice,
      deliveryFeePaidBySeller: deliveryLoss,
      itemLoss,
      totalLoss,
      reason,
      loggedBy: req.user?._id,
    });

    res.status(201).json(record);
  } catch (err) {
    next(err);
  }
};

// DELETE /api/admin/returns-damages/:id — Delete return/damage record and roll back stock
export const deleteReturnDamage = async (req, res, next) => {
  try {
    const record = await ReturnDamage.findById(req.params.id);
    if (!record) {
      res.status(404);
      throw new Error('Record not found');
    }

    // Rollback inventory adjustment if it was adjusted
    const product = await Product.findById(record.product);
    if (product && record.inventoryAdjusted) {
      if (record.type === 'Returned' && record.condition === 'Restocked') {
        product.countInStock = Math.max(0, product.countInStock - record.qty);
        await product.save();
      } else if (record.type === 'Damaged') {
        product.countInStock += record.qty;
        await product.save();
      }
    }

    await record.deleteOne();
    res.json({ message: 'Record removed and inventory restored' });
  } catch (err) {
    next(err);
  }
};
