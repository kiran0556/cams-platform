import { useState, useEffect } from "react";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    api.get("/students/my/profile")
      .then((res) => setProfile(res.data?.data || null))
      .catch(() => {});
  }, []);

  const p = profile || user?.profile || {};
  const sec = p.activeEnrollment?.sectionId || p.sectionId || {};

  return (
    <div className="dashboard-card" style={{ maxWidth: "740px", padding: "24px 28px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px", paddingBottom: "16px", borderBottom: "1px solid #ebdcf5" }}>
        <div
          style={{
            width: "60px",
            height: "60px",
            borderRadius: "50%",
            background: "linear-gradient(135deg, #0f766e 0%, #4a1d68 100%)",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "22px",
            fontWeight: 700
          }}
        >
          {(p.name || user?.name || "S").charAt(0).toUpperCase()}
        </div>
        <div>
          <h3 style={{ margin: 0, fontSize: "18px" }}>{p.name || user?.name}</h3>
          <p style={{ margin: "4px 0 0", color: "#0f766e", fontWeight: 700, fontSize: "14px" }}>
            Roll Number: {p.rollNumber || user?.email?.split("@")[0]?.toUpperCase()}
          </p>
          <span className="status-badge active" style={{ marginTop: "4px", display: "inline-block" }}>
            {p.profileStatus || "ACTIVE"}
          </span>
        </div>
      </div>

      <table className="profile-table">
        <tbody>
          <tr><td style={{ width: "210px" }}>Roll Number</td><td><strong>{p.rollNumber || "—"}</strong></td></tr>
          <tr><td>Full Name</td><td><strong>{p.name || user?.name}</strong></td></tr>
          <tr><td>Department</td><td>{p.department || "CSE"}</td></tr>
          <tr><td>Current Year & Semester</td><td>Year {p.currentYear || "—"} • Semester {p.semesterNumber || "—"}</td></tr>
          <tr><td>Enrolled Section</td><td><strong>Section CSE-{sec.sectionName || p.sectionName || "—"}</strong></td></tr>
          <tr><td>Assigned Lecture Hall</td><td>{sec.lectureHall || "—"}</td></tr>
          <tr><td>Academic Batch</td><td>{p.startYear && p.passingYear ? `${p.startYear} – ${p.passingYear}` : "—"}</td></tr>
          <tr><td>Gender</td><td>{p.gender === "M" ? "Male" : p.gender === "F" ? "Female" : p.gender || "—"}</td></tr>
          <tr><td>College Email</td><td>{p.collegeEmail || user?.email}</td></tr>
          <tr><td>Phone</td><td>{p.phone || "—"}</td></tr>
          <tr><td>Parent Phone</td><td>{p.parentPhone || "—"}</td></tr>
        </tbody>
      </table>
      <p style={{ fontSize: "12px", color: "#64748b", marginTop: "14px" }}>
        Academic details are managed by the HOD / Department Administration and cannot be modified by students.
      </p>
    </div>
  );
}
