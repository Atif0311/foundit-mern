const router = require('express').Router();
const ctrl = require('../controllers/claimController');
const { protect } = require('../middleware/auth');

router.use(protect); // every claim route needs a logged-in user

router.post('/', ctrl.createClaim);
router.get('/my', ctrl.getMyClaims);
router.get('/received', ctrl.getReceivedClaims);
router.put('/:id', ctrl.updateClaim);

module.exports = router;
