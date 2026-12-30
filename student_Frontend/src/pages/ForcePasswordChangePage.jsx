import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { LockKeyhole, AlertCircle, CheckCircle2 } from "lucide-react";
import { useAuth } from "../hooks/useAuth";

export default function ForcePasswordChangePage() {
  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setMsg({ text: "New password must be at least 8 characters.", type: "error" });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMsg({ text: "Passwords do not match.", type: "error" });
      return;
    }

    try {
      setLoading(true);
      setMsg({ text: "", type: "" });
      await changePassword(currentPassword, newPassword);
      setMsg({ text: "Password updated! Redirecting to dashboard...", type: "success" });
      setTimeout(() => navigate("/dashboard", { replace: true }), 800);
    } catch (err) {
      setMsg({
        text: err.response?.data?.message || "Failed to update password.",
        type: "error"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page" style={{ justifyContent: "center", alignItems: "center" }}>
      <section className="login-card" style={{ maxWidth: "460px", width: "100%" }}>
        <div className="login-heading">
          <LockKeyhole size={28} color="#0f766e" style={{ marginBottom: "8px" }} />
          <h2>Initial Password Change Required</h2>
          <p>
            Welcome <strong>{user?.name}</strong>. For your security, please update your initial password before accessing academic records.
          </p>
        </div>

        {msg.text && (
          <div className={`alert ${msg.type === "success" ? "success" : "error"}`} style={{ marginBottom: "14px" }}>
            {msg.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{msg.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-field">
            <label>Current / Initial Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label>New Password (min 8 characters)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <div className="form-field">
            <label>Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>
          <div style={{ display: "flex", gap: "10px", marginTop: "16px" }}>
            <button type="button" className="btn-secondary" onClick={logout}>Sign Out</button>
            <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={loading}>
              {loading ? "Updating..." : "Update & Continue"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
