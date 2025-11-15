import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';

// Protected Route Component for User Routes
export const ProtectedUserRoute = ({ children }) => {
  const location = useLocation();
  
  // Check if user is logged in
  const token = localStorage.getItem('token');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true' || localStorage.getItem('isUserLoggedIn') === 'true';
  const user = localStorage.getItem('user');
  
  // If user is not authenticated, redirect to login
  if (!token || !isLoggedIn || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  
  // Check if user is trying to access admin routes
  if (location.pathname.includes('/admin')) {
    return <Navigate to="/products" replace />;
  }
  
  return children;
};

// Protected Route Component for Admin Routes
export const ProtectedAdminRoute = ({ children }) => {
  const location = useLocation();
  
  // Check if admin is logged in
  const adminToken = localStorage.getItem('adminToken');
  const isAdminLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
  const adminUser = localStorage.getItem('adminUser');
  
  // If admin is not authenticated, redirect to admin login
  if (!adminToken || !isAdminLoggedIn || !adminUser) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }
  
  // Parse admin user to check role
  try {
    const admin = JSON.parse(adminUser);
    if (admin.role !== 'admin') {
      return <Navigate to="/login" replace />;
    }
  } catch (error) {
    return <Navigate to="/admin/login" replace />;
  }
  
  return children;
};

// Public Route Component - Only allows access if user is NOT logged in
export const PublicRoute = ({ children }) => {
  const location = useLocation();
  
  // Check if user is already logged in
  const token = localStorage.getItem('token');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true' || localStorage.getItem('isUserLoggedIn') === 'true';
  const user = localStorage.getItem('user');
  
  // Check if admin is already logged in
  const adminToken = localStorage.getItem('adminToken');
  const isAdminLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
  const adminUser = localStorage.getItem('adminUser');
  
  console.log(' [PUBLIC PROTECTION] Checking authentication status...');
  console.log(' [PUBLIC PROTECTION] User authenticated:', !!(token && isLoggedIn && user));
  console.log(' [PUBLIC PROTECTION] Admin authenticated:', !!(adminToken && isAdminLoggedIn && adminUser));
  
  // If user is logged in, redirect to products page
  if (token && isLoggedIn && user) {
    console.log(' [PUBLIC PROTECTION] User already logged in, redirecting to products');
    return <Navigate to="/products" replace />;
  }
  
  // If admin is logged in, redirect to admin dashboard
  if (adminToken && isAdminLoggedIn && adminUser) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  
  return children;
};

// Role-based Route Component - Redirects based on user role
export const RoleBasedRoute = ({ children }) => {
  // Check user authentication
  const token = localStorage.getItem('token');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true' || localStorage.getItem('isUserLoggedIn') === 'true';
  const user = localStorage.getItem('user');
  
  // Check admin authentication
  const adminToken = localStorage.getItem('adminToken');
  const isAdminLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
  const adminUser = localStorage.getItem('adminUser');
  
  // If admin is authenticated, redirect to admin dashboard
  if (adminToken && isAdminLoggedIn && adminUser) {
    return <Navigate to="/admin/dashboard" replace />;
  }
  
  // If user is authenticated, redirect to products page
  if (token && isLoggedIn && user) {
    return <Navigate to="/products" replace />;
  }
  
  // If no authentication, redirect to login
  return <Navigate to="/login" replace />;
};

// Utility function to check if user is authenticated
export const isUserAuthenticated = () => {
  const token = localStorage.getItem('token');
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true' || localStorage.getItem('isUserLoggedIn') === 'true';
  const user = localStorage.getItem('user');
  
  return !!(token && isLoggedIn && user);
};

// Utility function to check if admin is authenticated
export const isAdminAuthenticated = () => {
  const adminToken = localStorage.getItem('adminToken');
  const isAdminLoggedIn = localStorage.getItem('isAdminLoggedIn') === 'true';
  const adminUser = localStorage.getItem('adminUser');
  
  return !!(adminToken && isAdminLoggedIn && adminUser);
};

// Utility function to get current user
export const getCurrentUser = () => {
  if (isUserAuthenticated()) {
    try {
      return JSON.parse(localStorage.getItem('user'));
    } catch (error) {
      console.error('Error parsing user data:', error);
      return null;
    }
  }
  return null;
};

// Utility function to get current admin
export const getCurrentAdmin = () => {
  if (isAdminAuthenticated()) {
    try {
      return JSON.parse(localStorage.getItem('adminUser'));
    } catch (error) {
      console.error('Error parsing admin data:', error);
      return null;
    }
  }
  return null;
};

// Utility function to logout user
export const logoutUser = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('isLoggedIn');
  localStorage.removeItem('user');
  localStorage.removeItem('userId');
  localStorage.removeItem('cart');
  sessionStorage.clear();
  console.log(' [AUTH] User logged out successfully');
};

// Utility function to logout admin
export const logoutAdmin = () => {
  localStorage.removeItem('adminToken');
  localStorage.removeItem('isAdminLoggedIn');
  localStorage.removeItem('adminUser');
  console.log(' [AUTH] Admin logged out successfully');
};

export default {
  ProtectedUserRoute,
  ProtectedAdminRoute,
  PublicRoute,
  RoleBasedRoute,
  isUserAuthenticated,
  isAdminAuthenticated,
  getCurrentUser,
  getCurrentAdmin,
  logoutUser,
  logoutAdmin
};
