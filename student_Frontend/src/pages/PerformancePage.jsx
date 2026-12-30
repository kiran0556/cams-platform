import { useState, useEffect } from "react";
import { TrendingUp, Clock, Download } from "lucide-react";
import api from "../services/api";
import { downloadCSV } from "../utils/exportHelpers";

export default function PerformancePage() {
  const [profile, setProfile] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get("/students/my/profile"),
      api.get("/attendance/student/my-attendance")
    ]).then(([pRes, aRes]) => {
      if (pRes.status === "fulfilled") setProfile(pRes.value.data?.data || null);
      if (aRes.status === "fulfilled") setAttendance(aRes.value.data?.data || null);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="dashboard-card" style={{ textAlign: "center", padding: "40px" }}>
        <Clock size={32} color="#0f766e" style={{ margin: "0 auto 10px" }} />
        <p>Loading academic performance...</p>
      </div>
    );
  }

  const subjects = attendance?.subjects || [];
  const marks = profile?.midMarks || [];
  const enrollments = profile?.enrollmentHistory || [];

  const handleDownloadAcademicReport = () => {
    downloadCSV(
      `academic-report-${profile?.rollNumber || "student"}.csv`,
      ["Category", "Code", "Title", "Metric", "Value"],
      [
        ...subjects.map((s) => ["Attendance", s.courseCode, s.courseTitle, `${s.attended}/${s.totalHeld}`, `${s.percentage}%`]),
        ...marks.map((m) => [m.examName, m.subjectCode, m.subjectName, `${m.marksSecured}/${m.maxMarks}`, m.isAbsent ? "ABSENT" : "PUBLISHED"])
      ]
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="dashboard-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h3><TrendingUp size={18} /> Academic Performance Overview</h3>
            <p style={{ fontSize: "13px", color: "#64748b", marginTop: "4px" }}>
              Combined view of recorded attendance, published internal marks, and semester enrollment history.
            </p>
          </div>
          {(subjects.length > 0 || marks.length > 0) && (
            <button type="button" className="btn-primary" onClick={handleDownloadAcademicReport}>
              <Download size={14} /> Download Academic Report (CSV)
            </button>
          )}
        </div>
      </div>

      {/* Semester Enrollment History */}
      <div className="dashboard-card">
        <h3>Semester Enrollment History</h3>
        {enrollments.length === 0 ? (
          <p style={{ color: "#64748b", marginTop: "10px" }}>No enrollment history available.</p>
        ) : (
          <table className="data-table" style={{ marginTop: "12px" }}>
            <thead>
              <tr>
                <th>Academic Year</th>
                <th>Semester</th>
                <th>Section</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enrollments.map((en) => (
                <tr key={en._id}>
                  <td>{en.academicYearId?.yearLabel || "—"}</td>
                  <td>Semester {en.semesterNumber}</td>
                  <td>CSE-{en.sectionId?.sectionName || "—"}</td>
                  <td><span className="status-badge active">{en.enrollmentStatus}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Subject-wise Performance Bars */}
      <div className="dashboard-card">
        <h3>Subject-Wise Progress Visualization</h3>
        {subjects.length === 0 && marks.length === 0 ? (
          <p style={{ color: "#64748b", marginTop: "10px" }}>
            No live attendance or published marks records exist yet to chart performance.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", marginTop: "12px" }}>
            {marks.map((m, i) => {
              const pct = m.maxMarks > 0 && !m.isAbsent ? (m.marksSecured / m.maxMarks) * 100 : 0;
              return (
                <div key={m._id || i}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                    <span><strong>{m.subjectCode}</strong> — {m.subjectName} ({m.examName})</span>
                    <strong>{m.isAbsent ? "ABSENT" : `${m.marksSecured}/${m.maxMarks} (${pct.toFixed(1)}%)`}</strong>
                  </div>
                  <div className="progress-track">
                    <div className="progress-bar-fill high" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
