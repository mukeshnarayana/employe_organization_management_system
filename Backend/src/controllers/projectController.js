const mongoose = require('mongoose');
const Project = require('../models/Project');
const Department = require('../models/Department');
const Employee = require('../models/Employee');

const PROJECT_POPULATE = [
  { path: 'department', select: 'name description' },
  { path: 'manager', select: 'employeeId firstName lastName email designation department' },
  { path: 'teamMembers', select: 'employeeId firstName lastName email designation department manager' },
  { path: 'createdBy', select: 'name email role' },
];

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function getIdString(value) {
  if (!value) return null;
  return value._id ? value._id.toString() : value.toString();
}

function populateProjectQuery(query) {
  return query.populate(PROJECT_POPULATE);
}

/**
 * Validates that a manager Employee exists and belongs to targetDepartmentId.
 */
async function validateManagerInDepartment(managerId, targetDepartmentId) {
  if (!mongoose.Types.ObjectId.isValid(managerId)) {
    throw createHttpError(400, 'Invalid manager ID.');
  }

  const managerDoc = await Employee.findById(managerId).select('department');
  if (!managerDoc) {
    throw createHttpError(404, 'Assigned manager employee not found.');
  }

  if (managerDoc.department.toString() !== targetDepartmentId.toString()) {
    throw createHttpError(400, 'Assigned manager must belong to the selected department.');
  }

  return managerDoc;
}

/**
 * Validates that teamMemberIds has no duplicates, all employees exist,
 * and all belong to targetDepartmentId.
 */
async function validateTeamMembersInDepartment(teamMemberIds, targetDepartmentId) {
  if (!Array.isArray(teamMemberIds)) {
    throw createHttpError(400, 'teamMembers must be an array of employee IDs.');
  }

  const normalizedIds = teamMemberIds.map((id) => String(id));
  if (new Set(normalizedIds).size !== normalizedIds.length) {
    throw createHttpError(400, 'Duplicate team-member assignments are not allowed.');
  }

  for (const id of normalizedIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createHttpError(400, `Invalid team member ID: ${id}`);
    }
  }

  if (normalizedIds.length === 0) {
    return [];
  }

  const employees = await Employee.find({ _id: { $in: normalizedIds } }).select(
    'department manager'
  );

  if (employees.length !== normalizedIds.length) {
    throw createHttpError(404, 'One or more team member employees were not found.');
  }

  for (const emp of employees) {
    if (emp.department.toString() !== targetDepartmentId.toString()) {
      throw createHttpError(
        400,
        'All team members must belong to the selected project department.'
      );
    }
  }

  return employees;
}

function assertManagerOwnsProject(project, user) {
  const userEmployeeId = getIdString(user.employee);
  const projectManagerId = getIdString(project.manager);

  if (!userEmployeeId || !projectManagerId || projectManagerId !== userEmployeeId) {
    throw createHttpError(403, 'Forbidden. You can only manage projects assigned to you.');
  }
}

function assertCanViewProject(project, user) {
  if (user.role === 'admin') {
    return;
  }

  const userEmployeeId = getIdString(user.employee);
  if (!userEmployeeId) {
    throw createHttpError(403, 'Forbidden. Employee profile is required.');
  }

  if (user.role === 'manager') {
    if (getIdString(project.manager) !== userEmployeeId) {
      throw createHttpError(403, 'Forbidden. You can only view projects assigned to you.');
    }
    return;
  }

  const isTeamMember = (project.teamMembers || []).some(
    (member) => getIdString(member) === userEmployeeId
  );

  if (!isTeamMember) {
    throw createHttpError(403, 'Forbidden. You can only view projects you are assigned to.');
  }
}

/**
 * POST /api/projects
 * Admin only: Create a project and optionally assign a manager and team members.
 */
