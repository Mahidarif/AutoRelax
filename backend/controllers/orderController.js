import crypto from 'crypto';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { sendOrderConfirmationWhatsApp } from '../utils/whatsappService.js';

const MAX_ITEM_QTY = 100;

export const addOrderItems = async (req, res, next) => {
  try {
    const { orderItems, shippingAddress, paymentMethod, shippingOption } = req.body;

    if (!Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({ message: 'No order items' });
    }

    if (!shippingAddress?.phone || !String(shippingAddress.phone).trim()) {
      return res.status(400).json({ message: 'WhatsApp / phone number is required' });
    }

    // 1. Validate quantities and fetch authoritative prices from MongoDB
    const verifiedItems = [];
    for (const item of orderItems) {
      const qty = Number(item?.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_ITEM_QTY) {
        return res.status(400).json({ message: 'Invalid item quantity' });
      }
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ message: 'One or more products were not found' });
      }
      if (product.countInStock < qty) {
        return res.status(400).json({ message: `Insufficient stock for ${product.name}` });
      }
      verifiedItems.push({
        product: product._id,
        name: product.name,
        image: product.image,
        price: product.price,
        qty,
      });
    }

    // 2. Atomically reserve/deduct inventory with rollback if any item races out of stock
    const deducted = [];
    try {
      for (const item of verifiedItems) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, countInStock: { $gte: item.qty } },
          { $inc: { countInStock: -item.qty } }
        );
        if (!updated) {
          throw new Error(`Insufficient stock for ${item.name}`);
        }
        deducted.push(item);
      }
    } catch (stockErr) {
      for (const item of deducted) {
        await Product.findByIdAndUpdate(item.product, { $inc: { countInStock: item.qty } });
      }
      return res.status(400).json({ message: stockErr.message });
    }

    const itemsPrice = verifiedItems.reduce((acc, item) => acc + item.price * item.qty, 0);
    const taxPrice = 0;
    const shippingPrice = shippingOption === 'pickup' ? 0 : 250;
    const totalPrice = itemsPrice + shippingPrice;

    const guestAccessToken = req.user ? undefined : crypto.randomBytes(24).toString('hex');

    let createdOrder;
    try {
      createdOrder = await Order.create({
        user: req.user?._id || null,
        orderItems: verifiedItems,
        shippingAddress,
        paymentMethod: paymentMethod || 'Cash on Delivery',
        itemsPrice,
        taxPrice,
        shippingPrice,
        totalPrice,
        guestAccessToken,
      });
    } catch (createErr) {
      for (const item of deducted) {
        await Product.findByIdAndUpdate(item.product, { $inc: { countInStock: item.qty } });
      }
      throw createErr;
    }

    const whatsappResult = await sendOrderConfirmationWhatsApp(createdOrder);

    const responseOrder = createdOrder.toObject();
    if (guestAccessToken) {
      responseOrder.guestAccessToken = guestAccessToken;
    }
    responseOrder.whatsappSent = whatsappResult.sent;

    res.status(201).json(responseOrder);
  } catch (err) {
    next(err);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .select('+guestAccessToken')
      .populate('user', 'name email');

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const isAdmin = Boolean(req.user?.isAdmin);
    const isOwner = Boolean(order.user && req.user && order.user._id.equals(req.user._id));
    const tokenParam = typeof req.query.token === 'string' ? req.query.token : '';
    const hasValidGuestToken =
      Boolean(order.guestAccessToken && tokenParam) &&
      order.guestAccessToken.length === tokenParam.length &&
      crypto.timingSafeEqual(Buffer.from(order.guestAccessToken, 'utf8'), Buffer.from(tokenParam, 'utf8'));

    if (!isAdmin && !isOwner && !hasValidGuestToken) {
      return res.status(403).json({ message: 'Not authorized to view this order' });
    }

    const safeOrder = order.toObject();
    delete safeOrder.guestAccessToken;
    res.json(safeOrder);
  } catch (err) {
    next(err);
  }
};

// Admin-only manual payment confirmation (e.g., Cash on Delivery collection)
export const updateOrderToPaid = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.isPaid) {
      return res.status(400).json({ message: 'Order is already marked as paid' });
    }

    order.isPaid = true;
    order.paidAt = Date.now();
    order.paymentResult = {
      id: String(req.body?.id || `admin-${Date.now()}`),
      status: String(req.body?.status || 'completed'),
      update_time: new Date().toISOString(),
      email_address: order.shippingAddress?.email || '',
      mobile_number: String(req.body?.mobile_number || ''),
    };

    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (err) {
    next(err);
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

export const getOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({}).populate('user', 'id name email').sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    next(err);
  }
};

export const updateOrderToProceeded = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'id name email');
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.isProceeded) {
      return res.status(400).json({ message: 'Order is already marked as proceeded' });
    }

    order.isProceeded = true;
    order.proceededAt = Date.now();
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (err) {
    next(err);
  }
};

export const updateOrderToDelivered = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    order.isDelivered = true;
    order.deliveredAt = Date.now();
    const updatedOrder = await order.save();
    res.json(updatedOrder);
  } catch (err) {
    next(err);
  }
};
