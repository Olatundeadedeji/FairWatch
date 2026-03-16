import { BrowserRouter, Routes, Route, Navigate, NavLink } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import FairnessPage from "./pages/FairnessPage";
import AlertsPage from "./pages/AlertsPage";
import "./styles.css";

/**
 * Route guard that redirects unauthenticated users to the login page.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - The protected content to render.
 * @returns {JSX.Element} The children if authenticated, or a redirect.
 */
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  return children;
}

/**
 * Main application layout with sidebar navigation and content area.
 *
 * Renders the sidebar with nav links (Dashboard, Fairness, Alerts),
 * user info, and a sign-out button alongside the routed page content.
 *
 * @returns {JSX.Element} The application shell layout.
 */
function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-layout">
      <nav className="sidebar">
        <div className="sidebar-brand">
          <h2>FairWatch</h2>
          <span className="brand-tag"></span>
        </div>
        <div className="nav-links">
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/fairness">Fairness</NavLink>
          <NavLink to="/alerts">Alerts</NavLink>
        </div>
        <div className="sidebar-footer">
          <div className="user-info">
            <span className="user-name">{user?.full_name}</span>
            <span className="user-role">{user?.role}</span>
          </div>
          <button className="logout-btn" onClick={logout}>Sign Out</button>
        </div>
      </nav>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/fairness" element={<FairnessPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
        </Routes>
      </main>
    </div>
  );
}

/**
 * Root application component.
 *
 * Sets up routing with BrowserRouter and AuthProvider, defining
 * public routes (login, register) and protected routes (dashboard).
 *
 * @returns {JSX.Element} The complete application.
 */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
