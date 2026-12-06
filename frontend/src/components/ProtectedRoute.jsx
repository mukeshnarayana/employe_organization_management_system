import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function getPortalPath(role) {
  if (role === 'admin') return '/admin';
  if (role === 'manager') return '/manager';
  return '/employee';
}

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <p className="text-sm font-medium text-slate-600">Loading your portal...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getPortalPath(user.role)} replace />;
  }

  return children;
}
