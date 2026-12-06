const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
} = require('../controllers/departmentController');

router.post('/', authMiddleware, roleMiddleware('admin'), createDepartment);
router.get(
  '/',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'employee'),
  getDepartments
);
router.get(
  '/:id',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'employee'),
  getDepartmentById
);
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateDepartment);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteDepartment);

module.exports = router;
