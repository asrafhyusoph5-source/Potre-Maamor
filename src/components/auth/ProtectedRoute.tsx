import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const AuthLoadingScreen: React.FC = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 bg-[#FBF4E4] dark:bg-[#230408]">
    <div className="w-10 h-10 rounded-full border-2 border-[#D4A437] border-t-[#8B0F1F] animate-spin mb-4" />
    <p className="font-display text-sm tracking-widest uppercase text-[#8B0F1F] dark:text-[#F2C96B]">
      Verifying Heritage Access...
    </p>
  </div>
);

export const ProtectedCustomerRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, openAuthModal } = useAuth();
  const location = useLocation();

  useEffect(() => {
    if (!loading && (!user || !profile)) {
      openAuthModal('login', location.pathname);
    }
  }, [loading, user, profile, openAuthModal, location.pathname]);

  if (loading) return <AuthLoadingScreen />;
  if (!user || !profile) return <Navigate to="/" replace />;
  return <>{children}</>;
};

export const ProtectedAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading, hasPortalAccess } = useAuth();

  if (loading) return <AuthLoadingScreen />;
  if (!user || !profile || !hasPortalAccess) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};
