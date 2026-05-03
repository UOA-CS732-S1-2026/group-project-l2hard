import { Navigate } from 'react-router-dom';
import { getStoredUser, isLoggedIn } from '../utils/auth.js';

export default function AdminRoute({ children }) {
  const user = getStoredUser();

  if (!isLoggedIn()) return <Navigate to="/login" replace />;
  if (user?.role !== 'admin') return <Navigate to="/" replace />;

  return children;
}
