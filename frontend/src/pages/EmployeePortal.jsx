import { useEffect, useState } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';

export default function EmployeePortal() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const myEmployeeId = user?.employee?._id || user?.employee;

  useEffect(() => {
    const fetchEmployeeData = async () => {
      setLoading(true);
      setError('');
      try {
        const requests = [api.get('/projects/my-projects'), api.get('/departments')];
        if (myEmployeeId) {
          requests.push(api.get(`/employees/${myEmployeeId}`));
        }

        const [projRes, deptRes, empRes] = await Promise.all(requests);
        setProjects(projRes.data.projects || []);
        setDepartments(deptRes.data.departments || []);
        setProfile(empRes?.data?.employee || user?.employee || null);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load employee portal.');
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeData();
  }, [myEmployeeId]);

  const handleViewProject = async (projectId) => {
    try {
      const { data } = await api.get(`/projects/${projectId}`);
      setSelectedProject(data.project);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch project details.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar title="Employee Portal" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {error && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Loading your profile and projects...</p>
        ) : (
          <>
            {/* Summary Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase">Assigned Projects</p>
                <p className="text-2xl font-bold text-indigo-600 mt-1">{projects.length}</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase">Department</p>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {departments[0]?.name || profile?.department?.name || '—'}
                </p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200">
                <p className="text-xs font-medium text-slate-500 uppercase">Reporting Manager</p>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {profile?.manager
                    ? `${profile.manager.firstName} ${profile.manager.lastName}`
                    : '—'}
                </p>
              </div>
            </div>

            {/* Profile + Department Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <h2 className="text-base font-bold text-slate-900">My Profile</h2>
                  {profile?.status && <StatusBadge value={profile.status} />}
                </div>
                <p className="text-sm">
                  <span className="text-slate-500">Employee ID:</span>{' '}
                  <span className="font-medium">{profile?.employeeId || '—'}</span>
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">Full Name:</span>{' '}
                  <span className="font-medium">
                    {profile ? `${profile.firstName} ${profile.lastName}` : user?.name}
                  </span>
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">Email:</span>{' '}
                  <span className="font-medium">{profile?.email || user?.email}</span>
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">Designation:</span>{' '}
                  <span className="font-medium">{profile?.designation || '—'}</span>
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">Phone:</span>{' '}
                  <span className="font-medium">{profile?.phone || '—'}</span>
                </p>
                <p className="text-sm">
                  <span className="text-slate-500">Joining Date:</span>{' '}
                  <span className="font-medium">
                    {profile?.joiningDate ? profile.joiningDate.slice(0, 10) : '—'}
                  </span>
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-2">
                <h2 className="text-base font-bold text-slate-900 mb-2">My Department</h2>
                {departments[0] ? (
                  <>
                    <p className="text-sm">
                      <span className="text-slate-500">Department Name:</span>{' '}
                      <span className="font-medium">{departments[0].name}</span>
                    </p>
                    <p className="text-sm text-slate-600">{departments[0].description}</p>
                    <p className="text-sm pt-1">
                      <span className="text-slate-500">Department Head:</span>{' '}
                      <span className="font-medium">
                        {departments[0].manager
                          ? `${departments[0].manager.firstName} ${departments[0].manager.lastName}`
                          : 'Unassigned'}
                      </span>
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-500">No department assigned.</p>
                )}
              </div>
            </div>

            {/* Assigned Projects */}
            <div className="bg-white p-6 rounded-xl border border-slate-200 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                My Assigned Projects ({projects.length})
              </h2>

              {projects.length === 0 ? (
                <p className="text-sm text-slate-500">
                  You have not been assigned to any projects yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {projects.map((proj) => (
                    <div
                      key={proj._id}
                      className="p-4 rounded-xl border border-slate-200 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 bg-slate-100 rounded text-slate-700">
                          {proj.projectCode}
                        </span>
                        <div className="flex gap-1.5">
                          <StatusBadge value={proj.status} />
                          <StatusBadge value={proj.priority} />
                        </div>
                      </div>
                      <h3 className="font-bold text-slate-900">{proj.projectName}</h3>
                      <p className="text-sm text-slate-600">{proj.description}</p>
                      <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          Manager:{' '}
                          {proj.manager
                            ? `${proj.manager.firstName} ${proj.manager.lastName}`
                            : 'Unassigned'}
                        </span>
                        <button
                          onClick={() => handleViewProject(proj._id)}
                          className="text-indigo-600 font-semibold hover:underline cursor-pointer"
                        >
                          View Details
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Selected Project Details */}
            {selectedProject && (
              <div className="bg-white p-6 rounded-xl border border-indigo-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    Project Details: {selectedProject.projectName} ({selectedProject.projectCode})
                  </h3>
                  <button
                    onClick={() => setSelectedProject(null)}
                    className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="text-sm text-slate-600">{selectedProject.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                  <p>
                    <span className="text-slate-500">Start Date:</span>{' '}
                    {selectedProject.startDate?.slice(0, 10) || '—'}
                  </p>
                  <p>
                    <span className="text-slate-500">Deadline:</span>{' '}
                    {selectedProject.endDate?.slice(0, 10) || '—'}
                  </p>
                  <p>
                    <span className="text-slate-500">Department:</span>{' '}
                    {selectedProject.department?.name || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase mb-1.5">
                    Team Members
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(selectedProject.teamMembers || []).map((member) => (
                      <span
                        key={member._id}
                        className="px-2.5 py-1 rounded-md bg-slate-100 text-xs font-medium text-slate-700"
                      >
                        {member.firstName} {member.lastName} ({member.designation})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
