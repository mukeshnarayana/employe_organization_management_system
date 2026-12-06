const mongoose = require('mongoose');
const Department = require('../models/Department');
const Employee = require('../models/Employee');

/**
 * POST /api/departments
 * Admin only: Create a department.
 */
async function createDepartment(req, res, next) {
  try {
    const { name, description, manager } = req.body;

    if (manager) {
      if (!mongoose.Types.ObjectId.isValid(manager)) {
        return res.status(400).json({ message: 'Invalid manager ID.' });
      }
    }

    const department = await Department.create({
      name,
      description,
      manager: manager || null,
    });

    const populatedDepartment = await Department.findById(department._id).populate(
      'manager',
      'employeeId firstName lastName email designation'
    );

    return res.status(201).json({
      message: 'Department created successfully.',
      department: populatedDepartment,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/departments
 * Admin: all departments.
 * Manager / Employee: own department only.
 */
async function getDepartments(req, res, next) {
  try {
    const filter = {};

    if (req.user.role !== 'admin') {
      const currentEmployee = await Employee.findById(req.user.employee).select('department');
      if (!currentEmployee || !currentEmployee.department) {
        return res.status(200).json({ count: 0, departments: [] });
      }
      filter._id = currentEmployee.department;
    }

    const departments = await Department.find(filter)
      .populate('manager', 'employeeId firstName lastName email designation')
      .sort({ name: 1 });

    return res.status(200).json({
      count: departments.length,
      departments,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/departments/:id
 * Admin: any department.
 * Manager / Employee: own department only.
 */
async function getDepartmentById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid department ID.' });
    }

    if (req.user.role !== 'admin') {
      const currentEmployee = await Employee.findById(req.user.employee).select('department');
      if (
        !currentEmployee ||
        !currentEmployee.department ||
        currentEmployee.department.toString() !== id
      ) {
        return res.status(403).json({
          message: 'Forbidden. You can only view your own department.',
        });
      }
    }

    const department = await Department.findById(id).populate(
      'manager',
      'employeeId firstName lastName email designation'
    );

    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    return res.status(200).json({ department });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/departments/:id
 * Admin only: Update department details or assign department manager.
 */
async function updateDepartment(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid department ID.' });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    const { name, description, manager } = req.body;

    if (name !== undefined) department.name = name;
    if (description !== undefined) department.description = description;
    if (manager !== undefined) {
      if (manager === null || manager === '') {
        department.manager = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(manager)) {
          return res.status(400).json({ message: 'Invalid manager ID.' });
        }
        department.manager = manager;
      }
    }

    await department.save();

    const updatedDepartment = await Department.findById(department._id).populate(
      'manager',
      'employeeId firstName lastName email designation'
    );

    return res.status(200).json({
      message: 'Department updated successfully.',
      department: updatedDepartment,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/departments/:id
 * Admin only: Delete department (blocked if employees are still assigned to it).
 */
async function deleteDepartment(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid department ID.' });
    }

    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    const employeeCount = await Employee.countDocuments({ department: id });
    if (employeeCount > 0) {
      return res.status(400).json({
        message: 'Cannot delete department while employees are assigned to it.',
      });
    }

    await department.deleteOne();

    return res.status(200).json({
      message: 'Department deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
};
