const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');
const connectDB = require('./src/db/db');
const User = require('./src/models/User');
const Employee = require('./src/models/Employee');
const Department = require('./src/models/Department');

const COMPANY_DOMAIN = 'nityasolutions.in';

async function seedDatabase() {
  try {
    await connectDB();

    // Clear existing data so seeding is idempotent and clean
    await User.deleteMany({});
    await Employee.deleteMany({});
    await Department.deleteMany({});

    // 1. Create Departments (managers will be assigned after manager Employee records exist)
    const departmentsData = [
      {
        name: 'Engineering',
        description: 'Software engineering, architecture, and platform reliability.',
      },
      {
        name: 'Human Resources',
        description: 'Talent acquisition, onboarding, and employee engagement.',
      },
      {
        name: 'Sales & Marketing',
        description: 'Enterprise sales, partnerships, and brand growth.',
      },
      {
        name: 'Finance',
        description: 'Accounting, payroll operations, and financial planning.',
      },
    ];

    const createdDepartments = await Department.create(departmentsData);
    const deptByName = Object.fromEntries(createdDepartments.map((d) => [d.name, d]));

    // 2. Create Top-Level Department Managers
    const managersInput = [
      {
        employeeId: 'EMP001',
        firstName: 'Rahul',
        lastName: 'Sharma',
        email: `rahul.sharma@${COMPANY_DOMAIN}`,
        phone: '+91-9876543210',
        designation: 'Engineering Manager',
        department: deptByName['Engineering']._id,
        manager: null,
        joiningDate: new Date('2022-03-15'),
        status: 'Active',
      },
      {
        employeeId: 'EMP002',
        firstName: 'Priya',
        lastName: 'Nair',
        email: `priya.nair@${COMPANY_DOMAIN}`,
        phone: '+91-9876543211',
        designation: 'HR Manager',
        department: deptByName['Human Resources']._id,
        manager: null,
        joiningDate: new Date('2022-06-01'),
        status: 'Active',
      },
      {
        employeeId: 'EMP003',
        firstName: 'Vikram',
        lastName: 'Reddy',
        email: `vikram.reddy@${COMPANY_DOMAIN}`,
        phone: '+91-9876543212',
        designation: 'Sales Manager',
        department: deptByName['Sales & Marketing']._id,
        manager: null,
        joiningDate: new Date('2023-01-10'),
        status: 'Active',
      },
      {
        employeeId: 'EMP004',
        firstName: 'Ananya',
        lastName: 'Iyer',
        email: `ananya.iyer@${COMPANY_DOMAIN}`,
        phone: '+91-9876543213',
        designation: 'Finance Manager',
        department: deptByName['Finance']._id,
        manager: null,
        joiningDate: new Date('2022-11-20'),
        status: 'Active',
      },
    ];

    const createdManagers = await Employee.create(managersInput);
    const managerByEmpId = Object.fromEntries(createdManagers.map((m) => [m.employeeId, m]));

    // 3. Assign each Department's manager (validated by Department pre-save hook)
    deptByName['Engineering'].manager = managerByEmpId['EMP001']._id;
    deptByName['Human Resources'].manager = managerByEmpId['EMP002']._id;
    deptByName['Sales & Marketing'].manager = managerByEmpId['EMP003']._id;
    deptByName['Finance'].manager = managerByEmpId['EMP004']._id;

    await Promise.all(createdDepartments.map((dept) => dept.save()));

    // 4. Create Employees reporting to their Department Managers
    const employeesInput = [
      {
        employeeId: 'EMP005',
        firstName: 'Arjun',
        lastName: 'Mehta',
        email: `arjun.mehta@${COMPANY_DOMAIN}`,
        phone: '+91-9876543214',
        designation: 'Senior Software Engineer',
        department: deptByName['Engineering']._id,
        manager: managerByEmpId['EMP001']._id,
        joiningDate: new Date('2023-05-08'),
        status: 'Active',
      },
      {
        employeeId: 'EMP006',
        firstName: 'Sneha',
        lastName: 'Kapoor',
        email: `sneha.kapoor@${COMPANY_DOMAIN}`,
        phone: '+91-9876543215',
        designation: 'Backend Developer',
        department: deptByName['Engineering']._id,
        manager: managerByEmpId['EMP001']._id,
        joiningDate: new Date('2024-02-12'),
        status: 'Active',
      },
      {
        employeeId: 'EMP007',
        firstName: 'Karthik',
        lastName: 'Verma',
        email: `karthik.verma@${COMPANY_DOMAIN}`,
        phone: '+91-9876543216',
        designation: 'QA Engineer',
        department: deptByName['Engineering']._id,
        manager: managerByEmpId['EMP001']._id,
        joiningDate: new Date('2023-09-01'),
        status: 'Inactive',
      },
      {
        employeeId: 'EMP008',
        firstName: 'Meera',
        lastName: 'Joshi',
        email: `meera.joshi@${COMPANY_DOMAIN}`,
        phone: '+91-9876543217',
        designation: 'Talent Acquisition Specialist',
        department: deptByName['Human Resources']._id,
        manager: managerByEmpId['EMP002']._id,
        joiningDate: new Date('2024-04-01'),
        status: 'Active',
      },
      {
        employeeId: 'EMP009',
        firstName: 'Rohan',
        lastName: 'Gupta',
        email: `rohan.gupta@${COMPANY_DOMAIN}`,
        phone: '+91-9876543218',
        designation: 'Business Development Executive',
        department: deptByName['Sales & Marketing']._id,
        manager: managerByEmpId['EMP003']._id,
        joiningDate: new Date('2024-07-15'),
        status: 'Active',
      },
      {
        employeeId: 'EMP010',
        firstName: 'Divya',
        lastName: 'Patel',
        email: `divya.patel@${COMPANY_DOMAIN}`,
        phone: '+91-9876543219',
        designation: 'Financial Analyst',
        department: deptByName['Finance']._id,
        manager: managerByEmpId['EMP004']._id,
        joiningDate: new Date('2024-08-19'),
        status: 'Active',
      },
    ];

    const createdEmployees = await Employee.create(employeesInput);

    // 5. Create User Accounts (Admin + Managers + Employees) using User.create so passwords hash
    const usersInput = [
      {
        name: 'System Admin',
        email: `admin@${COMPANY_DOMAIN}`,
        password: 'Password@123',
        role: 'admin',
        employee: null,
      },
      ...createdManagers.map((mgr) => ({
        name: `${mgr.firstName} ${mgr.lastName}`,
        email: mgr.email,
        password: 'Password@123',
        role: 'manager',
        employee: mgr._id,
      })),
      ...createdEmployees.map((emp) => ({
        name: `${emp.firstName} ${emp.lastName}`,
        email: emp.email,
        password: 'Password@123',
        role: 'employee',
        employee: emp._id,
      })),
    ];

    const createdUsers = await User.create(usersInput);

    console.log('Seed completed successfully:');
    console.log(`- Departments: ${createdDepartments.length}`);
    console.log(`- Employees (including managers): ${createdManagers.length + createdEmployees.length}`);
    console.log(`- Users: ${createdUsers.length}`);
    console.log('Default password for all seeded users: Password@123');
  } catch (error) {
    console.error('Database seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDatabase();
