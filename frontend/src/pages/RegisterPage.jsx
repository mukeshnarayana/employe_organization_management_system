import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getPortalPath } from '../components/ProtectedRoute';

export default function RegisterPage() {
  const { user, registerEmployee, createAdmin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('employee');
  const [hasExistingProfile, setHasExistingProfile] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    employeeId: '',
    firstName: '',
    lastName: '',
    phone: '',
    designation: '',
    department: '',
    joiningDate: '',
  });

  useEffect(() => {
    if (user) {
      navigate(getPortalPath(user.role), { replace: true });
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'admin') {
        const createdUser = await createAdmin({
          name: form.name,
          email: form.email,
          password: form.password,
        });
        navigate(getPortalPath(createdUser.role), { replace: true });
        return;
      }

      const payload = hasExistingProfile
        ? {
            name: form.name || undefined,
            email: form.email,
            password: form.password,
          }
        : {
            name: form.name || undefined,
            email: form.email,
            password: form.password,
            employeeId: form.employeeId,
            firstName: form.firstName,
            lastName: form.lastName,
            phone: form.phone || undefined,
            designation: form.designation,
            department: form.department,
            joiningDate: form.joiningDate,
          };

      const registeredUser = await registerEmployee(payload);
      navigate(getPortalPath(registeredUser?.role || 'employee'), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-100 px-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Nitya Solutions
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Account Registration</h1>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('employee');
              setError('');
            }}
            className={`py-2 text-sm font-semibold rounded-md transition cursor-pointer ${
              mode === 'employee' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Employee Register
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError('');
            }}
            className={`py-2 text-sm font-semibold rounded-md transition cursor-pointer ${
              mode === 'admin' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
            }`}
          >
            Initial Admin Setup
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'admin' ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                name="name"
                required
                minLength={2}
                value={form.name}
                onChange={handleChange}
                placeholder="System Admin"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          ) : (
            <label className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <input
                type="checkbox"
                checked={hasExistingProfile}
                onChange={(e) => setHasExistingProfile(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>My Employee profile was already created by Admin</span>
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Company Email
              </label>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="name@nityasolutions.in"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Password (min 8 chars)
              </label>
              <input
                type="password"
                name="password"
                required
                minLength={8}
                value={form.password}
                onChange={handleChange}
                placeholder="Password@123"
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>

          {mode === 'employee' && !hasExistingProfile && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Employee ID
                </label>
                <input
                  type="text"
                  name="employeeId"
                  required
                  value={form.employeeId}
                  onChange={handleChange}
                  placeholder="EMP011"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Department ID
                </label>
                <input
                  type="text"
                  name="department"
                  required
                  value={form.department}
                  onChange={handleChange}
                  placeholder="MongoDB Department ObjectId"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  name="firstName"
                  required
                  minLength={2}
                  value={form.firstName}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  name="lastName"
                  required
                  value={form.lastName}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Designation
                </label>
                <input
                  type="text"
                  name="designation"
                  required
                  value={form.designation}
                  onChange={handleChange}
                  placeholder="Software Engineer"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Joining Date
                </label>
                <input
                  type="date"
                  name="joiningDate"
                  required
                  value={form.joiningDate}
                  onChange={handleChange}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Phone (Optional)
                </label>
                <input
                  type="text"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="+91-9876543210"
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-sm font-semibold transition cursor-pointer"
          >
            {submitting
              ? 'Submitting...'
              : mode === 'admin'
                ? 'Create Admin Account'
                : 'Register as Employee'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
