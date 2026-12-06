import { useEffect, useState } from 'react';
import api from '../api/axios';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';

const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'];
const PROJECT_PRIORITIES = ['Low', 'Medium', 'High'];

const EMPTY_EMPLOYEE_FORM = {
  employeeId: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  designation: '',
  department: '',
  manager: '',
  joiningDate: '',
  status: 'Active',
  role: 'employee',
  password: '',
};

const EMPTY_DEPARTMENT_FORM = {
  name: '',
  description: '',
  manager: '',
};

const EMPTY_PROJECT_FORM = {
  projectName: '',
  projectCode: '',
  description: '',
  startDate: '',
  endDate: '',
  status: 'Planning',
  priority: 'Medium',
  department: '',
  manager: '',
};

export default function AdminPortal() {
  const [activeTab, setActiveTab] = useState('employees');
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [search, setSearch] = useState('');

  // Form & editing states
  const [employeeForm, setEmployeeForm] = useState(EMPTY_EMPLOYEE_FORM);
  const [editingEmployeeId, setEditingEmployeeId] = useState(null);

  const [departmentForm, setDepartmentForm] = useState(EMPTY_DEPARTMENT_FORM);
  const [editingDepartmentId, setEditingDepartmentId] = useState(null);

  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT_FORM);
  const [editingProjectId, setEditingProjectId] = useState(null);

  const showMessage = (type, message) => {
    setFeedback({ type, message });
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, projRes] = await Promise.all([
        api.get('/employees'),
        api.get('/departments'),
        api.get('/projects'),
      ]);
      setEmployees(empRes.data.employees || []);
      setDepartments(deptRes.data.departments || []);
      setProjects(projRes.data.projects || []);
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // --- Employee Handlers ---
  const handleEmployeeSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    const payload = {
      employeeId: employeeForm.employeeId,
      firstName: employeeForm.firstName,
      lastName: employeeForm.lastName,
      email: employeeForm.email,
      phone: employeeForm.phone || undefined,
      designation: employeeForm.designation,
      department: employeeForm.department,
      manager: employeeForm.manager || null,
      joiningDate: employeeForm.joiningDate,
      status: employeeForm.status,
      role: employeeForm.role,
    };

    if (!editingEmployeeId && employeeForm.password) {
      payload.password = employeeForm.password;
    }

    try {
      if (editingEmployeeId) {
        await api.put(`/employees/${editingEmployeeId}`, payload);
        showMessage('success', 'Employee updated successfully.');
      } else {
        await api.post('/employees', payload);
        showMessage('success', 'Employee created successfully.');
      }
      setEmployeeForm(EMPTY_EMPLOYEE_FORM);
      setEditingEmployeeId(null);
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to save employee.');
    }
  };

  const startEditEmployee = (emp) => {
    setEditingEmployeeId(emp._id);
    setEmployeeForm({
      employeeId: emp.employeeId || '',
      firstName: emp.firstName || '',
      lastName: emp.lastName || '',
      email: emp.email || '',
      phone: emp.phone || '',
      designation: emp.designation || '',
      department: emp.department?._id || emp.department || '',
      manager: emp.manager?._id || emp.manager || '',
      joiningDate: emp.joiningDate ? emp.joiningDate.slice(0, 10) : '',
      status: emp.status || 'Active',
      role: 'employee',
      password: '',
    });
  };

  const handleDeleteEmployee = async (id) => {
    try {
      await api.delete(`/employees/${id}`);
      showMessage('success', 'Employee and linked user account deleted.');
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to delete employee.');
    }
  };

  // --- Department Handlers ---
  const handleDepartmentSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    const payload = {
      name: departmentForm.name,
      description: departmentForm.description || undefined,
      manager: editingDepartmentId ? departmentForm.manager || null : null,
    };

    try {
      if (editingDepartmentId) {
        await api.put(`/departments/${editingDepartmentId}`, payload);
        showMessage('success', 'Department updated successfully.');
      } else {
        await api.post('/departments', payload);
        showMessage('success', 'Department created successfully.');
      }
      setDepartmentForm(EMPTY_DEPARTMENT_FORM);
      setEditingDepartmentId(null);
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to save department.');
    }
  };

  const startEditDepartment = (dept) => {
    setEditingDepartmentId(dept._id);
    setDepartmentForm({
      name: dept.name || '',
      description: dept.description || '',
      manager: dept.manager?._id || dept.manager || '',
    });
  };

  const handleDeleteDepartment = async (id) => {
    try {
      await api.delete(`/departments/${id}`);
      showMessage('success', 'Department deleted successfully.');
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to delete department.');
    }
  };

  // --- Project Handlers ---
  const handleProjectSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', message: '' });

    const payload = {
      projectName: projectForm.projectName,
      projectCode: projectForm.projectCode,
      description: projectForm.description || undefined,
      startDate: projectForm.startDate,
      endDate: projectForm.endDate || null,
      status: projectForm.status,
      priority: projectForm.priority,
      department: projectForm.department,
      manager: projectForm.manager || null,
    };

    try {
      if (editingProjectId) {
        await api.put(`/projects/${editingProjectId}`, payload);
        showMessage('success', 'Project updated successfully.');
      } else {
        await api.post('/projects', payload);
        showMessage('success', 'Project created successfully.');
      }
      setProjectForm(EMPTY_PROJECT_FORM);
      setEditingProjectId(null);
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to save project.');
    }
  };

  const startEditProject = (proj) => {
    setEditingProjectId(proj._id);
    setProjectForm({
      projectName: proj.projectName || '',
      projectCode: proj.projectCode || '',
      description: proj.description || '',
      startDate: proj.startDate ? proj.startDate.slice(0, 10) : '',
      endDate: proj.endDate ? proj.endDate.slice(0, 10) : '',
      status: proj.status || 'Planning',
      priority: proj.priority || 'Medium',
      department: proj.department?._id || proj.department || '',
      manager: proj.manager?._id || proj.manager || '',
    });
  };

  const handleAssignProjectManager = async (projectId, managerId) => {
    if (!managerId) return;
    try {
      await api.patch(`/projects/${projectId}/assign-manager`, { manager: managerId });
      showMessage('success', 'Project manager updated.');
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to assign manager.');
    }
  };

  const handleProjectStatusChange = async (projectId, status) => {
    try {
      await api.patch(`/projects/${projectId}/status`, { status });
      showMessage('success', 'Project status updated.');
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDeleteProject = async (id) => {
    try {
      await api.delete(`/projects/${id}`);
      showMessage('success', 'Project deleted successfully.');
      await fetchAllData();
    } catch (err) {
      showMessage('error', err.response?.data?.message || 'Failed to delete project.');
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const q = search.toLowerCase();
    return (
      !q ||
      emp.employeeId?.toLowerCase().includes(q) ||
      emp.firstName?.toLowerCase().includes(q) ||
      emp.lastName?.toLowerCase().includes(q) ||
      emp.email?.toLowerCase().includes(q) ||
      emp.designation?.toLowerCase().includes(q)
    );
  });

  const employeesInDept = (deptId) =>
    employees.filter((emp) => (emp.department?._id || emp.department) === deptId);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar title="Admin Portal" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Total Employees</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{employees.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Departments</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{departments.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Total Projects</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{projects.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Active Projects</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">
              {projects.filter((p) => p.status === 'Active').length}
            </p>
          </div>
        </div>

        {/* Feedback Banner */}
        {feedback.message && (
          <div
            className={`p-3.5 rounded-lg text-sm border ${
              feedback.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-700'
                : 'bg-emerald-50 border-emerald-200 text-emerald-700'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-2 border-b border-slate-200">
          {['employees', 'departments', 'projects'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2.5 text-sm font-semibold capitalize border-b-2 transition cursor-pointer ${
                activeTab === tab
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading data...</p>
        ) : (
          <>
            {/* EMPLOYEES TAB */}
            {activeTab === 'employees' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleEmployeeSubmit}
                  className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingEmployeeId ? 'Edit Employee' : 'Add Employee / Manager'}
                    </h2>
                    {editingEmployeeId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEmployeeId(null);
                          setEmployeeForm(EMPTY_EMPLOYEE_FORM);
                        }}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <input
                      type="text"
                      placeholder="Employee ID (EMP011)"
                      required
                      value={employeeForm.employeeId}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, employeeId: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="First Name"
                      required
                      value={employeeForm.firstName}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, firstName: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Last Name"
                      required
                      value={employeeForm.lastName}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, lastName: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="email"
                      placeholder="Email (@nityasolutions.in)"
                      required
                      value={employeeForm.email}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, email: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Phone (+91-9876543210)"
                      value={employeeForm.phone}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, phone: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Designation"
                      required
                      value={employeeForm.designation}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, designation: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <select
                      required
                      value={employeeForm.department}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, department: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={employeeForm.manager}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, manager: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">No Manager (Top-level)</option>
                      {employees
                        .filter((emp) => emp._id !== editingEmployeeId)
                        .map((emp) => (
                          <option key={emp._id} value={emp._id}>
                            {emp.employeeId} - {emp.firstName} {emp.lastName}
                          </option>
                        ))}
                    </select>
                    <input
                      type="date"
                      required
                      value={employeeForm.joiningDate}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, joiningDate: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <select
                      value={employeeForm.status}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, status: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                    <select
                      value={employeeForm.role}
                      onChange={(e) =>
                        setEmployeeForm({ ...employeeForm, role: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="employee">Role: Employee</option>
                      <option value="manager">Role: Manager</option>
                    </select>
                    {!editingEmployeeId && (
                      <input
                        type="password"
                        placeholder="Login Password (optional)"
                        value={employeeForm.password}
                        onChange={(e) =>
                          setEmployeeForm({ ...employeeForm, password: e.target.value })
                        }
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    {editingEmployeeId ? 'Update Employee' : 'Create Employee'}
                  </button>
                </form>

                <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      All Employees ({filteredEmployees.length})
                    </h3>
                    <input
                      type="text"
                      placeholder="Search by ID, name, email, role..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm w-full sm:w-64"
                    />
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Designation</th>
                          <th className="px-4 py-3">Department</th>
                          <th className="px-4 py-3">Manager</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {filteredEmployees.map((emp) => (
                          <tr key={emp._id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium">{emp.employeeId}</td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-900">
                                {emp.firstName} {emp.lastName}
                              </p>
                              <p className="text-xs text-slate-500">{emp.email}</p>
                            </td>
                            <td className="px-4 py-3">{emp.designation}</td>
                            <td className="px-4 py-3">{emp.department?.name || '—'}</td>
                            <td className="px-4 py-3">
                              {emp.manager
                                ? `${emp.manager.firstName} ${emp.manager.lastName}`
                                : 'Top-level'}
                            </td>
                            <td className="px-4 py-3">
                              <StatusBadge value={emp.status} />
                            </td>
                            <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                              <button
                                onClick={() => startEditEmployee(emp)}
                                className="text-indigo-600 hover:underline font-medium cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => handleDeleteEmployee(emp._id)}
                                className="text-rose-600 hover:underline font-medium cursor-pointer"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* DEPARTMENTS TAB */}
            {activeTab === 'departments' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleDepartmentSubmit}
                  className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingDepartmentId ? 'Edit Department' : 'Create Department'}
                    </h2>
                    {editingDepartmentId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingDepartmentId(null);
                          setDepartmentForm(EMPTY_DEPARTMENT_FORM);
                        }}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <input
                      type="text"
                      placeholder="Department Name"
                      required
                      value={departmentForm.name}
                      onChange={(e) =>
                        setDepartmentForm({ ...departmentForm, name: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description (max 200 chars)"
                      maxLength={200}
                      value={departmentForm.description}
                      onChange={(e) =>
                        setDepartmentForm({ ...departmentForm, description: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    {editingDepartmentId && (
                      <select
                        value={departmentForm.manager}
                        onChange={(e) =>
                          setDepartmentForm({ ...departmentForm, manager: e.target.value })
                        }
                        className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                      >
                        <option value="">No Department Manager</option>
                        {employeesInDept(editingDepartmentId).map((emp) => (
                          <option key={emp._id} value={emp._id}>
                            {emp.employeeId} - {emp.firstName} {emp.lastName}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    {editingDepartmentId ? 'Update Department' : 'Create Department'}
                  </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {departments.map((dept) => (
                    <div
                      key={dept._id}
                      className="bg-white p-5 rounded-xl border border-slate-200 flex flex-col justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-slate-900">{dept.name}</h3>
                          <span className="text-xs text-slate-500">
                            {employeesInDept(dept._id).length} employees
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 mt-1">
                          {dept.description || 'No description provided.'}
                        </p>
                        <p className="text-xs text-slate-500 mt-3">
                          Manager:{' '}
                          <span className="font-medium text-slate-800">
                            {dept.manager
                              ? `${dept.manager.firstName} ${dept.manager.lastName} (${dept.manager.employeeId})`
                              : 'Unassigned'}
                          </span>
                        </p>
                      </div>

                      <div className="flex gap-3 pt-3 border-t border-slate-100 text-sm">
                        <button
                          onClick={() => startEditDepartment(dept)}
                          className="text-indigo-600 hover:underline font-medium cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeleteDepartment(dept._id)}
                          className="text-rose-600 hover:underline font-medium cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* PROJECTS TAB */}
            {activeTab === 'projects' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleProjectSubmit}
                  className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-slate-900">
                      {editingProjectId ? 'Edit Project' : 'Create Project'}
                    </h2>
                    {editingProjectId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProjectId(null);
                          setProjectForm(EMPTY_PROJECT_FORM);
                        }}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <input
                      type="text"
                      placeholder="Project Name"
                      required
                      value={projectForm.projectName}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, projectName: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Project Code (PRJ006)"
                      required
                      value={projectForm.projectCode}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, projectCode: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <select
                      required
                      value={projectForm.department}
                      onChange={(e) =>
                        setProjectForm({
                          ...projectForm,
                          department: e.target.value,
                          manager: '',
                        })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">Select Department</option>
                      {departments.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={projectForm.manager}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, manager: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">Assign Manager (optional)</option>
                      {employeesInDept(projectForm.department).map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.employeeId} - {emp.firstName} {emp.lastName}
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      required
                      value={projectForm.startDate}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, startDate: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <input
                      type="date"
                      value={projectForm.endDate}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, endDate: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                    <select
                      value={projectForm.status}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, status: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {PROJECT_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                    <select
                      value={projectForm.priority}
                      onChange={(e) =>
                        setProjectForm({ ...projectForm, priority: e.target.value })
                      }
                      className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      {PROJECT_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  <textarea
                    rows={2}
                    placeholder="Project description..."
                    value={projectForm.description}
                    onChange={(e) =>
                      setProjectForm({ ...projectForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />

                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg cursor-pointer"
                  >
                    {editingProjectId ? 'Update Project' : 'Create Project'}
                  </button>
                </form>

                <div className="space-y-4">
                  {projects.map((proj) => {
                    const deptId = proj.department?._id || proj.department;
                    const deptEmployees = employeesInDept(deptId);

                    return (
                      <div
                        key={proj._id}
                        className="bg-white p-5 rounded-xl border border-slate-200 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                                {proj.projectCode}
                              </span>
                              <h3 className="font-bold text-slate-900">{proj.projectName}</h3>
                              <StatusBadge value={proj.status} />
                              <StatusBadge value={proj.priority} />
                            </div>
                            <p className="text-sm text-slate-600 mt-1">
                              {proj.description || 'No description'}
                            </p>
                          </div>

                          <div className="flex items-center gap-3 text-sm">
                            <button
                              onClick={() => startEditProject(proj)}
                              className="text-indigo-600 hover:underline font-medium cursor-pointer"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteProject(proj._id)}
                              className="text-rose-600 hover:underline font-medium cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-sm">
                          <div>
                            <span className="text-xs text-slate-500 block">Department & Team</span>
                            <span className="font-medium text-slate-800">
                              {proj.department?.name || '—'} ({proj.teamMembers?.length || 0}{' '}
                              members)
                            </span>
                          </div>

                          <div>
                            <label className="text-xs text-slate-500 block mb-1">
                              Assigned Manager
                            </label>
                            <select
                              value={proj.manager?._id || ''}
                              onChange={(e) =>
                                handleAssignProjectManager(proj._id, e.target.value)
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                            >
                              <option value="">Select Manager</option>
                              {deptEmployees.map((emp) => (
                                <option key={emp._id} value={emp._id}>
                                  {emp.employeeId} - {emp.firstName} {emp.lastName}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="text-xs text-slate-500 block mb-1">
                              Project Status
                            </label>
                            <select
                              value={proj.status}
                              onChange={(e) =>
                                handleProjectStatusChange(proj._id, e.target.value)
                              }
                              className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                            >
                              {PROJECT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
