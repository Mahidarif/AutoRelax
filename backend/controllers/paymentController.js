import crypto from 'crypto';
import { validationResult } from 'express-validator';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import PendingPayment from '../models/PendingPayment.js';
import { sendOrderConfirmationWhatsApp } from '../utils/whatsappService.js';

const MAX_ITEM_QTY = 100;

const getCurrentDateTime = () => {
  const d = new Date();
  const pad = (n) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

const getExpiryDateTime = () => {
  const d = new Date(Date.now() + 60 * 60 * 1000); // 1 hour expiry
  const pad = (n) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
};

const requireJazzCashConfig = () => {
  const merchantId = process.env.JAZZCASH_MERCHANT_ID;
  const password = process.env.JAZZCASH_PASSWORD;
  const salt = process.env.JAZZCASH_SALT;
  const returnUrl = process.env.JAZZCASH_RETURN_URL;
  const postUrl = process.env.JAZZCASH_POST_URL;

  if (!merchantId || !password || !salt || !returnUrl || !postUrl) {
    return null;
  }

  return { merchantId, password, salt, returnUrl, postUrl };
};

const computeJazzCashHash = (fields, salt) => {
  const sortedValues = Object.keys(fields)
    .sort()
    .map((key) => fields[key])
    .filter((val) => val !== undefined && val !== null && val !== '');

  const rawString = `${salt}&${sortedValues.join('&')}`;
  return crypto.createHmac('sha256', salt).update(rawString).digest('hex').toUpperCase();
};

const safeHashEqual = (receivedHash, calculatedHash) => {
  if (typeof receivedHash !== 'string' || typeof calculatedHash !== 'string') {
    return false;
  }
  const a = Buffer.from(receivedHash.toUpperCase(), 'utf8');
  const b = Buffer.from(calculatedHash.toUpperCase(), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export const initiateJazzCashPayment = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const err = new Error(errors.array()[0].msg);
    res.status(400);
    return next(err);
  }

  const config = requireJazzCashConfig();
  if (!config) {
    return res.status(503).json({
      message: 'JazzCash payment gateway is not configured on the server. Please use Cash on Delivery or contact support.',
    });
  }

  const { orderData } = req.body;

  try {
    if (!Array.isArray(orderData?.orderItems) || orderData.orderItems.length === 0) {
      return res.status(400).json({ message: 'Order items are required' });
    }

    // Authoritative server-side pricing & stock verification
    const verifiedItems = [];
    for (const item of orderData.orderItems) {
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

    const txnRefNo = `T${Date.now()}${crypto.randomInt(100, 999)}`;

    const itemsPrice = verifiedItems.reduce((acc, item) => acc + item.price * item.qty, 0);
    const shippingPrice = orderData.shippingOption === 'pickup' ? 0 : 250;
    const totalPrice = itemsPrice + shippingPrice;

    const finalOrderData = {
      orderItems: verifiedItems,
      shippingAddress: orderData.shippingAddress,
      paymentMethod: 'Jazzcash payment',
      shippingOption: orderData.shippingOption || 'delivery',
      user: req.user?._id || null,
      itemsPrice,
      taxPrice: 0,
      shippingPrice,
      totalPrice,
    };

    await PendingPayment.create({
      txnRefNo,
      orderData: finalOrderData,
    });

    const amountPaisa = Math.round(totalPrice * 100).toString();

    const fields = {
      pp_Version: '1.1',
      pp_TxnType: '',
      pp_Language: 'EN',
      pp_MerchantID: config.merchantId,
      pp_Password: config.password,
      pp_TxnRefNo: txnRefNo,
      pp_Amount: amountPaisa,
      pp_TxnCurrency: 'PKR',
      pp_TxnDateTime: getCurrentDateTime(),
      pp_BillReference: txnRefNo,
      pp_Description: 'AutoRelax Order Payment',
      pp_TxnExpiryDateTime: getExpiryDateTime(),
      pp_ReturnURL: config.returnUrl,
    };

    const secureHash = computeJazzCashHash(fields, config.salt);

    res.status(200).json({
      postUrl: config.postUrl,
      fields: {
        ...fields,
        pp_SecureHash: secureHash,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const handleJazzCashCallback = async (req, res, next) => {
  try {
    const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/+$/, '');
    const config = requireJazzCashConfig();
    if (!config) {
      return res.redirect(`${clientUrl}/checkout?payment=failed&message=Gateway%20Not%20Configured`);
    }

    const fields = { ...req.body };
    const receivedHash = fields.pp_SecureHash;
    delete fields.pp_SecureHash;

    const calculatedHash = computeJazzCashHash(fields, config.salt);

    if (!safeHashEqual(receivedHash, calculatedHash)) {
      return res.redirect(`${clientUrl}/checkout?payment=failed&message=Hash%20Verification%20Failed`);
    }

    const pending = await PendingPayment.findOne({ txnRefNo: String(fields.pp_TxnRefNo || '') });
    if (!pending) {
      return res.redirect(`${clientUrl}/checkout?payment=failed&message=Transaction%20session%20expired`);
    }

    const expectedPaisa = Math.round(pending.orderData.totalPrice * 100).toString();
    if (
      (fields.pp_MerchantID && fields.pp_MerchantID !== config.merchantId) ||
      (fields.pp_Amount && String(fields.pp_Amount) !== expectedPaisa)
    ) {
      await PendingPayment.deleteOne({ _id: pending._id });
      return res.redirect(`${clientUrl}/checkout?payment=failed&message=Payment%20Verification%20Mismatch`);
    }

    if (fields.pp_ResponseCode === '000') {
      const guestAccessToken = pending.orderData.user
        ? undefined
        : crypto.randomBytes(24).toString('hex');

      const order = new Order({
        ...pending.orderData,
        guestAccessToken,
        isPaid: true,
        paidAt: Date.now(),
        paymentResult: {
          id: String(fields.pp_TxnRefNo || ''),
          status: String(fields.pp_ResponseCode || ''),
          update_time: new Date().toISOString(),
          email_address: pending.orderData.shippingAddress?.email || 'guest@autorelax.com',
          mobile_number: String(fields.pp_MobileNo || ''),
        },
      });

      // Atomically deduct inventory (clamped at 0 if race occurred after payment capture)
      for (const item of order.orderItems) {
        const updated = await Product.findOneAndUpdate(
          { _id: item.product, countInStock: { $gte: item.qty } },
          { $inc: { countInStock: -item.qty } }
        );
        if (!updated) {
          await Product.findByIdAndUpdate(item.product, { $set: { countInStock: 0 } });
        }
      }

      await order.save();
      await PendingPayment.deleteOne({ _id: pending._id });
      await sendOrderConfirmationWhatsApp(order);

      const tokenQuery = guestAccessToken ? `&token=${encodeURIComponent(guestAccessToken)}` : '';
      return res.redirect(`${clientUrl}/order/${order._id}?payment=success${tokenQuery}`);
    }

    await PendingPayment.deleteOne({ _id: pending._id });
    res.redirect(
      `${clientUrl}/checkout?payment=failed&message=${encodeURIComponent(
        fields.pp_ResponseMessage || 'Payment declined'
      )}`
    );
  } catch (err) {
    next(err);
  }
};
