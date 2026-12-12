const mongoose = require('mongoose');
const { CLAIM_STATUSES } = require('../utils/constants');

const claimSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    claimant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // Denormalised copy of the item's reporter, so "claims received" is one cheap query.
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    message: {
      type: String,
      required: [true, 'Claim message is required'],
      trim: true,
      minlength: [10, 'Claim message must be at least 10 characters'],
      maxlength: [500, 'Claim message cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: { values: CLAIM_STATUSES, message: 'Invalid claim status' },
      default: 'pending',
    },
  },
  { timestamps: true }
);

// Database-level guarantee: one claim per user per item (also protects against races).
claimSchema.index({ item: 1, claimant: 1 }, { unique: true });

module.exports = mongoose.model('Claim', claimSchema);
