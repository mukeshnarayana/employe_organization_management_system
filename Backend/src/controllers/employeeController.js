const mongoose = require('mongoose');
const Employee = require('../models/Employee');
const Department = require('../models/Department');
const User = require('../models/User');
const Project = require('../models/Project');

/**
 * POST /api/employees
 * Admin only: Create an Employee or Manager record (and optional linked User account).
 */
async function createEmployee(req, res, next) {
  let createdEmployee = null;

  try {
    const {
      employeeId,
      firstName,
      lastName,
      email,
      phone,
      designation,
      department,
      manager,
      joiningDate,
      status,
      role,
      password,
    } = req.body;

    if (!department || !mongoose.Types.ObjectId.isValid(department)) {
      return res.status(400).json({ message: 'A valid department ID is required.' });
    }

    const departmentDoc = await Department.findById(department);
    if (!departmentDoc) {
      return res.status(404).json({ message: 'Department not found.' });
    }

    if (manager) {
      if (!mongoose.Types.ObjectId.isValid(manager)) {
        return res.status(400).json({ message: 'Invalid manager ID.' });
      }
      const managerDoc = await Employee.findById(manager);
      if (!managerDoc) {
        return res.status(404).json({ message: 'Assigned manager employee not found.' });
      }
    }

    const targetRole = role || 'employee';
    if (targetRole !== 'employee' && targetRole !== 'manager') {
      return res.status(400).json({
        message: 'Role for an employee account must be either employee or manager.',
      });
    }

    if (password && email) {
      const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
      if (existingUser) {
        return res.status(409).json({
          message: 'A user account with this email already exists.',
        });
      }
    }

    createdEmployee = await Employee.create({
      employeeId,
      firstName,
      lastName,
      email,
      phone,
      designation,
      department,
      manager: manager || null,
      joiningDate,
      status,
    });

    let createdUser = null;
    if (password) {
      createdUser = await User.create({
        name: `${createdEmployee.firstName} ${createdEmployee.lastName}`,
        email: createdEmployee.email,
        password,
        role: targetRole,
        employee: createdEmployee._id,
      });
    }

    const populatedEmployee = await Employee.findById(createdEmployee._id)
      .populate('department', 'name description')
      .populate('manager', 'employeeId firstName lastName email designation');

    return res.status(201).json({
      message: 'Employee created successfully.',
      employee: populatedEmployee,
      ...(createdUser ? { user: createdUser } : {}),
    });
  } catch (error) {
    if (createdEmployee) {
      await Employee.findByIdAndDelete(createdEmployee._id).catch(() => {});
    }
    return next(error);
  }
}

/**
 * GET /api/employees
 * Admin: gets all employees (with optional filters).
 * Manager: gets their own team (direct reports) and own profile.
 */
async function getEmployees(req, res, next) {
  try {
    const filter = {};

    if (req.user.role === 'manager') {
      filter.$or = [{ manager: req.user.employee }, { _id: req.user.employee }];
    }

    if (req.query.department) {
      if (!mongoose.Types.ObjectId.isValid(req.query.department)) {
        return res.status(400).json({ message: 'Invalid department filter ID.' });
      }
      filter.department = req.query.department;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    if (req.query.search) {
      const regex = new RegExp(req.query.search.trim(), 'i');
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { employeeId: regex },
          { firstName: regex },
          { lastName: regex },
          { email: regex },
          { designation: regex },
        ],
      });
    }

    const employees = await Employee.find(filter)
      .populate('department', 'name')
      .populate('manager', 'employeeId firstName lastName email designation')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: employees.length,
      employees,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/employees/:id
 * Admin: any employee.
 * Manager: own profile or direct reports only.
 * Employee: own profile only.
 */
