const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Employee = require('../models/Employee');
const Department = require('../models/Department');

function generateToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );
}

/**
 * POST /api/auth/create-admin
 * Initial setup endpoint to create the first Admin account.
 */
async function createAdmin(req, res, next) {
  try {
    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      return res.status(403).json({
        message: 'Admin account already exists. Initial setup is already completed.',
      });
    }

    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Name, email, and password are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        message: 'A user with this email already exists.',
      });
    }

    const admin = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: 'admin',
    });

    const token = generateToken(admin);

    return res.status(201).json({
      message: 'Admin account created successfully.',
      token,
      user: admin,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * POST /api/auth/register
 * Public employee self-registration.
 * Links to an existing unlinked Employee by email/employeeId or creates a new Employee record.
 */
async function registerEmployee(req, res, next) {
  let createdEmployee = null;

  try {
    const {
      name,
      email,
      password,
      role,
      employeeId,
      firstName,
      lastName,
      phone,
      designation,
      department,
      manager,
      joiningDate,
    } = req.body;

    if (role && role !== 'employee') {
      return res.status(403).json({
        message: 'Only employee self-registration is allowed.',
      });
    }

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        message: 'A user with this email already exists.',
      });
    }

    const employeeLookup = [{ email: normalizedEmail }];
    if (employeeId) {
      employeeLookup.push({ employeeId: String(employeeId).trim() });
    }

    let employeeRecord = await Employee.findOne({ $or: employeeLookup });

    if (employeeRecord) {
      const alreadyLinked = await User.findOne({ employee: employeeRecord._id });
      if (alreadyLinked) {
        return res.status(409).json({
          message: 'An account is already registered for this employee.',
        });
      }
    } else {
      if (!employeeId || !firstName || !lastName || !designation || !department || !joiningDate) {
        return res.status(400).json({
          message:
            'Employee details (employeeId, firstName, lastName, designation, department, joiningDate) are required for new employee registration.',
        });
      }

      const deptExists = await Department.findById(department);
      if (!deptExists) {
        return res.status(404).json({
          message: 'Specified department does not exist.',
        });
      }

      if (manager) {
        const managerExists = await Employee.findById(manager);
        if (!managerExists) {
          return res.status(404).json({
            message: 'Specified manager does not exist.',
          });
        }
      }

      createdEmployee = await Employee.create({
        employeeId,
        firstName,
        lastName,
        email: normalizedEmail,
        phone,
        designation,
        department,
        manager: manager || null,
        joiningDate,
      });

      employeeRecord = createdEmployee;
    }

    const resolvedName =
      (name && name.trim()) || `${employeeRecord.firstName} ${employeeRecord.lastName}`;

    const user = await User.create({
      name: resolvedName,
      email: normalizedEmail,
      password,
      role: 'employee',
      employee: employeeRecord._id,
    });

    const token = generateToken(user);

    return res.status(201).json({
      message: 'Employee registered successfully.',
      token,
      user,
      employee: employeeRecord,
    });
  } catch (error) {
    if (createdEmployee) {
      await Employee.findByIdAndDelete(createdEmployee._id).catch(() => {});
    }
    return next(error);
  }
}

/**
 * POST /api/auth/login
 * Authenticates admin, manager, or employee and returns a JWT.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() })
      .select('+password')
      .populate({
        path: 'employee',
        populate: {
          path: 'department manager',
          select: 'name employeeId firstName lastName email designation',
        },
      });

    if (!user) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      message: 'Login successful.',
      token,
      user,
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's details.
 */
async function getMe(req, res, next) {
  try {
    const user = await User.findById(req.user._id).populate({
      path: 'employee',
      populate: {
        path: 'department manager',
        select: 'name employeeId firstName lastName email designation',
      },
    });

    if (!user) {
      return res.status(404).json({
        message: 'User not found.',
      });
    }

    return res.status(200).json({ user });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createAdmin,
  registerEmployee,
  login,
  getMe,
};
