const express = require('express');
const { register, login, me, createStaff } = require('../controllers/authController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, me);
router.post('/create-staff', protect, authorize('admin'), createStaff);

module.exports = router;
