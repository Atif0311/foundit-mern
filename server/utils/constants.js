const CATEGORIES = [
  'Electronics',
  'Documents',
  'Clothing',
  'Accessories',
  'Keys',
  'Bags',
  'Wallets',
  'Books',
  'Pets',
  'Other',
];

const ITEM_TYPES = ['lost', 'found'];
const ITEM_STATUSES = ['active', 'claimed', 'resolved'];
const CLAIM_STATUSES = ['pending', 'accepted', 'rejected'];

module.exports = { CATEGORIES, ITEM_TYPES, ITEM_STATUSES, CLAIM_STATUSES };
