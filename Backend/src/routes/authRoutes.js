const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const {
  createAdmin,
  registerEmployee,
  login,
  getMe,
} = require('../controllers/authController');

router.post('/create-admin', createAdmin);
router.post('/register', registerEmployee);
router.post('/login', login);
router.get('/me', authMiddleware, getMe);

module.exports = router;
