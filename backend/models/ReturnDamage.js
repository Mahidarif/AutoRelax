import mongoose from 'mongoose';

const returnDamageSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['Returned', 'Damaged'],
      default: 'Returned',
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Product',
    },
    productName: {
      type: String,
      required: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    orderIdDisplay: {
      type: String,
      default: '',
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    condition: {
      type: String,
      required: true,
      enum: ['Restocked', 'Scrapped/Damaged'],
      default: 'Restocked',
    },
    inventoryAdjusted: {
      type: Boolean,
      default: true,
    },
    purchasePrice: {
      type: Number,
      required: true,
      default: 0,
    },
    deliveryFeePaidBySeller: {
      type: Number,
      default: 0,
      min: 0,
    },
    itemLoss: {
      type: Number,
      default: 0,
    },
    totalLoss: {
      type: Number,
      default: 0,
    },
    reason: {
      type: String,
      default: '',
    },
    loggedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

returnDamageSchema.index({ createdAt: -1, type: 1 });
returnDamageSchema.index({ product: 1 });

const ReturnDamage = mongoose.model('ReturnDamage', returnDamageSchema);

export default ReturnDamage;
