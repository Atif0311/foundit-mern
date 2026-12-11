const router = require('express').Router();
const ctrl = require('../controllers/itemController');
const { protect } = require('../middleware/auth');

router.get('/', ctrl.getItems);
router.get('/:id', ctrl.getItem);
router.post('/', protect, ctrl.createItem);
router.put('/:id', protect, ctrl.updateItem);
router.delete('/:id', protect, ctrl.deleteItem);

module.exports = router;