async function getEmployeeById(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await Employee.findById(id)
      .populate('department', 'name description')
      .populate('manager', 'employeeId firstName lastName email designation');

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    if (req.user.role === 'employee') {
      if (!req.user.employee || employee._id.toString() !== req.user.employee.toString()) {
        return res.status(403).json({
          message: 'Forbidden. You can only view your own employee profile.',
        });
      }
    } else if (req.user.role === 'manager') {
      const managerEmployeeId = req.user.employee ? req.user.employee.toString() : null;
      const isSelf = managerEmployeeId && employee._id.toString() === managerEmployeeId;
      const isDirectReport =
        managerEmployeeId &&
        employee.manager &&
        employee.manager._id.toString() === managerEmployeeId;

      if (!isSelf && !isDirectReport) {
        return res.status(403).json({
          message: 'Forbidden. You can only view your own profile or your direct reports.',
        });
      }
    }

    return res.status(200).json({ employee });
  } catch (error) {
    return next(error);
  }
}

/**
 * PUT /api/employees/:id
 * Admin only: Update employee details (and sync email/name/role on linked user if present).
 */
async function updateEmployee(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    const {
      employeeId,
      firstName,
      lastName,
      email,
      phone,
      designation,
      department,
      manager,
      joiningDate,
      status,
      role,
    } = req.body;

    if (department !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(department)) {
        return res.status(400).json({ message: 'Invalid department ID.' });
      }
      const departmentDoc = await Department.findById(department);
      if (!departmentDoc) {
        return res.status(404).json({ message: 'Department not found.' });
      }
      employee.department = department;
    }

    if (manager !== undefined) {
      if (manager === null || manager === '') {
        employee.manager = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(manager)) {
          return res.status(400).json({ message: 'Invalid manager ID.' });
        }
        const managerDoc = await Employee.findById(manager);
        if (!managerDoc) {
          return res.status(404).json({ message: 'Assigned manager employee not found.' });
        }
        employee.manager = manager;
      }
    }

    if (role !== undefined && role !== 'employee' && role !== 'manager') {
      return res.status(400).json({
        message: 'Linked user role must be either employee or manager.',
      });
    }

    if (employeeId !== undefined) employee.employeeId = employeeId;
    if (firstName !== undefined) employee.firstName = firstName;
    if (lastName !== undefined) employee.lastName = lastName;
    if (email !== undefined) employee.email = email;
    if (phone !== undefined) employee.phone = phone;
    if (designation !== undefined) employee.designation = designation;
    if (joiningDate !== undefined) employee.joiningDate = joiningDate;
    if (status !== undefined) employee.status = status;

    await employee.save();

    const linkedUser = await User.findOne({ employee: employee._id });
    if (linkedUser) {
      if (email !== undefined) linkedUser.email = employee.email;
      if (firstName !== undefined || lastName !== undefined) {
        linkedUser.name = `${employee.firstName} ${employee.lastName}`;
      }
      if (role !== undefined) linkedUser.role = role;
      await linkedUser.save();
    }

    const updatedEmployee = await Employee.findById(employee._id)
      .populate('department', 'name description')
      .populate('manager', 'employeeId firstName lastName email designation');

    return res.status(200).json({
      message: 'Employee updated successfully.',
      employee: updatedEmployee,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * DELETE /api/employees/:id
 * Admin only: Delete employee and linked user account.
 */
async function deleteEmployee(req, res, next) {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid employee ID.' });
    }

    const employee = await Employee.findById(id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found.' });
    }

    await Promise.all([
      User.findOneAndDelete({ employee: employee._id }),
      Employee.updateMany({ manager: employee._id }, { $set: { manager: null } }),
      Department.updateMany({ manager: employee._id }, { $set: { manager: null } }),
      Project.updateMany({ manager: employee._id }, { $set: { manager: null } }),
      Project.updateMany(
        { teamMembers: employee._id },
        { $pull: { teamMembers: employee._id } }
      ),
    ]);

    await employee.deleteOne();

    return res.status(200).json({
      message: 'Employee and linked user account deleted successfully.',
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};
