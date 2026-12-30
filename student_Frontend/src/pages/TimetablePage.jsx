import { useState, useEffect } from "react";
import { Building, FileText, Table, Download, CalendarX } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../hooks/useAuth";

export default function TimetablePage() {
  const { user } = useAuth();
  const [sections, setSections] = useState([]);
  const selectedSectionId = user?.profile?.sectionId?._id || user?.profile?.sectionId || "";
  const [timetable, setTimetable] = useState(null);
  const [imageUrl, setImageUrl] = useState("");
  const [viewMode, setViewMode] = useState("grid");
  const [selectedDay, setSelectedDay] = useState(() => {
    const map = ["MON", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
    return map[new Date().getDay()] || "MON";
  });
  const [loading, setLoading] = useState(Boolean(selectedSectionId));
  const periodTimes = {
    1: "09:30-10:20",
    2: "10:20-11:10",
    3: "11:30-12:20",
    4: "12:20-01:10",
    5: "02:00-02:50",
    6: "02:50-03:40",
    7: "03:40-04:30"
  };

  useEffect(() => {
    api.get("/sections")
      .then((res) => setSections(res.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedSectionId) return;
    let cancelled = false;
    api.get(`/timetables/section/${selectedSectionId}`)
      .then((res) => {
        if (!cancelled) setTimetable(res.data?.data || null);
      })
      .catch(() => {
        if (!cancelled) setTimetable(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedSectionId]);

  useEffect(() => {
    let activeObjectUrl = "";
    let cancelled = false;
    if (!selectedSectionId || viewMode !== "image") {
      return;
    }
    api.get(`/timetables/image/${selectedSectionId}`, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        activeObjectUrl = URL.createObjectURL(res.data);
        setImageUrl(activeObjectUrl);
      })
      .catch(() => {
        if (!cancelled) setImageUrl("");
      });

    return () => {
      cancelled = true;
      if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
    };
  }, [selectedSectionId, viewMode]);

  const handleDownloadPdf = async () => {
    if (!selectedSectionId) return;
    try {
      const res = await api.get(`/timetables/pdf/${selectedSectionId}`, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    } catch {
      alert("Timetable PDF document is not available for this section.");
    }
  };

  const isMatch = Boolean(timetable && String(timetable.sectionId?._id || timetable.sectionId) === String(selectedSectionId));
  const ownSection = sections.find((s) => String(s._id) === String(selectedSectionId));

  return (
    <div className="dashboard-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginBottom: "16px", background: "#fbf8fd", padding: "14px 18px", borderRadius: "10px", border: "1px solid #e9d5f7" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <Building size={20} color="#0f766e" />
          <div>
            <strong style={{ fontSize: "14px", color: "#4a1d68", display: "block" }}>
              {ownSection ? `Section CSE-${ownSection.sectionName} (Sem ${ownSection.semesterNumber}) Timetable` : "My Section Timetable"}
            </strong>
            <span style={{ fontSize: "12px", color: "#64748b" }}>Published official schedule from shared backend</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
          <div className="timetable-view-toggle">
            <button type="button" className={viewMode === "grid" ? "active" : ""} onClick={() => setViewMode("grid")}>
              <Table size={14} style={{ marginRight: "4px" }} /> Data Matrix Grid
            </button>
            <button type="button" className={viewMode === "image" ? "active" : ""} onClick={() => setViewMode("image")}>
              <FileText size={14} style={{ marginRight: "4px" }} /> Official Image
            </button>
          </div>
          {selectedSectionId && isMatch && (
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="btn-secondary"
              style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px" }}
            >
              <Download size={14} /> Download PDF
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p style={{ textAlign: "center", padding: "30px" }}>Loading timetable...</p>
      ) : !isMatch ? (
        <div style={{ textAlign: "center", padding: "40px 20px", border: "1.5px dashed #cbd5e1", borderRadius: "12px" }}>
          <CalendarX size={32} color="#dc2626" style={{ margin: "0 auto 10px" }} />
          <h3 style={{ color: "#991b1b" }}>Timetable Not Added</h3>
          <p style={{ color: "#64748b", fontSize: "14px" }}>No published timetable has been added for your section yet.</p>
        </div>
      ) : viewMode === "image" ? (
        <div className="timetable-paper-wrapper">
          {imageUrl ? (
            <img
              key={selectedSectionId}
              src={imageUrl}
              alt="Official Section Timetable"
              className="timetable-paper-image"
            />
          ) : (
            <p style={{ textAlign: "center", color: "#64748b", padding: "24px" }}>Timetable image unavailable for this document.</p>
          )}
        </div>
      ) : (
        <>
          {/* Desktop / Laptop Full Matrix Grid */}
          <div className="timetable-matrix-wrapper tt-desktop-view">
            <table className="timetable-matrix">
              <thead>
                <tr>
                  <th>Day / Period</th>
                  <th>Period 1<span className="period-time-sub">09:30-10:20</span></th>
                  <th>Period 2<span className="period-time-sub">10:20-11:10</span></th>
                  <th>Period 3<span className="period-time-sub">11:30-12:20</span></th>
                  <th>Period 4<span className="period-time-sub">12:20-01:10</span></th>
                  <th>Period 5<span className="period-time-sub">02:00-02:50</span></th>
                  <th>Period 6<span className="period-time-sub">02:50-03:40</span></th>
                  <th>Period 7<span className="period-time-sub">03:40-04:30</span></th>
                </tr>
              </thead>
              <tbody>
                {["MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
                  <tr key={day}>
                    <td className="day-cell">{day}</td>
                    {[1, 2, 3, 4, 5, 6, 7].map((pNum) => {
                      const cell = timetable.grid?.find((c) => c.dayOfWeek === day && Number(c.periodNumber) === pNum);
                      return (
                        <td key={pNum} className={cell?.isLabSession ? "lab-cell" : ""}>
                          {cell ? (
                            <div>
                              <strong>{cell.subjectCode}</strong>
                              <div style={{ fontSize: "11px", color: "#475569" }}>{cell.subjectName}</div>
                              <div style={{ fontSize: "11px", color: "#0f766e", fontWeight: 600 }}>
                                {cell.facultyId?.name || cell.facultyShortCode}
                              </div>
                            </div>
                          ) : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile / Tablet Day-Wise Period Card View */}
          <div className="tt-mobile-view">
            <div className="tt-day-tabs" role="tablist" aria-label="Select timetable day">
              {["MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
                <button
                  key={day}
                  type="button"
                  role="tab"
                  aria-selected={selectedDay === day}
                  className={`tt-day-tab ${selectedDay === day ? "active" : ""}`}
                  onClick={() => setSelectedDay(day)}
                >
                  {day}
                </button>
              ))}
            </div>
            <div className="tt-period-cards">
              {[1, 2, 3, 4, 5, 6, 7].map((pNum) => {
                const cell = timetable.grid?.find((c) => c.dayOfWeek === selectedDay && Number(c.periodNumber) === pNum);
                return (
                  <div key={pNum} className={`tt-period-card ${cell?.isLabSession ? "lab" : ""}`}>
                    <div className="tt-period-badge">
                      P{pNum}
                      <small>{periodTimes[pNum]}</small>
                    </div>
                    {cell ? (
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontWeight: 700, fontSize: "13.5px", color: "#0f172a", display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                          <span>{cell.subjectName || cell.subjectCode}</span>
                          {cell.isLabSession && (
                            <span style={{ fontSize: "10px", fontWeight: 700, background: "#0f766e", color: "#fff", padding: "1px 6px", borderRadius: "4px" }}>LAB</span>
                          )}
                        </div>
                        <div style={{ fontSize: "12px", color: "#0f766e", fontWeight: 600, marginTop: "2px" }}>
                          {cell.facultyId?.name || cell.facultyShortCode || "—"}
                        </div>
                      </div>
                    ) : (
                      <span style={{ color: "#94a3b8", fontSize: "13px" }}>Free Period</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
