import { useState, useEffect, useMemo } from "react";
import { Award, Download, Search, Clock, BookOpen } from "lucide-react";
import api from "../services/api";
import { downloadCSV } from "../utils/exportHelpers";

const fmtMark = (val) => {
  if (val === null || val === undefined || val === "") return "—";
  const n = Number(val);
  if (Number.isNaN(n)) return "—";
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
};

export default function MarksPage() {
  const [marks, setMarks] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/students/my/marks")
      .then((res) => setMarks(res.data?.data?.midMarks || []))
      .catch(() => setMarks([]))
      .finally(() => setLoading(false));
  }, []);

  // Group marks by subject so students see Mid 1, Mid 2, and 80/20 Weighted Total clearly
  const subjectRows = useMemo(() => {
    const map = new Map();
    for (const m of marks) {
      const key = `${m.subjectCode || ""}|${m.subjectName || ""}`;
      if (!map.has(key)) {
        map.set(key, {
          subjectCode: m.subjectCode || "—",
          subjectName: m.subjectName || "Subject",
          maxMarks: m.maxMarks || 30,
          mid1: null,
          mid2: null
        });
      }
      const row = map.get(key);
      const code = String(m.examCode || "").toUpperCase();
      const name = String(m.examName || "").toUpperCase();
      const score = m.isAbsent ? 0 : Number(m.marksSecured ?? 0);
      if (code === "MID2" || name.includes("II") || name.includes("MID 2") || name.includes("MID-2")) {
        row.mid2 = score;
      } else {
        row.mid1 = score;
      }
    }

    return Array.from(map.values())
      .map((r) => {
        const hasAny = r.mid1 !== null || r.mid2 !== null;
        const v1 = r.mid1 ?? 0;
        const v2 = r.mid2 ?? 0;
        const total = hasAny ? Math.max(v1, v2) * 0.8 + Math.min(v1, v2) * 0.2 : null;
        return { ...r, total };
      })
      .sort((a, b) => a.subjectCode.localeCompare(b.subjectCode));
  }, [marks]);

  const filtered = subjectRows.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.subjectCode.toLowerCase().includes(q) ||
      r.subjectName.toLowerCase().includes(q)
    );
  });

  const avgScore = useMemo(() => {
    const valid = filtered.filter((r) => r.total !== null);
    if (valid.length === 0) return null;
    const sum = valid.reduce((acc, r) => acc + r.total, 0);
    return sum / valid.length;
  }, [filtered]);

  const totalMax = filtered.reduce((acc, r) => acc + (r.maxMarks || 30), 0);
  const totalSecured = filtered.reduce((acc, r) => acc + (r.total ?? 0), 0);

  const handleExport = () => {
    downloadCSV(
      "my-internal-marks.csv",
      ["Subject Code", "Subject Name", "Max Marks", "Mid 1", "Mid 2", "Total (80% Best + 20% Min)"],
      filtered.map((r) => [
        r.subjectCode,
        r.subjectName,
        r.maxMarks,
        r.mid1 !== null ? r.mid1 : "—",
        r.mid2 !== null ? r.mid2 : "—",
        r.total !== null ? fmtMark(r.total) : "—"
      ])
    );
  };

  if (loading) {
    return (
      <div className="dashboard-card" style={{ textAlign: "center", padding: "40px" }}>
        <Clock size={32} color="#0f766e" style={{ margin: "0 auto 10px" }} />
        <p>Loading internal marks...</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <div className="summary-grid">
        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#ccfbf1", color: "#0f766e" }}>
            <BookOpen size={20} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Subjects with Marks</span>
            <span className="metric-value">{filtered.length}</span>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#e0e7ff", color: "#3730a3" }}>
            <Award size={20} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Average Score</span>
            <span className="metric-value">{avgScore !== null ? `${fmtMark(avgScore)} / 30` : "—"}</span>
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-icon" style={{ background: "#dcfce7", color: "#166534" }}>
            <Award size={20} />
          </div>
          <div className="metric-details">
            <span className="metric-label">Total Score</span>
            <span className="metric-value">{filtered.length > 0 ? `${fmtMark(totalSecured)} / ${totalMax}` : "—"}</span>
          </div>
        </div>
      </div>

      <div className="dashboard-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
              <Award size={18} /> Internal Examination Marks
            </h3>
            <p style={{ margin: "4px 0 0", fontSize: "12px", color: "#64748b" }}>
              Final Total = 80% of higher Mid + 20% of lower Mid (out of 30)
            </p>
          </div>
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <div className="input-with-icon" style={{ minWidth: "190px" }}>
              <Search size={14} />
              <input
                type="text"
                placeholder="Search subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {filtered.length > 0 && (
              <button type="button" className="btn-secondary" onClick={handleExport}>
                <Download size={14} /> Export CSV
              </button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p style={{ color: "#64748b", marginTop: "16px" }}>
            No internal marks have been assigned yet. Marks will appear here as soon as faculty enters them.
          </p>
        ) : (
          <div style={{ overflowX: "auto", marginTop: "16px" }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Subject Code</th>
                  <th>Subject Name</th>
                  <th style={{ textAlign: "center" }}>Max Marks</th>
                  <th style={{ textAlign: "center" }}>Mid 1</th>
                  <th style={{ textAlign: "center" }}>Mid 2</th>
                  <th style={{ textAlign: "center" }}>Total (80% Best + 20% Min)</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r, idx) => (
                  <tr key={`${r.subjectCode}-${idx}`}>
                    <td>{idx + 1}</td>
                    <td><strong>{r.subjectCode}</strong></td>
                    <td>{r.subjectName}</td>
                    <td style={{ textAlign: "center" }}>{r.maxMarks}</td>
                    <td style={{ textAlign: "center" }}>
                      {r.mid1 !== null ? (
                        <span style={{ display: "inline-block", minWidth: "42px", padding: "3px 9px", borderRadius: "8px", background: "#f0fdfa", color: "#0f766e", fontWeight: 700 }}>
                          {fmtMark(r.mid1)}
                        </span>
                      ) : "—"}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {r.mid2 !== null ? (
                        <span style={{ display: "inline-block", minWidth: "42px", padding: "3px 9px", borderRadius: "8px", background: "#e0f2fe", color: "#0369a1", fontWeight: 700 }}>
                          {fmtMark(r.mid2)}
                        </span>
                      ) : "—"}
                    </td>
                    <td style={{ textAlign: "center" }}>
                      {r.total !== null ? (
                        <span style={{ display: "inline-block", minWidth: "50px", padding: "4px 11px", borderRadius: "999px", background: "#dcfce7", color: "#15803d", fontWeight: 800 }}>
                          {fmtMark(r.total)}
                        </span>
                      ) : "—"}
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
