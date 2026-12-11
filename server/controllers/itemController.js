const Item = require('../models/Item');
const Claim = require('../models/Claim');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { ITEM_TYPES, ITEM_STATUSES, CATEGORIES } = require('../utils/constants');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Fields a client is allowed to set. Anything else (reportedBy, _id...) is ignored.
const EDITABLE = ['title', 'description', 'category', 'location', 'date', 'image', 'status'];

// GET /api/items?q=&type=&category=&status=&reportedBy=&page=&limit=
const getItems = asyncHandler(async (req, res) => {
  const { q, type, category, status, reportedBy } = req.query;
  const filter = {};

  if (type) {
    if (!ITEM_TYPES.includes(type)) throw new AppError('Invalid type filter', 400);
    filter.type = type;
  }
  if (category) {
    if (!CATEGORIES.includes(category)) throw new AppError('Invalid category filter', 400);
    filter.category = category;
  }
  if (status) {
    if (!ITEM_STATUSES.includes(status)) throw new AppError('Invalid status filter', 400);
    filter.status = status;
  }
  if (reportedBy) filter.reportedBy = reportedBy; // bad ids -> CastError -> 400
  if (q && typeof q === 'string' && q.trim()) {
    const rx = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ title: rx }, { description: rx }, { location: rx }];
  }

  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 50);

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('reportedBy', 'name'),
    Item.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) || 1 },
  });
});

// GET /api/items/:id
const getItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id).populate('reportedBy', 'name');
  if (!item) throw new AppError('Item not found', 404);
  res.json({ success: true, data: item });
});

// POST /api/items
const createItem = asyncHandler(async (req, res) => {
  const data = { type: req.body.type, reportedBy: req.user._id };
  EDITABLE.filter((f) => f !== 'status').forEach((f) => {
    if (req.body[f] !== undefined) data[f] = req.body[f];
  });
  const item = await Item.create(data);
  res.status(201).json({ success: true, data: item });
});

// PUT /api/items/:id  (owner only)
const updateItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError('Item not found', 404);
  if (!item.reportedBy.equals(req.user._id)) {
    throw new AppError('You can only edit your own reports', 403);
  }

  EDITABLE.forEach((f) => {
    if (req.body[f] !== undefined) item[f] = req.body[f];
  });
  await item.save(); // runs schema validators on changed fields
  res.json({ success: true, data: item });
});

// DELETE /api/items/:id  (owner only)
const deleteItem = asyncHandler(async (req, res) => {
  const item = await Item.findById(req.params.id);
  if (!item) throw new AppError('Item not found', 404);
  if (!item.reportedBy.equals(req.user._id)) {
    throw new AppError('You can only delete your own reports', 403);
  }
  await Claim.deleteMany({ item: item._id }); // no orphaned claims
  await item.deleteOne();
  res.json({ success: true, message: 'Item deleted' });
});

module.exports = { getItems, getItem, createItem, updateItem, deleteItem };