async function createProject(req, res, next) {
  try {
    const {
      projectName,
      projectCode,
      description,
      startDate,
      endDate,
      status,
      priority,
      department,
      manager,
      teamMembers,
    } = req.body;

    if (!department || !mongoose.Types.ObjectId.isValid(department)) {
      return res.status(400).json({ message: 'A valid department ID is required.' });
    }

    const departmentDoc = await Department.findById(department);
    if (!departmentDoc) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    if (manager) {
      await validateManagerInDepartment(manager, department);
    }

    if (teamMembers !== undefined) {
      await validateTeamMembersInDepartment(teamMembers, department);
    }

    const project = await Project.create({
      projectName,
      projectCode,
      description,
      startDate,
      endDate: endDate || null,
      status,
      priority,
      department,
      manager: manager || null,
      teamMembers: teamMembers || [],
      createdBy: req.user._id,
    });

    const populated = await populateProjectQuery(Project.findById(project._id));

    return res.status(201).json({
      message: 'Project created successfully.',
      project: populated,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/projects
 * Admin only: View all projects (supports optional department, status, priority, search filters).
 */
async function getAllProjects(req, res, next) {
  try {
    const filter = {};

    if (req.query.department) {
      if (!mongoose.Types.ObjectId.isValid(req.query.department)) {
        return res.status(400).json({ message: 'Invalid department filter ID.' });
      }
      filter.department = req.query.department;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.priority) {
      filter.priority = req.query.priority;
    }

    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ projectName: regex }, { projectCode: regex }, { description: regex }];
    }

    const projects = await populateProjectQuery(
      Project.find(filter).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      count: projects.length,
      projects,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/projects/my-projects
 * Admin: all projects.
 * Manager: projects assigned to them as manager.
 * Employee: projects where they are in teamMembers.
 */
async function getMyProjects(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === 'manager') {
      filter.manager = req.user.employee;
    } else if (req.user.role === 'employee') {
      filter.teamMembers = req.user.employee;
    }

    const projects = await populateProjectQuery(
      Project.find(filter).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      count: projects.length,
      projects,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/projects/:id
 * Admin: any project.
 * Manager: only projects assigned to them.
 * Employee: only projects they are assigned to.
 */
async function getProjectById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    const project = await populateProjectQuery(Project.findById(id));
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    assertCanViewProject(project, req.user);

    return res.status(200).json({ project });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/projects/:id
 * Admin only: Update project details.
 */
async function updateProject(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    const {
      projectName,
      projectCode,
      description,
      startDate,
      endDate,
      status,
      priority,
      department,
      manager,
      teamMembers,
    } = req.body;

    const targetDepartment = department !== undefined ? department : project.department;

    if (department !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(department)) {
        return res.status(400).json({ message: 'Invalid department ID.' });
      }
      const departmentDoc = await Department.findById(department);
      if (!departmentDoc) {
        return res.status(404).json({ message: 'Department not found.' });
      }
    }

    const targetManager = manager !== undefined ? manager : project.manager;
    if (targetManager) {
      await validateManagerInDepartment(targetManager, targetDepartment);
    }

    const targetTeamMembers = teamMembers !== undefined ? teamMembers : project.teamMembers;
    if (targetTeamMembers && targetTeamMembers.length > 0) {
      await validateTeamMembersInDepartment(targetTeamMembers, targetDepartment);
    } else if (teamMembers !== undefined) {
      await validateTeamMembersInDepartment(teamMembers, targetDepartment);
    }

    if (projectName !== undefined) project.projectName = projectName;
    if (projectCode !== undefined) project.projectCode = projectCode;
    if (description !== undefined) project.description = description;
    if (startDate !== undefined) project.startDate = startDate;
    if (endDate !== undefined) project.endDate = endDate || null;
    if (status !== undefined) project.status = status;
    if (priority !== undefined) project.priority = priority;
    if (department !== undefined) project.department = department;
    if (manager !== undefined) project.manager = manager || null;
    if (teamMembers !== undefined) project.teamMembers = teamMembers;

    await project.save();

    const updatedProject = await populateProjectQuery(Project.findById(project._id));

    return res.status(200).json({
      message: 'Project updated successfully.',
      project: updatedProject,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/projects/:id
 * Admin only: Delete project.
 */
async function deleteProject(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    await project.deleteOne();

    return res.status(200).json({
      message: 'Project deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/projects/:id/assign-manager
 * Admin only: Assign or change the project manager (must belong to project department).
 */
async function assignProjectManager(req, res, next) {
  try {
    const { id } = req.params;
    const { manager } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    if (!manager) {
      return res.status(400).json({ message: 'Manager employee ID is required.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    await validateManagerInDepartment(manager, project.department);

    project.manager = manager;
    await project.save();

    const updatedProject = await populateProjectQuery(Project.findById(project._id));

    return res.status(200).json({
      message: 'Project manager assigned successfully.',
      project: updatedProject,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/projects/:id/team
 * Admin or assigned Manager: View project team members and manager.
 */
async function getProjectTeam(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    const project = await populateProjectQuery(Project.findById(id));
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    if (req.user.role === 'manager') {
      assertManagerOwnsProject(project, req.user);
    }

    return res.status(200).json({
      projectId: project._id,
      projectName: project.projectName,
      manager: project.manager,
      count: project.teamMembers.length,
      teamMembers: project.teamMembers,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/projects/:id/team
 * Manager only (assigned to the project): Add one or more direct-report employees
 * belonging to the project's department without duplicate assignments.
 */
async function addTeamMembers(req, res, next) {
  try {
    const { id } = req.params;
    const { employeeId, employeeIds } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    assertManagerOwnsProject(project, req.user);

    const incomingIds = Array.isArray(employeeIds)
      ? employeeIds
      : employeeId
        ? [employeeId]
        : [];

    if (incomingIds.length === 0) {
      return res.status(400).json({
        message: 'Provide employeeId or employeeIds to add to the project team.',
      });
    }

    const employees = await validateTeamMembersInDepartment(incomingIds, project.department);
    const currentManagerId = getIdString(req.user.employee);

    for (const emp of employees) {
      if (!emp.manager || emp.manager.toString() !== currentManagerId) {
        return res.status(403).json({
          message: 'Forbidden. A manager can add only employees who report directly to them.',
        });
      }
    }

    const existingSet = new Set(project.teamMembers.map((memberId) => memberId.toString()));
    const duplicates = incomingIds.filter((empId) => existingSet.has(String(empId)));

    if (duplicates.length > 0) {
      return res.status(409).json({
        message: 'Duplicate team-member assignment is not allowed; employee is already on this project.',
      });
    }

    project.teamMembers.push(...incomingIds);
    await project.save();

    const updatedProject = await populateProjectQuery(Project.findById(project._id));

    return res.status(200).json({
      message: 'Team member(s) added to project successfully.',
      project: updatedProject,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/projects/:id/team/:employeeId
 * Manager only (assigned to the project): Remove an employee from the project team.
 */
async function removeTeamMember(req, res, next) {
  try {
    const { id, employeeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    if (!mongoose.Types.ObjectId.isValid(employeeId)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    assertManagerOwnsProject(project, req.user);

    const existingIndex = project.teamMembers.findIndex(
      (memberId) => memberId.toString() === employeeId
    );

    if (existingIndex === -1) {
      return res.status(404).json({
        message: 'Employee is not assigned to this project.',
      });
    }

    project.teamMembers.splice(existingIndex, 1);
    await project.save();

    const updatedProject = await populateProjectQuery(Project.findById(project._id));

    return res.status(200).json({
      message: 'Team member removed from project successfully.',
      project: updatedProject,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * PATCH /api/projects/:id/status
 * Admin (any project) or assigned Manager: Update project status.
 */
async function updateProjectStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid project ID.' });
    }

    if (!status) {
      return res.status(400).json({ message: 'Project status is required.' });
    }

    const project = await Project.findById(id);
    if (!project) {
      return res.status(404).json({ message: 'Project not found.' });
    }

    if (req.user.role === 'manager') {
      assertManagerOwnsProject(project, req.user);
    }

    project.status = status;
    await project.save();

    const updatedProject = await populateProjectQuery(Project.findById(project._id));

    return res.status(200).json({
      message: 'Project status updated successfully.',
      project: updatedProject,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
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
};
