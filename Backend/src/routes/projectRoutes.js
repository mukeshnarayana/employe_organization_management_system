const express = require('express');
const router = express.Router();

const authMiddleware = require('../middlewares/authMiddleware');
const roleMiddleware = require('../middlewares/roleMiddleware');
const {
  createProject,
  getAllProjects,
  getMyProjects,
  getProjectById,
  updateProject,
  deleteProject,
  assignProjectManager,
  getProjectTeam,
  addTeamMembers,
  removeTeamMember,
  updateProjectStatus,
} = require('../controllers/projectController');

// Static route must come before parameterized /:id route
router.get(
  '/my-projects',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'employee'),
  getMyProjects
);

router.post('/', authMiddleware, roleMiddleware('admin'), createProject);
router.get('/', authMiddleware, roleMiddleware('admin'), getAllProjects);

router.get(
  '/:id',
  authMiddleware,
  roleMiddleware('admin', 'manager', 'employee'),
  getProjectById
);
router.put('/:id', authMiddleware, roleMiddleware('admin'), updateProject);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), deleteProject);

router.patch(
  '/:id/assign-manager',
  authMiddleware,
  roleMiddleware('admin'),
  assignProjectManager
);
router.patch(
  '/:id/status',
  authMiddleware,
  roleMiddleware('admin', 'manager'),
  updateProjectStatus
);

router.get(
  '/:id/team',
  authMiddleware,
  roleMiddleware('admin', 'manager'),
  getProjectTeam
);
router.post(
  '/:id/team',
  authMiddleware,
  roleMiddleware('manager'),
  addTeamMembers
);
router.delete(
  '/:id/team/:employeeId',
  authMiddleware,
  roleMiddleware('manager'),
  removeTeamMember
);

module.exports = router;
