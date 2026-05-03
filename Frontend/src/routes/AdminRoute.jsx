import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminRoute({ children }) {
  const location = useLocation();
  const { loading, isAuthenticated, isAdmin, refreshCurrentUser } = useAuth();
  const [routeChecked, setRouteChecked] = useState(false);

  useEffect(() => {
    let active = true;

    refreshCurrentUser().finally(() => {
      if (active) setRouteChecked(true);
    });

    return () => {
      active = false;
    };
  }, [refreshCurrentUser]);

  if (loading || !routeChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fdf5e6] px-6 text-center">
        <div className="rounded-3xl border border-orange-100 bg-white/80 px-8 py-6 shadow-xl backdrop-blur-xl">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-orange-500">Checking access</p>
          <p className="mt-2 text-lg font-extrabold text-stone-800">Verifying your admin role...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  return children;
}
