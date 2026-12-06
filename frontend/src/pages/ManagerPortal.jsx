import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';

const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'];

export default function ManagerPortal() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('projects');
  const [projects, setProjects] = useState([]);
  const [teamEmployees, setTeamEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState({});
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const myEmployeeId = user?.employee?._id || user?.employee;

  const fetchManagerData = async () => {
    setLoading(true);
    try {
      const [projRes, empRes, deptRes] = await Promise.all([
        api.get('/projects/my-projects'),
        api.get('/employees'),
        api.get('/departments'),
      ]);
      setProjects(projRes.data.projects || []);
      setTeamEmployees(empRes.data.employees || []);
      setDepartments(deptRes.data.departments || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load manager portal.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagerData();
  }, []);

  const directReports = teamEmployees.filter((emp) => emp._id !== myEmployeeId);
  const myProfile = teamEmployees.find((emp) => emp._id === myEmployeeId) || user?.employee;

  const handleStatusChange = async (projectId, status) => {
    setFeedback({ type: '', message: '' });
    try {
      await api.patch(`/projects/${projectId}/status`, { status });
      setFeedback({ type: 'success', message: 'Project status updated.' });
      await fetchManagerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update project status.',
      });
    }
  };

  const handleAddTeamMember = async (projectId) => {
    const employeeId = selectedMembers[projectId];
    if (!employeeId) return;

    setFeedback({ type: '', message: '' });
    try {
      await api.post(`/projects/${projectId}/team`, { employeeId });
      setSelectedMembers((prev) => ({ ...prev, [projectId]: '' }));
      setFeedback({ type: 'success', message: 'Employee added to project team.' });
      await fetchManagerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to add employee to project.',
      });
    }
  };

  const handleRemoveTeamMember = async (projectId, employeeId) => {
    setFeedback({ type: '', message: '' });
    try {
      await api.delete(`/projects/${projectId}/team/${employeeId}`);
      setFeedback({ type: 'success', message: 'Employee removed from project team.' });
      await fetchManagerData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to remove employee from project.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar title="Manager Portal" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Assigned Projects</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{projects.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">Direct Reports</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">{directReports.length}</p>
          </div>
          <div className="bg-white p-5 rounded-xl border border-slate-200">
            <p className="text-xs font-medium text-slate-500 uppercase">My Department</p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              {departments[0]?.name || '—'}
            </p>
          </div>
        </div>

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

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200">
          {[
            { id: 'projects', label: 'My Projects' },
            { id: 'team', label: 'My Team' },
            { id: 'profile', label: 'My Profile & Department' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition cursor-pointer ${
                activeTab === tab.id
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading manager data...</p>
        ) : (
          <>
            {/* MY PROJECTS TAB */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                {projects.length === 0 ? (
                  <div className="bg-white p-6 rounded-xl border border-slate-200 text-sm text-slate-500">
                    No projects are currently assigned to you.
                  </div>
                ) : (
                  projects.map((proj) => {
                    const projectDeptId = proj.department?._id || proj.department;
                    const currentMemberIds = new Set(
                      (proj.teamMembers || []).map((m) => m._id || m)
                    );
                    const eligibleReports = directReports.filter(
                      (emp) =>
                        (emp.department?._id || emp.department) === projectDeptId &&
                        !currentMemberIds.has(emp._id)
                    );

                    return (
                      <div
                        key={proj._id}
                        className="bg-white p-6 rounded-xl border border-slate-200 space-y-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                                {proj.projectCode}
                              </span>
                              <h3 className="text-base font-bold text-slate-900">
                                {proj.projectName}
                              </h3>
                              <StatusBadge value={proj.status} />
                              <StatusBadge value={proj.priority} />
                            </div>
                            <p className="text-sm text-slate-600 mt-1">
                              {proj.description || 'No description'}
                            </p>
                            <p className="text-xs text-slate-500 mt-2">
                              Department: {proj.department?.name || '—'} • Start:{' '}
                              {proj.startDate ? proj.startDate.slice(0, 10) : '—'}
                              {proj.endDate ? ` • Deadline: ${proj.endDate.slice(0, 10)}` : ''}
                            </p>
                          </div>

                          <div className="min-w-44">
                            <label className="block text-xs font-medium text-slate-500 mb-1">
                              Update Status
                            </label>
                            <select
                              value={proj.status}
                              onChange={(e) => handleStatusChange(proj._id, e.target.value)}
                              className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white"
                            >
                              {PROJECT_STATUSES.map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Team Management */}
                        <div className="pt-4 border-t border-slate-100 space-y-3">
                          <h4 className="text-sm font-semibold text-slate-800">
                            Project Team ({proj.teamMembers?.length || 0})
                          </h4>

                          {proj.teamMembers?.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {proj.teamMembers.map((member) => (
                                <div
                                  key={member._id}
                                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-100 text-sm"
                                >
                                  <span className="font-medium text-slate-800">
                                    {member.firstName} {member.lastName} ({member.employeeId})
                                  </span>
                                  <button
                                    onClick={() => handleRemoveTeamMember(proj._id, member._id)}
                                    className="text-xs font-semibold text-rose-600 hover:text-rose-800 cursor-pointer"
                                    title="Remove from project"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">No team members assigned yet.</p>
                          )}

                          <div className="flex flex-col sm:flex-row gap-2 pt-1">
                            <select
                              value={selectedMembers[proj._id] || ''}
                              onChange={(e) =>
                                setSelectedMembers((prev) => ({
                                  ...prev,
                                  [proj._id]: e.target.value,
                                }))
                              }
                              className="px-3 py-1.5 border border-slate-300 rounded-lg text-sm bg-white sm:w-72"
                            >
                              <option value="">Select direct report to add...</option>
                              {eligibleReports.map((emp) => (
                                <option key={emp._id} value={emp._id}>
                                  {emp.employeeId} - {emp.firstName} {emp.lastName} (
                                  {emp.designation})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={!selectedMembers[proj._id]}
                              onClick={() => handleAddTeamMember(proj._id)}
                              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg cursor-pointer"
                            >
                              Add to Project
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {/* MY TEAM TAB */}
            {activeTab === 'team' && (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="p-4 border-b border-slate-200">
                  <h2 className="text-sm font-bold text-slate-900">
                    My Direct Reports ({directReports.length})
                  </h2>
                </div>
                {directReports.length === 0 ? (
                  <p className="p-4 text-sm text-slate-500">No direct reports assigned yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-slate-50 text-slate-600 text-xs uppercase">
                        <tr>
                          <th className="px-4 py-3">ID</th>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Designation</th>
                          <th className="px-4 py-3">Phone</th>
                          <th className="px-4 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {directReports.map((emp) => (
                          <tr key={emp._id}>
                            <td className="px-4 py-3 font-medium">{emp.employeeId}</td>
                            <td className="px-4 py-3">
                              <p className="font-medium text-slate-900">
                                {emp.firstName} {emp.lastName}
                              </p>
                              <p className="text-xs text-slate-500">{emp.email}</p>
                            </td>
                            <td className="px-4 py-3">{emp.designation}</td>
                            <td className="px-4 py-3">{emp.phone || '—'}</td>
                            <td className="px-4 py-3">
                              <StatusBadge value={emp.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* PROFILE & DEPARTMENT TAB */}
            {activeTab === 'profile' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
                  <h2 className="text-base font-bold text-slate-900 mb-3">My Profile</h2>
                  <p className="text-sm">
                    <span className="text-slate-500">Employee ID:</span>{' '}
                    <span className="font-medium">{myProfile?.employeeId || '—'}</span>
                  </p>
                  <p className="text-sm">
                    <span className="text-slate-500">Name:</span>{' '}
                    <span className="font-medium">
                      {myProfile ? `${myProfile.firstName} ${myProfile.lastName}` : user?.name}
                    </span>
                  </p>
                  <p className="text-sm">
                    <span className="text-slate-500">Email:</span>{' '}
                    <span className="font-medium">{myProfile?.email || user?.email}</span>
                  </p>
                  <p className="text-sm">
                    <span className="text-slate-500">Designation:</span>{' '}
                    <span className="font-medium">{myProfile?.designation || '—'}</span>
                  </p>
                  <p className="text-sm">
                    <span className="text-slate-500">Phone:</span>{' '}
                    <span className="font-medium">{myProfile?.phone || '—'}</span>
                  </p>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
                  <h2 className="text-base font-bold text-slate-900 mb-3">My Department</h2>
                  {departments[0] ? (
                    <>
                      <p className="text-sm">
                        <span className="text-slate-500">Name:</span>{' '}
                        <span className="font-medium">{departments[0].name}</span>
                      </p>
                      <p className="text-sm text-slate-600">{departments[0].description}</p>
                    </>
                  ) : (
                    <p className="text-sm text-slate-500">No department found.</p>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
