import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.js';
import {
  getDashboardStats,
  getInventory,
  getReports,
  getReturnDamages,
  createReturnDamage,
  deleteReturnDamage,
  changeAdminPassword,
} from '../controllers/adminController.js';

const router = express.Router();

// All admin routes require auth + admin role
router.use(protect, admin);

router.get('/stats', getDashboardStats);
router.get('/inventory', getInventory);
router.get('/reports', getReports);

router.route('/returns-damages')
  .get(getReturnDamages)
  .post(createReturnDamage);

router.route('/returns-damages/:id')
  .delete(deleteReturnDamage);

router.put('/change-password', changeAdminPassword);

export default router;
