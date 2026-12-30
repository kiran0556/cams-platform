import { useState, useEffect, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import { Bell, CheckCheck, Clock } from "lucide-react";
import api from "../services/api";

export default function NotificationsPage() {
  const outletCtx = useOutletContext() || {};
  const refreshUnreadCount = outletCtx.refreshUnreadCount;
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get("/notifications?limit=60");
      setNotifications(res.data?.data || []);
      if (refreshUnreadCount) refreshUnreadCount();
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    load();
  }, [load]);

  const handleMarkRead = async (id) => {
    await api.patch(`/notifications/${id}/read`);
    load();
  };

  const handleMarkAllRead = async () => {
    await api.patch("/notifications/read-all");
    load();
  };

  const filtered = notifications.filter((n) => {
    if (filter === "UNREAD") return !n.isRead;
    if (filter !== "ALL") return n.category === filter;
    return true;
  });

  return (
    <div className="dashboard-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}>
        <h3><Bell size={18} /> Notifications & Academic Announcements</h3>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <select className="select-box" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="ALL">All Notices</option>
            <option value="UNREAD">Unread Only</option>
            <option value="ACADEMIC">Academic & Timetables</option>
            <option value="EXAMINATION">Examinations & Marks</option>
            <option value="ATTENDANCE">Attendance</option>
            <option value="SYSTEM">General / System</option>
          </select>
          <button type="button" className="btn-secondary" onClick={handleMarkAllRead}>
            <CheckCheck size={14} /> Mark All Read
          </button>
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: "center", padding: "30px" }}><Clock size={18} /> Loading notifications...</p>
      ) : filtered.length === 0 ? (
        <p style={{ color: "#64748b", padding: "20px 0" }}>No notifications match this filter.</p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {filtered.map((n) => (
            <div
              key={n._id}
              style={{
                padding: "14px 16px",
                borderRadius: "10px",
                background: n.isRead ? "#f8fafc" : "#faf5ff",
                border: `1px solid ${n.isRead ? "#e2e8f0" : "#99f6e4"}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "12px"
              }}
            >
              <div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "4px" }}>
                  <span className="badge-tag" style={{ fontSize: "11px" }}>{n.category}</span>
                  {!n.isRead && <span className="status-badge active" style={{ fontSize: "10px" }}>NEW</span>}
                  <span style={{ fontSize: "12px", color: "#64748b" }}>{new Date(n.createdAt).toLocaleString()}</span>
                </div>
                <strong style={{ color: "#1e293b", fontSize: "15px" }}>{n.title}</strong>
                <p style={{ color: "#475569", fontSize: "13px", margin: "4px 0 0" }}>{n.message}</p>
              </div>
              {!n.isRead && (
                <button type="button" className="btn-secondary" style={{ fontSize: "12px", whiteSpace: "nowrap" }} onClick={() => handleMarkRead(n._id)}>
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
