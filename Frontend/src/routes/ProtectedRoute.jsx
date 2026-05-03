import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fdf5e6] px-6 text-center">
        <div className="rounded-3xl border border-orange-100 bg-white/80 px-8 py-6 shadow-xl backdrop-blur-xl">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-500">Loading</p>
          <p className="mt-2 text-lg font-extrabold text-stone-800">Getting your Forkcast space ready...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
