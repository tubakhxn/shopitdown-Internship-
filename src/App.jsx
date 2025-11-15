import React from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import AddOffer from "./pages/AddOffer";
import ShopitdownInfoChatbotPage from './pages/ShopitdownInfoChatbotPage';
import WelcomePage from './pages/WelcomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProductsPage from './pages/ProductsPage';
import CartPage from './pages/CartPage';
import OrderHistory from './pages/OrderHistory';
import OrderDetails from './pages/OrderDetails';
import TrackOrder from './pages/TrackOrder';
import OrderTracking from './pages/OrderTracking';
import AdminDashboard from './pages/AdminDashboardNew';
import TestAdminDashboard from './pages/TestAdminDashboard';
import AdminLoginPage from './pages/AdminLoginPage';
import CustomizationManager from './pages/CustomizationManager';
import SellerDashboard from './pages/SellerDashboard';
import { 
  ProtectedUserRoute, 
  ProtectedAdminRoute, 
  PublicRoute, 
  RoleBasedRoute 
} from './utils/ProtectedRoutes';
import ChatIcon from './components/ChatIcon';


function ChatIconWrapper() {
  const location = useLocation();
  // Hide on login, register, admin pages
  const hideOnRoutes = [
    "/login",
    "/register",
    "/admin/login",
    "/admin/dashboard",
    "/admin/add-offer",
    "/admin/customizations",
    "/test-admin"
  ];
  const shouldHide = hideOnRoutes.some(route => location.pathname.startsWith(route));
  return !shouldHide ? <ChatIcon /> : null;
}

function App() {
  return (
    <Router>
      <ChatIconWrapper />
      <Routes>
        {/* Root Route - Role-based redirect */}
        <Route path="/" element={<RoleBasedRoute />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/login" element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        } />
        <Route path="/register" element={
          <PublicRoute>
            <RegisterPage />
          </PublicRoute>
        } />
        <Route path="/admin/login" element={
          <PublicRoute>
            <AdminLoginPage />
          </PublicRoute>
        } />
        <Route path="/products" element={
          <ProtectedUserRoute>
            <ProductsPage />
          </ProtectedUserRoute>
        } />
        <Route path="/cart" element={
          <ProtectedUserRoute>
            <CartPage />
          </ProtectedUserRoute>
        } />
        <Route path="/order-history" element={
          <ProtectedUserRoute>
            <OrderHistory />
          </ProtectedUserRoute>
        } />
        <Route path="/order/:orderId" element={
          <ProtectedUserRoute>
            <OrderDetails />
          </ProtectedUserRoute>
        } />
        <Route path="/order-details/:orderId" element={
          <ProtectedUserRoute>
            <TrackOrder />
          </ProtectedUserRoute>
        } />
        <Route path="/order-tracking" element={
          <ProtectedUserRoute>
            <OrderTracking />
          </ProtectedUserRoute>
        } />
        <Route path="/admin/dashboard" element={
          <ProtectedAdminRoute>
            <AdminDashboard />
          </ProtectedAdminRoute>
        } />
        <Route path="/admin/add-offer" element={
          <ProtectedAdminRoute>
            <AddOffer />
          </ProtectedAdminRoute>
        } />
        <Route path="/admin/customizations" element={
          <ProtectedAdminRoute>
            <CustomizationManager />
          </ProtectedAdminRoute>
        } />
        <Route path="/test-admin" element={
          <ProtectedAdminRoute>
            <TestAdminDashboard />
          </ProtectedAdminRoute>
        } />
        <Route path="/seller/dashboard" element={
          <SellerDashboard hideChatIcon={true} />
        } />
        <Route path="/shopitdown-info-chatbot" element={<ShopitdownInfoChatbotPage />} />
        <Route path="*" element={<RoleBasedRoute />} />
      </Routes>
    </Router>
  );
}

export default App;
