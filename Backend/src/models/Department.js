const mongoose = require('mongoose');

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: [200, 'Description cannot exceed 200 characters'],
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Index for looking up departments managed by a specific employee
departmentSchema.index({ manager: 1 });

function buildManagerValidationError(message) {
  const error = new mongoose.Error.ValidationError();
  error.addError(
    'manager',
    new mongoose.Error.ValidatorError({
      path: 'manager',
      message,
    })
  );
  return error;
}

/**
 * Ensures an assigned department manager exists and belongs to this department.
 */
async function validateDepartmentManager(departmentId, managerId) {
  if (!managerId) {
    return;
  }

  const Employee = mongoose.model('Employee');
  const employee = await Employee.findById(managerId).select('department');

  if (!employee) {
    throw buildManagerValidationError('Assigned department manager does not exist');
  }

  if (!employee.department || employee.department.toString() !== departmentId.toString()) {
    throw buildManagerValidationError(
      'Department manager must be an employee belonging to this department'
    );
  }
}

departmentSchema.pre('save', async function () {
  if (!this.isModified('manager') || !this.manager) {
    return;
  }

  await validateDepartmentManager(this._id, this.manager);
});

departmentSchema.pre('findOneAndUpdate', async function () {
  const update = this.getUpdate() || {};
  const managerId = update.manager !== undefined ? update.manager : update.$set && update.$set.manager;

  if (!managerId) {
    return;
  }

  const query = this.getQuery() || {};
  let departmentId = query._id;

  if (!departmentId) {
    const doc = await this.model.findOne(query).select('_id');
    departmentId = doc && doc._id;
  }

  if (departmentId) {
    await validateDepartmentManager(departmentId, managerId);
  }
});

module.exports = mongoose.model('Department', departmentSchema);
