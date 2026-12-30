import { useState, useEffect } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  GraduationCap,
  LayoutDashboard,
  CheckCircle2,
  Clock,
  Award,
  TrendingUp,
  Bell,
  User,
  LockKeyhole,
  LogOut,
  Smartphone,
  WifiOff,
  Menu,
  X
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import api from "../services/api";
import { promptPWAInstall, subscribeInstallPrompt, subscribeNetworkStatus } from "../utils/pwaRegister";
import ChangePasswordModal from "../components/ChangePasswordModal";

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const [canInstallPWA, setCanInstallPWA] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Prevent background scroll and allow Escape key to close mobile drawer
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    const unsub1 = subscribeInstallPrompt(setCanInstallPWA);
    const unsub2 = subscribeNetworkStatus(setIsOnline);
    return () => {
      unsub1();
      unsub2();
    };
  }, []);

  useEffect(() => {
    api.get("/notifications?limit=5")
      .then((res) => setUnreadCount(res.data?.unreadCount || 0))
      .catch(() => {});
  }, []);

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/attendance", label: "Attendance", icon: CheckCircle2 },
    { to: "/timetable", label: "Timetable", icon: Clock },
    { to: "/marks", label: "Internal Marks", icon: Award },
    { to: "/performance", label: "Performance", icon: TrendingUp },
    { to: "/notifications", label: "Notifications", icon: Bell, badge: unreadCount },
    { to: "/profile", label: "Profile", icon: User }
  ];

  return (
    <div className="dashboard-page">
      <nav className="navbar">
        <div className="nav-brand">
          <button
            type="button"
            className="mobile-menu-btn"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            <Menu size={20} />
          </button>
          <div className="nav-brand-icon">
            <GraduationCap size={22} />
          </div>
          <div>
            <h2>CAMS Student</h2>
            <p>SVREC Academic Portal</p>
          </div>
        </div>

        <div className="nav-user">
          {canInstallPWA && (
            <button type="button" className="btn-pwa-install" onClick={promptPWAInstall}>
              <Smartphone size={14} />
              <span>Install App</span>
            </button>
          )}
          <span className="role-pill student">STUDENT</span>
          <button
            type="button"
            className="btn-nav-password"
            onClick={() => setShowPwdModal(true)}
          >
            <LockKeyhole size={14} />
            <span>Change Password</span>
          </button>
          <button type="button" className="logout-btn" onClick={logout}>
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </nav>

      <nav className="dashboard-subnav" aria-label="Student navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `subnav-tab ${isActive ? "active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              <Icon size={16} />
              <span>{item.label}</span>
              {item.badge > 0 && (
                <span
                  style={{
                    background: "#dc2626",
                    color: "#fff",
                    borderRadius: "999px",
                    padding: "1px 7px",
                    fontSize: "11px",
                    fontWeight: 700
                  }}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Mobile Slide-Out Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <aside className="mobile-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div className="nav-brand-icon" style={{ width: "34px", height: "34px" }}>
                  <GraduationCap size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px", color: "#0f172a" }}>CAMS Student</div>
                  <div style={{ fontSize: "11px", color: "#64748b" }}>{user?.name}</div>
                </div>
              </div>
              <button
                type="button"
                className="mobile-drawer-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-drawer-nav">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) => `mobile-drawer-link ${isActive ? "active" : ""}`}
                  >
                    <Icon size={18} />
                    <span style={{ flex: 1 }}>{item.label}</span>
                    {item.badge > 0 && (
                      <span
                        style={{
                          background: "#dc2626",
                          color: "#fff",
                          borderRadius: "999px",
                          padding: "2px 8px",
                          fontSize: "11px",
                          fontWeight: 700
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      <main className="main-content">
        {!isOnline && (
          <div className="offline-banner">
            <WifiOff size={16} />
            <span>You are currently offline. Live academic records require an active connection.</span>
          </div>
        )}

        <section className="welcome-banner">
          <div className="welcome-text">
            <h1>Welcome, {user?.name}!</h1>
            <p>
              Roll No: <strong>{user?.profile?.rollNumber || user?.email?.split("@")[0]?.toUpperCase()}</strong> •{" "}
              Section <strong>CSE-{user?.profile?.sectionId?.sectionName || user?.profile?.sectionName || "—"}</strong>
            </p>
          </div>
          <div className="welcome-badges">
            <span className="badge-tag">Dept: {user?.profile?.department || "CSE"}</span>
            <span className="badge-tag">
              Year {user?.profile?.currentYear || "—"} • Sem {user?.profile?.semesterNumber || "—"}
            </span>
          </div>
        </section>

        <Outlet context={{ refreshUnreadCount: () => api.get("/notifications?limit=5").then((r) => setUnreadCount(r.data?.unreadCount || 0)).catch(() => {}) }} />
      </main>

      <ChangePasswordModal isOpen={showPwdModal} onClose={() => setShowPwdModal(false)} />
    </div>
  );
}
