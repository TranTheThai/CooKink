import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { hasAdminAuthSession } from '../../../utils/adminSession';

type AppRole = 'user' | 'admin';

type RoleRouteProps = {
  allowedRoles: AppRole[];
  children: React.ReactNode;
  fallbackPath?: string;
  unauthenticatedFallbackPath?: string;
  requireAdminLoginSession?: boolean;
};

const RoleRoute: React.FC<RoleRouteProps> = ({
  allowedRoles,
  children,
  fallbackPath = '/403',
  unauthenticatedFallbackPath = '/auth',
  requireAdminLoginSession = false,
}) => {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={unauthenticatedFallbackPath} replace state={{ from: location }} />;
  }

  const currentRole: AppRole = user?.role === 'admin' ? 'admin' : 'user';
  const hasRole = allowedRoles.includes(currentRole);

  if (!hasRole) {
    return <Navigate to={fallbackPath} replace />;
  }

  if (requireAdminLoginSession && !hasAdminAuthSession()) {
    return <Navigate to={fallbackPath} replace />;
  }

  return <>{children}</>;
};

export default RoleRoute;
