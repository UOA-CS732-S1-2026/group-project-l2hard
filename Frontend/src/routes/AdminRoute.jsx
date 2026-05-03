import { Navigate, useLocation } from 'react-router-dom';
import { getStoredUser, isLoggedIn } from '../utils/auth.js';

export default function AdminRoute({ children }) {
  const location = useLocation();
  const user = getStoredUser();

  if (!isLoggedIn()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}
