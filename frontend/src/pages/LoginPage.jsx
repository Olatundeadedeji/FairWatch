import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";

/**
 * Login page with split layout: form panel and decorative visual panel.
 *
 * Handles email/password authentication and redirects to the
 * dashboard on successful login.
 *
 * @returns {JSX.Element} The login page.
 */
export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-split">
      {/* Left: Form Panel (1/3) */}
      <div className="auth-form-panel">
        <div className="auth-form-inner">
          <div className="auth-form-header">
            <div className="auth-logo">
              <svg width="36" height="36" viewBox="0 0 36 36" fill="none">
                <rect width="36" height="36" rx="8" fill="#2b6cb0" />
                <path d="M10 18L16 24L26 12" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1>Welcome back</h1>
            <p className="subtitle">Sign in to your FairWatch account</p>
          </div>

          <form onSubmit={handleSubmit}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {error && <p className="error">{error}</p>}
            <button type="submit">Sign In</button>
          </form>

        
        </div>
      </div>

      {/* Right: Visual Panel (2/3) */}
      <div className="auth-visual-panel">
        <div className="auth-visual-content">
          <div className="auth-visual-grid">
            <div className="visual-stat-card">
              <span className="visual-stat-label">Bias Detection</span>
              <span className="visual-stat-value">98.6%</span>
              <span className="visual-stat-bar"><span style={{ width: "98.6%" }} /></span>
            </div>
            <div className="visual-stat-card">
              <span className="visual-stat-label">Fairness Score</span>
              <span className="visual-stat-value">94.2%</span>
              <span className="visual-stat-bar"><span style={{ width: "94.2%" }} /></span>
            </div>
            <div className="visual-stat-card">
              <span className="visual-stat-label">Models Monitored</span>
              <span className="visual-stat-value">1,247</span>
              <span className="visual-stat-bar"><span style={{ width: "75%" }} /></span>
            </div>
            <div className="visual-stat-card">
              <span className="visual-stat-label">Alerts Resolved</span>
              <span className="visual-stat-value">3,891</span>
              <span className="visual-stat-bar"><span style={{ width: "88%" }} /></span>
            </div>
          </div>
          <div className="auth-visual-tagline">
            <h2>AI Fairness Monitoring</h2>
            <p>Detect bias. Ensure equity. Build trust in your AI systems with real-time fairness analytics.</p>
          </div>
        </div>
        {/* Decorative floating shapes */}
        <div className="auth-visual-shapes">
          <div className="shape shape-1" />
          <div className="shape shape-2" />
          <div className="shape shape-3" />
        </div>
      </div>
    </div>
  );
}
