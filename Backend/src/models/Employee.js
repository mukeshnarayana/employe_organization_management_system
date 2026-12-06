const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES = ['Active', 'Inactive'];

const employeeSchema = new mongoose.Schema(
  {
    employeeId: {
      type: String,
      required: [true, 'Employee ID is required'],
      unique: true,
      trim: true,
    },
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
      minlength: [2, 'First name must be at least 2 characters long'],
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
      minlength: [1, 'Last name must be at least 1 character long'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [EMAIL_REGEX, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator: function (value) {
          if (value === undefined || value === null || value === '') {
            return true;
          }
          if (!/^\+?[\d\s\-()]+$/.test(value)) {
            return false;
          }
          const digits = value.replace(/\D/g, '');
          return digits.length >= 7 && digits.length <= 15;
        },
        message: 'Please provide a valid phone number (7 to 15 digits)',
      },
    },
    designation: {
      type: String,
      required: [true, 'Designation is required'],
      trim: true,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      required: [true, 'Department is required'],
    },
    manager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      default: null,
      validate: {
        validator: function (value) {
          if (!value) {
            return true;
          }
          const currentEmployeeId =
            this._id || (typeof this.getQuery === 'function' && this.getQuery()._id);
          if (!currentEmployeeId) {
            return true;
          }
          return value.toString() !== currentEmployeeId.toString();
        },
        message: 'An employee cannot be their own manager',
      },
    },
    joiningDate: {
      type: Date,
      required: [true, 'Joining date is required'],
      validate: {
        validator: function (value) {
          if (!value) {
            return true;
          }
          return value <= new Date();
        },
        message: 'Joining date cannot be in the future',
      },
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'Status must be Active or Inactive',
      },
      default: 'Active',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for frequently queried organization and search fields
employeeSchema.index({ department: 1 });
employeeSchema.index({ manager: 1 });
employeeSchema.index({ status: 1 });
employeeSchema.index({ firstName: 1, lastName: 1 });

module.exports = mongoose.model('Employee', employeeSchema);
