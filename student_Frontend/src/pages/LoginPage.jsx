import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GraduationCap, User, LockKeyhole, Eye, EyeOff, AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import api from "../services/api";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login"); // 'login' | 'activate'
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [activationCode, setActivationCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.role === "STUDENT") {
      navigate(user.mustChangePassword ? "/change-password" : "/dashboard", { replace: true });
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    try {
      setLoading(true);
      if (mode === "activate") {
        if (newPassword.length < 8) {
          setError("New password must be at least 8 characters long.");
          return;
        }
        if (newPassword !== confirmPassword) {
          setError("New password and confirmation do not match.");
          return;
        }
        const res = await api.post("/auth/activate", {
          identifier: identifier.trim(),
          activationCode: activationCode.trim(),
          newPassword
        });
        setSuccessMsg(res.data?.message || "Account activated! Please sign in with your new password.");
        setMode("login");
        setPassword("");
        setActivationCode("");
        setNewPassword("");
        setConfirmPassword("");
        return;
      }

      const loggedUser = await login(identifier.trim(), password);
      navigate(loggedUser.mustChangePassword ? "/change-password" : "/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Sign in failed. Please check your Roll Number and password."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page stu-login-solo">
      {/* Animated Floating Background Bubbles */}
      <div className="bg-shapes" aria-hidden="true">
        <span className="bg-bubble b1" />
        <span className="bg-bubble b2" />
        <span className="bg-bubble b3" />
        <span className="bg-bubble b4" />
        <span className="bg-bubble b5" />
        <span className="bg-bubble b6" />
      </div>

      <section className="login-card stu-login-card">
        <div className="brand" style={{ marginBottom: "22px" }}>
          <div className="brand-icon">
            <GraduationCap size={30} />
          </div>
          <h1>CAMS</h1>
          <p>Student Portal</p>
        </div>

        <div className="login-heading" style={{ textAlign: "center", marginBottom: "18px" }}>
          <h2 style={{ justifyContent: "center" }}>
            {mode === "login" ? "Student Sign In" : "Activate Account"}
          </h2>
          <p>
            {mode === "login"
              ? "Sign in with your Roll Number or college email."
              : "Enter your Roll Number and HOD activation code."}
          </p>
        </div>

        {successMsg && (
          <div className="form-message success" style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <CheckCircle2 size={16} />
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div className="form-message error" style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px" }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <label htmlFor="stu-identifier">Roll Number or Email</label>
          <div className="input-wrapper stu-pretty-input">
            <User size={18} />
            <input
              id="stu-identifier"
              type="text"
              placeholder="e.g. 24AM1A0501 or email@svrec.ac.in"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setError("");
              }}
              required
            />
          </div>

          {mode === "login" ? (
            <>
              <label htmlFor="stu-password">Password</label>
              <div className="input-wrapper stu-pretty-input">
                <LockKeyhole size={18} />
                <input
                  id="stu-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </>
          ) : (
            <>
              <label htmlFor="stu-code">One-Time Activation Code</label>
              <div className="input-wrapper stu-pretty-input">
                <KeyRound size={18} />
                <input
                  id="stu-code"
                  type="text"
                  placeholder="e.g. A1B2-C3D4-E5F6"
                  value={activationCode}
                  onChange={(e) => {
                    setActivationCode(e.target.value);
                    setError("");
                  }}
                  required
                />
              </div>

              <label htmlFor="stu-new-pw">New Password</label>
              <div className="input-wrapper stu-pretty-input">
                <LockKeyhole size={18} />
                <input
                  id="stu-new-pw"
                  type="password"
                  placeholder="Minimum 8 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <label htmlFor="stu-confirm-pw">Confirm Password</label>
              <div className="input-wrapper stu-pretty-input">
                <LockKeyhole size={18} />
                <input
                  id="stu-confirm-pw"
                  type="password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <button type="submit" className="login-button" disabled={loading}>
            {loading
              ? mode === "login" ? "Signing in..." : "Activating..."
              : mode === "login" ? "Sign In" : "Activate & Continue"}
          </button>
        </form>

        <button
          type="button"
          className="stu-mode-toggle"
          onClick={() => {
            setMode(mode === "login" ? "activate" : "login");
            setError("");
            setSuccessMsg("");
          }}
        >
          {mode === "login"
            ? "First-time user or password reset? Activate account"
            : "Back to Student Sign In"}
        </button>
      </section>
    </main>
  );
}
