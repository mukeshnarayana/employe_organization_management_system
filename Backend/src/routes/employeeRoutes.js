const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
} = require('../controllers/employeeController');

router.post('/', authMiddleware, roleMiddleware('admin'), createEmployee);
router.get('/', authMiddleware, roleMiddleware('admin', 'manager'), getEmployees);
router.get(
  '/:id',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'employee'),
  getEmployeeById
);
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateEmployee);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteEmployee);

module.exports = router;
