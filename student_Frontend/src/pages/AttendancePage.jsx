import { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Clock, UserX, BookOpen, Download, Search } from "lucide-react";
import api from "../services/api";
import { downloadCSV } from "../utils/exportHelpers";

export default function AttendancePage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [subjectFilter, setSubjectFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    api.get("/attendance/student/my-attendance")
      .then((res) => setSummary(res.data?.data || null))
      .catch(() => setSummary(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="dashboard-card" style={{ textAlign: "center", padding: "40px" }}>
        <Clock size={32} color="#0f766e" style={{ margin: "0 auto 10px" }} />
        <p>Loading attendance record...</p>
      </div>
    );
  }

  const totalClasses = summary?.totalClasses || 0;
  const totalAttended = summary?.totalAttended || 0;
  const totalAbsent = summary?.totalAbsent || 0;
  const pct = summary?.overallPercentage || 0;
  const subjects = summary?.subjects || [];
  const entries = summary?.recentEntries || [];

  const filteredEntries = entries.filter((e) => {
    if (subjectFilter !== "ALL" && e.subjectCode !== subjectFilter) return false;
    if (statusFilter !== "ALL" && e.status !== statusFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        (e.subjectCode || "").toLowerCase().includes(q) ||
        (e.subjectTitle || "").toLowerCase().includes(q) ||
        (e.facultyCode || "").toLowerCase().includes(q)
      );
    }
    return true;
  });

  // Monthly breakdown from recent entries
  const monthlyMap = {};
  entries.forEach((e) => {
    const d = new Date(e.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!monthlyMap[key]) monthlyMap[key] = { month: key, total: 0, present: 0, absent: 0 };
    monthlyMap[key].total++;
    if (e.status === "PRESENT") monthlyMap[key].present++;
    else monthlyMap[key].absent++;
  });
  const monthlyStats = Object.values(monthlyMap).sort((a, b) => b.month.localeCompare(a.month));

  const handleDownloadReport = () => {
    downloadCSV(
      "my-attendance-report.csv",
      ["Subject Code", "Subject Title", "Faculty", "Classes Held", "Attended", "Absent", "Percentage"],
      subjects.map((s) => [s.courseCode, s.courseTitle, s.facultyName, s.totalHeld, s.attended, s.absent, `${s.percentage}%`])
    );
  };

  return (
    <div className="attendance-container">
      <div className="student-attendance-banner">
        <div>
          <span style={{ fontSize: "13px", opacity: 0.9, textTransform: "uppercase", letterSpacing: "1px", fontWeight: 700 }}>
            Cumulative Attendance Record
          </span>
          <div className="student-attendance-score">
            <span className="percent-num">{totalClasses > 0 ? `${pct.toFixed(1)}%` : "0.0%"}</span>
            <span style={{ fontSize: "15px", opacity: 0.85 }}>Overall Attendance</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          {totalClasses === 0 ? (
            <span className="attendance-eligibility-pill" style={{ background: "rgba(255,255,255,0.2)", color: "#fff" }}>
              <Clock size={16} /> No Sessions Recorded Yet
            </span>
          ) : pct >= 75 ? (
            <span className="attendance-eligibility-pill" style={{ background: "rgba(34, 197, 94, 0.3)", color: "#bbf7d0", border: "1px solid rgba(187, 247, 208, 0.4)" }}>
              <CheckCircle2 size={16} /> Good Attendance — Eligible for Exams
            </span>
          ) : pct >= 65 ? (
            <span className="attendance-eligibility-pill" style={{ background: "rgba(245, 158, 11, 0.3)", color: "#fef08a", border: "1px solid rgba(254, 240, 138, 0.4)" }}>
              <AlertTriangle size={16} /> Attendance Warning (Condonation Range)
            </span>
          ) : (
            <span className="attendance-eligibility-pill" style={{ background: "rgba(239, 68, 68, 0.3)", color: "#fecaca", border: "1px solid rgba(254, 202, 202, 0.4)" }}>
              <AlertCircle size={16} /> Shortage of Attendance (&lt; 65%)
            </span>
          )}

          {subjects.length > 0 && (
            <button type="button" className="btn-secondary" onClick={handleDownloadReport}>
              <Download size={14} /> Export CSV
            </button>
          )}
        </div>
      </div>

      <div className="summary-grid" style={{ marginBottom: "20px" }}>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#ccfbf1", color: "#0f766e" }}><Clock size={20} /></div>
          <div className="metric-details">
            <span className="metric-label">Total Classes Held</span>
            <span className="metric-value">{totalClasses}</span>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#dcfce7", color: "#166534" }}><CheckCircle2 size={20} /></div>
          <div className="metric-details">
            <span className="metric-label">Classes Attended</span>
            <span className="metric-value">{totalAttended}</span>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#fee2e2", color: "#b91c1c" }}><UserX size={20} /></div>
          <div className="metric-details">
            <span className="metric-label">Classes Absent</span>
            <span className="metric-value">{totalAbsent}</span>
          </div>
        </div>
      </div>

      {/* Daily Attendance (Subjects as Rows × Dates as Columns + Subject-Wise Summary Below) */}
      {(() => {
        const cal = summary?.semesterCalendar;
        const enrolled = summary?.enrolledSubjects || [];

        // Merge enrolled subjects with any subjects present in attendance summary
        const subjectMap = new Map();
        enrolled.forEach((s) => {
          const code = s.courseCode || s.courseTitle;
          if (!subjectMap.has(code)) {
            subjectMap.set(code, {
              courseCode: s.courseCode || code,
              courseTitle: s.courseTitle || s.courseCode || "Subject",
              attended: 0,
              totalHeld: 0,
              absent: 0,
              percentage: 0,
              byDate: {}
            });
          }
        });
        subjects.forEach((s) => {
          const code = s.courseCode || s.courseTitle;
          const existing = subjectMap.get(code) || {
            courseCode: s.courseCode || code,
            courseTitle: s.courseTitle || s.courseCode || "Subject",
            attended: 0,
            totalHeld: 0,
            absent: 0,
            percentage: 0,
            byDate: {}
          };
          existing.attended = s.attended || 0;
          existing.totalHeld = s.totalHeld || 0;
          existing.absent = s.absent || 0;
          existing.percentage = s.percentage || 0;
          subjectMap.set(code, existing);
        });

        // Populate subject × date cells from attendance entries
        const dateSet = new Set(cal?.dates || []);
        entries.forEach((e) => {
          const dStr = new Date(e.date).toISOString().slice(0, 10);
          dateSet.add(dStr);
          const code = e.subjectCode || e.subjectTitle || "Subject";
          if (!subjectMap.has(code)) {
            subjectMap.set(code, {
              courseCode: e.subjectCode || code,
              courseTitle: e.subjectTitle || code,
              attended: 0,
              totalHeld: 0,
              absent: 0,
              percentage: 0,
              byDate: {}
            });
          }
          const row = subjectMap.get(code);
          const statusCode = e.status === "PRESENT" ? "P" : "A";
          if (row.byDate[dStr] !== "A") row.byDate[dStr] = statusCode;
        });

        const matrixRows = Array.from(subjectMap.values()).sort((a, b) =>
          String(a.courseCode).localeCompare(String(b.courseCode))
        );
        const calendarDates = cal?.dates?.length ? cal.dates : Array.from(dateSet).sort();

        return (
          <>
            <div className="dashboard-card" style={{ marginBottom: "20px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px", marginBottom: "12px" }}>
                <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                  <CheckCircle2 size={18} color="#0f766e" /> Daily Attendance
                </h3>
                {cal && (
                  <span style={{ fontSize: "12px", color: "#64748b" }}>
                    {cal.startDate} to {cal.endDate} · <strong>{cal.totalDays}</strong> working days
                  </span>
                )}
              </div>

              <div style={{ overflowX: "auto", overflowY: "auto", maxHeight: "420px", paddingBottom: "6px" }}>
                <table style={{ borderCollapse: "collapse", minWidth: "max-content", width: "100%", fontSize: "12.5px" }}>
                  <thead>
                    <tr style={{ background: "#f0fdfa" }}>
                      <th
                        style={{
                          position: "sticky",
                          left: 0,
                          top: 0,
                          zIndex: 4,
                          background: "#f0fdfa",
                          padding: "10px 14px",
                          textAlign: "left",
                          borderBottom: "1.5px solid #99f6e4",
                          borderRight: "1.5px solid #99f6e4",
                          color: "#0f766e",
                          whiteSpace: "nowrap",
                          minWidth: "200px"
                        }}
                      >
                        Subject Name
                      </th>
                      {calendarDates.map((d) => {
                        const dt = new Date(`${d}T00:00:00.000Z`);
                        const label = dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
                        return (
                          <th
                            key={d}
                            style={{
                              position: "sticky",
                              top: 0,
                              zIndex: 2,
                              background: "#f0fdfa",
                              padding: "10px 10px",
                              textAlign: "center",
                              borderBottom: "1.5px solid #99f6e4",
                              borderRight: "1px solid #e2e8f0",
                              color: "#0f766e",
                              whiteSpace: "nowrap",
                              minWidth: "58px"
                            }}
                            title={d}
                          >
                            {label}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={calendarDates.length + 1}
                          style={{ textAlign: "center", padding: "24px", color: "#64748b" }}
                        >
                          No enrolled subjects found yet.
                        </td>
                      </tr>
                    ) : (
                      matrixRows.map((row, idx) => (
                        <tr key={row.courseCode} style={{ background: idx % 2 === 0 ? "#ffffff" : "#f8fffe" }}>
                          <td
                            style={{
                              position: "sticky",
                              left: 0,
                              zIndex: 2,
                              background: idx % 2 === 0 ? "#ffffff" : "#f8fffe",
                              padding: "10px 14px",
                              fontWeight: 600,
                              color: "#0f172a",
                              borderBottom: "1px solid #e2e8f0",
                              borderRight: "1.5px solid #99f6e4",
                              whiteSpace: "nowrap"
                            }}
                            title={row.courseTitle}
                          >
                            {row.courseTitle}
                          </td>
                          {calendarDates.map((d) => {
                            const code = row.byDate[d];
                            return (
                              <td
                                key={d}
                                style={{
                                  padding: "7px 6px",
                                  textAlign: "center",
                                  borderBottom: "1px solid #f1f5f9",
                                  borderRight: "1px solid #f1f5f9"
                                }}
                              >
                                {code === "P" ? (
                                  <span
                                    style={{
                                      display: "inline-block",
                                      minWidth: "26px",
                                      padding: "3px 7px",
                                      borderRadius: "6px",
                                      fontWeight: 700,
                                      background: "#dcfce7",
                                      color: "#15803d",
                                      boxShadow: "0 1px 4px rgba(22, 163, 74, 0.25)"
                                    }}
                                  >
                                    P
                                  </span>
                                ) : code === "A" ? (
                                  <span
                                    style={{
                                      display: "inline-block",
                                      minWidth: "26px",
                                      padding: "3px 7px",
                                      borderRadius: "6px",
                                      fontWeight: 700,
                                      background: "#fee2e2",
                                      color: "#b91c1c",
                                      boxShadow: "0 1px 4px rgba(220, 38, 38, 0.25)"
                                    }}
                                  >
                                    A
                                  </span>
                                ) : (
                                  <span style={{ color: "#cbd5e1" }}>—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Subject-Wise Attendance Summary Table directly below Daily Attendance */}
            <div className="dashboard-card" style={{ marginBottom: "20px" }}>
              <h3 style={{ margin: "0 0 12px 0", display: "flex", alignItems: "center", gap: "8px" }}>
                <BookOpen size={18} color="#0f766e" /> Subject-Wise Attendance Summary
              </h3>
              <div style={{ overflowX: "auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Subject Name</th>
                      <th style={{ textAlign: "center" }}>Attendance Percentage</th>
                      <th style={{ textAlign: "center" }}>Classes Attended</th>
                      <th style={{ textAlign: "center" }}>Classes Conducted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matrixRows.length === 0 ? (
                      <tr>
                        <td colSpan="4" style={{ textAlign: "center", padding: "20px", color: "#64748b" }}>
                          No enrolled subjects available.
                        </td>
                      </tr>
                    ) : (
                      matrixRows.map((row) => {
                        const pctVal = row.totalHeld > 0 ? Number(((row.attended / row.totalHeld) * 100).toFixed(1)) : 0;
                        return (
                          <tr key={row.courseCode}>
                            <td><strong>{row.courseTitle}</strong></td>
                            <td style={{ textAlign: "center" }}>
                              <span
                                style={{
                                  display: "inline-block",
                                  minWidth: "56px",
                                  padding: "3px 10px",
                                  borderRadius: "999px",
                                  fontWeight: 700,
                                  fontSize: "12.5px",
                                  background: row.totalHeld === 0 ? "#f1f5f9" : pctVal >= 75 ? "#dcfce7" : pctVal >= 65 ? "#fef3c7" : "#fee2e2",
                                  color: row.totalHeld === 0 ? "#64748b" : pctVal >= 75 ? "#15803d" : pctVal >= 65 ? "#b45309" : "#b91c1c"
                                }}
                              >
                                {row.totalHeld > 0 ? `${pctVal}%` : "0%"}
                              </span>
                            </td>
                            <td style={{ textAlign: "center", fontWeight: 600 }}>{row.attended}</td>
                            <td style={{ textAlign: "center", fontWeight: 600 }}>{row.totalHeld}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        );
      })()}

      {/* Subject-wise Breakdown */}
      <div className="dashboard-card">
        <h3><BookOpen size={18} /> Subject-Wise Attendance Breakdown</h3>
        {subjects.length === 0 ? (
          <p style={{ color: "#64748b", marginTop: "10px" }}>No attendance sessions have been recorded for your section yet.</p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: "14px" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Subject Code</th>
                  <th>Subject Title</th>
                  <th>Faculty</th>
                  <th>Held</th>
                  <th>Attended</th>
                  <th>Absent</th>
                  <th>Percentage</th>
                  <th style={{ width: "160px" }}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {subjects.map((sub) => {
                  const statusColor = sub.percentage >= 75 ? "high" : sub.percentage >= 65 ? "medium" : "low";
                  return (
                    <tr key={sub.subjectId || sub.courseCode}>
                      <td><strong>{sub.courseCode}</strong></td>
                      <td>{sub.courseTitle}</td>
                      <td>{sub.facultyName} {sub.facultyCode ? `(${sub.facultyCode})` : ""}</td>
                      <td>{sub.totalHeld}</td>
                      <td><strong style={{ color: "#166534" }}>{sub.attended}</strong></td>
                      <td><span style={{ color: sub.absent > 0 ? "#b91c1c" : "#64748b" }}>{sub.absent}</span></td>
                      <td><strong>{sub.percentage.toFixed(1)}%</strong></td>
                      <td>
                        <div className="progress-track">
                          <div className={`progress-bar-fill ${statusColor}`} style={{ width: `${Math.min(100, sub.percentage)}%` }} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Monthly Summary */}
      {monthlyStats.length > 0 && (
        <div className="dashboard-card" style={{ marginTop: "20px" }}>
          <h3><Clock size={18} /> Monthly Attendance Summary (Recent Sessions)</h3>
          <div className="summary-grid" style={{ marginTop: "12px" }}>
            {monthlyStats.map((m) => {
              const mPct = m.total > 0 ? ((m.present / m.total) * 100).toFixed(1) : "0.0";
              return (
                <div key={m.month} className="metric-card">
                  <div className="metric-details">
                    <span className="metric-label">{m.month}</span>
                    <span className="metric-value">{mPct}%</span>
                    <span style={{ fontSize: "12px", color: "#64748b" }}>{m.present} Present / {m.absent} Absent</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Period-wise Daily History with Filters */}
      <div className="dashboard-card" style={{ marginTop: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <h3><Clock size={18} /> Recent Period-Wise Attendance History</h3>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <div className="input-with-icon" style={{ minWidth: "180px" }}>
              <Search size={14} />
              <input
                type="text"
                placeholder="Search subject/faculty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <select className="select-box" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="ALL">All Subjects</option>
              {subjects.map((s) => (
                <option key={s.courseCode} value={s.courseCode}>{s.courseCode}</option>
              ))}
            </select>
            <select className="select-box" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="ALL">All Status</option>
              <option value="PRESENT">Present</option>
              <option value="ABSENT">Absent</option>
            </select>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <p style={{ color: "#64748b", marginTop: "12px" }}>No matching attendance entries found.</p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: "12px" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Period</th>
                  <th>Subject</th>
                  <th>Faculty</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{new Date(entry.date).toLocaleDateString()}</td>
                    <td>{entry.dayOfWeek}</td>
                    <td>Period {entry.periodNumber}</td>
                    <td>{entry.subjectCode} — {entry.subjectTitle}</td>
                    <td>{entry.facultyCode || "—"}</td>
                    <td>
                      <span className={`status-badge ${entry.status === "PRESENT" ? "active" : "danger"}`}>
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
