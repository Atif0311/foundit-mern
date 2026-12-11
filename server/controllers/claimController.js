const Item = require('../models/Item');
const Claim = require('../models/Claim');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const ITEM_FIELDS = 'title type category location status';

// POST /api/claims  { itemId, message }
const createClaim = asyncHandler(async (req, res) => {
  const { itemId, message } = req.body;
  if (!itemId || typeof message !== 'string') {
    throw new AppError('itemId and message are required', 400);
  }

  const item = await Item.findById(itemId); // invalid id -> CastError -> 400
  if (!item) throw new AppError('Item not found', 404);
  if (item.type !== 'found') throw new AppError('Claims can only be made on found items', 400);
  if (item.status !== 'active') throw new AppError('This item is no longer available to claim', 400);
  if (item.reportedBy.equals(req.user._id)) {
    throw new AppError('You cannot claim your own report', 403);
  }
  if (await Claim.findOne({ item: item._id, claimant: req.user._id })) {
    throw new AppError('You have already submitted a claim for this item', 409);
  }

  const claim = await Claim.create({
    item: item._id,
    claimant: req.user._id,
    owner: item.reportedBy,
    message,
  });
  res.status(201).json({ success: true, data: claim });
});

// GET /api/claims/my  - claims I made
const getMyClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ claimant: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item', ITEM_FIELDS)
    .populate('owner', 'name email');

  // Contact details are only revealed once the finder has accepted the claim.
  const data = claims.map((c) => {
    const obj = c.toObject();
    if (obj.status !== 'accepted' && obj.owner) delete obj.owner.email;
    return obj;
  });
  res.json({ success: true, data });
});

// GET /api/claims/received  - claims on items I reported
const getReceivedClaims = asyncHandler(async (req, res) => {
  const claims = await Claim.find({ owner: req.user._id })
    .sort({ createdAt: -1 })
    .populate('item', ITEM_FIELDS)
    .populate('claimant', 'name email');
  res.json({ success: true, data: claims });
});

// PUT /api/claims/:id  { status: 'accepted' | 'rejected' }  (item owner only)
const updateClaim = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['accepted', 'rejected'].includes(status)) {
    throw new AppError('Status must be accepted or rejected', 400);
  }

  const claim = await Claim.findById(req.params.id);
  if (!claim) throw new AppError('Claim not found', 404);
  if (!claim.owner.equals(req.user._id)) {
    throw new AppError('Only the item owner can respond to this claim', 403);
  }
  if (claim.status !== 'pending') {
    throw new AppError(`This claim has already been ${claim.status}`, 400);
  }

  if (status === 'accepted') {
    const item = await Item.findById(claim.item);
    if (!item) throw new AppError('Item no longer exists', 404);
    if (item.status !== 'active') throw new AppError('This item is no longer active', 400);

    item.status = 'claimed';
    await item.save();
    // Only one claimant can win: reject the rest.
    await Claim.updateMany(
      { item: item._id, _id: { $ne: claim._id }, status: 'pending' },
      { status: 'rejected' }
    );
  }

  claim.status = status;
  await claim.save();
  res.json({ success: true, data: claim });
});

module.exports = { createClaim, getMyClaims, getReceivedClaims, updateClaim };
