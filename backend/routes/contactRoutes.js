import express from 'express';
import ContactMessage from '../models/ContactMessage.js';
import { protect, admin } from '../middleware/authMiddleware.js';

const router = express.Router();

// POST /api/contact — Submit customer inquiry
router.post('/', async (req, res, next) => {
  try {
    const { name, email, phone, message } = req.body;

    if (
      typeof name !== 'string' ||
      typeof email !== 'string' ||
      typeof message !== 'string' ||
      !name.trim() ||
      !email.trim() ||
      !message.trim()
    ) {
      return res.status(400).json({ message: 'Name, email, and message are required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ message: 'Please provide a valid email address.' });
    }

    const saved = await ContactMessage.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: typeof phone === 'string' ? phone.trim() : '',
      message: message.trim(),
    });

    res.status(201).json({
      message: 'Thank you! Your message has been received. We will be in touch soon.',
      id: saved._id,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/contact — Admin view of customer inquiries
router.get('/', protect, admin, async (req, res, next) => {
  try {
    const messages = await ContactMessage.find({}).sort({ createdAt: -1 }).limit(100);
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

export default router;
