import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Clock,
  Award,
  Bell,
  BookOpen,
  ArrowRight
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";

const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export default function DashboardPage() {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState(null);
  const [profile, setProfile] = useState(null);
  const [timetable, setTimetable] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const todayCode = DAYS[new Date().getDay()];

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const [attRes, profRes, notifRes] = await Promise.allSettled([
          api.get("/attendance/student/my-attendance"),
          api.get("/students/my/profile"),
          api.get("/notifications?limit=5")
        ]);

        if (attRes.status === "fulfilled") setAttendance(attRes.value.data?.data || null);
        if (profRes.status === "fulfilled") {
          const p = profRes.value.data?.data || null;
          setProfile(p);
          const secId = p?.activeEnrollment?.sectionId?._id || p?.activeEnrollment?.sectionId || user?.profile?.sectionId?._id || user?.profile?.sectionId;
          if (secId) {
            api.get(`/timetables/section/${secId}`)
              .then((tRes) => setTimetable(tRes.data?.data || null))
              .catch(() => {});
          }
        }
        if (notifRes.status === "fulfilled") setNotifications(notifRes.value.data?.data || []);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [user]);

  const pct = attendance?.overallPercentage ?? profile?.attendanceStats?.percentage ?? 0;
  const totalHeld = attendance?.totalClasses ?? profile?.attendanceStats?.totalSessions ?? 0;
  const attended = attendance?.totalAttended ?? profile?.attendanceStats?.attendedSessions ?? 0;
  const subjects = attendance?.subjects || profile?.subjectAttendance || [];
  const marks = profile?.midMarks || [];
  const todayPeriods = (timetable?.grid || [])
    .filter((c) => c.dayOfWeek === todayCode)
    .sort((a, b) => a.periodNumber - b.periodNumber);

  const getEligibilityBadge = () => {
    if (totalHeld === 0) {
      return { label: "No Attendance Sessions Recorded Yet", color: "#475569", bg: "#f1f5f9", icon: Clock };
    }
    if (pct >= 75) {
      return { label: "Good Attendance (Eligible for Exams)", color: "#166534", bg: "#dcfce7", icon: CheckCircle2 };
    }
    if (pct >= 65) {
      return { label: "Attendance Warning (Condonation Range)", color: "#b45309", bg: "#fef3c7", icon: AlertTriangle };
    }
    return { label: "Shortage of Attendance (< 65%)", color: "#b91c1c", bg: "#fee2e2", icon: AlertCircle };
  };

  const badge = getEligibilityBadge();
  const BadgeIcon = badge.icon;

  if (loading) {
    return (
      <div className="dashboard-card" style={{ textAlign: "center", padding: "48px" }}>
        <Clock size={32} color="#0f766e" style={{ margin: "0 auto 12px" }} />
        <p>Loading your academic dashboard...</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Top Academic Summary Cards */}
      <div className="summary-grid">
        <div className="metric-card">
          <div className="metric-icon" style={{ background: badge.bg, color: badge.color }}>
            <BadgeIcon size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Overall Attendance</span>
            <span className="metric-value">{totalHeld > 0 ? `${pct.toFixed(1)}%` : "—"}</span>
            <span style={{ fontSize: "12px", color: badge.color, fontWeight: 600 }}>
              {attended} / {totalHeld} classes • {badge.label}
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#ccfbf1", color: "#0f766e" }}>
            <BookOpen size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Academic Placement</span>
            <span className="metric-value">
              CSE-{profile?.activeEnrollment?.sectionId?.sectionName || profile?.sectionName || "—"}
            </span>
            <span style={{ fontSize: "12px", color: "#64748b" }}>
              Year {profile?.currentYear || "—"} • Sem {profile?.semesterNumber || "—"} • AY {profile?.academicYearLabel || "2026-27"}
            </span>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#e0e7ff", color: "#3730a3" }}>
            <Award size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Published Internal Marks</span>
            <span className="metric-value">{marks.length} Records</span>
            <Link to="/marks" style={{ fontSize: "12px", color: "#4338ca", fontWeight: 600, textDecoration: "none" }}>
              View Marks <ArrowRight size={12} style={{ verticalAlign: "middle" }} />
            </Link>
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#fef3c7", color: "#92400e" }}>
            <Bell size={22} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Recent Notices</span>
            <span className="metric-value">{notifications.length}</span>
            <Link to="/notifications" style={{ fontSize: "12px", color: "#92400e", fontWeight: 600, textDecoration: "none" }}>
              Open Inbox <ArrowRight size={12} style={{ verticalAlign: "middle" }} />
            </Link>
          </div>
        </div>
      </div>

      {/* Today's Timetable + Latest Notifications */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
        <div className="dashboard-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h3><Clock size={18} /> Today&apos;s Timetable ({todayCode})</h3>
            <Link to="/timetable" className="btn-secondary" style={{ fontSize: "12px", padding: "5px 10px", textDecoration: "none" }}>
              Full Week
            </Link>
          </div>

          {todayCode === "SUN" ? (
            <p style={{ color: "#64748b", padding: "16px 0" }}>Sunday — No classes scheduled today.</p>
          ) : todayPeriods.length === 0 ? (
            <p style={{ color: "#64748b", padding: "16px 0" }}>No published timetable found for your section yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {todayPeriods.map((cell) => (
                <div
                  key={cell.periodNumber}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: "#f8fafc",
                    border: "1px solid #e2e8f0"
                  }}
                >
                  <div>
                    <strong style={{ color: "#0f172a" }}>Period {cell.periodNumber}: {cell.subjectCode}</strong>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      {cell.subjectName || cell.subjectCode} • Faculty: {cell.facultyId?.name || cell.facultyShortCode}
                    </div>
                  </div>
                  <span className="badge-tag" style={{ fontSize: "11px" }}>Hall {cell.room || "316"}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dashboard-card">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h3><Bell size={18} /> Recent Announcements</h3>
            <Link to="/notifications" className="btn-secondary" style={{ fontSize: "12px", padding: "5px 10px", textDecoration: "none" }}>
              View All
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p style={{ color: "#64748b", padding: "16px 0" }}>No notifications yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {notifications.map((n) => (
                <div
                  key={n._id}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "8px",
                    background: n.isRead ? "#f8fafc" : "#faf5ff",
                    border: `1px solid ${n.isRead ? "#e2e8f0" : "#99f6e4"}`
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
                    <strong style={{ fontSize: "13px", color: "#1e293b" }}>{n.title}</strong>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {new Date(n.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 0" }}>{n.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Subject-wise Attendance Snapshot */}
      <div className="dashboard-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <h3><CheckCircle2 size={18} /> Subject-Wise Attendance Summary</h3>
          <Link to="/attendance" className="btn-secondary" style={{ fontSize: "12px", padding: "5px 10px", textDecoration: "none" }}>
            Detailed History
          </Link>
        </div>

        {subjects.length === 0 ? (
          <p style={{ color: "#64748b" }}>No subject attendance records have been submitted yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject</th>
                  <th>Held</th>
                  <th>Attended</th>
                  <th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((sub) => {
                  const sPct = sub.percentage ?? 0;
                  return (
                    <tr key={sub.subjectId || sub.courseCode || sub.subjectCode}>
                      <td><strong>{sub.courseCode || sub.subjectCode}</strong></td>
                      <td>{sub.courseTitle || sub.subjectName}</td>
                      <td>{sub.totalHeld ?? sub.totalSessions}</td>
                      <td>{sub.attended ?? sub.attendedSessions}</td>
                      <td>
                        <span className={`status-badge ${sPct >= 75 ? "active" : sPct >= 65 ? "pending" : "danger"}`}>
                          {Number(sPct).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
