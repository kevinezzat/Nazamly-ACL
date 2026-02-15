import { Navigate, useLocation } from 'react-router-dom';
import { getCurrentUser } from '../../services/authService';

/**
 * RoleGuard
 * Wrap protected routes and allow only specific roles.
 * Usage:
 *   <RoleGuard allow={["Admin","EventOffice"]}>
 *     <AdminPage />
 *   </RoleGuard>
 */
export default function RoleGuard({ allow = [], children, redirectTo = '/' }) {
  const location = useLocation();
  const user = getCurrentUser();
  const role = (user?.role || '').toString();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allow.length > 0 && !allow.map(String).includes(role)) {
    // Not allowed: send to home by default
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}
