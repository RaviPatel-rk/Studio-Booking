import { Navigate, Route } from 'react-router-dom';
import AdminUsersPage from './pages/AdminUsersPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import LoginPage from './pages/LoginPage';
import ProfilePage from './pages/ProfilePage';
import RegisterPage from './pages/RegisterPage';

/** Pages for visitors who are not logged in. They share the narrow public layout. */
export const authPublicRoutes = [
  <Route key="login" path="/login" element={<LoginPage />} />,
  <Route key="register" path="/register" element={<RegisterPage />} />,
  <Route key="forgot" path="/forgot-password" element={<ForgotPasswordPage />} />,
];

/** /account and /account/profile, for any logged-in user. */
export const accountRoutes = [
  <Route key="account" path="/account" element={<Navigate to="/account/profile" replace />} />,
  <Route key="profile" path="/account/profile" element={<ProfilePage />} />,
];

/** Admin pages that belong to auth-service. */
export const authAdminRoutes = [<Route key="users" path="/admin/users" element={<AdminUsersPage />} />];
