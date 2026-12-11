const mongoose = require('mongoose');
const { CATEGORIES, ITEM_TYPES, ITEM_STATUSES } = require('../utils/constants');

const ONE_DAY = 24 * 60 * 60 * 1000;

const itemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: CATEGORIES, message: 'Invalid category' },
    },
    type: {
      type: String,
      required: [true, 'Type is required'],
      enum: { values: ITEM_TYPES, message: 'Type must be lost or found' },
    },
    location: {
      type: String,
      required: [true, 'Location is required'],
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters'],
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      validate: {
        // +1 day tolerance so timezone differences don't reject "today"
        validator: (v) => v.getTime() <= Date.now() + ONE_DAY,
        message: 'Date cannot be in the future',
      },
    },
    // Stored as a (client-compressed) data URL. Cloudinary would replace this later.
    image: {
      type: String,
      default: '',
      maxlength: [3500000, 'Image is too large'],
    },
    status: {
      type: String,
      enum: { values: ITEM_STATUSES, message: 'Invalid status' },
      default: 'active',
    },
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Supports the browse page's sort + filters
itemSchema.index({ type: 1, category: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('Item', itemSchema);
