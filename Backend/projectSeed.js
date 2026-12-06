const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const mongoose = require('mongoose');
const connectDB = require('./src/db/db');
const User = require('./src/models/User');
const Department = require('./src/models/Department');
const Employee = require('./src/models/Employee');
const Project = require('./src/models/Project');

async function seedProjects() {
  try {
    await connectDB();

    const adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      throw new Error('No admin user found. Please run "npm run seed" first.');
    }

    const departments = await Department.find();
    if (departments.length === 0) {
      throw new Error('No departments found. Please run "npm run seed" first.');
    }

    const employees = await Employee.find();
    if (employees.length === 0) {
      throw new Error('No employees found. Please run "npm run seed" first.');
    }

    const deptByName = Object.fromEntries(departments.map((d) => [d.name, d]));
    const empById = Object.fromEntries(employees.map((e) => [e.employeeId, e]));

    const findDeptEmployees = (deptId, managerId) =>
      employees
        .filter(
          (emp) =>
            emp.department &&
            emp.department.toString() === deptId.toString() &&
            (!managerId || (emp.manager && emp.manager.toString() === managerId.toString()))
        )
        .map((emp) => emp._id);

    const projectDefinitions = [
      {
        projectName: 'Employee Portal Modernization',
        projectCode: 'PRJ001',
        description:
          'Revamp the internal employee self-service portal with role-based dashboards and project tracking.',
        startDate: new Date('2026-01-15'),
        endDate: new Date('2026-06-30'),
        status: 'Active',
        priority: 'High',
        departmentName: 'Engineering',
        managerEmpId: 'EMP001',
        teamEmpIds: ['EMP005', 'EMP006'],
      },
      {
        projectName: 'Automated QA Regression Suite',
        projectCode: 'PRJ002',
        description:
          'Build end-to-end API and integration test automation pipelines for backend services.',
        startDate: new Date('2026-02-10'),
        endDate: new Date('2026-08-15'),
        status: 'Planning',
        priority: 'Medium',
        departmentName: 'Engineering',
        managerEmpId: 'EMP001',
        teamEmpIds: ['EMP005', 'EMP007'],
      },
      {
        projectName: 'Campus Onboarding Drive 2026',
        projectCode: 'PRJ003',
        description:
          'Coordinate technical interviews, background verification, and onboarding workflows for new hires.',
        startDate: new Date('2026-03-01'),
        endDate: new Date('2026-07-31'),
        status: 'Active',
        priority: 'High',
        departmentName: 'Human Resources',
        managerEmpId: 'EMP002',
        teamEmpIds: ['EMP008'],
      },
      {
        projectName: 'Q3 Enterprise Outreach Campaign',
        projectCode: 'PRJ004',
        description:
          'Expand enterprise B2B partnerships and lead generation across key regional accounts.',
        startDate: new Date('2026-04-01'),
        endDate: new Date('2026-09-30'),
        status: 'On Hold',
        priority: 'Medium',
        departmentName: 'Sales & Marketing',
        managerEmpId: 'EMP003',
        teamEmpIds: ['EMP009'],
      },
      {
        projectName: 'Annual Payroll & Tax Audit',
        projectCode: 'PRJ005',
        description:
          'Complete internal financial reconciliation, statutory filings, and annual payroll compliance audit.',
        startDate: new Date('2026-01-05'),
        endDate: new Date('2026-03-31'),
        status: 'Completed',
        priority: 'Low',
        departmentName: 'Finance',
        managerEmpId: 'EMP004',
        teamEmpIds: ['EMP010'],
      },
    ];

    const projectsToInsert = [];

    for (const def of projectDefinitions) {
      const dept = deptByName[def.departmentName] || departments[0];
      const preferredManager = empById[def.managerEmpId];
      const managerId =
        preferredManager && preferredManager.department.toString() === dept._id.toString()
          ? preferredManager._id
          : dept.manager || null;

      let teamMemberIds = def.teamEmpIds
        .map((code) => empById[code])
        .filter(
          (emp) =>
            emp &&
            emp.department.toString() === dept._id.toString() &&
            (!managerId || (emp.manager && emp.manager.toString() === managerId.toString()))
        )
        .map((emp) => emp._id);

      if (teamMemberIds.length === 0) {
        teamMemberIds = findDeptEmployees(dept._id, managerId);
      }

      projectsToInsert.push({
        projectName: def.projectName,
        projectCode: def.projectCode,
        description: def.description,
        startDate: def.startDate,
        endDate: def.endDate,
        status: def.status,
        priority: def.priority,
        department: dept._id,
        manager: managerId,
        teamMembers: teamMemberIds,
        createdBy: adminUser._id,
      });
    }

    await Project.deleteMany({});
    const createdProjects = await Project.create(projectsToInsert);

    console.log('Project seed completed successfully:');
    console.log(`- Projects uploaded: ${createdProjects.length}`);
    for (const proj of createdProjects) {
      console.log(`  • ${proj.projectCode}: ${proj.projectName} [${proj.status} | ${proj.priority}]`);
    }
  } catch (error) {
    console.error('Project seed failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedProjects();
