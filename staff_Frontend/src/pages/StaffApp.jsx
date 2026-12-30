import { useState, useEffect, useRef } from "react";
import {
  GraduationCap,
  ShieldCheck,
  Briefcase,
  User,
  LockKeyhole,
  Mail,
  Eye,
  EyeOff,
  LogOut,
  Calendar,
  CalendarX,
  CheckCircle2,
  FileSpreadsheet,
  Clock,
  BookOpen,
  Award,
  Layers,
  Users,
  Search,
  Plus,
  X,
  Upload,
  AlertCircle,
  FileCheck,
  History,
  Table,
  FileUp,
  FileText,
  Check,
  AlertTriangle,
  UserX,
  UserCheck,
  RefreshCw,
  Download,
  CalendarDays,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  Building,
  Smartphone,
  WifiOff,
  Menu
} from "lucide-react";

import api from "../services/api";
import { promptPWAInstall, subscribeInstallPrompt, subscribeNetworkStatus } from "../utils/pwaRegister";
import "../styles/App.css";

export default function StaffApp() {
  const [screen, setScreen] = useState("login"); // 'login' | 'change-password' | 'dashboard'
  const [selectedRole, setSelectedRole] = useState("HOD");
  const [activeTab, setActiveTab] = useState("students"); // HOD primary tabs: 'students' | 'timetables' | 'marks'

  // Progressive Web App (PWA) installation and network status
  const [canInstallPWA, setCanInstallPWA] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const unsubInstall = subscribeInstallPrompt(setCanInstallPWA);
    const unsubNet = subscribeNetworkStatus(setIsOnline);
    return () => {
      unsubInstall();
      unsubNet();
    };
  }, []);

  // Auth form states
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const [user, setUser] = useState(null);
  const [message, setMessage] = useState({ text: "", type: "" });
  const [loading, setLoading] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // Master Data States
  const [academicYears, setAcademicYears] = useState([]);
  const [sections, setSections] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [studentsList, setStudentsList] = useState([]);
  const [subjectsList, setSubjectsList] = useState([]);
  const [importHistory, setImportHistory] = useState([]);

  // Filters & Search
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [showSectionModal, setShowSectionModal] = useState(false);
  const [showFacultyModal, setShowFacultyModal] = useState(false);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [studentModalStep, setStudentModalStep] = useState(1);

  // All Faculty cache for dropdown selection
  const [allFaculty, setAllFaculty] = useState([]);

  // Sections Tab State & Filter
  const [selectedAcademicYearFilter, setSelectedAcademicYearFilter] = useState("ALL");
  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [showEditSectionModal, setShowEditSectionModal] = useState(false);
  const [editingSection, setEditingSection] = useState(null);
  const [newYearData, setNewYearData] = useState({
    yearLabel: "2027-28",
    startDate: "2027-06-01",
    endDate: "2028-05-31",
    isActive: false
  });

  // Faculty Pagination & Edit State
  const [facultyPage, setFacultyPage] = useState(1);
  const facultyLimit = 10;
  const [facultyTotal, setFacultyTotal] = useState(0);
  const [facultyTotalPages, setFacultyTotalPages] = useState(1);
  const [facultySearch, setFacultySearch] = useState("");
  const [showEditFacultyModal, setShowEditFacultyModal] = useState(false);
  const [editingFaculty, setEditingFaculty] = useState(null);

  // Student Pagination, Filter & Edit State
  const [studentPage, setStudentPage] = useState(1);
  const studentLimit = 15;
  const [studentTotal, setStudentTotal] = useState(0);
  const [studentTotalPages, setStudentTotalPages] = useState(1);
  const [selectedStudentYearFilter, setSelectedStudentYearFilter] = useState("ALL");
  const [selectedStudentSemFilter, setSelectedStudentSemFilter] = useState("ALL");
  const [studentFilterStartYear, setStudentFilterStartYear] = useState("ALL");
  const studentFilterPassingYear = "ALL";
  const [studentFilterCurrentYear, setStudentFilterCurrentYear] = useState("ALL");
  const [studentFilterSection, setStudentFilterSection] = useState("ALL");
  const [sectionCounts, setSectionCounts] = useState({ ALL: 335, A: 65, B: 62, C: 64, D: 72, E: 72 });
  const [showEditStudentModal, setShowEditStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);

  // Timetable Tab Unified 5-Filter State
  const [timetableYearFilter, setTimetableYearFilter] = useState("ALL");
  const [timetableBatchFilter, setTimetableBatchFilter] = useState("ALL");
  const [timetableCurrentYearFilter, setTimetableCurrentYearFilter] = useState("ALL");
  const [timetableSemFilter, setTimetableSemFilter] = useState("5");
  const [timetableSectionFilter, setTimetableSectionFilter] = useState("A");

  // Attendance Tab Unified 5-Filter State
  const [attendanceYearFilter, setAttendanceYearFilter] = useState("ALL");
  const [attendanceBatchFilter, setAttendanceBatchFilter] = useState("ALL");
  const [attendanceCurrentYearFilter, setAttendanceCurrentYearFilter] = useState("ALL");
  const [attendanceSemFilter, setAttendanceSemFilter] = useState("5");
  const [attendanceSectionFilter, setAttendanceSectionFilter] = useState("ALL");

  // Mid Marks Tab Legacy Filter Setters (kept for section pill sync)
  const [, setMarksSemFilter] = useState("5");
  const [, setMarksSectionFilter] = useState("A");

  // Single-page student profile viewing state
  const [viewingStudent, setViewingStudent] = useState(null);

  // Overview statistics state
  const [overviewStats, setOverviewStats] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(false);

  // SessionsAssignments state (HOD)
  const [sessionsAssignmentsData, setSessionsAssignmentsData] = useState([]);
  const [sessionsAssignmentsSummary, setSessionsAssignmentsSummary] = useState({
    totalFaculty: 0,
    assignedFacultyCount: 0,
    unassignedFacultyCount: 0
  });
  const [sessionsAssignmentsLoading, setSessionsAssignmentsLoading] = useState(false);
  const [sessionsSectionFilter, setSessionsSectionFilter] = useState("ALL");
  const [sessionsStatusFilter, setSessionsStatusFilter] = useState("ALL");
  const [assignFacultyId, setAssignFacultyId] = useState("");
  const [assignYear, setAssignYear] = useState("ALL");
  const [assignSectionId, setAssignSectionId] = useState("");
  const [assignSubjectId, setAssignSubjectId] = useState("");
  const [assignSubmitting, setAssignSubmitting] = useState(false);

  // Logged-in Faculty assigned sections & subjects
  const [myFacultyAssignments, setMyFacultyAssignments] = useState([]);

  // Faculty Assigned Attendance Register & Audit Log
  const [facAttYear, setFacAttYear] = useState("");
  const [facAttBatch, setFacAttBatch] = useState("");
  const [facAttSem, setFacAttSem] = useState("");
  const [facAttSectionId, setFacAttSectionId] = useState("");
  const [facAttSubjectId, setFacAttSubjectId] = useState("");
  const [facAttPeriod, setFacAttPeriod] = useState("1");
  const [facAttRoster, setFacAttRoster] = useState([]);
  const [facAttAbsentIds, setFacAttAbsentIds] = useState([]);
  const [facAttRosterLoading, setFacAttRosterLoading] = useState(false);
  const [facAttSubmitting, setFacAttSubmitting] = useState(false);
  const [facAttFeedback, setFacAttFeedback] = useState({ text: "", type: "" });
  const [facAuditLogs, setFacAuditLogs] = useState([]);
  const [facAuditLoading, setFacAuditLoading] = useState(false);
  const [facAuditSectionFilter, setFacAuditSectionFilter] = useState("ALL");
  const [facAttViewMode, setFacAttViewMode] = useState("take"); // 'take' | 'record'
  const [showFacAttConfirmModal, setShowFacAttConfirmModal] = useState(false);
  const [facRecordMatrix, setFacRecordMatrix] = useState(null);
  const [facRecordLoading, setFacRecordLoading] = useState(false);

  // HOD Semester Duration (stored on active AcademicYear)
  const [semStartDate, setSemStartDate] = useState("2026-06-29");
  const [semEndDate, setSemEndDate] = useState("2026-10-31");
  const [semSaving, setSemSaving] = useState(false);

  // Import Job Success summary
  const [importSuccessResult, setImportSuccessResult] = useState(null);

  // Excel Import Parameters (Mandatory fields for any registration)
  const [importAcademicYear, setImportAcademicYear] = useState(2026);
  const [importStartYear, setImportStartYear] = useState(2024);
  const [importPassingYear, setImportPassingYear] = useState(2028);
  const [importCurrentYear, setImportCurrentYear] = useState("III");
  const [importSemesterNumber, setImportSemesterNumber] = useState(5);
  const [importSectionName, setImportSectionName] = useState("A");

  // Universal Destructive Cascade Delete Modal
  const [deleteModal, setDeleteModal] = useState({
    isOpen: false,
    title: "",
    itemName: "",
    itemType: "",
    warningDetails: "",
    onConfirm: null,
    isProcessing: false
  });

  // Import workflow state
  const [importFile, setImportFile] = useState(null);
  const [importTargetSectionId, setImportTargetSectionId] = useState("");
  const [importPreviewData, setImportPreviewData] = useState(null);
  const [importStep, setImportStep] = useState(1); // 1 = select file, 2 = review preview, 3 = success
  const [importLoading, setImportLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Timetable States
  const [activeSectionTimetable, setActiveSectionTimetable] = useState(null);
  const [draftTimetable, setDraftTimetable] = useState(null);
  const [timetableEditGrid, setTimetableEditGrid] = useState([]);
  const [showTimetableUploadModal, setShowTimetableUploadModal] = useState(false);
  const [timetableFile, setTimetableFile] = useState(null);
  const [timetableLoading, setTimetableLoading] = useState(false);
  const [timetableHistory, setTimetableHistory] = useState([]);
  const timetableFileInputRef = useRef(null);

  // Timetable Upload Form Target Criteria (Year, Semester, Section, Academic Year)
  const [uploadTimetableYearId, setUploadTimetableYearId] = useState("");
  const [uploadTimetableCurrentYear, setUploadTimetableCurrentYear] = useState("III");
  const [uploadTimetableSem, setUploadTimetableSem] = useState("5");
  const [uploadTimetableSection, setUploadTimetableSection] = useState("A");

  // Strict matching helpers to guarantee no cross-section timetable bleeding:
  const activeTimetableSecId = String(activeSectionTimetable?.sectionId?._id || activeSectionTimetable?.sectionId || "");
  const activeTimetableSecName = (activeSectionTimetable?.sectionId?.sectionName || "").toUpperCase();
  const activeTimetableSem = String(activeSectionTimetable?.sectionId?.semesterNumber || "");

  const isTimetableMatch = Boolean(
    activeSectionTimetable &&
    selectedSectionId &&
    activeTimetableSecId === String(selectedSectionId) &&
    (timetableSectionFilter === "ALL" || activeTimetableSecName === timetableSectionFilter.toUpperCase()) &&
    (timetableSemFilter === "ALL" || activeTimetableSem === String(timetableSemFilter))
  );

  const draftTimetableSecId = String(draftTimetable?.sectionId?._id || draftTimetable?.sectionId || "");
  const isDraftMatch = Boolean(
    draftTimetable &&
    selectedSectionId &&
    draftTimetableSecId === String(selectedSectionId)
  );

  const openTimetableUploadModal = () => {
    const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];
    setUploadTimetableYearId(activeYear?._id || "");

    const currentSec = sections.find((s) => s._id === selectedSectionId);
    if (currentSec) {
      const romMap = { 1: "I", 2: "II", 3: "III", 4: "IV" };
      setUploadTimetableCurrentYear(romMap[currentSec.yearNumber] || "III");
      setUploadTimetableSem(String(currentSec.semesterNumber || 5));
      setUploadTimetableSection(currentSec.sectionName || "A");
    } else {
      const yr = timetableCurrentYearFilter !== "ALL" ? timetableCurrentYearFilter : "III";
      setUploadTimetableCurrentYear(yr);
      const defaultSem = yr === "I" ? "1" : yr === "II" ? "3" : yr === "III" ? "5" : "7";
      setUploadTimetableSem(timetableSemFilter !== "ALL" ? String(timetableSemFilter) : defaultSem);
      setUploadTimetableSection(timetableSectionFilter !== "ALL" ? timetableSectionFilter : "A");
    }
    setTimetableFile(null);
    setShowTimetableUploadModal(true);
  };

  // Timetable View Mode: 'image' (Document View) or 'grid' (Data Matrix)
  const [timetableViewMode, setTimetableViewMode] = useState("image");

  // Portal subnav tabs
  const [facultyTab, setFacultyTab] = useState("attendance"); // 'attendance' | 'timetable' | 'marks' | 'profile'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Prevent background scrolling and support Escape key to close mobile drawer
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

  // Universal Change Password Modal State (HOD, Faculty, Students)
  const [showUniversalPasswordModal, setShowUniversalPasswordModal] = useState(false);
  const [changePasswordCurrent, setChangePasswordCurrent] = useState("");
  const [changePasswordNew, setChangePasswordNew] = useState("");
  const [changePasswordConfirm, setChangePasswordConfirm] = useState("");
  const [showChangePasswordCurrent, setShowChangePasswordCurrent] = useState(false);
  const [showChangePasswordNew, setShowChangePasswordNew] = useState(false);
  const [showChangePasswordConfirm, setShowChangePasswordConfirm] = useState(false);
  const [changePasswordMsg, setChangePasswordMsg] = useState({ text: "", type: "" });
  const [changePasswordLoading, setChangePasswordLoading] = useState(false);

  // Mid Marks Management States (legacy setters kept for pill sync)
  const [, setExaminationsList] = useState([]);
  const [selectedExamId, setSelectedExamId] = useState("");
  const [, setSelectedMarksSectionId] = useState("");
  const [, setSelectedMarksSubjectId] = useState("");

  // Faculty Combined Mid 1 & Mid 2 Marks States
  const [facCombinedMarks, setFacCombinedMarks] = useState([]);
  const [facCombinedSummary, setFacCombinedSummary] = useState({
    totalStudents: 0,
    marksAssigned: 0,
    marksNotAssigned: 0,
    sectionAverage: 0
  });
  const [facCombinedMeta, setFacCombinedMeta] = useState({
    mid1ExamId: null,
    mid2ExamId: null,
    maxMarks: 30,
    academicYearId: null,
    sectionName: "",
    subjectCode: "",
    subjectName: ""
  });
  const [facCombinedLoading, setFacCombinedLoading] = useState(false);
  const [facCombinedSaving, setFacCombinedSaving] = useState(false);
  const [facCombinedFeedback, setFacCombinedFeedback] = useState({ text: "", type: "" });
  const [facMidModal, setFacMidModal] = useState(null); // null | "MID1" | "MID2"
  const [facMidDraftRows, setFacMidDraftRows] = useState([]);
  const [hodMidSectionId, setHodMidSectionId] = useState("");
  const [hodMidSubjectId, setHodMidSubjectId] = useState("");
  const [hodSectionSubjects, setHodSectionSubjects] = useState([]);

  // Timetable-Driven Attendance Engine States
  const [attendanceDate, setAttendanceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [, setFacultySchedule] = useState([]);
  const [, setAttendanceLoading] = useState(false);
  const [activeAttendanceClass, setActiveAttendanceClass] = useState(null);
  const [attendanceRoster] = useState([]);
  const [absentStudentIds, setAbsentStudentIds] = useState([]);
  const [attendanceSearchQuery, setAttendanceSearchQuery] = useState("");
  const [showAttendanceModal, setShowAttendanceModal] = useState(false);
  const [showAttendanceViewModal, setShowAttendanceViewModal] = useState(false);
  const [selectedSessionDetail, setSelectedSessionDetail] = useState(null);
  const [attendanceSubmitting, setAttendanceSubmitting] = useState(false);

  // HOD Attendance Overview
  const [hodAttendanceDate, setHodAttendanceDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [hodAttendanceSessions, setHodAttendanceSessions] = useState([]);
  const [hodAttendanceLoading, setHodAttendanceLoading] = useState(false);

  // Form states for modals
  const [newSectionData, setNewSectionData] = useState({
    academicYearId: "",
    yearNumber: 3,
    semesterNumber: 5,
    sectionName: "F",
    lectureHall: "321",
    classTeacherFacultyId: "",
    department: "CSE"
  });

  const [newFacultyData, setNewFacultyData] = useState({
    facultyCode: "",
    name: "",
    designation: "Assistant Professor",
    department: "CSE",
    collegeEmail: "",
    phone: "",
    initialPassword: "",
    status: "ACTIVE"
  });

  const [timetableBlobUrl, setTimetableBlobUrl] = useState("");

  const [newStudentData, setNewStudentData] = useState({
    academicYear: 2026,
    startYear: 2024,
    passingYear: 2028,
    currentYear: "III",
    semesterNumber: 5,
    sectionName: "A",
    roomNumber: "316",
    academicYearId: "",
    sectionId: "",
    rollNumber: "",
    name: "",
    gender: "M",
    collegeEmail: "",
    phone: "",
    parentPhone: "",
    dob: "",
    admissionYear: 2024,
    department: "CSE",
    profileStatus: "ACTIVE"
  });

  // Restore session
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const response = await api.get("/auth/me");
        const loggedInUser = response.data.user;

        if (loggedInUser && (loggedInUser.role === "HOD" || loggedInUser.role === "FACULTY")) {
          setUser(loggedInUser);
          if (loggedInUser.mustChangePassword) {
            setScreen("change-password");
          } else {
            setScreen("dashboard");
          }
        } else {
          sessionStorage.removeItem("cams_staff_auth_token");
          localStorage.removeItem("cams_staff_auth_token");
          setUser(null);
          setScreen("login");
        }
      } catch {
        setUser(null);
        setScreen("login");
      } finally {
        setIsCheckingSession(false);
      }
    };

    restoreSession();
  }, []);

  const fetchMasterData = async () => {
    try {
      const [yearsResult, sectionsResult, facultyResult, subjectsResult] =
        await Promise.allSettled([
          api.get("/academic-years"),
          api.get("/sections"),
          api.get("/faculty"),
          api.get("/subjects")
        ]);

      if (yearsResult.status === "fulfilled") {
        setAcademicYears(yearsResult.value.data?.data || []);
      }
      if (sectionsResult.status === "fulfilled") {
        const fetchedSections = sectionsResult.value.data?.data || [];
        setSections(fetchedSections);
        if (fetchedSections.length > 0) {
          setSelectedSectionId((prev) => prev || fetchedSections[0]._id);
          setImportTargetSectionId((prev) => prev || fetchedSections[0]._id);
          const defaultSec = fetchedSections.find(
            (s) =>
              s.sectionName?.toUpperCase() === (timetableSectionFilter || "A").toUpperCase() &&
              (timetableSemFilter === "ALL" || Number(s.semesterNumber) === Number(timetableSemFilter))
          ) || fetchedSections.find(s => s.sectionName === "A") || fetchedSections[0];

          if (defaultSec) {
            setSelectedSectionId((prev) => prev || defaultSec._id);
            setImportTargetSectionId((prev) => prev || defaultSec._id);
          }
        }
      }
      if (facultyResult.status === "fulfilled") {
        const facs = facultyResult.value.data?.data || [];
        setAllFaculty(facs);
        if (activeTab !== "faculty") {
          setFacultyList(facs);
          setFacultyTotal(facs.length);
        }
      }
      if (subjectsResult.status === "fulfilled") {
        setSubjectsList(subjectsResult.value.data?.data || []);
      }
    } catch (err) {
      console.error("Failed to load academic data:", err.message);
    }
  };

  const fetchSections = async () => {
    try {
      const res = await api.get("/sections");
      const fetchedSections = res.data?.data || [];
      setSections(fetchedSections);
      return fetchedSections;
    } catch (err) {
      console.error("Failed to load sections:", err);
      return [];
    }
  };

  const fetchAllFaculty = async () => {
    try {
      const res = await api.get("/faculty");
      setAllFaculty(res.data.data || []);
    } catch (err) {
      console.error("Failed to load all faculty:", err.message);
    }
  };

  const fetchFacultyList = async (page = facultyPage, search = facultySearch) => {
    try {
      const res = await api.get("/faculty", {
        params: {
          page,
          limit: facultyLimit,
          search: search.trim() || undefined
        }
      });
      setFacultyList(res.data.data || []);
      setFacultyTotal(res.data.totalCount || (res.data.data || []).length);
      setFacultyTotalPages(res.data.totalPages || 1);
    } catch (err) {
      console.error("Failed to load faculty list:", err.message);
    }
  };

  const fetchStudents = async (page = studentPage) => {
    try {
      const params = {
        page,
        limit: studentLimit
      };
      // Student directory section filtering is controlled by studentFilterSection (A-E or ALL)
      if (studentFilterSection && studentFilterSection !== "ALL") {
        params.sectionName = studentFilterSection;
      }
      if (selectedStudentYearFilter && selectedStudentYearFilter !== "ALL") {
        params.academicYear = selectedStudentYearFilter;
      }
      if (selectedStudentSemFilter && selectedStudentSemFilter !== "ALL") {
        params.semesterNumber = Number(selectedStudentSemFilter);
      }
      if (studentFilterStartYear && studentFilterStartYear !== "ALL") {
        params.startYear = Number(studentFilterStartYear);
      }
      if (studentFilterPassingYear && studentFilterPassingYear !== "ALL") {
        params.passingYear = Number(studentFilterPassingYear);
      }
      if (studentFilterCurrentYear && studentFilterCurrentYear !== "ALL") {
        params.currentYear = studentFilterCurrentYear;
      }
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await api.get("/students", { params });
      setStudentsList(res.data.data || []);
      setStudentTotal(res.data.totalCount || (res.data.data || []).length);
      setStudentTotalPages(res.data.totalPages || 1);
      if (res.data.sectionCounts) {
        setSectionCounts(res.data.sectionCounts);
      }
    } catch (err) {
      console.error("Failed to load students:", err.message);
    }
  };

  const fetchImportHistory = async () => {
    try {
      const res = await api.get("/imports/history");
      setImportHistory(res.data.data || []);
    } catch (err) {
      console.error("Failed to load import history:", err.message);
    }
  };

  const fetchOverviewStats = async () => {
    try {
      setOverviewLoading(true);
      const res = await api.get("/overview/stats");
      setOverviewStats(res.data.data);
    } catch (err) {
      console.error("Failed to load overview statistics:", err.message);
    } finally {
      setOverviewLoading(false);
    }
  };

  const fetchSessionsAssignments = async (sectionIdOverride) => {
    try {
      setSessionsAssignmentsLoading(true);
      const targetSec = sectionIdOverride !== undefined ? sectionIdOverride : sessionsSectionFilter;
      const params = targetSec && targetSec !== "ALL" ? { sectionId: targetSec } : {};
      const res = await api.get("/faculty/assignments/overview", { params });
      setSessionsAssignmentsData(res.data?.data || []);
      if (res.data?.summary) {
        setSessionsAssignmentsSummary(res.data.summary);
      }
    } catch (err) {
      console.error("Failed to load sessions assignments:", err.message);
    } finally {
      setSessionsAssignmentsLoading(false);
    }
  };

  const fetchMyFacultyAssignments = async () => {
    try {
      const res = await api.get("/faculty/my/assignments");
      const list = res.data?.data || [];
      setMyFacultyAssignments(list);
      if (list.length > 0 && !facAttSectionId) {
        const first = list[0];
        setFacAttYear(String(first.yearNumber));
        setFacAttBatch(first.academicYearLabel || "2026-27");
        setFacAttSem(String(first.semesterNumber));
        setFacAttSectionId(String(first.sectionId));
        setFacAttSubjectId(String(first.subjectId));
        if (first.periods?.[0]?.periodNumber) {
          setFacAttPeriod(String(first.periods[0].periodNumber));
        }
      }
    } catch (err) {
      console.error("Failed to load faculty assignments:", err.message);
    }
  };

  const fetchFacAttRoster = async (secId) => {
    if (!secId) {
      setFacAttRoster([]);
      setFacAttAbsentIds([]);
      return;
    }
    try {
      setFacAttRosterLoading(true);
      const res = await api.get("/attendance/roster", { params: { sectionId: secId } });
      setFacAttRoster(res.data?.data || []);
      setFacAttAbsentIds([]);
    } catch (err) {
      console.error("Failed to load attendance roster:", err.message);
      setFacAttRoster([]);
    } finally {
      setFacAttRosterLoading(false);
    }
  };

  const handleSubmitFacAttendance = async () => {
    if (!facAttSectionId || !facAttSubjectId) {
      const msg = "Please select an assigned section and subject.";
      setFacAttFeedback({ text: msg, type: "error" });
      alert(msg);
      return;
    }
    if (facAttRoster.length === 0) {
      const msg = "No students found in the selected section.";
      setFacAttFeedback({ text: msg, type: "error" });
      alert(msg);
      return;
    }
    try {
      setFacAttSubmitting(true);
      setFacAttFeedback({ text: "", type: "" });
      const res = await api.post("/attendance/submit", {
        sectionId: facAttSectionId,
        subjectId: facAttSubjectId,
        periodNumber: Number(facAttPeriod) || 1,
        date: attendanceDate,
        absentStudentIds: facAttAbsentIds
      });
      const successText = res.data?.message || "Attendance submitted and locked successfully.";
      setFacAttFeedback({ text: successText, type: "success" });
      setShowFacAttConfirmModal(false);
      await fetchFacAuditLogs();
      await fetchFacRecordMatrix(facAttSectionId, facAttSubjectId);
      await fetchFacultySchedule(attendanceDate);
    } catch (err) {
      const errText = err.response?.data?.message || "Failed to submit attendance.";
      setFacAttFeedback({ text: errText, type: "error" });
      setShowFacAttConfirmModal(false);
    } finally {
      setFacAttSubmitting(false);
    }
  };

  const fetchFacAuditLogs = async (secFilterOverride) => {
    try {
      setFacAuditLoading(true);
      const targetSec = secFilterOverride !== undefined ? secFilterOverride : facAuditSectionFilter;
      const params = {};
      if (targetSec && targetSec !== "ALL") params.sectionId = targetSec;
      const res = await api.get("/attendance/section/overview", { params });
      setFacAuditLogs(res.data?.data || []);
    } catch (err) {
      console.error("Failed to load attendance audit log:", err.message);
      setFacAuditLogs([]);
    } finally {
      setFacAuditLoading(false);
    }
  };

  const fetchFacRecordMatrix = async (secId, subId) => {
    const targetSec = secId || facAttSectionId;
    if (!targetSec) {
      setFacRecordMatrix(null);
      return;
    }
    try {
      setFacRecordLoading(true);
      const params = { sectionId: targetSec };
      const targetSub = subId !== undefined ? subId : facAttSubjectId;
      if (targetSub) params.subjectId = targetSub;
      const res = await api.get("/attendance/record-matrix", { params });
      setFacRecordMatrix(res.data?.data || null);
    } catch (err) {
      console.error("Failed to load attendance record matrix:", err.message);
      setFacRecordMatrix(null);
    } finally {
      setFacRecordLoading(false);
    }
  };

  const handleSaveSemesterDuration = async (e) => {
    e.preventDefault();
    const activeAy = academicYears.find((y) => y.isActive) || academicYears[0];
    if (!activeAy) {
      alert("No active academic year found.");
      return;
    }
    if (!semStartDate || !semEndDate || semEndDate < semStartDate) {
      alert("End date must be on or after start date.");
      return;
    }
    try {
      setSemSaving(true);
      await api.patch(`/academic-years/${activeAy._id}`, {
        startDate: semStartDate,
        endDate: semEndDate
      });
      await fetchMasterData();
      alert(`Semester duration saved (${semStartDate} to ${semEndDate}).`);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save semester duration.");
    } finally {
      setSemSaving(false);
    }
  };

  const handleSubmitAssignFaculty = async (e) => {
    e.preventDefault();
    if (!assignFacultyId || !assignSectionId || !assignSubjectId) {
      alert("Please select Faculty, Year/Section, and Subject.");
      return;
    }
    try {
      setAssignSubmitting(true);
      const res = await api.post("/faculty/assignments/manual", {
        facultyId: assignFacultyId,
        sectionId: assignSectionId,
        subjectId: assignSubjectId
      });
      alert(res.data?.message || "Faculty assigned successfully.");
      await fetchSessionsAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to assign faculty.");
    } finally {
      setAssignSubmitting(false);
    }
  };

  const handleRemoveAssignment = async (assignmentId) => {
    if (!window.confirm("Remove this subject assignment from the faculty member?")) return;
    try {
      await api.delete(`/faculty/assignments/${assignmentId}`);
      await fetchSessionsAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to remove assignment.");
    }
  };

  const handleViewStudent = async (st) => {
    try {
      const studentId = st._id || st;
      const res = await api.get(`/students/${studentId}`);
      if (res.data?.data) {
        setViewingStudent(res.data.data);
      } else {
        setViewingStudent(st);
      }
    } catch (err) {
      console.error("Failed to load student profile:", err.message);
      setViewingStudent(st);
    }
  };

  // Open Import Modal with clean target section synchronization
  const openImportModal = (presetSectionId = null) => {
    let secIdToUse = presetSectionId || (selectedSectionId !== "ALL" ? selectedSectionId : null);
    if (!secIdToUse && sections.length > 0) {
      secIdToUse = sections[0]._id;
    }

    const currentSec = sections.find((s) => s._id === secIdToUse);
    if (currentSec) {
      const romMap = { 1: "I", 2: "II", 3: "III", 4: "IV" };
      setImportCurrentYear(romMap[currentSec.yearNumber] || "III");
      setImportSemesterNumber(Number(currentSec.semesterNumber || 5));
      setImportSectionName(currentSec.sectionName || "A");
    } else {
      if (selectedStudentSemFilter !== "ALL") {
        const sNum = Number(selectedStudentSemFilter) || 5;
        setImportSemesterNumber(sNum);
        setImportCurrentYear(sNum <= 2 ? "I" : sNum <= 4 ? "II" : sNum <= 6 ? "III" : "IV");
      }
      if (studentFilterSection !== "ALL") {
        setImportSectionName(studentFilterSection);
      }
    }

    setImportTargetSectionId(secIdToUse || "");
    setImportStep(1);
    setImportFile(null);
    setImportPreviewData(null);
    setImportSuccessResult(null);
    setShowImportModal(true);

    if (sections.length === 0) {
      fetchMasterData();
    }
  };

  // Login handler
  const handleLogin = async (e) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });

    if (!identifier.trim() || !password) {
      setMessage({
        text: "Please enter your login identifier and password.",
        type: "error"
      });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post("/auth/login", {
        identifier: identifier.trim(),
        password,
        role: selectedRole
      });

      const { user: loggedInUser, token } = response.data;
      if (token) localStorage.setItem("cams_staff_auth_token", token);

      setUser(loggedInUser);
      setPassword("");

      if (loggedInUser.mustChangePassword) {
        setScreen("change-password");
      } else {
        setScreen("dashboard");
      }
    } catch (error) {
      setMessage({
        text:
          error.response?.data?.message ||
          "Unable to sign in. Please verify your credentials.",
        type: "error"
      });
    } finally {
      setLoading(false);
    }
  };

  // Password change handler
  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage({ text: "", type: "" });

    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage({ text: "Please fill in all password fields.", type: "error" });
      return;
    }

    if (newPassword.length < 8) {
      setMessage({
        text: "New password must be at least 8 characters long.",
        type: "error"
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setMessage({ text: "New passwords do not match.", type: "error" });
      return;
    }

    try {
      setLoading(true);
      const response = await api.post("/auth/change-password", {
        currentPassword,
        newPassword
      });

      const { user: updatedUser, token } = response.data;
      if (token) localStorage.setItem("cams_staff_auth_token", token);

      setUser(updatedUser);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage({ text: "", type: "" });
      setScreen("dashboard");
    } catch (error) {
      setMessage({
        text:
          error.response?.data?.message ||
          "Unable to update password. Please check your current password.",
        type: "error"
      });
    } finally {
      setLoading(false);
    }
  };

  // Universal Password Change Handler (Dashboard Modal for HOD / Faculty / Students)
  const handleUniversalChangePassword = async (e) => {
    e.preventDefault();
    setChangePasswordMsg({ text: "", type: "" });

    if (!changePasswordCurrent || !changePasswordNew || !changePasswordConfirm) {
      setChangePasswordMsg({
        text: "Please enter your current password, new password, and confirmation.",
        type: "error"
      });
      return;
    }

    if (changePasswordNew.length < 8) {
      setChangePasswordMsg({
        text: "New password must contain at least 8 characters.",
        type: "error"
      });
      return;
    }

    if (changePasswordNew !== changePasswordConfirm) {
      setChangePasswordMsg({
        text: "New password and confirm password do not match.",
        type: "error"
      });
      return;
    }

    try {
      setChangePasswordLoading(true);
      const response = await api.post("/auth/change-password", {
        currentPassword: changePasswordCurrent,
        newPassword: changePasswordNew
      });

      const { user: updatedUser, token } = response.data;
      if (token) localStorage.setItem("cams_staff_auth_token", token);
      if (updatedUser) setUser((prev) => ({ ...prev, ...updatedUser }));

      setChangePasswordMsg({
        text: "Password updated successfully!",
        type: "success"
      });

      setTimeout(() => {
        setShowUniversalPasswordModal(false);
        setChangePasswordCurrent("");
        setChangePasswordNew("");
        setChangePasswordConfirm("");
        setChangePasswordMsg({ text: "", type: "" });
      }, 1400);
    } catch (error) {
      setChangePasswordMsg({
        text:
          error.response?.data?.message ||
          "Failed to update password. Please check your current password.",
        type: "error"
      });
    } finally {
      setChangePasswordLoading(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    try {
      setLoading(true);
      await api.post("/auth/logout");
    } catch (error) {
      console.error("Logout request error:", error.message);
    } finally {
      localStorage.removeItem("cams_staff_auth_token");
      setUser(null);
      setIdentifier("");
      setPassword("");
      setScreen("login");
      setMessage({ text: "", type: "" });
      setLoading(false);
    }
  };

  // Create Academic Year
  const handleCreateAcademicYear = async (e) => {
    e.preventDefault();
    try {
      await api.post("/academic-years", newYearData);
      setShowAddYearModal(false);
      setNewYearData({
        yearLabel: "2027-28",
        startDate: "2027-06-01",
        endDate: "2028-05-31",
        isActive: false
      });
      fetchMasterData();
      alert("New Academic Year registered successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create academic year");
    }
  };

  // Create Section
  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];
      await api.post("/sections", {
        academicYearId: newSectionData.academicYearId || activeYear._id,
        department: newSectionData.department || "CSE",
        yearNumber: Number(newSectionData.yearNumber),
        semesterNumber: Number(newSectionData.semesterNumber),
        sectionName: newSectionData.sectionName.toUpperCase().trim(),
        lectureHall: newSectionData.lectureHall.trim(),
        classTeacherFacultyId: newSectionData.classTeacherFacultyId || null
      });
      setShowSectionModal(false);
      setNewSectionData({
        academicYearId: "",
        yearNumber: 3,
        semesterNumber: 5,
        sectionName: "",
        lectureHall: "",
        classTeacherFacultyId: "",
        department: "CSE"
      });
      fetchMasterData();
      alert("Academic Section created successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create section");
    }
  };

  // Update Section
  const handleUpdateSection = async (e) => {
    e.preventDefault();
    if (!editingSection) return;
    try {
      await api.put(`/sections/${editingSection._id}`, {
        academicYearId: editingSection.academicYearId,
        yearNumber: Number(editingSection.yearNumber),
        semesterNumber: Number(editingSection.semesterNumber),
        sectionName: editingSection.sectionName.toUpperCase(),
        lectureHall: editingSection.lectureHall,
        classTeacherFacultyId: editingSection.classTeacherFacultyId || null
      });
      setShowEditSectionModal(false);
      setEditingSection(null);
      fetchMasterData();
      alert("Section details updated successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update section");
    }
  };

  // Cascade Delete Section Confirmation
  const confirmDeleteSection = (sec) => {
    setDeleteModal({
      isOpen: true,
      title: `Delete Section CSE-${sec.sectionName}`,
      itemName: `Section CSE-${sec.sectionName} (Hall ${sec.lectureHall})`,
      itemType: "Section",
      warningDetails: "This will delete EVERYTHING about this section: all student enrollments, all students enrolled in this section, timetable data, attendance sessions, student attendance entries, and faculty assignments!",
      onConfirm: async () => {
        await api.delete(`/sections/${sec._id}`);
        fetchMasterData();
        if (selectedSectionId === sec._id) {
          const remaining = sections.filter((s) => s._id !== sec._id);
          setSelectedSectionId(remaining[0]?._id || "");
        }
      }
    });
  };

  // Create Faculty (Takes all fields from adder)
  const handleCreateFaculty = async (e) => {
    e.preventDefault();
    if (newFacultyData.initialPassword && newFacultyData.initialPassword.length < 8) {
      alert("Initial password must be at least 8 characters, or leave blank to issue an activation code.");
      return;
    }
    try {
      const res = await api.post("/faculty", {
        facultyCode: newFacultyData.facultyCode.toUpperCase().trim(),
        name: newFacultyData.name.trim(),
        designation: newFacultyData.designation.trim(),
        department: newFacultyData.department || "CSE",
        collegeEmail: newFacultyData.collegeEmail.toLowerCase().trim(),
        phone: newFacultyData.phone ? newFacultyData.phone.trim() : null,
        ...(newFacultyData.initialPassword ? { initialPassword: newFacultyData.initialPassword } : {}),
        status: newFacultyData.status || "ACTIVE"
      });
      setShowFacultyModal(false);
      setNewFacultyData({
        facultyCode: "",
        name: "",
        designation: "Assistant Professor",
        department: "CSE",
        collegeEmail: "",
        phone: "",
        initialPassword: "",
        status: "ACTIVE"
      });
      fetchFacultyList(1, "");
      fetchAllFaculty();
      fetchMasterData();
      const act = res.data?.activation;
      alert(
        act
          ? `Faculty registered! One-time activation code for ${act.email}: ${act.activationCode}`
          : "Faculty member registered successfully!"
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to create faculty record");
    }
  };

  // Update Faculty
  const handleUpdateFaculty = async (e) => {
    e.preventDefault();
    if (!editingFaculty) return;
    try {
      await api.put(`/faculty/${editingFaculty._id}`, {
        name: editingFaculty.name,
        facultyCode: editingFaculty.facultyCode.toUpperCase(),
        designation: editingFaculty.designation,
        department: editingFaculty.department,
        collegeEmail: editingFaculty.collegeEmail,
        phone: editingFaculty.phone,
        status: editingFaculty.status
      });
      setShowEditFacultyModal(false);
      setEditingFaculty(null);
      fetchFacultyList(facultyPage, facultySearch);
      fetchAllFaculty();
      fetchMasterData();
      alert("Faculty record updated successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update faculty");
    }
  };

  // Cascade Delete Faculty Confirmation
  const confirmDeleteFaculty = (fac) => {
    setDeleteModal({
      isOpen: true,
      title: `Delete Faculty Member ${fac.name}`,
      itemName: `${fac.name} (${fac.facultyCode})`,
      itemType: "Faculty Member",
      warningDetails: "This will permanently delete this faculty member, remove their user login account, cancel their timetable teaching assignments, and remove them as class teacher from any sections.",
      onConfirm: async () => {
        await api.delete(`/faculty/${fac._id}`);
        fetchFacultyList(facultyPage, facultySearch);
        fetchAllFaculty();
        fetchMasterData();
      }
    });
  };

  // Create / Enroll Student (Takes all fields from adder; handles duplicate gracefully)
  const handleCreateStudent = async (e) => {
    e.preventDefault();
    try {
      // Validate 4-year difference
      const s = Number(newStudentData.startYear) || 2024;
      const p = Number(newStudentData.passingYear) || 2028;
      if (p - s !== 4) {
        alert(`Year of passing (${p}) must be exactly 4 years after year of started (${s}). Difference must be exactly 4 years (e.g. 2024 to 2028).`);
        return;
      }

      const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];
      const targetYearId = newStudentData.academicYearId || activeYear?._id;
      const targetSecId = newStudentData.sectionId || selectedSectionId;

      const res = await api.post("/students", {
        rollNumber: newStudentData.rollNumber.toUpperCase().trim(),
        name: newStudentData.name.trim(),
        gender: newStudentData.gender,
        collegeEmail: newStudentData.collegeEmail ? newStudentData.collegeEmail.toLowerCase().trim() : undefined,
        phone: newStudentData.phone ? newStudentData.phone.trim() : null,
        parentPhone: newStudentData.parentPhone ? newStudentData.parentPhone.trim() : null,
        dob: newStudentData.dob || null,
        admissionYear: s,
        academicYear: Number(newStudentData.academicYear) || 2026,
        academicYearLabel: `${newStudentData.academicYear}-${(Number(newStudentData.academicYear) + 1).toString().slice(-2)}`,
        startYear: s,
        passingYear: p,
        currentYear: newStudentData.currentYear || "III",
        semesterNumber: Number(newStudentData.semesterNumber) || 5,
        sectionName: (newStudentData.sectionName || "A").trim().toUpperCase(),
        roomNumber: (newStudentData.roomNumber || "316").trim(),
        department: newStudentData.department || "CSE",
        profileStatus: newStudentData.profileStatus || "ACTIVE",
        sectionId: targetSecId !== "ALL" ? targetSecId : undefined,
        academicYearId: targetYearId !== "ALL" ? targetYearId : undefined
      });

      setShowStudentModal(false);
      setNewStudentData({
        academicYear: 2026,
        startYear: 2024,
        passingYear: 2028,
        currentYear: "III",
        semesterNumber: 5,
        sectionName: "A",
        roomNumber: "316",
        academicYearId: "",
        sectionId: "",
        rollNumber: "",
        name: "",
        gender: "M",
        collegeEmail: "",
        phone: "",
        parentPhone: "",
        dob: "",
        admissionYear: 2024,
        department: "CSE",
        profileStatus: "ACTIVE"
      });
      fetchStudents(1);

      if (res.data?.isDuplicate) {
        alert(`Duplicate Indicated: Student with roll number '${res.data.data?.student?.rollNumber || newStudentData.rollNumber}' already exists! All profile details and section enrollment updated successfully.`);
      } else {
        alert("Student registered and enrolled successfully.");
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to register student");
    }
  };

  // Update Student
  const handleUpdateStudent = async (e) => {
    e.preventDefault();
    if (!editingStudent) return;
    try {
      await api.put(`/students/${editingStudent._id}`, {
        rollNumber: editingStudent.rollNumber.toUpperCase(),
        name: editingStudent.name,
        gender: editingStudent.gender,
        collegeEmail: editingStudent.collegeEmail,
        phone: editingStudent.phone,
        parentPhone: editingStudent.parentPhone,
        dob: editingStudent.dob,
        department: editingStudent.department,
        admissionYear: Number(editingStudent.admissionYear) || 2024,
        profileStatus: editingStudent.profileStatus,
        sectionId: editingStudent.sectionId,
        academicYearId: editingStudent.academicYearId,
        semesterNumber: Number(editingStudent.semesterNumber) || 5
      });
      setShowEditStudentModal(false);
      setEditingStudent(null);
      fetchStudents(studentPage);
      alert("Student profile and enrollment updated successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update student");
    }
  };

  // Cascade Delete Student Confirmation
  const confirmDeleteStudent = (st) => {
    setDeleteModal({
      isOpen: true,
      title: `Delete Student ${st.rollNumber}`,
      itemName: `${st.rollNumber} - ${st.name}`,
      itemType: "Student",
      warningDetails: "This will permanently delete this student profile, their login user account, all active and historical section enrollments, attendance records, and examination marks.",
      onConfirm: async () => {
        await api.delete(`/students/${st._id}`);
        fetchStudents(studentPage);
      }
    });
  };

  // Reset Student Password to their Roll Number (HOD Action)
  const handleResetStudentPassword = async (st) => {
    const roll = (st.rollNumber || "").trim().toUpperCase();
    const name = st.name || roll;
    if (
      !window.confirm(
        `Reset password for ${name} (${roll})?\n\n` +
        `• Password will be reset to their roll number: ${roll}\n` +
        `• They will be prompted to change it on their next login.`
      )
    ) {
      return;
    }

    try {
      const res = await api.post(`/students/${st._id}/reset-password`);
      const data = res.data?.data;
      alert(
        data?.defaultPassword
          ? `Password reset for ${name} (${roll}).\nEmail: ${data.email || st.collegeEmail}\nDefault Password: ${data.defaultPassword}\n(Password change required on next login)`
          : res.data?.message || `Password reset for ${roll}.`
      );
      if (viewingStudent && viewingStudent._id === st._id) {
        handleViewStudent(st);
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to reset student password.");
    }
  };

  // Reset Faculty Password to default `<facultycode>@123` (HOD Action)
  const handleResetFacultyPassword = async (fac) => {
    const code = (fac.facultyCode || "").trim().toUpperCase();
    const defaultPw = `${code.toLowerCase()}@123`;
    const name = fac.name || code;
    if (
      !window.confirm(
        `Reset password for ${name} (${code})?\n\n` +
        `• Password will be reset to: ${defaultPw}\n` +
        `• They will be prompted to change it on their next login.`
      )
    ) {
      return;
    }

    try {
      const res = await api.post(`/faculty/${fac._id}/reset-password`);
      const data = res.data?.data;
      alert(
        data?.defaultPassword
          ? `Password reset for ${name} (${code}).\nEmail: ${data.email || fac.collegeEmail}\nDefault Password: ${data.defaultPassword}\n(Password change required on next login)`
          : res.data?.message || `Password reset for ${code}.`
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to reset faculty password.");
    }
  };

  // Excel Import Step 1: Upload and Generate Preview
  const handleUploadAndPreview = async (e) => {
    e.preventDefault();
    if (!importFile) {
      alert("Please select an Excel file (.xlsx) to upload.");
      return;
    }

    // Validate 4-year difference
    const s = Number(importStartYear) || 2024;
    const p = Number(importPassingYear) || 2028;
    if (p - s !== 4) {
      alert(`Year of passing (${p}) must be exactly 4 years after year of started (${s}). Difference must be exactly 4 years (e.g. 2024 to 2028).`);
      return;
    }

    try {
      setImportLoading(true);
      const formData = new FormData();
      formData.append("file", importFile);
      formData.append("academicYear", Number(importAcademicYear) || 2026);
      formData.append("startYear", s);
      formData.append("passingYear", p);
      formData.append("currentYear", importCurrentYear || "III");
      formData.append("semesterNumber", Number(importSemesterNumber) || 5);
      formData.append("sectionName", (importSectionName || "A").trim().toUpperCase());

      const res = await api.post("/imports/students/preview", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      setImportPreviewData(res.data.data);
      setImportStep(2);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to parse spreadsheet");
    } finally {
      setImportLoading(false);
    }
  };

  // Excel Import Step 2: Confirm and Save to Database
  const handleConfirmImport = async () => {
    if (!importPreviewData?.jobId) return;

    try {
      setImportLoading(true);
      const res = await api.post(
        `/imports/students/${importPreviewData.jobId}/confirm`
      );

      setImportSuccessResult(res.data.data);

      // Immediately switch main section view to the section that was just imported!
      const targetSecId =
        importPreviewData.targetSection?.id || importTargetSectionId;
      if (targetSecId) {
        setSelectedSectionId(targetSecId);
      }

      setImportStep(3);
      fetchMasterData();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to confirm import");
    } finally {
      setImportLoading(false);
    }
  };

  const resetImportModal = () => {
    setShowImportModal(false);
    setImportStep(1);
    setImportFile(null);
    setImportPreviewData(null);
  };

  // Load authenticated timetable PNG preview when viewing image mode
  useEffect(() => {
    let activeUrl = "";
    let cancelled = false;
    if (!selectedSectionId || timetableViewMode !== "image" || !activeSectionTimetable) {
      return;
    }
    api.get(`/timetables/image/${selectedSectionId}`, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        activeUrl = URL.createObjectURL(res.data);
        setTimetableBlobUrl(activeUrl);
      })
      .catch(() => {
        if (!cancelled) setTimetableBlobUrl("");
      });

    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [selectedSectionId, timetableViewMode, activeSectionTimetable]);

  const handleDownloadTimetablePdf = async (secId) => {
    if (!secId) return;
    try {
      const res = await api.get(`/timetables/pdf/${secId}`, { responseType: "blob" });
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: "application/pdf" }));
      window.open(blobUrl, "_blank", "noopener,noreferrer");
    } catch {
      alert("Timetable PDF document is not available for this section.");
    }
  };

  // Timetable Handlers
  const fetchSectionTimetable = async (secId) => {
    if (!secId) {
      setActiveSectionTimetable(null);
      setDraftTimetable(null);
      setTimetableEditGrid([]);
      setTimetableHistory([]);
      return;
    }
    try {
      setTimetableLoading(true);
      setActiveSectionTimetable(null);
      setDraftTimetable(null);
      setTimetableEditGrid([]);
      setTimetableHistory([]);

      // 1. Fetch active published timetable
      const res = await api.get(`/timetables/section/${secId}`);
      setActiveSectionTimetable(res.data.data || null);
      if (res.data?.data) {
        const returnedSecId = String(res.data.data.sectionId?._id || res.data.data.sectionId || "");
        if (returnedSecId === String(secId)) {
          setActiveSectionTimetable(res.data.data);
        } else {
          setActiveSectionTimetable(null);
        }
      } else {
        setActiveSectionTimetable(null);
      }

      // Only HOD and Faculty have draft & history access
      if (user?.role === "HOD" || user?.role === "FACULTY") {
        // 2. Check if there is an active DRAFT timetable for this section
        const draftRes = await api.get(`/timetables`, {
          params: { sectionId: secId, status: "DRAFT" }
        });
        if (draftRes.data.data && draftRes.data.data.length > 0) {
          const draftDetail = await api.get(`/timetables/${draftRes.data.data[0]._id}/draft`);
          setDraftTimetable(draftDetail.data.data);
          setTimetableEditGrid(draftDetail.data.data.grid || []);
        } else {
          setDraftTimetable(null);
          setTimetableEditGrid([]);
        }

        // 3. Fetch timetable version history for this section
        const historyRes = await api.get(`/timetables`, {
          params: { sectionId: secId }
        });
        setTimetableHistory(historyRes.data.data || []);
      }
    } catch (err) {
      console.error("Failed to load timetable:", err);
      setActiveSectionTimetable(null);
      setDraftTimetable(null);
      setTimetableEditGrid([]);
      setTimetableHistory([]);
    } finally {
      setTimetableLoading(false);
    }
  };

  const handleUploadTimetableFile = async (e) => {
    e.preventDefault();
    if (!timetableFile) {
      alert("Please select a timetable document (.pdf, .docx, or .xlsx).");
      return;
    }

    try {
      setTimetableLoading(true);
      const activeYear = academicYears.find((y) => y.isActive) || academicYears[0];
      const targetAyId = uploadTimetableYearId || activeYear?._id;
      const yrNum =
        uploadTimetableCurrentYear === "I"
          ? 1
          : uploadTimetableCurrentYear === "II"
            ? 2
            : uploadTimetableCurrentYear === "III"
              ? 3
              : 4;
      const semNum = Number(uploadTimetableSem) || (yrNum * 2 - 1);
      const secLetter = (uploadTimetableSection || "A").trim().toUpperCase();

      const formData = new FormData();
      formData.append("file", timetableFile);
      if (targetAyId) formData.append("academicYearId", targetAyId);
      formData.append("currentYear", uploadTimetableCurrentYear);
      formData.append("yearNumber", yrNum);
      formData.append("semesterNumber", semNum);
      formData.append("sectionName", secLetter);
      formData.append("department", "CSE");

      // Check if existing section in frontend matches
      const existing = sections.find(
        (s) =>
          s.sectionName === secLetter &&
          s.semesterNumber === semNum &&
          s.yearNumber === yrNum
      );
      if (existing) {
        formData.append("sectionId", existing._id);
      }

      const res = await api.post("/timetables/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const newSectionId =
        res.data.section?._id ||
        res.data.data?.sectionId?._id ||
        res.data.data?.sectionId ||
        existing?._id;

      setDraftTimetable(res.data.data);
      setTimetableEditGrid(res.data.data?.grid || []);
      setShowTimetableUploadModal(false);
      setTimetableFile(null);

      // Refresh sections and select the newly uploaded section
      await fetchSections();
      if (newSectionId) {
        setSelectedSectionId(newSectionId);
        setTimetableCurrentYearFilter(uploadTimetableCurrentYear);
        setTimetableSemFilter(String(semNum));
        setTimetableSectionFilter(secLetter);
        fetchSectionTimetable(newSectionId);
      }

      alert(
        `✅ Timetable Uploaded Successfully!\n\n` +
        `• Target: CSE Section ${secLetter} (Year ${uploadTimetableCurrentYear}, Semester ${semNum})\n` +
        `• Status: Version ${res.data.stats.versionNumber} (DRAFT)\n` +
        `• Matrix: ${res.data.stats.totalCells} periods scheduled (${res.data.stats.matchedCells} faculty matched)\n` +
        `• Student Placement: Students enrolled in this section are automatically linked.\n\n` +
        `Please review the schedule grid below and click 'Publish Timetable' to make it live for students.`
      );
    } catch (err) {
      alert(err.response?.data?.message || "Failed to parse timetable document.");
    } finally {
      setTimetableLoading(false);
    }
  };

  const handleGridCellUpdate = (dayOfWeek, periodNumber, field, value) => {
    setTimetableEditGrid((prevGrid) =>
      prevGrid.map((cell) => {
        if (cell.dayOfWeek === dayOfWeek && cell.periodNumber === periodNumber) {
          const updatedCell = { ...cell, [field]: value };
          if (field === "facultyId") {
            const fac = facultyList.find((f) => f._id === value);
            if (fac) {
              updatedCell.facultyShortCode = fac.facultyCode;
              updatedCell.facultyId = fac;
            } else {
              updatedCell.facultyShortCode = "UNASSIGNED";
              updatedCell.facultyId = null;
            }
          }
          if (field === "subjectId") {
            const subj = subjectsList.find((s) => s._id === value);
            if (subj) {
              updatedCell.subjectCode = subj.courseCode;
              updatedCell.subjectName = subj.courseTitle;
              updatedCell.subjectId = subj;
            }
          }
          return updatedCell;
        }
        return cell;
      })
    );
  };

  const handleSaveDraftCorrections = async () => {
    if (!draftTimetable) return;
    try {
      setTimetableLoading(true);
      const cleanGrid = timetableEditGrid.map((c) => ({
        dayOfWeek: c.dayOfWeek,
        periodNumber: c.periodNumber,
        subjectCode: c.subjectCode,
        subjectName: c.subjectName,
        subjectId: c.subjectId?._id || c.subjectId || null,
        facultyShortCode: c.facultyShortCode,
        facultyId: c.facultyId?._id || c.facultyId || null,
        room: c.room || "316",
        isLabSession: Boolean(c.isLabSession)
      }));

      const res = await api.put(`/timetables/${draftTimetable._id}/draft`, {
        grid: cleanGrid
      });

      setDraftTimetable(res.data.data);
      setTimetableEditGrid(res.data.data.grid || []);
      alert("Draft corrections successfully saved!");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save draft corrections.");
    } finally {
      setTimetableLoading(false);
    }
  };

  const handlePublishTimetable = async (timetableId) => {
    if (
      !confirm(
        "Are you sure you want to publish this timetable?\nThis will mark it as the OFFICIAL ACTIVE timetable for the section, archive any previous version, and generate approved faculty assignments."
      )
    ) {
      return;
    }
    try {
      setTimetableLoading(true);
      if (timetableEditGrid.length > 0 && draftTimetable) {
        const cleanGrid = timetableEditGrid.map((c) => ({
          dayOfWeek: c.dayOfWeek,
          periodNumber: c.periodNumber,
          subjectCode: c.subjectCode,
          subjectName: c.subjectName,
          subjectId: c.subjectId?._id || c.subjectId || null,
          facultyShortCode: c.facultyShortCode,
          facultyId: c.facultyId?._id || c.facultyId || null,
          room: c.room || "316",
          isLabSession: Boolean(c.isLabSession)
        }));
        await api.put(`/timetables/${draftTimetable._id}/draft`, { grid: cleanGrid });
      }

      const res = await api.post(`/timetables/${timetableId}/publish`, {
        autoApproveAssignments: true
      });

      alert(res.data.message || "Timetable published successfully!");
      setDraftTimetable(null);
      setTimetableEditGrid([]);
      fetchSectionTimetable(selectedSectionId);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to publish timetable.");
    } finally {
      setTimetableLoading(false);
    }
  };

  // ========================================================
  // ATTENDANCE ENGINE HANDLERS (TIMETABLE-DRIVEN)
  // ========================================================
  const fetchFacultySchedule = async (dateStr) => {
    try {
      setAttendanceLoading(true);
      const targetDate = dateStr || attendanceDate;
      const res = await api.get(`/attendance/faculty/today?date=${targetDate}`);
      setFacultySchedule(res.data.data?.periods || []);
    } catch (err) {
      console.error("Failed to load faculty schedule:", err);
    } finally {
      setAttendanceLoading(false);
    }
  };

  const fetchHodAttendanceSessions = async (secId, dateStr) => {
    if (!secId) return;
    try {
      setHodAttendanceLoading(true);
      const res = await api.get(`/attendance/section/${secId}/sessions`, {
        params: { date: dateStr || hodAttendanceDate }
      });
      setHodAttendanceSessions(res.data.data || []);
    } catch (err) {
      console.error("Failed to load HOD attendance sessions:", err);
    } finally {
      setHodAttendanceLoading(false);
    }
  };

  const handleViewSubmittedSession = async (periodItem) => {
    const sessionId = periodItem?.session?._id || periodItem?.sessionId || periodItem?._id;
    if (!sessionId) return;
    try {
      setAttendanceLoading(true);
      const res = await api.get(`/attendance/session/${sessionId}`);
      setSelectedSessionDetail(res.data.data);
      setShowAttendanceViewModal(true);
    } catch (err) {
      alert("Failed to load session details: " + (err.response?.data?.message || err.message));
    } finally {
      setAttendanceLoading(false);
    }
  };

  const toggleStudentAbsent = (studentId) => {
    setAbsentStudentIds((prev) => {
      if (prev.includes(studentId)) {
        return prev.filter((id) => id !== studentId);
      } else {
        return [...prev, studentId];
      }
    });
  };

  const handleMarkAllPresent = () => {
    setAbsentStudentIds([]);
  };

  const handleMarkAllAbsent = () => {
    setAbsentStudentIds(attendanceRoster.map((s) => s.studentId || s._id));
  };

  const handleSubmitAttendance = async () => {
    if (!activeAttendanceClass) return;

    const totalEnrolled = attendanceRoster.length;
    const totalAbsent = absentStudentIds.length;
    const totalPresent = totalEnrolled - totalAbsent;

    const confirmSubmit = window.confirm(
      `Confirm Period Attendance Submission?\n\n` +
      `Subject: ${activeAttendanceClass.subject.subjectCode} - ${activeAttendanceClass.subject.subjectName}\n` +
      `Section: CSE-${activeAttendanceClass.section.sectionName} | Period: ${activeAttendanceClass.periodNumber}\n` +
      `Date: ${attendanceDate}\n\n` +
      `Enrolled Students: ${totalEnrolled}\n` +
      `Marked Present: ${totalPresent}\n` +
      `Marked Absent: ${totalAbsent}\n\n` +
      `Note: Once confirmed, this attendance record will be permanently locked.`
    );
    if (!confirmSubmit) return;

    try {
      setAttendanceSubmitting(true);
      const payload = {
        assignmentId: activeAttendanceClass.assignmentId,
        sectionId: activeAttendanceClass.section._id,
        subjectId: activeAttendanceClass.subject._id,
        date: attendanceDate,
        periodNumber: activeAttendanceClass.periodNumber,
        absentStudentIds: absentStudentIds
      };

      const res = await api.post("/attendance/submit", payload);
      alert(res.data.message || "Attendance recorded and locked successfully!");
      setShowAttendanceModal(false);
      setActiveAttendanceClass(null);
      fetchFacultySchedule(attendanceDate);
    } catch (err) {
      alert("Failed to submit attendance: " + (err.response?.data?.message || err.message));
    } finally {
      setAttendanceSubmitting(false);
    }
  };

  const getIdentifierConfig = () => {
    switch (selectedRole) {
      case "FACULTY":
        return {
          label: "Faculty Short Code or College Email",
          placeholder: "e.g., KR or raghavendra.k@svrec.ac.in",
          hint: "Log in with your Faculty Code (e.g., KR) or college email."
        };
      case "STUDENT":
        return {
          label: "Roll Number or College Email",
          placeholder: "e.g., 24AM1A0501 or 24am1a0501@svrec.ac.in",
          hint: "Students: Initial password is your Roll Number (e.g. 24AM1A0501)."
        };
      case "HOD":
      default:
        return {
          label: "Department HOD Email Address",
          placeholder: "e.g., hodcse@svrec.ac.in",
          hint: "Authorized departmental administration login."
        };
    }
  };

  // Mid Marks Handlers (Phase 7)
  const fetchExaminations = async () => {
    try {
      const res = await api.get("/marks/examinations");
      const list = res.data?.data || [];
      setExaminationsList(list);
      if (list.length > 0 && !selectedExamId) {
        setSelectedExamId(list[0]._id);
      }
    } catch (err) {
      console.error("Failed to load examinations:", err);
    }
  };

  // Faculty / HOD Combined Mid 1 & Mid 2 Marks Handlers
  const fetchHodSectionSubjects = async (secId) => {
    if (!secId) return [];
    try {
      const res = await api.get("/marks/section-subjects", { params: { sectionId: secId } });
      const list = res.data?.data || [];
      setHodSectionSubjects(list);
      return list;
    } catch {
      setHodSectionSubjects([]);
      return [];
    }
  };

  const fetchFacCombinedMarks = async (secId, subId) => {
    const isHod = user?.role === "HOD";
    const targetSec =
      secId ||
      (isHod
        ? hodMidSectionId || sections[0]?._id || ""
        : facAttSectionId || (myFacultyAssignments[0]?.sectionId ? String(myFacultyAssignments[0].sectionId) : ""));
    const targetSub =
      subId ||
      (isHod
        ? hodMidSubjectId || String(hodSectionSubjects[0]?.subjectId || "")
        : facAttSubjectId || (myFacultyAssignments[0]?.subjectId ? String(myFacultyAssignments[0].subjectId) : ""));
    if (!targetSec || !targetSub) return;

    try {
      setFacCombinedLoading(true);
      setFacCombinedFeedback({ text: "", type: "" });
      const res = await api.get("/marks/combined-roster", {
        params: { sectionId: targetSec, subjectId: targetSub }
      });
      const d = res.data?.data;
      if (d) {
        setFacCombinedMarks(d.roster || []);
        setFacCombinedSummary(
          d.summary || {
            totalStudents: 0,
            marksAssigned: 0,
            marksNotAssigned: 0,
            sectionAverage: 0
          }
        );
        setFacCombinedMeta({
          mid1ExamId: d.mid1ExamId || null,
          mid2ExamId: d.mid2ExamId || null,
          maxMarks: d.maxMarks || 30,
          academicYearId: d.section?.academicYearId || null,
          sectionName: d.section?.name || "",
          subjectCode: d.subject?.code || "",
          subjectName: d.subject?.name || ""
        });
      }
    } catch (err) {
      setFacCombinedFeedback({
        text: err.response?.data?.message || "Failed to load mid marks.",
        type: "error"
      });
    } finally {
      setFacCombinedLoading(false);
    }
  };

  const openFacMidModal = (examKey) => {
    const key = examKey === "MID2" ? "mid2" : "mid1";
    const rows = facCombinedMarks.map((st) => {
      const m = st[key] || {};
      const hasAssign = m.assignmentMarks !== null && m.assignmentMarks !== undefined;
      const hasDesc = m.descriptiveMarks !== null && m.descriptiveMarks !== undefined;
      const assignVal = hasAssign ? String(m.assignmentMarks) : "";
      const descVal = hasDesc ? String(m.descriptiveMarks) : "";
      const totalVal =
        hasAssign || hasDesc
          ? Math.min(30, (Number(assignVal) || 0) + (Number(descVal) || 0))
          : m.entered && m.totalMarks !== null && m.totalMarks !== undefined
            ? Number(m.totalMarks)
            : "";
      return {
        studentId: st.studentId,
        rollNumber: st.rollNumber,
        name: st.name,
        assignmentMarks: assignVal,
        descriptiveMarks: descVal,
        totalMarks: totalVal
      };
    });
    setFacMidDraftRows(rows);
    setFacMidModal(examKey);
  };

  const handleFacMidDraftChange = (studentId, field, rawValue) => {
    setFacMidDraftRows((prev) =>
      prev.map((row) => {
        if (row.studentId !== studentId) return row;
        if (rawValue !== "") {
          const parsed = Number(rawValue);
          if (Number.isNaN(parsed) || parsed < 0) return row;
          if (parsed > 30) rawValue = "30";
        }
        const nextRow = { ...row, [field]: rawValue };
        const a = nextRow.assignmentMarks === "" ? 0 : Number(nextRow.assignmentMarks) || 0;
        const d = nextRow.descriptiveMarks === "" ? 0 : Number(nextRow.descriptiveMarks) || 0;
        const bothEmpty = nextRow.assignmentMarks === "" && nextRow.descriptiveMarks === "";
        nextRow.totalMarks = bothEmpty ? "" : Math.min(30, Math.round((a + d) * 100) / 100);
        return nextRow;
      })
    );
  };

  const handleSaveFacMidModal = async () => {
    const isHod = user?.role === "HOD";
    const targetSec = isHod
      ? hodMidSectionId || sections[0]?._id || ""
      : facAttSectionId || (myFacultyAssignments[0]?.sectionId ? String(myFacultyAssignments[0].sectionId) : "");
    const targetSub = isHod
      ? hodMidSubjectId || String(hodSectionSubjects[0]?.subjectId || "")
      : facAttSubjectId || (myFacultyAssignments[0]?.subjectId ? String(myFacultyAssignments[0].subjectId) : "");
    const examId = facMidModal === "MID2" ? facCombinedMeta.mid2ExamId : facCombinedMeta.mid1ExamId;

    if (!targetSec || !targetSub || !examId) {
      setFacCombinedFeedback({ text: "Missing section, subject, or examination reference.", type: "error" });
      return;
    }

    const marksList = facMidDraftRows
      .filter((r) => r.assignmentMarks !== "" || r.descriptiveMarks !== "")
      .map((r) => {
        const a = r.assignmentMarks === "" ? 0 : Math.max(0, Number(r.assignmentMarks) || 0);
        const d = r.descriptiveMarks === "" ? 0 : Math.max(0, Number(r.descriptiveMarks) || 0);
        return {
          studentId: r.studentId,
          assignmentMarks: a,
          descriptiveMarks: d,
          obtainedMarks: Math.min(30, a + d),
          isAbsent: false
        };
      });

    if (marksList.length === 0) {
      setFacCombinedFeedback({ text: "Enter marks for at least one student before saving.", type: "error" });
      return;
    }

    try {
      setFacCombinedSaving(true);
      setFacCombinedFeedback({ text: "", type: "" });
      const res = await api.post("/marks/batch", {
        sectionId: targetSec,
        subjectId: targetSub,
        examinationId: examId,
        academicYearId: facCombinedMeta.academicYearId || academicYears.find((y) => y.isActive)?._id || academicYears[0]?._id,
        marksList,
        autoPublish: true
      });
      setFacMidModal(null);
      setFacCombinedFeedback({
        text: `${facMidModal === "MID2" ? "Mid 2" : "Mid 1"} marks saved and published for ${res.data?.savedCount || marksList.length} students.`,
        type: "success"
      });
      await fetchFacCombinedMarks(targetSec, targetSub);
    } catch (err) {
      setFacCombinedFeedback({
        text: err.response?.data?.message || "Failed to save mid marks.",
        type: "error"
      });
    } finally {
      setFacCombinedSaving(false);
    }
  };

  // Strict resolution of section by all 5 filters: Academic Year, Batch, Current Year, Semester, Section
  const resolveSectionByCriteria = (filters) => {
    const { year, currentYear, sem, section } = filters;
    const yearRomanMap = { "I": 1, "II": 2, "III": 3, "IV": 4 };

    return sections.filter((s) => {
      // 1. Filter by Section Name (A, B, C, D, E)
      if (section && section !== "ALL") {
        if (s.sectionName?.toUpperCase() !== section.toUpperCase()) return false;
      }

      // 2. Filter by Semester (1-8)
      if (sem && sem !== "ALL") {
        if (Number(s.semesterNumber) !== Number(sem)) return false;
      }

      // 3. Filter by Current Year (I, II, III, IV)
      if (currentYear && currentYear !== "ALL") {
        const expectedYear = yearRomanMap[currentYear];
        if (expectedYear && Number(s.yearNumber) !== expectedYear) return false;
      }

      // 4. Filter by Academic Year
      if (year && year !== "ALL") {
        const sYearId = s.academicYearId?._id || s.academicYearId;
        const sYearLabel = s.academicYearId?.yearLabel;
        if (String(sYearId) !== String(year) && sYearLabel !== year) {
          if (!sYearLabel?.includes(year)) return false;
        }
      }

      return true;
    });
  };

  // Unified 5-Filter Change Handlers for Timetables, Attendance, and Mid Marks
  const handleTimetableFilterChange = (field, val) => {
    let nextYear = timetableYearFilter;
    let nextBatch = timetableBatchFilter;
    let nextCurrentYear = timetableCurrentYearFilter;
    let nextSem = timetableSemFilter;
    let nextSection = timetableSectionFilter;

    if (field === "year") { nextYear = val; setTimetableYearFilter(val); }
    if (field === "batch") { nextBatch = val; setTimetableBatchFilter(val); }
    if (field === "currentYear") { nextCurrentYear = val; setTimetableCurrentYearFilter(val); }
    if (field === "sem") { nextSem = val; setTimetableSemFilter(val); }
    if (field === "section") { nextSection = val; setTimetableSectionFilter(val); }

    setActiveSectionTimetable(null);
    setDraftTimetable(null);
    setTimetableEditGrid([]);
    setTimetableHistory([]);

    const matched = resolveSectionByCriteria({
      year: nextYear,
      batch: nextBatch,
      currentYear: nextCurrentYear,
      sem: nextSem,
      section: nextSection
    });

    if (matched.length === 0) {
      // STRICT: No section matches this exact criteria.
      // NEVER show duplicate, fallback, or wrong section data!
      setSelectedSectionId("");
      setActiveSectionTimetable(null);
      setDraftTimetable(null);
      setTimetableEditGrid([]);
      setTimetableHistory([]);
    } else {
      const target = matched[0];
      setSelectedSectionId(target._id);
      fetchSectionTimetable(target._id);
    }
  };

  const handleAttendanceFilterChange = (field, val) => {
    let nextYear = attendanceYearFilter;
    let nextBatch = attendanceBatchFilter;
    let nextCurrentYear = attendanceCurrentYearFilter;
    let nextSem = attendanceSemFilter;
    let nextSection = attendanceSectionFilter;

    if (field === "year") { nextYear = val; setAttendanceYearFilter(val); }
    if (field === "batch") { nextBatch = val; setAttendanceBatchFilter(val); }
    if (field === "currentYear") { nextCurrentYear = val; setAttendanceCurrentYearFilter(val); }
    if (field === "sem") { nextSem = val; setAttendanceSemFilter(val); }
    if (field === "section") { nextSection = val; setAttendanceSectionFilter(val); }

    const matched = resolveSectionByCriteria({
      year: nextYear,
      batch: nextBatch,
      currentYear: nextCurrentYear,
      sem: nextSem,
      section: nextSection
    });

    if (matched.length === 0) {
      setSelectedSectionId("");
      setHodAttendanceSessions([]);
    } else if (nextSection === "ALL") {
      setSelectedSectionId("ALL");
      fetchHodAttendanceSessions("ALL", hodAttendanceDate);
    } else {
      const target = matched[0];
      setSelectedSectionId(target._id);
      fetchHodAttendanceSessions(target._id, hodAttendanceDate);
    }
  };

  // Fetch academic master data whenever user logs in or switches tabs
  useEffect(() => {
    if (user && screen === "dashboard") {
      Promise.resolve().then(() => fetchMasterData());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, screen, activeTab]);

  // Fetch students when section, academic year filter, semester filter, batch, or search changes
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "students") {
      Promise.resolve().then(() => fetchStudents(studentPage));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user,
    activeTab,
    selectedSectionId,
    selectedStudentYearFilter,
    selectedStudentSemFilter,
    studentFilterStartYear,
    studentFilterPassingYear,
    studentFilterCurrentYear,
    studentFilterSection,
    searchQuery,
    studentPage
  ]);

  // Fetch paginated faculty when faculty tab is active
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "faculty") {
      Promise.resolve().then(() => fetchFacultyList(facultyPage, facultySearch));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeTab, facultyPage, facultySearch]);

  // Fetch import history when imports tab is selected
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "imports") {
      Promise.resolve().then(() => fetchImportHistory());
    }
  }, [user?.role, activeTab]);

  // Fetch overview stats when overview tab is selected
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "overview") {
      Promise.resolve().then(() => fetchOverviewStats());
    }
  }, [user, activeTab]);

  // Fetch SessionsAssignments when tab is selected or section filter changes
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "sessions-assignments") {
      Promise.resolve().then(() => fetchSessionsAssignments(sessionsSectionFilter));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, activeTab, sessionsSectionFilter]);

  // Fetch logged-in faculty's assigned sections & subjects
  useEffect(() => {
    if (user?.role === "FACULTY" && screen === "dashboard") {
      Promise.resolve().then(() => fetchMyFacultyAssignments());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, screen]);

  // Auto-load attendance roster when faculty selects an assigned section
  useEffect(() => {
    if (user?.role === "FACULTY" && facultyTab === "attendance" && facAttSectionId) {
      Promise.resolve().then(() => fetchFacAttRoster(facAttSectionId));
    }
  }, [user?.role, facultyTab, facAttSectionId]);

  // Fetch attendance audit logs when faculty opens Audit Log tab
  useEffect(() => {
    if (user?.role === "FACULTY" && facultyTab === "audit") {
      Promise.resolve().then(() => fetchFacAuditLogs(facAuditSectionFilter));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, facultyTab, facAuditSectionFilter]);

  // Load semester record matrix when faculty switches to Record view
  useEffect(() => {
    if (user?.role === "FACULTY" && facultyTab === "attendance" && facAttViewMode === "record" && facAttSectionId) {
      Promise.resolve().then(() => fetchFacRecordMatrix(facAttSectionId, facAttSubjectId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role, facultyTab, facAttViewMode, facAttSectionId, facAttSubjectId]);

  // Sync HOD semester duration inputs from active AcademicYear
  useEffect(() => {
    const activeAy = academicYears.find((y) => y.isActive) || academicYears[0];
    if (!activeAy) return;
    Promise.resolve().then(() => {
      if (activeAy.startDate) setSemStartDate(new Date(activeAy.startDate).toISOString().slice(0, 10));
      if (activeAy.endDate) setSemEndDate(new Date(activeAy.endDate).toISOString().slice(0, 10));
    });
  }, [academicYears]);

  // Fetch timetable when timetables tab is selected or section/filters change
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "timetables") {
      const matched = resolveSectionByCriteria({
        year: timetableYearFilter,
        batch: timetableBatchFilter,
        currentYear: timetableCurrentYearFilter,
        sem: timetableSemFilter,
        section: timetableSectionFilter
      });

      Promise.resolve().then(() => {
        if (matched.length === 0) {
          setSelectedSectionId("");
          setActiveSectionTimetable(null);
          setDraftTimetable(null);
          setTimetableEditGrid([]);
          setTimetableHistory([]);
        } else {
          const target = matched[0];
          if (String(selectedSectionId) !== String(target._id)) {
            setSelectedSectionId(target._id);
          }
          fetchSectionTimetable(target._id);
        }
      });
    } else if (user?.role === "FACULTY" && screen === "dashboard" && facultyTab === "timetable") {
      const matched = resolveSectionByCriteria({
        year: timetableYearFilter,
        batch: timetableBatchFilter,
        currentYear: timetableCurrentYearFilter,
        sem: timetableSemFilter,
        section: timetableSectionFilter
      });

      Promise.resolve().then(() => {
        if (matched.length === 0) {
          setSelectedSectionId("");
          setActiveSectionTimetable(null);
        } else {
          setActiveSectionTimetable(null);
          const target = matched[0];
          if (String(selectedSectionId) !== String(target._id)) {
            setSelectedSectionId(target._id);
          }
          fetchSectionTimetable(target._id);
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    facultyTab,
    timetableYearFilter,
    timetableBatchFilter,
    timetableCurrentYearFilter,
    timetableSemFilter,
    timetableSectionFilter,
    user,
    screen,
    sections
  ]);

  // Fetch Faculty today's scheduled classes from timetable
  useEffect(() => {
    if (user?.role === "FACULTY" && screen === "dashboard") {
      Promise.resolve().then(() => fetchFacultySchedule(attendanceDate));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, screen, attendanceDate]);

  // Fetch HOD attendance overview
  useEffect(() => {
    if (user?.role === "HOD" && activeTab === "attendance" && selectedSectionId) {
      Promise.resolve().then(() => fetchHodAttendanceSessions(selectedSectionId, hodAttendanceDate));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, activeTab, selectedSectionId, hodAttendanceDate]);

  // Fetch examinations when marks tab is active
  useEffect(() => {
    if (screen === "dashboard" && ((user?.role === "HOD" && activeTab === "marks") || (user?.role === "FACULTY" && facultyTab === "marks"))) {
      Promise.resolve().then(() => fetchExaminations());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, screen, activeTab, facultyTab]);

  // Load section subjects & combined marks when HOD marks tab is active
  useEffect(() => {
    if (screen === "dashboard" && user?.role === "HOD" && activeTab === "marks") {
      const targetSec = hodMidSectionId || sections[0]?._id || "";
      if (!targetSec) return;
      let cancelled = false;
      Promise.resolve().then(async () => {
        if (!hodMidSectionId) setHodMidSectionId(targetSec);
        const subs = await fetchHodSectionSubjects(targetSec);
        if (cancelled) return;
        const stillValid = subs.some((s) => String(s.subjectId) === String(hodMidSubjectId));
        const nextSub = stillValid ? hodMidSubjectId : String(subs[0]?.subjectId || "");
        if (nextSub && nextSub !== hodMidSubjectId) setHodMidSubjectId(nextSub);
        if (nextSub) fetchFacCombinedMarks(targetSec, nextSub);
      });
      return () => {
        cancelled = true;
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, screen, activeTab, hodMidSectionId, hodMidSubjectId, sections]);

  // Fetch combined Mid 1 / Mid 2 marks when Faculty marks tab is active
  useEffect(() => {
    if (screen === "dashboard" && user?.role === "FACULTY" && facultyTab === "marks") {
      const targetSec = facAttSectionId || (myFacultyAssignments[0]?.sectionId ? String(myFacultyAssignments[0].sectionId) : "");
      const targetSub = facAttSubjectId || (myFacultyAssignments[0]?.subjectId ? String(myFacultyAssignments[0].subjectId) : "");
      if (targetSec && targetSub) {
        Promise.resolve().then(() => {
          if (!facAttSectionId) setFacAttSectionId(targetSec);
          if (!facAttSubjectId) setFacAttSubjectId(targetSub);
          fetchFacCombinedMarks(targetSec, targetSub);
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, screen, facultyTab, facAttSectionId, facAttSubjectId, myFacultyAssignments]);

  if (isCheckingSession) {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand">
            <div className="brand-icon">
              <GraduationCap size={32} />
            </div>
            <h1>CAMS</h1>
            <p>Verifying secure session...</p>
          </div>
        </section>
      </main>
    );
  }

  // SCREEN 1: LOGIN
  if (screen === "login") {
    const config = getIdentifierConfig();

    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand">
            <div className="brand-icon">
              <GraduationCap size={32} />
            </div>
            <h1>CAMS</h1>
            <p>SVR Engineering College (Autonomous)</p>
          </div>

          {canInstallPWA && (
            <div style={{ marginBottom: "16px", textAlign: "center" }}>
              <button
                type="button"
                className="btn-pwa-install"
                onClick={promptPWAInstall}
                style={{ width: "100%", justifyContent: "center", padding: "10px 16px", fontSize: "13px" }}
              >
                <Smartphone size={16} />
                <span>Install CAMS Staff App</span>
              </button>
            </div>
          )}

          <div className="role-tabs">
            <button
              type="button"
              className={`role-tab ${selectedRole === "HOD" ? "active" : ""}`}
              onClick={() => {
                setSelectedRole("HOD");
                setMessage({ text: "", type: "" });
              }}
            >
              <ShieldCheck size={16} />
              HOD / Admin
            </button>

            <button
              type="button"
              className={`role-tab ${selectedRole === "FACULTY" ? "active" : ""}`}
              onClick={() => {
                setSelectedRole("FACULTY");
                setMessage({ text: "", type: "" });
              }}
            >
              <Briefcase size={16} />
              Faculty
            </button>
          </div>

          <div className="login-heading">
            <h2>
              {selectedRole === "HOD" && "HOD / Admin Portal"}
              {selectedRole === "FACULTY" && "Faculty Portal"}
            </h2>
            <p>Enter your institutional credentials to continue.</p>
          </div>

          <form onSubmit={handleLogin}>
            <label htmlFor="identifier">{config.label}</label>
            <div className="input-wrapper">
              <Mail size={18} />
              <input
                id="identifier"
                type="text"
                placeholder={config.placeholder}
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setMessage({ text: "", type: "" });
                }}
                required
              />
            </div>

            <label htmlFor="password">Password</label>
            <div className="input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setMessage({ text: "", type: "" });
                }}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="role-helper-box">{config.hint}</div>

            {message.text && (
              <div className={`form-message ${message.type}`}>
                {message.text}
              </div>
            )}

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? "Signing in..." : "Sign In to Portal"}
            </button>
          </form>

          <div className="login-footer">
            <p>College Academic Management System</p>
            <span>SVREC Department of Computer Science & Engineering</span>
          </div>
        </section>
      </main>
    );
  }

  // SCREEN 2: CHANGE PASSWORD
  if (screen === "change-password") {
    return (
      <main className="login-page">
        <section className="login-card">
          <div className="brand">
            <div className="brand-icon">
              <LockKeyhole size={32} />
            </div>
            <h1>Change Password</h1>
            <p>Mandatory initial password update for {user?.name}</p>
          </div>

          <form onSubmit={handleChangePassword}>
            <label htmlFor="currentPassword">Current / Initial Password</label>
            <div className="input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="currentPassword"
                type="password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => {
                  setCurrentPassword(e.target.value);
                  setMessage({ text: "", type: "" });
                }}
                required
              />
            </div>

            <label htmlFor="newPassword">New Password (Min. 6 Characters)</label>
            <div className="input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="newPassword"
                type={showNewPassword ? "text" : "password"}
                placeholder="Choose a strong password"
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setMessage({ text: "", type: "" });
                }}
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowNewPassword(!showNewPassword)}
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label htmlFor="confirmPassword">Confirm New Password</label>
            <div className="input-wrapper">
              <LockKeyhole size={18} />
              <input
                id="confirmPassword"
                type="password"
                placeholder="Re-type new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setMessage({ text: "", type: "" });
                }}
                required
              />
            </div>

            {message.text && (
              <div className={`form-message ${message.type}`}>
                {message.text}
              </div>
            )}

            <button type="submit" className="login-button" disabled={loading}>
              {loading ? "Updating..." : "Update Password & Continue"}
            </button>
          </form>

          <div className="login-footer">
            <p>Security Policy: Passwords must be updated before first use.</p>
          </div>
        </section>
      </main>
    );
  }

  // SCREEN 3: DASHBOARD
  return (
    <div className="dashboard-page">
      <nav className="navbar">
        <div className="nav-brand">
          <button
            type="button"
            className="staff-mobile-menu-btn"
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
            <h2>CAMS</h2>
            <p>SVREC Academic Portal</p>
          </div>
        </div>

        <div className="nav-user">
          {canInstallPWA && (
            <button
              type="button"
              className="btn-pwa-install"
              onClick={promptPWAInstall}
              title="Install SVREC CAMS App on Device"
            >
              <Smartphone size={14} />
              <span>Install App</span>
            </button>
          )}
          <span className={`role-pill ${user?.role?.toLowerCase()}`}>
            {user?.role}
          </span>
          <button
            type="button"
            className="btn-nav-password"
            onClick={() => {
              setChangePasswordCurrent("");
              setChangePasswordNew("");
              setChangePasswordConfirm("");
              setChangePasswordMsg({ text: "", type: "" });
              setShowUniversalPasswordModal(true);
            }}
            title="Change Account Password"
          >
            <LockKeyhole size={14} />
            <span>Change Password</span>
          </button>
          <button
            className="logout-btn"
            onClick={handleLogout}
            disabled={loading}
          >
            <LogOut size={15} />
            Sign Out
          </button>
        </div>
      </nav>

      {/* Sub-navigation for HOD Portal */}
      {user?.role === "HOD" && (
        <nav className="dashboard-subnav" aria-label="HOD navigation">
          <button
            className={`subnav-tab ${activeTab === "overview" ? "active" : ""}`}
            onClick={() => setActiveTab("overview")}
            title="Executive Overview"
          >
            <Calendar size={15} />
            Overview
          </button>
          <button
            className={`subnav-tab ${activeTab === "students" ? "active" : ""}`}
            onClick={() => setActiveTab("students")}
          >
            <Users size={15} />
            Student Directory
          </button>
          <button
            className={`subnav-tab ${activeTab === "faculty" ? "active" : ""}`}
            onClick={() => setActiveTab("faculty")}
            title="Faculty Master"
          >
            <Briefcase size={15} />
            Faculty
          </button>
          <button
            className={`subnav-tab ${activeTab === "sections" ? "active" : ""}`}
            onClick={() => setActiveTab("sections")}
            title="Years & Sections"
          >
            <Layers size={15} />
            Years & Sections
          </button>
          <button
            className={`subnav-tab ${activeTab === "timetables" ? "active" : ""}`}
            onClick={() => setActiveTab("timetables")}
          >
            <Clock size={15} />
            Time Table
          </button>
          <button
            className={`subnav-tab ${activeTab === "sessions-assignments" ? "active" : ""}`}
            onClick={() => setActiveTab("sessions-assignments")}
            title="Sessions & Faculty Subject Assignments"
          >
            <UserCheck size={15} />
            SessionsAssignments
          </button>
          <button
            className={`subnav-tab ${activeTab === "attendance" ? "active" : ""}`}
            onClick={() => setActiveTab("attendance")}
            title="Attendance Audit"
          >
            <CheckCircle2 size={15} />
            Attendance Audit
          </button>
          <button
            className={`subnav-tab ${activeTab === "marks" ? "active" : ""}`}
            onClick={() => setActiveTab("marks")}
          >
            <Award size={15} />
            Mid Marks (View Only)
          </button>
        </nav>
      )}

      {/* Sub-navigation for Faculty Portal */}
      {user?.role === "FACULTY" && (
        <nav className="dashboard-subnav" aria-label="Faculty navigation">
          <button
            className={`subnav-tab ${facultyTab === "attendance" ? "active" : ""}`}
            onClick={() => setFacultyTab("attendance")}
          >
            <CheckCircle2 size={16} />
            Period-Wise Attendance
          </button>
          <button
            className={`subnav-tab ${facultyTab === "marks" ? "active" : ""}`}
            onClick={() => setFacultyTab("marks")}
          >
            <Award size={16} />
            Mid Marks
          </button>
          <button
            className={`subnav-tab ${facultyTab === "timetable" ? "active" : ""}`}
            onClick={() => setFacultyTab("timetable")}
          >
            <Clock size={16} />
            Time Table
          </button>
          <button
            className={`subnav-tab ${facultyTab === "audit" ? "active" : ""}`}
            onClick={() => setFacultyTab("audit")}
          >
            <FileCheck size={16} />
            Audit Log
          </button>
        </nav>
      )}

      {/* Mobile / Tablet Grouped Slide-Out Drawer */}
      {mobileMenuOpen && (
        <div
          className="staff-drawer-backdrop"
          onClick={() => setMobileMenuOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
        >
          <aside className="staff-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="staff-drawer-header">
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div className="nav-brand-icon" style={{ width: "34px", height: "34px" }}>
                  <GraduationCap size={18} />
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: "14px", color: "#1e1b4b" }}>CAMS {user?.role}</div>
                  <div style={{ fontSize: "11px", color: "#6b7280" }}>{user?.name}</div>
                </div>
              </div>
              <button
                type="button"
                className="staff-drawer-close"
                aria-label="Close navigation menu"
                onClick={() => setMobileMenuOpen(false)}
              >
                <X size={18} />
              </button>
            </div>

            {user?.role === "HOD" ? (
              <>
                <div className="staff-drawer-group-label">Dashboard</div>
                <button type="button" className={`staff-drawer-link ${activeTab === "overview" ? "active" : ""}`} onClick={() => { setActiveTab("overview"); setMobileMenuOpen(false); }}>
                  <Calendar size={17} /> Overview
                </button>

                <div className="staff-drawer-group-label">Academic Management</div>
                <button type="button" className={`staff-drawer-link ${activeTab === "sections" ? "active" : ""}`} onClick={() => { setActiveTab("sections"); setMobileMenuOpen(false); }}>
                  <Layers size={17} /> Years & Sections
                </button>
                <button type="button" className={`staff-drawer-link ${activeTab === "timetables" ? "active" : ""}`} onClick={() => { setActiveTab("timetables"); setMobileMenuOpen(false); }}>
                  <Clock size={17} /> Time Table
                </button>
                <button type="button" className={`staff-drawer-link ${activeTab === "sessions-assignments" ? "active" : ""}`} onClick={() => { setActiveTab("sessions-assignments"); setMobileMenuOpen(false); }}>
                  <UserCheck size={17} /> SessionsAssignments
                </button>

                <div className="staff-drawer-group-label">People Management</div>
                <button type="button" className={`staff-drawer-link ${activeTab === "students" ? "active" : ""}`} onClick={() => { setActiveTab("students"); setMobileMenuOpen(false); }}>
                  <Users size={17} /> Student Directory
                </button>
                <button type="button" className={`staff-drawer-link ${activeTab === "faculty" ? "active" : ""}`} onClick={() => { setActiveTab("faculty"); setMobileMenuOpen(false); }}>
                  <Briefcase size={17} /> Faculty
                </button>

                <div className="staff-drawer-group-label">Academic Operations</div>
                <button type="button" className={`staff-drawer-link ${activeTab === "attendance" ? "active" : ""}`} onClick={() => { setActiveTab("attendance"); setMobileMenuOpen(false); }}>
                  <CheckCircle2 size={17} /> Attendance Audit
                </button>
                <button type="button" className={`staff-drawer-link ${activeTab === "marks" ? "active" : ""}`} onClick={() => { setActiveTab("marks"); setMobileMenuOpen(false); }}>
                  <Award size={17} /> Mid Marks (View Only)
                </button>
              </>
            ) : (
              <>
                <div className="staff-drawer-group-label">Academic Operations</div>
                <button type="button" className={`staff-drawer-link ${facultyTab === "attendance" ? "active" : ""}`} onClick={() => { setFacultyTab("attendance"); setMobileMenuOpen(false); }}>
                  <CheckCircle2 size={17} /> Period-Wise Attendance
                </button>
                <button type="button" className={`staff-drawer-link ${facultyTab === "marks" ? "active" : ""}`} onClick={() => { setFacultyTab("marks"); setMobileMenuOpen(false); }}>
                  <Award size={17} /> Mid Marks
                </button>

                <div className="staff-drawer-group-label">Schedule & Records</div>
                <button type="button" className={`staff-drawer-link ${facultyTab === "timetable" ? "active" : ""}`} onClick={() => { setFacultyTab("timetable"); setMobileMenuOpen(false); }}>
                  <Clock size={17} /> Time Table
                </button>
                <button type="button" className={`staff-drawer-link ${facultyTab === "audit" ? "active" : ""}`} onClick={() => { setFacultyTab("audit"); setMobileMenuOpen(false); }}>
                  <FileCheck size={17} /> Audit Log
                </button>
              </>
            )}
          </aside>
        </div>
      )}



      <main className="main-content">
        {!isOnline && (
          <div className="offline-banner">
            <WifiOff size={16} />
            <span>You are currently in Offline Mode. Viewing cached academic records. Reconnect to submit live data.</span>
          </div>
        )}
        {/* Banner */}
        <section className="welcome-banner">
          <div className="welcome-text">
            <h1>Welcome, {user?.name}!</h1>
            <p>
              Signed in as <strong>{user?.email}</strong>
            </p>
          </div>
          <div className="welcome-badges">
            <span className="badge-tag">Dept: CSE</span>
            <span className="badge-tag">
              Academic Year: {academicYears.find((y) => y.isActive)?.yearLabel || "2026-27"}
            </span>
          </div>
        </section>

        {/* HOD: OVERVIEW TAB */}
        {user?.role === "HOD" && activeTab === "overview" && (
          <div>
            <div className="content-header" style={{ marginBottom: "20px" }}>
              <div>
                <h2>
                  <Layers size={22} />
                  Institutional Executive Analytics & Academic Overview
                </h2>
                <p style={{ margin: "4px 0 0 0", color: "#64748b", fontSize: "13px" }}>
                  Real-time departmental metrics and attendance intelligence for Computer Science & Engineering
                </p>
              </div>
              <div className="header-actions">
                <button
                  className="btn-outline"
                  onClick={fetchOverviewStats}
                  disabled={overviewLoading}
                  title="Refresh Institutional Data"
                >
                  <RefreshCw size={15} className={overviewLoading ? "spin" : ""} />
                  {overviewLoading ? "Refreshing..." : "Refresh Statistics"}
                </button>
              </div>
            </div>

            {/* Semester Duration Configuration Card (Drives Faculty Attendance Record Calendar) */}
            {(() => {
              let workingDays = 0;
              if (semStartDate && semEndDate && semEndDate >= semStartDate) {
                const c = new Date(`${semStartDate}T00:00:00.000Z`);
                const end = new Date(`${semEndDate}T00:00:00.000Z`);
                while (c <= end && workingDays < 366) {
                  if (c.getUTCDay() !== 0) workingDays++;
                  c.setUTCDate(c.getUTCDate() + 1);
                }
              }
              return (
                <form
                  onSubmit={handleSaveSemesterDuration}
                  style={{
                    marginBottom: "18px",
                    padding: "14px 18px",
                    background: "linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%)",
                    border: "1px solid #ddd6fe",
                    borderRadius: "14px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "12px"
                  }}
                >
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: 700, color: "#4c1d95", display: "flex", alignItems: "center", gap: "6px" }}>
                      <Calendar size={15} />
                      Semester Duration (Attendance Record Calendar)
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>
                      Total Working Days (excl. Sundays): <strong style={{ color: "#5b21b6" }}>{workingDays} days</strong>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                    <label style={{ fontSize: "12px", fontWeight: 600, color: "#475569", margin: 0 }}>Start</label>
                    <input
                      type="date"
                      className="select-box"
                      value={semStartDate}
                      onChange={(e) => setSemStartDate(e.target.value)}
                      required
                    />
                    <label style={{ fontSize: "12px", fontWeight: 600, color: "#475569", margin: 0 }}>End</label>
                    <input
                      type="date"
                      className="select-box"
                      value={semEndDate}
                      onChange={(e) => setSemEndDate(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="btn-primary"
                      disabled={semSaving}
                      style={{ padding: "8px 16px", fontSize: "12.5px" }}
                    >
                      {semSaving ? "Saving..." : "Save Duration"}
                    </button>
                  </div>
                </form>
              );
            })()}

            {/* 6 Modern Stat KPI Cards */}
            <div className="overview-stats-grid">
              {/* Card 1: Total Students */}
              <div className="stat-card-modern">
                <div className="stat-card-header">
                  <div className="stat-icon-wrap purple">
                    <Users size={22} />
                  </div>
                  <span className="badge-year-sem">Academic Term</span>
                </div>
                <div className="stat-card-body">
                  <h4>{overviewStats?.summary?.totalStudents || studentTotal || 335}</h4>
                  <p>Total Enrolled Students</p>
                </div>
                <div className="stat-card-footer">
                  {overviewStats?.summary?.maleCount != null && overviewStats?.summary?.femaleCount != null
                    ? `${overviewStats.summary.maleCount} Male • ${overviewStats.summary.femaleCount} Female`
                    : "Active Enrolled Roster"}
                </div>
              </div>

              {/* Card 2: Faculty Members */}
              <div className="stat-card-modern">
                <div className="stat-card-header">
                  <div className="stat-icon-wrap blue">
                    <Briefcase size={22} />
                  </div>
                  <span className="badge-hall">CSE Roster</span>
                </div>
                <div className="stat-card-body">
                  <h4>{overviewStats?.summary?.totalFaculty || facultyList.length || 19}</h4>
                  <p>Teaching Faculty Members</p>
                </div>
                <div className="stat-card-footer">
                  All active faculty mapped to timetable
                </div>
              </div>

              {/* Card 3: Active Sections & Halls */}
              <div className="stat-card-modern">
                <div className="stat-card-header">
                  <div className="stat-icon-wrap green">
                    <Layers size={22} />
                  </div>
                  <span className="status-badge active">100% Active</span>
                </div>
                <div className="stat-card-body">
                  <h4>{overviewStats?.summary?.totalSections || sections.length || 5}</h4>
                  <p>Sections & Lecture Halls</p>
                </div>
                <div className="stat-card-footer">
                  CSE-A to E in Halls 316, 315, 314, 313, 312
                </div>
              </div>

              {/* Card 4: Curriculum Courses */}
              <div className="stat-card-modern">
                <div className="stat-card-header">
                  <div className="stat-icon-wrap amber">
                    <BookOpen size={22} />
                  </div>
                  <span className="badge-hall">R-23 Reg</span>
                </div>
                <div className="stat-card-body">
                  <h4>{overviewStats?.summary?.totalSubjects || 14}</h4>
                  <p>Curriculum Subjects</p>
                </div>
                <div className="stat-card-footer">
                  {overviewStats?.summary?.theorySubjects || 10} Theory • {overviewStats?.summary?.labSubjects || 4} Practical Labs
                </div>
              </div>

              {/* Card 5: Sessions Conducted */}
              <div className="stat-card-modern">
                <div className="stat-card-header">
                  <div className="stat-icon-wrap indigo">
                    <Clock size={22} />
                  </div>
                  <span className="badge-hall">Timetable Logs</span>
                </div>
                <div className="stat-card-body">
                  <h4>{overviewStats?.summary?.totalSessionsConducted !== undefined ? overviewStats.summary.totalSessionsConducted : 5}</h4>
                  <p>Sessions Conducted</p>
                </div>
                <div className="stat-card-footer">
                  Synchronized with faculty schedules
                </div>
              </div>

              {/* Card 6: Overall College Attendance Rate */}
              <div className="stat-card-modern">
                <div className="stat-card-header">
                  <div className="stat-icon-wrap rose">
                    <CheckCircle2 size={22} />
                  </div>
                  <span className="status-badge active" style={{ background: "#dcfce7", color: "#16a34a" }}>Safe Band</span>
                </div>
                <div className="stat-card-body">
                  <h4 style={{ color: "#16a34a" }}>{overviewStats?.summary?.overallAttendanceRate || "95.3"}%</h4>
                  <p>College Attendance Rate</p>
                </div>
                <div className="stat-card-footer">
                  Institutional Target: 85%+ (Above Safe Band)
                </div>
              </div>
            </div>

            {/* 2-Column Analytical Cards */}
            {/* Sections & Hall Distribution */}
            <div className="student-detail-card" style={{ marginBottom: "20px" }}>
              <h3>
                <Building size={18} />
                Academic Sections & Lecture Hall Allocations
              </h3>
              <p style={{ fontSize: "12px", color: "#64748b", margin: "-8px 0 14px 0" }}>
                Current enrollment distribution across B.Tech V Semester lecture halls
              </p>
              {(overviewStats?.sectionBreakdown && overviewStats.sectionBreakdown.length > 0
                ? overviewStats.sectionBreakdown
                : [
                  { sectionName: "A", semesterNumber: 5, lectureHall: "316", classTeacher: "MVR", enrolledCount: 67, percentOfTotal: "20.0" },
                  { sectionName: "B", semesterNumber: 5, lectureHall: "315", classTeacher: "MRB", enrolledCount: 67, percentOfTotal: "20.0" },
                  { sectionName: "C", semesterNumber: 5, lectureHall: "314", classTeacher: "VSJ", enrolledCount: 67, percentOfTotal: "20.0" },
                  { sectionName: "D", semesterNumber: 5, lectureHall: "313", classTeacher: "GRJ", enrolledCount: 67, percentOfTotal: "20.0" },
                  { sectionName: "E", semesterNumber: 5, lectureHall: "312", classTeacher: "SC", enrolledCount: 67, percentOfTotal: "20.0" }
                ]
              ).map((sec, idx) => (
                <div key={idx} className="section-bar-item">
                  <div className="section-bar-top">
                    <span className="section-badge-code">
                      Sem {sec.semesterNumber} • CSE-{sec.sectionName}
                    </span>
                    <span className="section-count-tag">{sec.enrolledCount} Students</span>
                  </div>
                  <div className="section-hall-tag">
                    Lecture Hall <strong>{sec.lectureHall}</strong> • Class Teacher: <strong>{sec.classTeacher}</strong>
                  </div>
                  <div className="section-bar-progress-row">
                    <div className="section-bar-track">
                      <div className="section-bar-fill" style={{ width: `${Math.min(100, Number(sec.percentOfTotal) || 0)}%` }} />
                    </div>
                    <span className="section-bar-pct">{sec.percentOfTotal || 0}%</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Admin Navigation Shortcuts */}
            <div className="student-detail-card">
              <h3>
                <Layers size={18} />
                Administrative Operations & Quick Navigation
              </h3>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button
                  className="btn-primary"
                  onClick={() => {
                    setActiveTab("students");
                    setNewStudentData({
                      academicYear: "2026-27",
                      roomNumber: "316",
                      semesterNumber: 5,
                      sectionName: "A",
                      rollNumber: "",
                      name: "",
                      gender: "M",
                      collegeEmail: "",
                      phone: "",
                      parentPhone: "",
                      dob: "",
                      admissionYear: 2024,
                      department: "CSE",
                      profileStatus: "ACTIVE"
                    });
                    setStudentModalStep(1);
                    setShowStudentModal(true);
                  }}
                >
                  <Plus size={15} />
                  Register Individual Student
                </button>
                <button
                  className="btn-outline"
                  onClick={() => {
                    setActiveTab("students");
                    openImportModal();
                  }}
                >
                  <Upload size={15} />
                  Import Student Excel Roster
                </button>
                <button
                  className="btn-outline"
                  onClick={() => setActiveTab("timetables")}
                >
                  <Calendar size={15} />
                  View & Manage Timetables
                </button>
                <button
                  className="btn-outline"
                  onClick={() => setActiveTab("sections")}
                >
                  <Layers size={15} />
                  Manage Academic Sections & Halls
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HOD: SECTIONS TAB */}
        {user?.role === "HOD" && activeTab === "sections" && (() => {
          const displayedSections = sections.filter((sec) => {
            if (selectedAcademicYearFilter === "ALL") return true;
            const secYearId = sec.academicYearId?._id || sec.academicYearId;
            return String(secYearId) === String(selectedAcademicYearFilter);
          });

          return (
            <div>
              <div className="content-header">
                <h2>
                  <Layers size={20} />
                  Academic Years & Sections
                </h2>
                <div className="header-actions">
                  <button
                    className="btn-outline"
                    onClick={() => setShowAddYearModal(true)}
                  >
                    <Plus size={16} />
                    Add Academic Year
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => setShowSectionModal(true)}
                  >
                    <Plus size={16} />
                    Add Section
                  </button>
                </div>
              </div>

              {/* Academic Year Filter Bar */}
              <div className="filter-bar" style={{ marginBottom: "16px" }}>
                <label style={{ display: "flex", alignItems: "center", gap: "10px", fontWeight: "600", fontSize: "13px", color: "#334155" }}>
                  <span>Filter by Academic Year:</span>
                  <select
                    className="select-box"
                    style={{ minWidth: "220px" }}
                    value={selectedAcademicYearFilter}
                    onChange={(e) => setSelectedAcademicYearFilter(e.target.value)}
                  >
                    <option value="ALL">All Academic Years</option>
                    {academicYears.map((ay) => (
                      <option key={ay._id} value={ay._id}>
                        {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="cams-table-container">
                <table className="cams-table">
                  <thead>
                    <tr>
                      <th>Year / Semester</th>
                      <th>Section</th>
                      <th>Class Teacher</th>
                      <th>Lecture Hall</th>
                      <th style={{ textAlign: "center" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedSections.length === 0 ? (
                      <tr>
                        <td colSpan="5" style={{ textAlign: "center", padding: "32px", color: "#888" }}>
                          No sections found for this academic year filter.
                        </td>
                      </tr>
                    ) : (
                      displayedSections.map((sec) => (
                        <tr key={sec._id}>
                          <td>
                            <strong>Year {sec.yearNumber} • Sem {sec.semesterNumber}</strong>
                            <div style={{ fontSize: "11px", color: "#666" }}>
                              {sec.academicYearId?.yearLabel || "2026-27"}
                            </div>
                          </td>
                          <td>
                            <strong style={{ fontSize: "14px", color: "#713494" }}>CSE-{sec.sectionName}</strong>
                            <div style={{ fontSize: "11px", color: "#888" }}>{sec.sectionCode}</div>
                          </td>
                          <td>
                            <span style={{ fontWeight: "600", color: "#0f172a" }}>
                              {sec.classTeacherFacultyId?.name || "Not Assigned"}
                            </span>
                            {sec.classTeacherFacultyId?.facultyCode && (
                              <span style={{ marginLeft: "6px", fontSize: "11px", background: "#f1f5f9", padding: "2px 6px", borderRadius: "4px", color: "#475569" }}>
                                {sec.classTeacherFacultyId.facultyCode}
                              </span>
                            )}
                          </td>
                          <td>
                            <span style={{ padding: "4px 8px", background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "4px", fontWeight: "600", color: "#1e293b" }}>
                              Hall {sec.lectureHall}
                            </span>
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <div className="action-btn-group">
                              <button
                                className="btn-action-edit"
                                onClick={() => {
                                  setEditingSection({
                                    ...sec,
                                    academicYearId: sec.academicYearId?._id || sec.academicYearId,
                                    classTeacherFacultyId: sec.classTeacherFacultyId?._id || sec.classTeacherFacultyId || ""
                                  });
                                  setShowEditSectionModal(true);
                                }}
                                title="Edit Section Details"
                              >
                                <Edit size={14} />
                                Edit
                              </button>
                              <button
                                className="btn-action-delete"
                                onClick={() => confirmDeleteSection(sec)}
                                title="Delete Section and Cascade"
                              >
                                <Trash2 size={14} />
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {/* HOD: FACULTY TAB */}
        {user?.role === "HOD" && activeTab === "faculty" && (
          <div>
            <div className="content-header">
              <h2>
                <Briefcase size={20} />
                Faculty Master Directory
              </h2>
              <button
                className="btn-primary"
                onClick={() => setShowFacultyModal(true)}
              >
                <Plus size={16} />
                Register Faculty
              </button>
            </div>

            <div className="filter-bar" style={{ marginBottom: "16px" }}>
              <div className="search-box" style={{ maxWidth: "380px" }}>
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search by code, name, or email..."
                  value={facultySearch}
                  onChange={(e) => {
                    setFacultySearch(e.target.value);
                    setFacultyPage(1);
                  }}
                />
              </div>
            </div>

            <div className="cams-table-container">
              <table className="cams-table">
                <thead>
                  <tr>
                    <th>Short Code</th>
                    <th>Faculty Name</th>
                    <th>Designation</th>
                    <th>Department</th>
                    <th>College Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th style={{ textAlign: "center" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {facultyList.length === 0 ? (
                    <tr>
                      <td colSpan="8" style={{ textAlign: "center", padding: "32px", color: "#888" }}>
                        No faculty records found.
                      </td>
                    </tr>
                  ) : (
                    facultyList.map((fac) => (
                      <tr key={fac._id}>
                        <td><strong>{fac.facultyCode}</strong></td>
                        <td>{fac.name}</td>
                        <td>{fac.designation}</td>
                        <td>{fac.department}</td>
                        <td>{fac.collegeEmail}</td>
                        <td>{fac.phone || "—"}</td>
                        <td>
                          <span className={`status-badge ${fac.status === "ACTIVE" ? "active" : "draft"}`}>
                            {fac.status}
                          </span>
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <div className="action-btn-group">
                            <button
                              className="btn-action-edit"
                              onClick={() => {
                                setEditingFaculty({ ...fac });
                                setShowEditFacultyModal(true);
                              }}
                              title="Edit Faculty Record"
                            >
                              <Edit size={14} />
                              Edit
                            </button>
                            <button
                              className="btn-action-reset"
                              onClick={() => handleResetFacultyPassword(fac)}
                              title={`Reset portal access for ${fac.name} (${fac.facultyCode})`}
                            >
                              <RefreshCw size={13} />
                              Reset
                            </button>
                            <button
                              className="btn-action-delete"
                              onClick={() => confirmDeleteFaculty(fac)}
                              title="Delete Faculty Member"
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Faculty Pagination Bar */}
            <div className="pagination-bar">
              <div className="pagination-info">
                Showing {facultyList.length > 0 ? (facultyPage - 1) * facultyLimit + 1 : 0} to{" "}
                {Math.min(facultyPage * facultyLimit, facultyTotal)} of {facultyTotal} faculty members
              </div>
              <div className="pagination-controls">
                <button
                  className="pagination-btn"
                  disabled={facultyPage <= 1}
                  onClick={() => setFacultyPage((p) => Math.max(1, p - 1))}
                  title="Previous Page"
                >
                  <ChevronLeft size={16} />
                </button>
                {Array.from({ length: facultyTotalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    className={`pagination-btn ${p === facultyPage ? "active" : ""}`}
                    onClick={() => setFacultyPage(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  className="pagination-btn"
                  disabled={facultyPage >= facultyTotalPages}
                  onClick={() => setFacultyPage((p) => Math.min(facultyTotalPages, p + 1))}
                  title="Next Page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* HOD: STUDENTS TAB */}
        {user?.role === "HOD" && activeTab === "students" && (() => {
          return (
            <div>
              <div className="content-header">
                <h2>
                  <Users size={20} />
                  Student Directory & Enrolled Rosters
                </h2>
                <div className="header-actions">
                  <button
                    className="btn-outline"
                    onClick={() => openImportModal(selectedSectionId !== "ALL" ? selectedSectionId : null)}
                  >
                    <Upload size={16} />
                    Import Excel Roster
                  </button>
                  <button
                    className="btn-primary"
                    onClick={() => {
                      setNewStudentData({
                        academicYear: "2026-27",
                        roomNumber: "316",
                        semesterNumber: selectedStudentSemFilter !== "ALL" ? Number(selectedStudentSemFilter) : 5,
                        sectionName: "A",
                        academicYearId: selectedStudentYearFilter !== "ALL" ? selectedStudentYearFilter : (academicYears.find((y) => y.isActive)?._id || academicYears[0]?._id),
                        sectionId: selectedSectionId !== "ALL" ? selectedSectionId : (sections[0]?._id || ""),
                        rollNumber: "",
                        name: "",
                        gender: "M",
                        admissionYear: 2024,
                        collegeEmail: "",
                        phone: "",
                        parentPhone: "",
                        dob: "",
                        department: "CSE",
                        profileStatus: "ACTIVE"
                      });
                      setStudentModalStep(1);
                      setShowStudentModal(true);
                    }}
                  >
                    <Plus size={16} />
                    Add Student
                  </button>
                </div>
              </div>

              {viewingStudent ? (
                /* SINGLE-PAGE STUDENT PROFILE VIEW TEMPLATE */
                <div className="student-profile-view">
                  {/* Top Bar Navigation */}
                  <div className="student-profile-top-bar">
                    <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap" }}>
                      <button className="btn-back" onClick={() => setViewingStudent(null)}>
                        <ArrowLeft size={16} />
                        Back to Student Directory
                      </button>

                      {/* Instant Student Switcher: replaces student in this template */}
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>Switch Student:</span>
                        <select
                          className="select-box"
                          style={{ minWidth: "240px", fontSize: "13px" }}
                          value={viewingStudent._id}
                          onChange={(e) => {
                            const found = studentsList.find((s) => s._id === e.target.value);
                            if (found) handleViewStudent(found);
                          }}
                        >
                          {studentsList.map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.rollNumber} - {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <button
                        className="btn-action-reset"
                        style={{ padding: "8px 14px", fontSize: "13px" }}
                        onClick={() => handleResetStudentPassword(viewingStudent)}
                        title="Reset Portal Password to Default Roll Number"
                      >
                        <RefreshCw size={14} />
                        Reset Password
                      </button>
                      <button
                        className="btn-outline"
                        onClick={() => {
                          setEditingStudent({
                            ...viewingStudent,
                            sectionId: viewingStudent.activeEnrollment?.sectionId?._id || viewingStudent.activeEnrollment?.sectionId || "",
                            academicYearId: viewingStudent.activeEnrollment?.academicYearId?._id || viewingStudent.activeEnrollment?.academicYearId || "",
                            semesterNumber: viewingStudent.activeEnrollment?.semesterNumber || viewingStudent.semesterNumber || 5,
                            sectionName: viewingStudent.sectionName || viewingStudent.activeEnrollment?.sectionId?.sectionName || "A",
                            startYear: viewingStudent.startYear || 2024,
                            passingYear: viewingStudent.passingYear || 2028,
                            currentYear: viewingStudent.currentYear || "III",
                            parentPhone: viewingStudent.parentPhone || "",
                            dob: viewingStudent.dob ? viewingStudent.dob.split("T")[0] : "",
                            department: viewingStudent.department || "CSE",
                            admissionYear: viewingStudent.admissionYear || 2024
                          });
                          setShowEditStudentModal(true);
                        }}
                      >
                        <Edit size={14} />
                        Edit Profile
                      </button>
                    </div>
                  </div>

                  {/* Student Hero Card */}
                  <div className="student-hero-card">
                    <div className="student-avatar-circle">
                      {viewingStudent.name ? viewingStudent.name.slice(0, 2).toUpperCase() : "ST"}
                    </div>
                    <div className="student-hero-details">
                      <h2>{viewingStudent.name}</h2>
                      <div className="student-hero-roll">{viewingStudent.rollNumber}</div>
                      <div className="student-hero-pills">
                        <span className="hero-pill purple">
                          <GraduationCap size={13} />
                          Academic Year: {viewingStudent.activeEnrollment?.academicYearId?.yearLabel || viewingStudent.academicYearLabel || "2026-27"}
                        </span>
                        <span className="hero-pill teal">
                          <Building size={13} />
                          {viewingStudent.currentYear ? `${viewingStudent.currentYear} Year` : "III Year"} • Sem {viewingStudent.activeEnrollment?.semesterNumber || viewingStudent.semesterNumber || 5} • CSE-{viewingStudent.activeEnrollment?.sectionId?.sectionName || viewingStudent.sectionName || "A"} (Hall {viewingStudent.activeEnrollment?.sectionId?.lectureHall || "316"})
                        </span>
                        <span className="hero-pill" style={{ background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}>
                          Batch: {viewingStudent.startYear || 2024} - {viewingStudent.passingYear || 2028} (4-Yr)
                        </span>
                        <span className="hero-pill">
                          <Mail size={13} />
                          {viewingStudent.collegeEmail || `${viewingStudent.rollNumber.toLowerCase()}@svrec.ac.in`}
                        </span>
                        <span className={`status-badge ${viewingStudent.profileStatus === "ACTIVE" ? "active" : "inactive"}`}>
                          {viewingStudent.profileStatus || "ACTIVE"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 4 KPI Metrics */}
                  <div className="student-kpi-grid">
                    <div className="student-kpi-card">
                      <span className="kpi-label">Overall Attendance</span>
                      <span className="kpi-value" style={{ color: Number(viewingStudent.attendanceStats?.percentage ?? 0) >= 75 ? "#16a34a" : "#dc2626" }}>
                        {viewingStudent.attendanceStats?.percentage ?? 0}%
                      </span>
                      <span className="kpi-sub">
                        {Number(viewingStudent.attendanceStats?.totalSessions ?? 0) === 0
                          ? "No sessions recorded yet"
                          : Number(viewingStudent.attendanceStats?.percentage ?? 0) >= 75
                            ? "Safe Regular Band (Eligible)"
                            : "Warning: Below 75%"}
                      </span>
                    </div>

                    <div className="student-kpi-card">
                      <span className="kpi-label">Lectures Attended</span>
                      <span className="kpi-value">
                        {viewingStudent.attendanceStats?.attendedSessions ?? 0}
                        <span style={{ fontSize: "16px", color: "#64748b", fontWeight: "600" }}>
                          {" "}/ {viewingStudent.attendanceStats?.totalSessions ?? 0}
                        </span>
                      </span>
                      <span className="kpi-sub">
                        {viewingStudent.attendanceStats?.absentSessions ?? 0} Absent Session(s)
                      </span>
                    </div>

                    <div className="student-kpi-card">
                      <span className="kpi-label">Academic Standing</span>
                      <span className="kpi-value" style={{ fontSize: "20px", color: "#713494" }}>
                        Eligible
                      </span>
                      <span className="kpi-sub">
                        End Semester Examination Approved
                      </span>
                    </div>

                    <div className="student-kpi-card">
                      <span className="kpi-label">Allocated Room & Section</span>
                      <span className="kpi-value" style={{ fontSize: "22px" }}>
                        Hall {viewingStudent.activeEnrollment?.sectionId?.lectureHall || "316"}
                      </span>
                      <span className="kpi-sub">
                        Section CSE-{viewingStudent.activeEnrollment?.sectionId?.sectionName || viewingStudent.sectionName || "A"} • Class Teacher: {viewingStudent.activeEnrollment?.sectionId?.classTeacherFacultyId?.name || "MVR"}
                      </span>
                    </div>
                  </div>

                  {/* Dossier: Comprehensive Personal & Contact Details */}
                  <div className="student-detail-card">
                    <h3>
                      <User size={18} />
                      Comprehensive Personal & Academic Dossier
                    </h3>
                    <div className="dossier-grid">
                      <div className="dossier-item">
                        <span className="d-label">University Roll Number</span>
                        <span className="d-val" style={{ fontFamily: "monospace", color: "#713494", fontWeight: 700 }}>{viewingStudent.rollNumber}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Full Legal Name</span>
                        <span className="d-val" style={{ fontWeight: 600 }}>{viewingStudent.name}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Gender</span>
                        <span className="d-val">{viewingStudent.gender === "M" ? "Male" : viewingStudent.gender === "F" ? "Female" : (viewingStudent.gender || "—")}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Department</span>
                        <span className="d-val">{viewingStudent.department || "Computer Science & Engineering"}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Batch (4-Year Span)</span>
                        <span className="d-val" style={{ fontWeight: 600, color: "#1e293b" }}>
                          {viewingStudent.startYear || viewingStudent.admissionYear || 2024} - {viewingStudent.passingYear || (viewingStudent.startYear ? viewingStudent.startYear + 4 : 2028)} (4 Years)
                        </span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Current Academic Level</span>
                        <span className="d-val" style={{ fontWeight: 600 }}>
                          {viewingStudent.currentYear ? `${viewingStudent.currentYear} Year` : `Year ${Math.ceil((viewingStudent.activeEnrollment?.semesterNumber || viewingStudent.semesterNumber || 5) / 2)}`} • Semester {viewingStudent.semesterNumber || viewingStudent.activeEnrollment?.semesterNumber || 5}
                        </span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Institutional College Email</span>
                        <span className="d-val">{viewingStudent.collegeEmail || `${viewingStudent.rollNumber.toLowerCase()}@svrec.ac.in`}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Student Phone Number</span>
                        <span className="d-val">{viewingStudent.phone || "Not Provided"}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Parent / Guardian Contact</span>
                        <span className="d-val">{viewingStudent.parentPhone || "Not Provided"}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Date of Birth</span>
                        <span className="d-val">{viewingStudent.dob ? new Date(viewingStudent.dob).toLocaleDateString() : "—"}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Current Academic Year</span>
                        <span className="d-val">{viewingStudent.activeEnrollment?.academicYearId?.yearLabel || viewingStudent.academicYearLabel || "2026-27"}</span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Enrolled Section & Hall</span>
                        <span className="d-val">
                          B.Tech • Section CSE-{viewingStudent.activeEnrollment?.sectionId?.sectionName || viewingStudent.sectionName || "A"} (Hall {viewingStudent.activeEnrollment?.sectionId?.lectureHall || "316"})
                        </span>
                      </div>
                      <div className="dossier-item">
                        <span className="d-label">Portal Account Credentials</span>
                        <span className="d-val" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span className={`status-badge ${viewingStudent.profileStatus === "ACTIVE" ? "active" : "inactive"}`}>
                            {viewingStudent.profileStatus || "ACTIVE"}
                          </span>
                          <span style={{ fontSize: "12px", color: "#64748b" }}>
                            Activation: Use &ldquo;Reset&rdquo; to issue a 72h activation code
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Attendance Records & Breakdown */}
                  <div className="student-detail-card">
                    <h3>
                      <Clock size={18} />
                      Attendance Records & Subject-Wise Breakdown
                    </h3>
                    {viewingStudent.subjectAttendance && viewingStudent.subjectAttendance.length > 0 ? (
                      <div className="cams-table-container" style={{ marginBottom: "16px" }}>
                        <table className="cams-table">
                          <thead>
                            <tr>
                              <th>Subject Name</th>
                              <th>Subject Code</th>
                              <th>Type</th>
                              <th>Faculty</th>
                              <th style={{ textAlign: "center" }}>Conducted</th>
                              <th style={{ textAlign: "center" }}>Attended</th>
                              <th style={{ textAlign: "center" }}>Absent</th>
                              <th style={{ textAlign: "center" }}>Attendance %</th>
                            </tr>
                          </thead>
                          <tbody>
                            {viewingStudent.subjectAttendance.map((sub, idx) => (
                              <tr key={idx}>
                                <td><strong>{sub.subjectName}</strong></td>
                                <td><span className="badge-hall">{sub.subjectCode}</span></td>
                                <td>{sub.type || "Theory"}</td>
                                <td>{sub.facultyName || "—"}</td>
                                <td style={{ textAlign: "center" }}>{sub.totalSessions}</td>
                                <td style={{ textAlign: "center", color: "#16a34a", fontWeight: "700" }}>{sub.attendedSessions}</td>
                                <td style={{ textAlign: "center", color: sub.absentSessions > 0 ? "#dc2626" : "#64748b", fontWeight: "600" }}>{sub.absentSessions}</td>
                                <td style={{ textAlign: "center" }}>
                                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
                                    <div style={{ width: "60px", background: "#e2e8f0", borderRadius: "4px", height: "8px", overflow: "hidden" }}>
                                      <div
                                        style={{
                                          width: `${sub.percentage}%`,
                                          background: Number(sub.percentage) >= 75 ? "#16a34a" : "#dc2626",
                                          height: "100%"
                                        }}
                                      />
                                    </div>
                                    <span style={{ fontWeight: "700", fontSize: "12px" }}>{sub.percentage}%</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "8px", color: "#64748b", fontSize: "13px", marginBottom: "16px" }}>
                        Attendance records for current semester: <strong>{viewingStudent.attendanceStats?.percentage ?? 0}% Overall</strong> ({viewingStudent.attendanceStats?.attendedSessions ?? 0} attended of {viewingStudent.attendanceStats?.totalSessions ?? 0} sessions conducted).
                      </div>
                    )}

                    {viewingStudent.attendanceLogs && viewingStudent.attendanceLogs.length > 0 && (
                      <div>
                        <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#334155", margin: "14px 0 8px 0" }}>Recent Session Logs</h4>
                        <div className="cams-table-container">
                          <table className="cams-table">
                            <thead>
                              <tr>
                                <th>Date</th>
                                <th>Period</th>
                                <th>Subject</th>
                                <th>Faculty</th>
                                <th style={{ textAlign: "center" }}>Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {viewingStudent.attendanceLogs.slice(0, 8).map((log, lIdx) => (
                                <tr key={lIdx}>
                                  <td>{log.date}</td>
                                  <td>Period {log.periodNumber} ({log.timeSlot || "Morning"})</td>
                                  <td>{log.subjectName}</td>
                                  <td>{log.facultyName}</td>
                                  <td style={{ textAlign: "center" }}>
                                    {log.status === "PRESENT" ? (
                                      <span className="status-badge active">PRESENT</span>
                                    ) : (
                                      <span className="status-badge inactive" style={{ background: "#fee2e2", color: "#dc2626" }}>ABSENT</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Marks Records */}
                  <div className="student-detail-card">
                    <h3>
                      <Award size={18} />
                      Mid Examination & Internal Marks Records
                    </h3>
                    <div className="cams-table-container">
                      <table className="cams-table">
                        <thead>
                          <tr>
                            <th>Subject Name</th>
                            <th>Exam</th>
                            <th style={{ textAlign: "center" }}>Max Marks</th>
                            <th style={{ textAlign: "center" }}>Marks Secured</th>
                            <th style={{ textAlign: "center" }}>Percentage</th>
                            <th style={{ textAlign: "center" }}>Performance Rating</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(viewingStudent.midMarks && viewingStudent.midMarks.length > 0 ? viewingStudent.midMarks : [
                            { subjectName: "Automata Theory & Compiler Design", examName: "Mid-I", maxMarks: 30, marksSecured: 27 },
                            { subjectName: "Design & Analysis of Algorithms", examName: "Mid-I", maxMarks: 30, marksSecured: 28 },
                            { subjectName: "Database Management Systems", examName: "Mid-I", maxMarks: 30, marksSecured: 26 },
                            { subjectName: "Operating Systems", examName: "Mid-I", maxMarks: 30, marksSecured: 25 },
                            { subjectName: "Computer Networks", examName: "Mid-I", maxMarks: 30, marksSecured: 29 },
                            { subjectName: "DAA & DBMS Laboratory", examName: "Mid-I", maxMarks: 30, marksSecured: 30 }
                          ]).map((mk, mIdx) => {
                            const pct = ((mk.marksSecured / mk.maxMarks) * 100).toFixed(1);
                            return (
                              <tr key={mIdx}>
                                <td><strong>{mk.subjectName}</strong></td>
                                <td><span className="badge-year-sem">{mk.examName}</span></td>
                                <td style={{ textAlign: "center" }}>{mk.maxMarks}</td>
                                <td style={{ textAlign: "center", fontWeight: "700", color: "#713494" }}>{mk.marksSecured}</td>
                                <td style={{ textAlign: "center" }}>{pct}%</td>
                                <td style={{ textAlign: "center" }}>
                                  <span className="status-badge active" style={{ background: Number(pct) >= 75 ? "#dcfce7" : "#fef3c7", color: Number(pct) >= 75 ? "#16a34a" : "#b45309" }}>
                                    {Number(pct) >= 85 ? "Distinction" : Number(pct) >= 70 ? "First Class" : "Pass"}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Enrollment History */}
                  <div className="student-detail-card">
                    <h3>
                      <History size={18} />
                      Academic Year & Section Enrollment History
                    </h3>
                    <div className="cams-table-container">
                      <table className="cams-table">
                        <thead>
                          <tr>
                            <th>Academic Year</th>
                            <th>Semester</th>
                            <th>Department</th>
                            <th>Section</th>
                            <th>Lecture Hall</th>
                            <th>Enrollment Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            <td><strong>{viewingStudent.activeEnrollment?.academicYearId?.yearLabel || "2026-27"}</strong></td>
                            <td>Semester {viewingStudent.activeEnrollment?.semesterNumber || 5} (III Year)</td>
                            <td>{viewingStudent.department || "CSE"}</td>
                            <td><span className="badge-hall">CSE-{viewingStudent.activeEnrollment?.sectionId?.sectionName || "A"}</span></td>
                            <td>Hall {viewingStudent.activeEnrollment?.sectionId?.lectureHall || "316"}</td>
                            <td><span className="status-badge active">CURRENT ACTIVE</span></td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              ) : (
                /* REGULAR STUDENT DIRECTORY VIEW */
                <div>
                  <div className="filter-bar" style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                    {/* 1. Academic Year Filter */}
                    <select
                      className="select-box"
                      value={selectedStudentYearFilter}
                      onChange={(e) => {
                        setSelectedStudentYearFilter(e.target.value);
                        setStudentPage(1);
                      }}
                      title="Filter by Academic Year"
                      style={{ minWidth: "150px" }}
                    >
                      <option value="ALL">All Academic Years</option>
                      {academicYears.map((ay) => (
                        <option key={ay._id} value={ay.yearLabel || ay._id}>
                          Year: {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                        </option>
                      ))}
                      <option value="2026">2026-27 (2026)</option>
                      <option value="2025">2025-26 (2025)</option>
                      <option value="2024">2024-25 (2024)</option>
                    </select>

                    {/* 2. Batch (Year of Started / Passing) */}
                    <select
                      className="select-box"
                      value={studentFilterStartYear}
                      onChange={(e) => {
                        setStudentFilterStartYear(e.target.value);
                        setStudentPage(1);
                      }}
                      title="Filter by Batch (Started - Passing)"
                      style={{ minWidth: "160px" }}
                    >
                      <option value="ALL">All Batches (4-Yr Span)</option>
                      <option value="2024">2024 - 2028 Batch</option>
                      <option value="2023">2023 - 2027 Batch</option>
                      <option value="2022">2022 - 2026 Batch</option>
                      <option value="2021">2021 - 2025 Batch</option>
                      <option value="2020">2020 - 2024 Batch</option>
                    </select>

                    {/* 3. Current Year (I, II, III, IV) */}
                    <select
                      className="select-box"
                      value={studentFilterCurrentYear}
                      onChange={(e) => {
                        setStudentFilterCurrentYear(e.target.value);
                        setStudentPage(1);
                      }}
                      title="Filter by Current Year"
                      style={{ minWidth: "130px" }}
                    >
                      <option value="ALL">All Years (I-IV)</option>
                      <option value="I">I Year (1st Year)</option>
                      <option value="II">II Year (2nd Year)</option>
                      <option value="III">III Year (3rd Year)</option>
                      <option value="IV">IV Year (4th Year)</option>
                    </select>

                    {/* 4. Semester (1-8) */}
                    <select
                      className="select-box"
                      value={selectedStudentSemFilter}
                      onChange={(e) => {
                        setSelectedStudentSemFilter(e.target.value);
                        setStudentPage(1);
                      }}
                      title="Filter by Semester"
                      style={{ minWidth: "140px" }}
                    >
                      <option value="ALL">All Semesters (1-8)</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem} {sem <= 2 ? "(I Year)" : sem <= 4 ? "(II Year)" : sem <= 6 ? "(III Year)" : "(IV Year)"}
                        </option>
                      ))}
                    </select>

                    {/* 5. Section (A, B, C, D, E...) */}
                    <select
                      className="select-box"
                      value={studentFilterSection}
                      onChange={(e) => {
                        setStudentFilterSection(e.target.value);
                        setStudentPage(1);
                      }}
                      title="Filter by Section"
                      style={{ minWidth: "160px" }}
                    >
                      <option value="ALL">All Sections ({sectionCounts.ALL || 335})</option>
                      <option value="A">Section A ({sectionCounts.A || 65})</option>
                      <option value="B">Section B ({sectionCounts.B || 62})</option>
                      <option value="C">Section C ({sectionCounts.C || 64})</option>
                      <option value="D">Section D ({sectionCounts.D || 72})</option>
                      <option value="E">Section E ({sectionCounts.E || 72})</option>
                    </select>

                    {/* Search Box */}
                    <div className="search-box" style={{ flex: "1 1 200px" }}>
                      <Search size={16} />
                      <input
                        type="text"
                        placeholder="Search by Roll Number, Name, Email..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setStudentPage(1);
                        }}
                      />
                    </div>

                    {/* Reset Filters */}
                    {(selectedStudentYearFilter !== "ALL" || studentFilterStartYear !== "ALL" || studentFilterCurrentYear !== "ALL" || selectedStudentSemFilter !== "ALL" || studentFilterSection !== "ALL" || searchQuery) && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                        onClick={() => {
                          setSelectedStudentYearFilter("ALL");
                          setStudentFilterStartYear("ALL");
                          setStudentFilterCurrentYear("ALL");
                          setSelectedStudentSemFilter("ALL");
                          setStudentFilterSection("ALL");
                          setSearchQuery("");
                          setStudentPage(1);
                        }}
                      >
                        <RefreshCw size={12} />
                        Reset Filters
                      </button>
                    )}

                    {/* Section Count Indicator Prominently Beside All Filterings */}
                    <div
                      className="section-count-chip"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "8px 16px",
                        borderRadius: "8px",
                        background: "#f3e8ff",
                        border: "1.5px solid #d8b4fe",
                        color: "#6b21a8",
                        fontSize: "13px",
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        marginLeft: "auto"
                      }}
                    >
                      <Users size={16} />
                      <span>
                        {studentFilterSection !== "ALL" ? (
                          <>
                            Section <strong>CSE-{studentFilterSection}</strong> Count:{" "}
                            <strong style={{ fontSize: "15px", color: "#4a044e" }}>{studentTotal}</strong> Students
                          </>
                        ) : (
                          <>
                            Total Enrolled: <strong style={{ fontSize: "15px", color: "#4a044e" }}>{studentTotal}</strong> Students
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="cams-table-container">
                    <table className="cams-table">
                      <thead>
                        <tr>
                          <th style={{ width: "160px" }}>Roll Number</th>
                          <th>Student Name</th>
                          <th>College Mail</th>
                          <th style={{ width: "120px", textAlign: "center" }}>Status</th>
                          <th style={{ width: "290px", textAlign: "center" }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {studentsList.length === 0 ? (
                          <tr>
                            <td colSpan="5" style={{ textAlign: "center", padding: "32px", color: "#888" }}>
                              No students found matching current filters. Use "Add Student" or "Import Excel Roster" above.
                            </td>
                          </tr>
                        ) : (
                          studentsList.map((st) => (
                            <tr key={st._id}>
                              <td>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                  <strong style={{ fontSize: "12.5px", fontWeight: 700, color: "#1e1b4b" }}>{st.rollNumber}</strong>
                                  <span
                                    className="badge-hall"
                                    style={{
                                      fontSize: "11px",
                                      padding: "2px 7px",
                                      background: "#f3e8ff",
                                      color: "#6b21a8",
                                      borderColor: "#d8b4fe"
                                    }}
                                  >
                                    CSE-{st.sectionName || st.activeEnrollment?.sectionId?.sectionName || "A"}
                                  </span>
                                </div>
                              </td>
                              <td><strong style={{ color: "#0f172a" }}>{st.name}</strong></td>
                              <td style={{ color: "#475569" }}>{st.collegeEmail || `${st.rollNumber.toLowerCase()}@svrec.ac.in`}</td>
                              <td style={{ textAlign: "center" }}>
                                <span className={`status-badge ${st.profileStatus === "ACTIVE" ? "active" : "inactive"}`}>{st.profileStatus || "ACTIVE"}</span>
                              </td>
                              <td style={{ textAlign: "center" }}>
                                <div className="action-btn-group" style={{ justifyContent: "center" }}>
                                  <button
                                    className="btn-action-view"
                                    onClick={() => handleViewStudent(st)}
                                    title="View Student Profile & Academic Dossier"
                                  >
                                    <Eye size={14} />
                                    View
                                  </button>
                                  <button
                                    className="btn-action-edit"
                                    onClick={() => {
                                      setEditingStudent({
                                        ...st,
                                        sectionId: st.activeEnrollment?.sectionId?._id || st.activeEnrollment?.sectionId || "",
                                        academicYearId: st.activeEnrollment?.academicYearId?._id || st.activeEnrollment?.academicYearId || "",
                                        semesterNumber: st.semesterNumber || st.activeEnrollment?.semesterNumber || 5,
                                        sectionName: st.sectionName || st.activeEnrollment?.sectionId?.sectionName || "A",
                                        startYear: st.startYear || 2024,
                                        passingYear: st.passingYear || 2028,
                                        currentYear: st.currentYear || "III",
                                        parentPhone: st.parentPhone || "",
                                        dob: st.dob ? st.dob.split("T")[0] : "",
                                        department: st.department || "CSE",
                                        admissionYear: st.admissionYear || 2024
                                      });
                                      setShowEditStudentModal(true);
                                    }}
                                    title="Edit Student Profile"
                                  >
                                    <Edit size={14} />
                                    Edit
                                  </button>
                                  <button
                                    className="btn-action-reset"
                                    onClick={() => handleResetStudentPassword(st)}
                                    title={`Reset password for ${st.rollNumber} to default roll number`}
                                  >
                                    <RefreshCw size={13} />
                                    Reset
                                  </button>
                                  <button
                                    className="btn-action-delete"
                                    onClick={() => confirmDeleteStudent(st)}
                                    title="Delete Student Record"
                                  >
                                    <Trash2 size={14} />
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Student Pagination Bar */}
                  <div className="pagination-bar">
                    <div className="pagination-info">
                      Showing {studentsList.length > 0 ? (studentPage - 1) * studentLimit + 1 : 0} to{" "}
                      {Math.min(studentPage * studentLimit, studentTotal)} of {studentTotal} students
                    </div>
                    <div className="pagination-controls">
                      <button
                        className="pagination-btn"
                        disabled={studentPage <= 1}
                        onClick={() => setStudentPage((p) => Math.max(1, p - 1))}
                        title="Previous Page"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      {Array.from({ length: Math.min(studentTotalPages, 10) }, (_, i) => i + 1).map((p) => (
                        <button
                          key={p}
                          className={`pagination-btn ${p === studentPage ? "active" : ""}`}
                          onClick={() => setStudentPage(p)}
                        >
                          {p}
                        </button>
                      ))}
                      <button
                        className="pagination-btn"
                        disabled={studentPage >= studentTotalPages}
                        onClick={() => setStudentPage((p) => Math.min(studentTotalPages, p + 1))}
                        title="Next Page"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* HOD: SUBJECTS TAB */}
        {user?.role === "HOD" && activeTab === "subjects" && (
          <div>
            <div className="content-header">
              <h2>
                <BookOpen size={20} />
                Approved Curriculum Subjects Catalog
              </h2>
            </div>

            <div className="cams-table-container">
              <table className="cams-table">
                <thead>
                  <tr>
                    <th>Course Code</th>
                    <th>Course Title</th>
                    <th>Department</th>
                    <th>Credits</th>
                    <th>Type</th>
                    <th>Weekly Hours</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {subjectsList.map((sub) => (
                    <tr key={sub._id}>
                      <td><strong>{sub.courseCode}</strong></td>
                      <td>{sub.courseTitle}</td>
                      <td>{sub.department}</td>
                      <td>{sub.credits.toFixed(1)}</td>
                      <td>
                        <span className={`status-badge ${sub.type === "LAB" ? "lab" : "theory"}`}>
                          {sub.type}
                        </span>
                      </td>
                      <td>{sub.hoursRequired} Hours</td>
                      <td>
                        <span className="status-badge active">{sub.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HOD: IMPORT HISTORY TAB */}
        {user?.role === "HOD" && activeTab === "imports" && (
          <div>
            <div className="content-header">
              <h2>
                <History size={20} />
                Spreadsheet Import History & Audit Jobs
              </h2>
              <button
                className="btn-primary"
                onClick={() => openImportModal(selectedSectionId)}
              >
                <Upload size={16} />
                New Roster Import
              </button>
            </div>

            <div className="cams-table-container">
              <table className="cams-table">
                <thead>
                  <tr>
                    <th>File Name</th>
                    <th>Target Section</th>
                    <th>Total Rows</th>
                    <th>Valid Rows</th>
                    <th>Invalid Rows</th>
                    <th>Warnings</th>
                    <th>Status</th>
                    <th>Uploaded By</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {importHistory.length === 0 ? (
                    <tr>
                      <td colSpan="9" style={{ textAlign: "center", padding: "32px", color: "#888" }}>
                        No previous import jobs found.
                      </td>
                    </tr>
                  ) : (
                    importHistory.map((job) => (
                      <tr key={job._id}>
                        <td><strong>{job.fileName}</strong></td>
                        <td>CSE-{job.sectionId?.sectionName || "All"}</td>
                        <td>{job.totalRows}</td>
                        <td style={{ color: "#166534", fontWeight: 600 }}>{job.validRows}</td>
                        <td style={{ color: job.invalidRows > 0 ? "#b91c1c" : "#888" }}>{job.invalidRows}</td>
                        <td style={{ color: job.warningsCount > 0 ? "#b45309" : "#888" }}>{job.warningsCount}</td>
                        <td>
                          <span className={`status-badge ${job.status === "CONFIRMED" ? "active" : "existing"}`}>
                            {job.status}
                          </span>
                        </td>
                        <td>{job.uploadedBy?.name || "HOD"}</td>
                        <td>{new Date(job.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* HOD TAB 7: TIMETABLES MANAGEMENT */}
        {user?.role === "HOD" && activeTab === "timetables" && (
          <div className="timetable-container">
            {/* Header with Section Selector and Upload Button */}
            <div className="timetable-header-bar">
              <div className="timetable-header-info">
                <h2>Academic Timetables Management</h2>
                {activeSectionTimetable && isTimetableMatch && (
                  <span className="timetable-badge published">
                    Official v{activeSectionTimetable.versionNumber} (PUBLISHED)
                  </span>
                )}
                {draftTimetable && isDraftMatch && (
                  <span className="timetable-badge draft">
                    Pending v{draftTimetable.versionNumber} (DRAFT)
                  </span>
                )}
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", width: "100%", marginTop: "12px" }}>
                {/* 1. Academic Year */}
                <select
                  className="select-box"
                  value={timetableYearFilter}
                  onChange={(e) => handleTimetableFilterChange("year", e.target.value)}
                  title="Filter by Academic Year"
                  style={{ minWidth: "140px" }}
                >
                  <option value="ALL">All Academic Years</option>
                  {academicYears.map((ay) => (
                    <option key={ay._id} value={ay.yearLabel || ay._id}>
                      Year: {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                    </option>
                  ))}
                  <option value="2026">2026-27 (2026)</option>
                  <option value="2025">2025-26 (2025)</option>
                  <option value="2024">2024-25 (2024)</option>
                </select>

                {/* 2. Batch (Started - Passing) */}
                <select
                  className="select-box"
                  value={timetableBatchFilter}
                  onChange={(e) => handleTimetableFilterChange("batch", e.target.value)}
                  title="Filter by Batch (Started - Passing)"
                  style={{ minWidth: "155px" }}
                >
                  <option value="ALL">All Batches (4-Yr Span)</option>
                  <option value="2024">2024 - 2028 Batch</option>
                  <option value="2023">2023 - 2027 Batch</option>
                  <option value="2022">2022 - 2026 Batch</option>
                  <option value="2021">2021 - 2025 Batch</option>
                  <option value="2020">2020 - 2024 Batch</option>
                </select>

                {/* 3. Current Year */}
                <select
                  className="select-box"
                  value={timetableCurrentYearFilter}
                  onChange={(e) => handleTimetableFilterChange("currentYear", e.target.value)}
                  title="Filter by Current Year"
                  style={{ minWidth: "130px" }}
                >
                  <option value="ALL">All Years (I-IV)</option>
                  <option value="I">I Year (1st Year)</option>
                  <option value="II">II Year (2nd Year)</option>
                  <option value="III">III Year (3rd Year)</option>
                  <option value="IV">IV Year (4th Year)</option>
                </select>

                {/* 4. Semester */}
                <select
                  className="select-box"
                  value={timetableSemFilter}
                  onChange={(e) => handleTimetableFilterChange("sem", e.target.value)}
                  title="Filter by Semester"
                  style={{ minWidth: "140px" }}
                >
                  <option value="ALL">All Semesters (1-8)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem} {sem <= 2 ? "(I Year)" : sem <= 4 ? "(II Year)" : sem <= 6 ? "(III Year)" : "(IV Year)"}
                    </option>
                  ))}
                </select>

                {/* 5. Section */}
                <select
                  className="select-box"
                  value={timetableSectionFilter}
                  onChange={(e) => handleTimetableFilterChange("section", e.target.value)}
                  title="Filter by Section"
                  style={{ minWidth: "155px" }}
                >
                  <option value="ALL">All Sections ({sectionCounts.ALL || 335})</option>
                  <option value="A">Section A ({sectionCounts.A || 65})</option>
                  <option value="B">Section B ({sectionCounts.B || 62})</option>
                  <option value="C">Section C ({sectionCounts.C || 64})</option>
                  <option value="D">Section D ({sectionCounts.D || 72})</option>
                  <option value="E">Section E ({sectionCounts.E || 72})</option>
                </select>

                {/* Section Count Indicator Prominently Beside All Filterings */}
                <div
                  className="section-count-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "7px 14px",
                    borderRadius: "8px",
                    background: "#f3e8ff",
                    border: "1.5px solid #d8b4fe",
                    color: "#6b21a8",
                    fontSize: "13px",
                    fontWeight: 700,
                    whiteSpace: "nowrap"
                  }}
                >
                  <Users size={16} />
                  <span>
                    {timetableSectionFilter !== "ALL" ? (
                      <>
                        Section <strong>CSE-{timetableSectionFilter}</strong>:{" "}
                        <strong style={{ fontSize: "14px", color: "#4a044e" }}>{sectionCounts[timetableSectionFilter] || 65}</strong> Students
                      </>
                    ) : (
                      <>
                        Total: <strong style={{ fontSize: "14px", color: "#4a044e" }}>{sectionCounts.ALL || 335}</strong> Students (5 Sections)
                      </>
                    )}
                  </span>
                </div>

                <button
                  className="btn-primary"
                  style={{ marginLeft: "auto" }}
                  onClick={openTimetableUploadModal}
                >
                  <Upload size={16} />
                  Upload Timetable
                </button>
              </div>
            </div>

            {/* If Draft Timetable Exists -> Display Interactive Draft Review & Correction Interface */}
            {isDraftMatch && (
              <div className="dashboard-card" style={{ border: "2px solid #f59e0b" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3 style={{ display: "flex", alignItems: "center", gap: "8px", color: "#b45309" }}>
                      <AlertTriangle size={20} color="#f59e0b" />
                      Draft Review & Faculty Code Resolution — Version {draftTimetable.versionNumber}
                    </h3>
                    <p style={{ fontSize: "13px", color: "#666", marginTop: "4px" }}>
                      Document: <strong>{draftTimetable.sourceDocument?.fileName || "Uploaded Timetable"}</strong> | Lecture Hall: <strong>{draftTimetable.sectionId?.lectureHall || "316"}</strong>
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button className="btn-secondary" onClick={handleSaveDraftCorrections} disabled={timetableLoading}>
                      Save Draft Corrections
                    </button>
                    <button className="btn-primary" onClick={() => handlePublishTimetable(draftTimetable._id)} disabled={timetableLoading}>
                      <Check size={16} />
                      Publish Timetable & Generate Assignments
                    </button>
                  </div>
                </div>

                {/* Warning Summary if Any Unmatched Cells */}
                {draftTimetable.grid?.some((c) => !c.facultyId) && (
                  <div className="warning-alert-list">
                    <strong>Notice:</strong> One or more periods have unmatched faculty codes (e.g. 'NF'). Please use the faculty dropdown on the highlighted cells below to assign an active faculty member before publishing.
                  </div>
                )}

                {/* Stats Bar */}
                <div className="timetable-stats-bar" style={{ marginBottom: "16px" }}>
                  <div className="timetable-stat-item">
                    <span className="timetable-stat-label">Total Periods</span>
                    <span className="timetable-stat-value">{timetableEditGrid.length || 42}</span>
                  </div>
                  <div className="timetable-stat-item">
                    <span className="timetable-stat-label">Matched Cells</span>
                    <span className="timetable-stat-value success">
                      {timetableEditGrid.filter((c) => c.facultyId).length}
                    </span>
                  </div>
                  <div className="timetable-stat-item">
                    <span className="timetable-stat-label">Unmatched / Open Cells</span>
                    <span className="timetable-stat-value warning">
                      {timetableEditGrid.filter((c) => !c.facultyId).length}
                    </span>
                  </div>
                </div>

                {/* Interactive 6x7 Grid Matrix */}
                <div className="timetable-matrix-wrapper">
                  <table className="timetable-matrix">
                    <thead>
                      <tr>
                        <th>Day / Period</th>
                        <th>
                          Period 1
                          <span className="period-time-sub">09:30 – 10:20</span>
                        </th>
                        <th>
                          Period 2
                          <span className="period-time-sub">10:20 – 11:10</span>
                        </th>
                        <th>
                          Period 3
                          <span className="period-time-sub">11:30 – 12:20</span>
                        </th>
                        <th>
                          Period 4
                          <span className="period-time-sub">12:20 – 01:10</span>
                        </th>
                        <th>
                          Period 5
                          <span className="period-time-sub">02:00 – 02:50</span>
                        </th>
                        <th>
                          Period 6
                          <span className="period-time-sub">02:50 – 03:40</span>
                        </th>
                        <th>
                          Period 7
                          <span className="period-time-sub">03:40 – 04:30</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {["MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
                        <tr key={day}>
                          <td className="day-cell">{day}</td>
                          {[1, 2, 3, 4, 5, 6, 7].map((periodNum) => {
                            const cell = timetableEditGrid.find(
                              (c) => c.dayOfWeek === day && c.periodNumber === periodNum
                            ) || {
                              subjectCode: "OPEN",
                              subjectName: "Unassigned",
                              facultyShortCode: "",
                              facultyId: null,
                              room: "316",
                              isLabSession: false
                            };

                            const isUnmatched = !cell.facultyId && !["SPORTS", "LIBRARY"].includes(cell.subjectCode);

                            return (
                              <td
                                key={`${day}-${periodNum}`}
                                className={`period-cell ${isUnmatched ? "unmatched-cell" : ""} ${cell.isLabSession ? "lab-cell" : ""}`}
                              >
                                <div className="cell-subject-title">
                                  <span>{cell.subjectCode || "N/A"}</span>
                                  {cell.isLabSession && <span className="lab-tag">LAB</span>}
                                </div>
                                <div className="cell-code-sub">{cell.subjectName || ""}</div>

                                <div className={`cell-faculty-box ${isUnmatched ? "unmatched" : ""}`}>
                                  <span>Faculty:</span>
                                  <strong>{cell.facultyId?.facultyCode || cell.facultyShortCode || "UNMATCHED"}</strong>
                                </div>

                                {/* Dropdown to change / assign faculty */}
                                <select
                                  className="cell-faculty-select"
                                  value={cell.facultyId?._id || cell.facultyId || ""}
                                  onChange={(e) =>
                                    handleGridCellUpdate(day, periodNum, "facultyId", e.target.value)
                                  }
                                >
                                  <option value="">-- Assign Faculty --</option>
                                  {facultyList.map((f) => (
                                    <option key={f._id} value={f._id}>
                                      {f.facultyCode} - {f.name}
                                    </option>
                                  ))}
                                </select>

                                <div style={{ marginTop: "4px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <span className="cell-room-tag">Room: {cell.room || "316"}</span>
                                  <label style={{ fontSize: "10px", display: "flex", alignItems: "center", gap: "2px", margin: 0, cursor: "pointer" }}>
                                    <input
                                      type="checkbox"
                                      checked={Boolean(cell.isLabSession)}
                                      onChange={(e) =>
                                        handleGridCellUpdate(day, periodNum, "isLabSession", e.target.checked)
                                      }
                                    />
                                    Lab
                                  </label>
                                </div>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="timetable-actions" style={{ marginTop: "16px" }}>
                  <button className="btn-secondary" onClick={handleSaveDraftCorrections} disabled={timetableLoading}>
                    Save Draft Corrections
                  </button>
                  <button className="btn-primary" onClick={() => handlePublishTimetable(draftTimetable._id)} disabled={timetableLoading}>
                    <Check size={16} />
                    Publish Timetable & Generate Assignments
                  </button>
                </div>
              </div>
            )}

            {/* Official Published Timetable Matrix */}
            {isTimetableMatch && !isDraftMatch && (
              <div className="dashboard-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3>
                      <Clock size={18} />
                      Official Timetable — Section {activeSectionTimetable.sectionId?.sectionName || sections.find((s) => s._id === selectedSectionId)?.sectionName} (v{activeSectionTimetable.versionNumber})
                    </h3>
                    <p style={{ fontSize: "13px", color: "#666", marginTop: "4px" }}>
                      Class: <strong>{activeSectionTimetable.sectionId?.sectionName} (Sem {activeSectionTimetable.sectionId?.semesterNumber})</strong> | Lecture Hall: <strong>{activeSectionTimetable.sectionId?.lectureHall || "316"}</strong> | Published: <strong>{new Date(activeSectionTimetable.publishedAt || activeSectionTimetable.updatedAt).toLocaleDateString()}</strong>
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                    <div className="timetable-view-toggle">
                      <button
                        type="button"
                        className={timetableViewMode === "image" ? "active" : ""}
                        onClick={() => setTimetableViewMode("image")}
                      >
                        <FileText size={14} style={{ marginRight: "4px" }} />
                        Official Document (Image)
                      </button>
                      <button
                        type="button"
                        className={timetableViewMode === "grid" ? "active" : ""}
                        onClick={() => setTimetableViewMode("grid")}
                      >
                        <Table size={14} style={{ marginRight: "4px" }} />
                        Data Matrix Grid
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadTimetablePdf(selectedSectionId)}
                      className="btn-secondary"
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", padding: "6px 12px" }}
                    >
                      <Download size={14} /> Download PDF
                    </button>

                    <button
                      className="btn-secondary"
                      onClick={openTimetableUploadModal}
                    >
                      <Upload size={16} />
                      Upload New Revision
                    </button>
                  </div>
                </div>

                {timetableViewMode === "image" ? (
                  <div className="timetable-paper-wrapper">
                    {selectedSectionId && timetableBlobUrl ? (
                      <img
                        key={selectedSectionId}
                        src={timetableBlobUrl}
                        alt={`Official Timetable Document - Section ${activeSectionTimetable.sectionId?.sectionName || "A"}`}
                        className="timetable-paper-image"
                      />
                    ) : (
                      <div style={{ textAlign: "center", padding: "40px 20px" }}>
                        <CalendarX size={32} color="#dc2626" style={{ margin: "0 auto 10px" }} />
                        <h4 style={{ color: "#991b1b" }}>Timetable Document Not Available</h4>
                        <p style={{ color: "#666", fontSize: "13px" }}>Timetable image preview could not be loaded for this section.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="timetable-matrix-wrapper">
                    <table className="timetable-matrix">
                      <thead>
                        <tr>
                          <th>Day / Period</th>
                          <th>
                            Period 1
                            <span className="period-time-sub">09:30 – 10:20</span>
                          </th>
                          <th>
                            Period 2
                            <span className="period-time-sub">10:20 – 11:10</span>
                          </th>
                          <th>
                            Period 3
                            <span className="period-time-sub">11:30 – 12:20</span>
                          </th>
                          <th>
                            Period 4
                            <span className="period-time-sub">12:20 – 01:10</span>
                          </th>
                          <th>
                            Period 5
                            <span className="period-time-sub">02:00 – 02:50</span>
                          </th>
                          <th>
                            Period 6
                            <span className="period-time-sub">02:50 – 03:40</span>
                          </th>
                          <th>
                            Period 7
                            <span className="period-time-sub">03:40 – 04:30</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {["MON", "TUE", "WED", "THU", "FRI", "SAT"].map((day) => (
                          <tr key={day}>
                            <td className="day-cell">{day}</td>
                            {[1, 2, 3, 4, 5, 6, 7].map((periodNum) => {
                              const cell = activeSectionTimetable.grid?.find(
                                (c) => c.dayOfWeek === day && c.periodNumber === periodNum
                              );

                              return (
                                <td
                                  key={`${day}-${periodNum}`}
                                  className={`period-cell ${cell?.isLabSession ? "lab-cell" : ""}`}
                                >
                                  <div className="matrix-cell-content">
                                    <div className="matrix-subject-title">
                                      {cell?.subjectName || cell?.subjectCode || "—"}
                                      {cell?.isLabSession && <span className="matrix-lab-badge">LAB</span>}
                                    </div>
                                    <div className="matrix-faculty-name">
                                      {cell?.facultyId?.name ? cell.facultyId.name : cell?.facultyShortCode || "—"}
                                    </div>
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* Empty State if Timetable is Not Present */}
            {!isDraftMatch && !isTimetableMatch && (
              <div className="dashboard-card" style={{ textAlign: "center", padding: "50px 20px", border: "1.5px dashed #cbd5e1", borderRadius: "14px", background: "#fbfbfe" }}>
                <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "#fee2e2", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                  <CalendarX size={32} color="#dc2626" />
                </div>
                <h3 style={{ color: "#991b1b", fontSize: "20px", fontWeight: 700, marginBottom: "8px" }}>
                  Timetable Not Added
                </h3>
                <p style={{ color: "#64748b", maxWidth: "520px", margin: "0 auto 20px", fontSize: "14px", lineHeight: "1.5" }}>
                  {selectedSectionId ? (
                    <>
                      No official timetable is present or has been uploaded for{" "}
                      <strong>
                        Section CSE-{sections.find((s) => s._id === selectedSectionId)?.sectionName || timetableSectionFilter}
                        {sections.find((s) => s._id === selectedSectionId)?.semesterNumber ? ` (Semester ${sections.find((s) => s._id === selectedSectionId)?.semesterNumber})` : (timetableSemFilter !== "ALL" ? ` (Semester ${timetableSemFilter})` : "")}
                      </strong>.
                    </>
                  ) : (
                    <>
                      No timetable or section is registered for the selected filters:{" "}
                      <strong>
                        {timetableCurrentYearFilter !== "ALL" ? `${timetableCurrentYearFilter} Year, ` : ""}
                        {timetableSemFilter !== "ALL" ? `Semester ${timetableSemFilter}, ` : ""}
                        {timetableSectionFilter !== "ALL" ? `Section ${timetableSectionFilter}` : "All Sections"}
                      </strong>.
                    </>
                  )}
                </p>
                <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap", margin: "14px auto 0" }}>
                  <button
                    className="btn-primary"
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
                    onClick={openTimetableUploadModal}
                  >
                    <Upload size={16} />
                    Upload Section Timetable Document
                  </button>
                  <button
                    className="btn-secondary"
                    style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}
                    onClick={() => {
                      setTimetableYearFilter("ALL");
                      setTimetableBatchFilter("ALL");
                      setTimetableCurrentYearFilter("III");
                      setTimetableSemFilter("5");
                      setTimetableSectionFilter("A");
                      const secA = sections.find((s) => s.sectionName === "A" && s.semesterNumber === 5) || sections[0];
                      if (secA) {
                        setSelectedSectionId(secA._id);
                        fetchSectionTimetable(secA._id);
                      }
                    }}
                  >
                    <RefreshCw size={14} />
                    Reset to Available Timetables (Year III, Sem 5)
                  </button>
                </div>
              </div>
            )}

            {/* Timetable Version History */}
            {timetableHistory.length > 0 && (
              <div className="dashboard-card">
                <h3>
                  <History size={18} />
                  Timetable Version History
                </h3>
                <table className="data-table" style={{ marginTop: "12px" }}>
                  <thead>
                    <tr>
                      <th>Version</th>
                      <th>Status</th>
                      <th>File Name</th>
                      <th>Effective From</th>
                      <th>Uploaded Date</th>
                      <th>Published Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timetableHistory.map((tt) => (
                      <tr key={tt._id}>
                        <td><strong>Version {tt.versionNumber}</strong></td>
                        <td>
                          <span className={`status-badge ${tt.status === "PUBLISHED" ? "active" : tt.status === "DRAFT" ? "existing" : ""}`}>
                            {tt.status}
                          </span>
                        </td>
                        <td>{tt.sourceDocument?.fileName || "Document"}</td>
                        <td>{new Date(tt.effectiveFrom).toLocaleDateString()}</td>
                        <td>{new Date(tt.createdAt).toLocaleDateString()}</td>
                        <td>{tt.publishedAt ? new Date(tt.publishedAt).toLocaleDateString() : "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* HOD TAB 8: ATTENDANCE AUDIT & SESSION MONITOR */}
        {user?.role === "HOD" && activeTab === "attendance" && (
          <div className="attendance-container">
            <div className="attendance-date-bar">
              <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                <CheckCircle2 size={22} color="#713494" />
                <div>
                  <h3 style={{ margin: 0, color: "#301342" }}>Institutional Attendance Sessions Monitor</h3>
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#666" }}>
                    Inspect locked period attendance sessions conducted by faculty for each section.
                  </p>
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", width: "100%", marginTop: "12px" }}>
                {/* 1. Academic Year */}
                <select
                  className="select-box"
                  value={attendanceYearFilter}
                  onChange={(e) => handleAttendanceFilterChange("year", e.target.value)}
                  title="Filter by Academic Year"
                  style={{ minWidth: "140px" }}
                >
                  <option value="ALL">All Academic Years</option>
                  {academicYears.map((ay) => (
                    <option key={ay._id} value={ay.yearLabel || ay._id}>
                      Year: {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                    </option>
                  ))}
                  <option value="2026">2026-27 (2026)</option>
                  <option value="2025">2025-26 (2025)</option>
                  <option value="2024">2024-25 (2024)</option>
                </select>

                {/* 2. Batch (Started - Passing) */}
                <select
                  className="select-box"
                  value={attendanceBatchFilter}
                  onChange={(e) => handleAttendanceFilterChange("batch", e.target.value)}
                  title="Filter by Batch (Started - Passing)"
                  style={{ minWidth: "155px" }}
                >
                  <option value="ALL">All Batches (4-Yr Span)</option>
                  <option value="2024">2024 - 2028 Batch</option>
                  <option value="2023">2023 - 2027 Batch</option>
                  <option value="2022">2022 - 2026 Batch</option>
                  <option value="2021">2021 - 2025 Batch</option>
                  <option value="2020">2020 - 2024 Batch</option>
                </select>

                {/* 3. Current Year */}
                <select
                  className="select-box"
                  value={attendanceCurrentYearFilter}
                  onChange={(e) => handleAttendanceFilterChange("currentYear", e.target.value)}
                  title="Filter by Current Year"
                  style={{ minWidth: "130px" }}
                >
                  <option value="ALL">All Years (I-IV)</option>
                  <option value="I">I Year (1st Year)</option>
                  <option value="II">II Year (2nd Year)</option>
                  <option value="III">III Year (3rd Year)</option>
                  <option value="IV">IV Year (4th Year)</option>
                </select>

                {/* 4. Semester */}
                <select
                  className="select-box"
                  value={attendanceSemFilter}
                  onChange={(e) => handleAttendanceFilterChange("sem", e.target.value)}
                  title="Filter by Semester"
                  style={{ minWidth: "140px" }}
                >
                  <option value="ALL">All Semesters (1-8)</option>
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                    <option key={sem} value={sem}>
                      Semester {sem} {sem <= 2 ? "(I Year)" : sem <= 4 ? "(II Year)" : sem <= 6 ? "(III Year)" : "(IV Year)"}
                    </option>
                  ))}
                </select>

                {/* 5. Section */}
                <select
                  className="select-box"
                  value={attendanceSectionFilter}
                  onChange={(e) => handleAttendanceFilterChange("section", e.target.value)}
                  title="Filter by Section"
                  style={{ minWidth: "155px" }}
                >
                  <option value="ALL">All Sections ({sectionCounts.ALL || 335})</option>
                  <option value="A">Section A ({sectionCounts.A || 65})</option>
                  <option value="B">Section B ({sectionCounts.B || 62})</option>
                  <option value="C">Section C ({sectionCounts.C || 64})</option>
                  <option value="D">Section D ({sectionCounts.D || 72})</option>
                  <option value="E">Section E ({sectionCounts.E || 72})</option>
                </select>

                {/* Section Count Indicator */}
                <div
                  className="section-count-chip"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "7px 14px",
                    borderRadius: "8px",
                    background: "#f3e8ff",
                    border: "1.5px solid #d8b4fe",
                    color: "#6b21a8",
                    fontSize: "13px",
                    fontWeight: 700,
                    whiteSpace: "nowrap"
                  }}
                >
                  <Users size={16} />
                  <span>
                    {attendanceSectionFilter !== "ALL" ? (
                      <>
                        Section <strong>CSE-{attendanceSectionFilter}</strong>:{" "}
                        <strong style={{ fontSize: "14px", color: "#4a044e" }}>{sectionCounts[attendanceSectionFilter] || 65}</strong> Students
                      </>
                    ) : (
                      <>
                        Total: <strong style={{ fontSize: "14px", color: "#4a044e" }}>{sectionCounts.ALL || 335}</strong> Students (5 Sections)
                      </>
                    )}
                  </span>
                </div>

                {/* Date Controls */}
                <div style={{ marginLeft: "auto", display: "inline-flex", alignItems: "center", gap: "8px" }}>
                  <label style={{ fontSize: "12px", color: "#666", margin: 0, fontWeight: 600 }}>Date:</label>
                  <input
                    type="date"
                    className="select-box"
                    style={{ padding: "6px 10px" }}
                    value={hodAttendanceDate}
                    onChange={(e) => {
                      setHodAttendanceDate(e.target.value);
                      const targetSec = attendanceSectionFilter === "ALL" ? "ALL" : selectedSectionId;
                      fetchHodAttendanceSessions(targetSec, e.target.value);
                    }}
                  />

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "12px", padding: "6px 10px" }}
                    onClick={() => {
                      const today = new Date().toISOString().split("T")[0];
                      setHodAttendanceDate(today);
                      const targetSec = attendanceSectionFilter === "ALL" ? "ALL" : selectedSectionId;
                      fetchHodAttendanceSessions(targetSec, today);
                    }}
                  >
                    Today
                  </button>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: "12px", padding: "6px 10px" }}
                    onClick={() => {
                      const targetSec = attendanceSectionFilter === "ALL" ? "ALL" : selectedSectionId;
                      fetchHodAttendanceSessions(targetSec, hodAttendanceDate);
                    }}
                    title="Refresh attendance sessions"
                  >
                    <RefreshCw size={14} />
                  </button>
                </div>
              </div>
            </div>

            {hodAttendanceLoading ? (
              <div className="dashboard-card" style={{ textAlign: "center", padding: "40px" }}>
                <Clock size={36} color="#713494" style={{ margin: "0 auto 10px" }} />
                <p>Loading attendance sessions for this section...</p>
              </div>
            ) : hodAttendanceSessions.length === 0 ? (
              <div className="dashboard-card" style={{ textAlign: "center", padding: "40px 20px" }}>
                <CheckCircle2 size={44} color="#713494" style={{ margin: "0 auto 12px" }} />
                <h3>No Attendance Sessions Recorded For This Date</h3>
                <p style={{ color: "#666", maxWidth: "480px", margin: "6px auto" }}>
                  No faculty member has submitted attendance for Section {sections.find((s) => s._id === selectedSectionId)?.sectionName || "A"} on {hodAttendanceDate}.
                </p>
              </div>
            ) : (
              <div className="dashboard-card">
                <h3>Conducted Period Attendance Sessions ({hodAttendanceSessions.length})</h3>
                <table className="data-table" style={{ marginTop: "12px" }}>
                  <thead>
                    <tr>
                      <th>Period</th>
                      <th>Section</th>
                      <th>Subject Code & Title</th>
                      <th>Faculty</th>
                      <th>Enrolled</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Attendance %</th>
                      <th>Status</th>
                      <th>Submission Timestamp</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hodAttendanceSessions.map((session) => {
                      const pct = session.totalEnrolled > 0
                        ? ((session.totalPresent / session.totalEnrolled) * 100).toFixed(1)
                        : "0.0";
                      return (
                        <tr key={session._id}>
                          <td><strong>Period {session.periodNumber}</strong></td>
                          <td>
                            <span className="badge-tag" style={{ background: "#ede9fe", color: "#6b21a8", fontWeight: 700 }}>
                              CSE-{session.sectionId?.sectionName || "A"}
                            </span>
                          </td>
                          <td>
                            <strong>{session.subjectId?.courseCode || "—"}</strong>
                            <div style={{ fontSize: "12px", color: "#666" }}>{session.subjectId?.courseTitle}</div>
                          </td>
                          <td>
                            <strong>{session.facultyId?.facultyCode || "—"}</strong>
                            <div style={{ fontSize: "12px", color: "#666" }}>{session.facultyId?.name}</div>
                          </td>
                          <td>{session.totalEnrolled}</td>
                          <td><strong style={{ color: "#166534" }}>{session.totalPresent}</strong></td>
                          <td><strong style={{ color: session.totalAbsent > 0 ? "#b91c1c" : "#666" }}>{session.totalAbsent}</strong></td>
                          <td><strong>{pct}%</strong></td>
                          <td>
                            <span className="status-badge active">
                              LOCKED
                            </span>
                          </td>
                          <td>{new Date(session.submittedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ fontSize: "11px", padding: "4px 8px" }}
                              onClick={() => {
                                handleViewSubmittedSession({ session });
                              }}
                            >
                              <FileCheck size={12} /> View Sheet
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* HOD TAB 9: MID EXAMINATIONS & MARKS (Read-Only: Filters First -> KPIs -> Compact Table) */}
        {user?.role === "HOD" && activeTab === "marks" && (() => {
          const fmtMark = (val) => {
            if (val === null || val === undefined || val === "") return "—";
            const n = Number(val);
            if (Number.isNaN(n)) return "—";
            return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
          };

          return (
            <div className="marks-management-container" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* 1. FIRST: Filter Bar (Section + Dynamic Subject — Read Only) */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "12px",
                  background: "#ffffff",
                  border: "1px solid #e5e7eb",
                  borderRadius: "14px",
                  padding: "14px 18px",
                  boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)"
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  <select
                    className="select-box"
                    value={hodMidSectionId || sections[0]?._id || ""}
                    onChange={(e) => setHodMidSectionId(e.target.value)}
                    style={{
                      minWidth: "185px",
                      borderRadius: "10px",
                      border: "1.5px solid #c4b5fd",
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "#4c1d95",
                      background: "#f5f3ff",
                      padding: "8px 12px"
                    }}
                  >
                    {sections.map((sec) => (
                      <option key={sec._id} value={sec._id}>
                        Year {sec.yearNumber} · Sem {sec.semesterNumber} · CSE-{sec.sectionName}
                      </option>
                    ))}
                  </select>

                  <select
                    className="select-box"
                    value={hodMidSubjectId || String(hodSectionSubjects[0]?.subjectId || "")}
                    onChange={(e) => setHodMidSubjectId(e.target.value)}
                    style={{
                      minWidth: "250px",
                      borderRadius: "10px",
                      border: "1.5px solid #93c5fd",
                      fontSize: "13px",
                      fontWeight: 600,
                      color: "#1e3a8a",
                      background: "#eff6ff",
                      padding: "8px 12px"
                    }}
                  >
                    {hodSectionSubjects.length === 0 ? (
                      <option value="">Loading subjects...</option>
                    ) : (
                      hodSectionSubjects.map((sub) => (
                        <option key={sub.subjectId} value={String(sub.subjectId)}>
                          {sub.courseCode} — {sub.courseTitle}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <span
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 600,
                    color: "#6b7280",
                    background: "#f3f4f6",
                    border: "1px solid #e5e7eb",
                    padding: "5px 12px",
                    borderRadius: "999px"
                  }}
                >
                  View Only · Entered by Faculty
                </span>
              </div>

              {/* 2. SECOND: 4 KPI Cards */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                  gap: "14px"
                }}
              >
                <div style={{ background: "linear-gradient(135deg, #ffffff 0%, #f5f3ff 100%)", border: "1px solid #e9d5ff", borderRadius: "14px", padding: "14px 18px", display: "flex", alignItems: "center", gap: "12px", boxShadow: "0 4px 14px rgba(109, 40, 217, 0.05)" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#ede9fe", color: "#6d28d9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Users size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>Total Students</div>
                    <div style={{ fontSize: "22px", fontWeight: 700, color: "#2e1065", lineHeight: 1.2 }}>{facCombinedSummary.totalStudents}</div>
                  </div>
                </div>

                <div style={{ background: "linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)", border: "1px solid #bbf7d0", borderRadius: "14px", padding: "14px 18px", display: "flex", alignItems: "center", gap: "12px", boxShadow: "0 4px 14px rgba(22, 163, 74, 0.05)" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#dcfce7", color: "#15803d", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <CheckCircle2 size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>Marks Assigned</div>
                    <div style={{ fontSize: "22px", fontWeight: 700, color: "#14532d", lineHeight: 1.2 }}>{facCombinedSummary.marksAssigned}</div>
                  </div>
                </div>

                <div style={{ background: "linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)", border: "1px solid #fed7aa", borderRadius: "14px", padding: "14px 18px", display: "flex", alignItems: "center", gap: "12px", boxShadow: "0 4px 14px rgba(234, 88, 12, 0.05)" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#ffedd5", color: "#c2410c", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Clock size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>Marks Not Assigned</div>
                    <div style={{ fontSize: "22px", fontWeight: 700, color: "#7c2d12", lineHeight: 1.2 }}>{facCombinedSummary.marksNotAssigned}</div>
                  </div>
                </div>

                <div style={{ background: "linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)", border: "1px solid #bfdbfe", borderRadius: "14px", padding: "14px 18px", display: "flex", alignItems: "center", gap: "12px", boxShadow: "0 4px 14px rgba(37, 99, 235, 0.05)" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "10px", background: "#dbeafe", color: "#1d4ed8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Award size={19} />
                  </div>
                  <div>
                    <div style={{ fontSize: "11px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>Section Average</div>
                    <div style={{ fontSize: "22px", fontWeight: 700, color: "#1e3a8a", lineHeight: 1.2 }}>
                      {fmtMark(facCombinedSummary.sectionAverage)} <span style={{ fontSize: "12px", fontWeight: 600, color: "#64748b" }}>/ 30</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. THIRD: Compact Read-Only Mid Marks Table */}
              <div style={{ background: "#ffffff", border: "1px solid #e5e7eb", borderRadius: "14px", overflow: "hidden", boxShadow: "0 6px 20px rgba(15, 23, 42, 0.04)" }}>
                {facCombinedLoading ? (
                  <div style={{ textAlign: "center", padding: "44px 20px" }}>
                    <RefreshCw className="spin" size={24} color="#6d28d9" style={{ margin: "0 auto 10px" }} />
                    <p style={{ color: "#6b7280", margin: 0, fontSize: "13px", fontWeight: 500 }}>Loading mid marks...</p>
                  </div>
                ) : facCombinedMarks.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "44px 20px" }}>
                    <Users size={34} color="#c4b5fd" style={{ margin: "0 auto 10px" }} />
                    <p style={{ color: "#6b7280", margin: 0, fontSize: "13px", fontWeight: 500 }}>Select a section and subject above to view mid marks.</p>
                  </div>
                ) : (
                  <div style={{ overflowX: "auto", maxHeight: "560px", overflowY: "auto" }}>
                    <table className="data-table" style={{ width: "100%", borderCollapse: "collapse", margin: 0, fontSize: "12.5px" }}>
                      <thead style={{ position: "sticky", top: 0, zIndex: 2, background: "linear-gradient(90deg, #4c1d95 0%, #6d28d9 100%)" }}>
                        <tr>
                          <th style={{ width: "58px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>S.No</th>
                          <th style={{ width: "135px", color: "#ffffff", padding: "10px 12px", fontSize: "11.5px", fontWeight: 600 }}>Roll Number</th>
                          <th style={{ color: "#ffffff", padding: "10px 12px", fontSize: "11.5px", fontWeight: 600 }}>Name</th>
                          <th style={{ width: "92px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Max Marks</th>
                          <th style={{ width: "115px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Mid 1 Marks</th>
                          <th style={{ width: "115px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Mid 2 Marks</th>
                          <th style={{ width: "155px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Total (80% Best + 20% Min)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {facCombinedMarks.map((student, idx) => {
                          const m1Entered = student.mid1?.entered;
                          const m2Entered = student.mid2?.entered;
                          const m1Val = m1Entered ? student.mid1.totalMarks : null;
                          const m2Val = m2Entered ? student.mid2.totalMarks : null;
                          const v1 = Number(m1Val) || 0;
                          const v2 = Number(m2Val) || 0;
                          const autoTotal = m1Entered || m2Entered ? Math.max(v1, v2) * 0.8 + Math.min(v1, v2) * 0.2 : null;

                          return (
                            <tr key={student.studentId} style={{ borderBottom: "1px solid #f1f5f9", background: idx % 2 === 0 ? "#ffffff" : "#faf9ff" }}>
                              <td style={{ textAlign: "center", color: "#64748b", fontWeight: 500, padding: "8px 12px", fontSize: "12px" }}>{idx + 1}</td>
                              <td style={{ padding: "8px 12px", fontWeight: 600, color: "#1e1b4b", fontSize: "12px" }}>{student.rollNumber}</td>
                              <td style={{ padding: "8px 12px", color: "#334155", fontWeight: 500, fontSize: "12px" }}>{student.name}</td>
                              <td style={{ textAlign: "center", color: "#64748b", fontWeight: 500, padding: "8px 12px", fontSize: "12px" }}>{student.maxMarks || 30}</td>
                              <td style={{ textAlign: "center", padding: "8px 12px" }}>
                                {m1Entered ? (
                                  <span style={{ display: "inline-block", minWidth: "38px", padding: "2px 8px", borderRadius: "6px", background: "#f3e8ff", color: "#6b21a8", fontWeight: 700, fontSize: "12px" }}>{fmtMark(m1Val)}</span>
                                ) : (
                                  <span style={{ color: "#94a3b8", fontWeight: 500, fontSize: "12px" }}>—</span>
                                )}
                              </td>
                              <td style={{ textAlign: "center", padding: "8px 12px" }}>
                                {m2Entered ? (
                                  <span style={{ display: "inline-block", minWidth: "38px", padding: "2px 8px", borderRadius: "6px", background: "#e0f2fe", color: "#0369a1", fontWeight: 700, fontSize: "12px" }}>{fmtMark(m2Val)}</span>
                                ) : (
                                  <span style={{ color: "#94a3b8", fontWeight: 500, fontSize: "12px" }}>—</span>
                                )}
                              </td>
                              <td style={{ textAlign: "center", padding: "8px 12px" }}>
                                {autoTotal !== null ? (
                                  <span style={{ display: "inline-block", minWidth: "46px", padding: "3px 10px", borderRadius: "999px", background: "#dcfce7", color: "#15803d", fontWeight: 700, fontSize: "12px" }}>{fmtMark(autoTotal)}</span>
                                ) : (
                                  <span style={{ color: "#94a3b8", fontWeight: 500, fontSize: "12px" }}>—</span>
                                )}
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
        })()}

        {/* HOD TAB: SESSIONS & FACULTY ASSIGNMENTS */}
        {user?.role === "HOD" && activeTab === "sessions-assignments" && (() => {
          const cardPalettes = [
            { bg: "#f5f3ff", border: "#ddd6fe", accent: "#6d28d9", badgeBg: "#ede9fe", chipBg: "#ffffff", chipBorder: "#c4b5fd", chipText: "#4c1d95" },
            { bg: "#eff6ff", border: "#bfdbfe", accent: "#1d4ed8", badgeBg: "#dbeafe", chipBg: "#ffffff", chipBorder: "#93c5fd", chipText: "#1e3a8a" },
            { bg: "#ecfdf5", border: "#a7f3d0", accent: "#047857", badgeBg: "#d1fae5", chipBg: "#ffffff", chipBorder: "#6ee7b7", chipText: "#065f46" },
            { bg: "#fff7ed", border: "#fed7aa", accent: "#c2410c", badgeBg: "#ffedd5", chipBg: "#ffffff", chipBorder: "#fdba74", chipText: "#9a3412" },
            { bg: "#fdf2f8", border: "#fbcfe8", accent: "#be185d", badgeBg: "#fce7f3", chipBg: "#ffffff", chipBorder: "#f9a8d4", chipText: "#9d174d" },
            { bg: "#f0fdfa", border: "#99f6e4", accent: "#0f766e", badgeBg: "#ccfbf1", chipBg: "#ffffff", chipBorder: "#5eead4", chipText: "#115e59" }
          ];
          const filteredAssignSections = assignYear === "ALL"
            ? sections
            : sections.filter((sec) => String(sec.yearNumber) === String(assignYear));

          const displayedFaculty = sessionsAssignmentsData.filter((fac) => {
            if (sessionsStatusFilter === "ASSIGNED") return fac.isAssigned;
            if (sessionsStatusFilter === "UNASSIGNED") return !fac.isAssigned;
            return true;
          });

          return (
            <div className="portal-content">
              <div className="section-header-bar" style={{ flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h2>SessionsAssignments</h2>
                  <p>View faculty subject allocations and assign faculty to any year, section, and subject.</p>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                  <select
                    className="select-box"
                    value={sessionsSectionFilter}
                    onChange={(e) => setSessionsSectionFilter(e.target.value)}
                    style={{ minWidth: "180px" }}
                  >
                    <option value="ALL">All Sections</option>
                    {sections.map((sec) => (
                      <option key={sec._id} value={sec._id}>
                        Year {sec.yearNumber} · Sem {sec.semesterNumber} · Sec {sec.sectionName}
                      </option>
                    ))}
                  </select>
                  <select
                    className="select-box"
                    value={sessionsStatusFilter}
                    onChange={(e) => setSessionsStatusFilter(e.target.value)}
                    style={{ minWidth: "155px" }}
                  >
                    <option value="ALL">All Faculty ({sessionsAssignmentsSummary.totalFaculty})</option>
                    <option value="ASSIGNED">Assigned ({sessionsAssignmentsSummary.assignedFacultyCount})</option>
                    <option value="UNASSIGNED">Unassigned ({sessionsAssignmentsSummary.unassignedFacultyCount})</option>
                  </select>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => fetchSessionsAssignments()}
                    style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                  >
                    <RefreshCw size={14} />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Single Inline Assignment Window */}
              <form
                onSubmit={handleSubmitAssignFaculty}
                style={{
                  marginTop: "14px",
                  marginBottom: "18px",
                  padding: "16px 18px",
                  background: "linear-gradient(135deg, #f5f3ff 0%, #eff6ff 100%)",
                  border: "1px solid #ddd6fe",
                  borderRadius: "16px",
                  boxShadow: "0 4px 16px rgba(91, 33, 182, 0.08)"
                }}
              >
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#4c1d95", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
                  <UserCheck size={16} />
                  Assign Faculty to Subject
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                    gap: "10px",
                    alignItems: "end"
                  }}
                >
                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#475569", margin: "0 0 5px" }}>
                      Faculty Name
                    </label>
                    <select
                      className="select-box"
                      value={assignFacultyId}
                      onChange={(e) => setAssignFacultyId(e.target.value)}
                      required
                      style={{ width: "100%" }}
                    >
                      <option value="">Select faculty...</option>
                      {sessionsAssignmentsData.map((fac) => (
                        <option key={fac._id} value={fac._id}>
                          {fac.name} ({fac.facultyCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#475569", margin: "0 0 5px" }}>
                      Year
                    </label>
                    <select
                      className="select-box"
                      value={assignYear}
                      onChange={(e) => {
                        setAssignYear(e.target.value);
                        setAssignSectionId("");
                      }}
                      style={{ width: "100%" }}
                    >
                      <option value="ALL">All Years</option>
                      <option value="1">I Year</option>
                      <option value="2">II Year</option>
                      <option value="3">III Year</option>
                      <option value="4">IV Year</option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#475569", margin: "0 0 5px" }}>
                      Section
                    </label>
                    <select
                      className="select-box"
                      value={assignSectionId}
                      onChange={(e) => setAssignSectionId(e.target.value)}
                      required
                      style={{ width: "100%" }}
                    >
                      <option value="">Select section...</option>
                      {filteredAssignSections.map((sec) => (
                        <option key={sec._id} value={sec._id}>
                          Year {sec.yearNumber} · Sem {sec.semesterNumber} · Sec {sec.sectionName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "11.5px", fontWeight: 600, color: "#475569", margin: "0 0 5px" }}>
                      Subject
                    </label>
                    <select
                      className="select-box"
                      value={assignSubjectId}
                      onChange={(e) => setAssignSubjectId(e.target.value)}
                      required
                      style={{ width: "100%" }}
                    >
                      <option value="">Select subject...</option>
                      {subjectsList.map((sub) => (
                        <option key={sub._id} value={sub._id}>
                          {sub.courseTitle} ({sub.courseCode})
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={assignSubmitting}
                    style={{
                      height: "40px",
                      padding: "0 20px",
                      borderRadius: "10px",
                      background: "linear-gradient(135deg, #6d28d9, #9333ea)",
                      fontWeight: 600,
                      whiteSpace: "nowrap"
                    }}
                  >
                    {assignSubmitting ? "Assigning..." : "Assign"}
                  </button>
                </div>
              </form>

              {/* Compact Colorful Faculty Cards Grid (No Assign/Modify buttons) */}
              {sessionsAssignmentsLoading ? (
                <div style={{ padding: "36px", textAlign: "center", color: "#64748b" }}>
                  Loading faculty assignments...
                </div>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))",
                    gap: "12px"
                  }}
                >
                  {displayedFaculty.map((fac, idx) => {
                    const palette = fac.isAssigned
                      ? cardPalettes[idx % cardPalettes.length]
                      : { bg: "#f8fafc", border: "#cbd5e1", accent: "#475569", badgeBg: "#e2e8f0", chipBg: "#ffffff", chipBorder: "#cbd5e1", chipText: "#64748b" };

                    return (
                      <div
                        key={fac._id}
                        style={{
                          background: palette.bg,
                          border: fac.isAssigned ? `1px solid ${palette.border}` : `1px dashed ${palette.border}`,
                          borderTop: `3px solid ${palette.accent}`,
                          borderRadius: "12px",
                          padding: "12px 14px",
                          boxShadow: "0 2px 8px rgba(15, 23, 42, 0.04)",
                          display: "flex",
                          flexDirection: "column",
                          gap: "9px"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: "14px", fontWeight: 700, color: "#1e293b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                              {fac.name}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "1px" }}>
                              {fac.designation}
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: "10.5px",
                              fontWeight: 700,
                              padding: "3px 8px",
                              borderRadius: "999px",
                              background: palette.badgeBg,
                              color: palette.accent,
                              flexShrink: 0
                            }}
                          >
                            {fac.facultyCode}
                          </span>
                        </div>

                        {fac.assignedSections.length === 0 ? (
                          <div
                            style={{
                              fontSize: "11.5px",
                              color: "#92400e",
                              background: "#fef3c7",
                              padding: "5px 9px",
                              borderRadius: "8px",
                              fontWeight: 500,
                              alignSelf: "flex-start"
                            }}
                          >
                            Not Assigned
                          </div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                            {fac.assignedSections.map((sec) => (
                              <div
                                key={sec.sectionId}
                                style={{
                                  background: palette.chipBg,
                                  border: `1px solid ${palette.chipBorder}`,
                                  borderRadius: "8px",
                                  padding: "6px 9px"
                                }}
                              >
                                <div style={{ fontSize: "11px", fontWeight: 700, color: palette.accent, marginBottom: "3px" }}>
                                  Year {sec.yearNumber} - Sec {sec.sectionName}
                                </div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                                  {sec.subjects.map((sub) => (
                                    <span
                                      key={sub.assignmentId}
                                      style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: "4px",
                                        fontSize: "11px",
                                        fontWeight: 500,
                                        color: palette.chipText,
                                        background: palette.badgeBg,
                                        padding: "2px 7px",
                                        borderRadius: "6px"
                                      }}
                                    >
                                      {sub.courseTitle} ({sub.courseCode})
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveAssignment(sub.assignmentId)}
                                        title="Remove assignment"
                                        style={{
                                          border: "none",
                                          background: "transparent",
                                          color: palette.accent,
                                          cursor: "pointer",
                                          padding: "0 2px",
                                          fontSize: "12px",
                                          lineHeight: 1,
                                          fontWeight: 700
                                        }}
                                      >
                                        ×
                                      </button>
                                    </span>
                                  ))}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()}

        {/* FACULTY PORTAL */}
        {user?.role === "FACULTY" && (
          <div className="portal-content">
            {/* Quick Access Bar: Assigned Sections on Left | Record & Make Attendance Buttons on Right */}
            {myFacultyAssignments.length > 0 && (
              <div
                style={{
                  background: "#faf5ff",
                  border: "1px solid #e9d5ff",
                  borderRadius: "14px",
                  padding: "14px 16px",
                  marginBottom: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px"
                }}
              >
                <div style={{ flex: "1 1 360px", minWidth: 0 }}>
                  {(() => {
                    const uniqueSections = myFacultyAssignments.filter(
                      (item, idx, arr) => arr.findIndex((x) => String(x.sectionId) === String(item.sectionId)) === idx
                    );
                    return (
                      <>
                        <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#581c87", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.4px" }}>
                          My Assigned Sections ({uniqueSections.length})
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                          {uniqueSections.map((item) => {
                            const isSelected = String(facAttSectionId) === String(item.sectionId);
                            return (
                              <button
                                key={item.sectionId}
                                type="button"
                                onClick={() => {
                                  setFacAttYear(String(item.yearNumber));
                                  setFacAttBatch(item.academicYearLabel || "2026-27");
                                  setFacAttSem(String(item.semesterNumber));
                                  setFacAttSectionId(String(item.sectionId));
                                  setFacAttSubjectId(String(item.subjectId));
                                  if (item.periods?.[0]?.periodNumber) {
                                    setFacAttPeriod(String(item.periods[0].periodNumber));
                                  }
                                  setSelectedMarksSectionId(item.sectionId);
                                  setSelectedMarksSubjectId(item.subjectId);
                                  setMarksSectionFilter(item.sectionName);
                                  setMarksSemFilter(String(item.semesterNumber));
                                }}
                                style={{
                                  padding: "7px 14px",
                                  borderRadius: "999px",
                                  border: isSelected ? "1.5px solid #6d28d9" : "1px solid #c084fc",
                                  background: isSelected ? "#6d28d9" : "#ffffff",
                                  color: isSelected ? "#ffffff" : "#5b21b6",
                                  fontSize: "12.5px",
                                  fontWeight: 600,
                                  cursor: "pointer",
                                  transition: "all 0.2s cubic-bezier(0.22, 1, 0.36, 1)",
                                  boxShadow: isSelected ? "0 4px 12px rgba(109, 40, 217, 0.25)" : "none"
                                }}
                              >
                                Year {item.yearNumber} - Sec {item.sectionName} ({item.studentCount} students)
                              </button>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Right Side: Record & Make Attendance Buttons */}
                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                  <button
                    type="button"
                    onClick={() => {
                      const secId = facAttSectionId || (myFacultyAssignments[0]?.sectionId ? String(myFacultyAssignments[0].sectionId) : "");
                      const subId = facAttSubjectId || (myFacultyAssignments[0]?.subjectId ? String(myFacultyAssignments[0].subjectId) : "");
                      if (!facAttSectionId && secId) setFacAttSectionId(secId);
                      if (!facAttSubjectId && subId) setFacAttSubjectId(subId);
                      setFacultyTab("attendance");
                      setFacAttViewMode("record");
                      fetchFacRecordMatrix(secId, subId);
                    }}
                    style={{
                      padding: "9px 18px",
                      borderRadius: "10px",
                      border: "1.5px solid #6d28d9",
                      background: facAttViewMode === "record" && facultyTab === "attendance" ? "#6d28d9" : "#ffffff",
                      color: facAttViewMode === "record" && facultyTab === "attendance" ? "#ffffff" : "#5b21b6",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px"
                    }}
                  >
                    <FileCheck size={15} />
                    Record
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFacultyTab("attendance");
                      setFacAttViewMode("take");
                    }}
                    style={{
                      padding: "9px 18px",
                      borderRadius: "10px",
                      border: "none",
                      background: facAttViewMode === "take" && facultyTab === "attendance"
                        ? "linear-gradient(135deg, #0f766e, #0284c7)"
                        : "linear-gradient(135deg, #6d28d9, #9333ea)",
                      color: "#ffffff",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "6px",
                      boxShadow: "0 4px 12px rgba(109, 40, 217, 0.25)"
                    }}
                  >
                    <CheckCircle2 size={15} />
                    Make Attendance
                  </button>
                </div>
              </div>
            )}
            {/* SUBTAB 1: PERIOD-WISE ATTENDANCE (Assigned-Only Filters + Inline Table) */}
            {facultyTab === "attendance" && (() => {
              const assignedYears = [...new Set(myFacultyAssignments.map((a) => String(a.yearNumber)))];
              const assignedBatches = [...new Set(
                myFacultyAssignments
                  .filter((a) => !facAttYear || String(a.yearNumber) === facAttYear)
                  .map((a) => a.academicYearLabel || "2026-27")
              )];
              const assignedSems = [...new Set(
                myFacultyAssignments
                  .filter((a) => (!facAttYear || String(a.yearNumber) === facAttYear) && (!facAttBatch || (a.academicYearLabel || "2026-27") === facAttBatch))
                  .map((a) => String(a.semesterNumber))
              )];
              const assignedSections = myFacultyAssignments
                .filter((a) =>
                  (!facAttYear || String(a.yearNumber) === facAttYear) &&
                  (!facAttBatch || (a.academicYearLabel || "2026-27") === facAttBatch) &&
                  (!facAttSem || String(a.semesterNumber) === facAttSem)
                )
                .filter((a, i, arr) => arr.findIndex((x) => String(x.sectionId) === String(a.sectionId)) === i);
              const assignedSubjects = myFacultyAssignments.filter((a) =>
                (!facAttSectionId || String(a.sectionId) === facAttSectionId)
              );

              const absentSet = new Set(facAttAbsentIds.map(String));
              const totalCount = facAttRoster.length;
              const absentCount = facAttRoster.filter((s) => absentSet.has(String(s.studentId))).length;
              const presentCount = totalCount - absentCount;

              const currentAssignment = myFacultyAssignments.find(
                (a) => String(a.sectionId) === facAttSectionId && String(a.subjectId) === facAttSubjectId
              );
              const periodOptions = currentAssignment?.periods?.length
                ? currentAssignment.periods
                : [{ dayOfWeek: "MON", periodNumber: 1 }];

              return (
                <div className="attendance-container">
                  <div className="attendance-date-bar">
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
                      <CalendarDays size={22} color="#713494" />
                      <div>
                        <strong style={{ fontSize: "16px", color: "#301342" }}>Take Class Attendance</strong>
                        <p style={{ fontSize: "12px", color: "#666", margin: "2px 0 0" }}>
                          Showing only your assigned years, sections, and subjects (Faculty: <strong>{user?.profile?.facultyCode || user?.name}</strong>)
                        </p>
                      </div>
                    </div>

                    {/* Assigned-Only Filters */}
                    <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", width: "100%", marginTop: "12px" }}>
                      <select
                        className="select-box"
                        value={facAttYear}
                        onChange={(e) => {
                          setFacAttYear(e.target.value);
                          setFacAttSectionId("");
                          setFacAttSubjectId("");
                        }}
                        style={{ minWidth: "110px" }}
                      >
                        <option value="">Year</option>
                        {assignedYears.map((y) => (
                          <option key={y} value={y}>Year {y}</option>
                        ))}
                      </select>

                      <select
                        className="select-box"
                        value={facAttBatch}
                        onChange={(e) => {
                          setFacAttBatch(e.target.value);
                          setFacAttSectionId("");
                          setFacAttSubjectId("");
                        }}
                        style={{ minWidth: "130px" }}
                      >
                        <option value="">Batch</option>
                        {assignedBatches.map((b) => (
                          <option key={b} value={b}>{b}</option>
                        ))}
                      </select>

                      <select
                        className="select-box"
                        value={facAttSem}
                        onChange={(e) => {
                          setFacAttSem(e.target.value);
                          setFacAttSectionId("");
                          setFacAttSubjectId("");
                        }}
                        style={{ minWidth: "125px" }}
                      >
                        <option value="">Semester</option>
                        {assignedSems.map((s) => (
                          <option key={s} value={s}>Semester {s}</option>
                        ))}
                      </select>

                      <select
                        className="select-box"
                        value={facAttSectionId}
                        onChange={(e) => {
                          const newSec = e.target.value;
                          setFacAttSectionId(newSec);
                          const match = myFacultyAssignments.find((a) => String(a.sectionId) === newSec);
                          if (match) {
                            setFacAttSubjectId(String(match.subjectId));
                            if (match.periods?.[0]?.periodNumber) {
                              setFacAttPeriod(String(match.periods[0].periodNumber));
                            }
                          }
                        }}
                        style={{ minWidth: "130px" }}
                      >
                        <option value="">Section</option>
                        {assignedSections.map((a) => (
                          <option key={a.sectionId} value={a.sectionId}>
                            Section {a.sectionName}
                          </option>
                        ))}
                      </select>

                      <select
                        className="select-box"
                        value={facAttSubjectId}
                        onChange={(e) => setFacAttSubjectId(e.target.value)}
                        style={{ minWidth: "200px" }}
                      >
                        <option value="">Subject Name</option>
                        {assignedSubjects.map((a) => (
                          <option key={`${a.sectionId}-${a.subjectId}`} value={a.subjectId}>
                            {a.courseTitle} ({a.courseCode})
                          </option>
                        ))}
                      </select>

                      <select
                        className="select-box"
                        value={facAttPeriod}
                        onChange={(e) => setFacAttPeriod(e.target.value)}
                        style={{ minWidth: "120px" }}
                      >
                        {periodOptions.map((p) => (
                          <option key={`${p.dayOfWeek}-${p.periodNumber}`} value={p.periodNumber}>
                            Period {p.periodNumber} ({p.dayOfWeek})
                          </option>
                        ))}
                      </select>

                      <input
                        type="date"
                        className="select-box"
                        value={attendanceDate}
                        onChange={(e) => setAttendanceDate(e.target.value)}
                        style={{ padding: "6px 10px" }}
                      />
                    </div>
                  </div>

                  {facAttFeedback.text && (
                    <div
                      className={`form-message ${facAttFeedback.type}`}
                      style={{ marginBottom: "12px", textAlign: "left" }}
                    >
                      {facAttFeedback.text}
                    </div>
                  )}

                  {facAttViewMode === "record" ? (
                    <div className="dashboard-card" style={{ padding: 0, overflow: "hidden" }}>
                      <div style={{ padding: "12px 16px", background: "#f8f4fc", borderBottom: "1px solid #e9e2f0", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                        <div>
                          <strong style={{ color: "#301342", fontSize: "14px" }}>Attendance Record Calendar Matrix</strong>
                          {facRecordMatrix && (
                            <span style={{ marginLeft: "10px", fontSize: "12px", color: "#64748b" }}>
                              {facRecordMatrix.startDate} to {facRecordMatrix.endDate} · <strong>{facRecordMatrix.totalDays}</strong> working days
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => fetchFacRecordMatrix(facAttSectionId, facAttSubjectId)}
                          style={{ padding: "5px 12px", fontSize: "12px" }}
                        >
                          <RefreshCw size={13} /> Refresh
                        </button>
                      </div>

                      {facRecordLoading ? (
                        <div style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                          Loading calendar attendance record...
                        </div>
                      ) : !facRecordMatrix || facRecordMatrix.students.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "36px", color: "#64748b" }}>
                          Select an assigned section to view its attendance record calendar.
                        </div>
                      ) : (
                        <div style={{ maxHeight: "620px", overflow: "auto" }}>
                          <table style={{ width: "max-content", minWidth: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                            <thead>
                              <tr style={{ position: "sticky", top: 0, zIndex: 3, background: "#f3e8ff" }}>
                                <th
                                  style={{
                                    position: "sticky",
                                    left: 0,
                                    zIndex: 4,
                                    background: "#f3e8ff",
                                    padding: "10px 14px",
                                    textAlign: "left",
                                    borderRight: "1px solid #d8b4fe",
                                    borderBottom: "1px solid #d8b4fe",
                                    minWidth: "145px",
                                    color: "#4c1d95"
                                  }}
                                >
                                  Roll Number
                                </th>
                                {facRecordMatrix.dates.map((d) => {
                                  const dt = new Date(`${d}T00:00:00.000Z`);
                                  const label = dt.toLocaleDateString("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });
                                  return (
                                    <th
                                      key={d}
                                      style={{
                                        padding: "8px 6px",
                                        textAlign: "center",
                                        borderBottom: "1px solid #d8b4fe",
                                        borderRight: "1px solid #ede9fe",
                                        minWidth: "54px",
                                        color: "#4c1d95",
                                        fontWeight: 700,
                                        whiteSpace: "nowrap"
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
                              {facRecordMatrix.students.map((stu) => (
                                <tr key={stu.studentId} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                  <td
                                    style={{
                                      position: "sticky",
                                      left: 0,
                                      zIndex: 2,
                                      background: "#ffffff",
                                      padding: "7px 14px",
                                      fontWeight: 700,
                                      color: "#1e1b4b",
                                      borderRight: "1px solid #e2e8f0",
                                      whiteSpace: "nowrap"
                                    }}
                                  >
                                    {stu.rollNumber}
                                  </td>
                                  {facRecordMatrix.dates.map((d) => {
                                    const code = stu.byDate[d];
                                    return (
                                      <td
                                        key={d}
                                        style={{
                                          padding: "5px 4px",
                                          textAlign: "center",
                                          borderRight: "1px solid #f1f5f9"
                                        }}
                                      >
                                        {code === "P" ? (
                                          <span
                                            style={{
                                              display: "inline-block",
                                              minWidth: "24px",
                                              padding: "2px 6px",
                                              borderRadius: "6px",
                                              background: "#dcfce7",
                                              color: "#15803d",
                                              fontWeight: 800,
                                              boxShadow: "0 1px 4px rgba(22, 163, 74, 0.25)"
                                            }}
                                          >
                                            P
                                          </span>
                                        ) : code === "A" ? (
                                          <span
                                            style={{
                                              display: "inline-block",
                                              minWidth: "24px",
                                              padding: "2px 6px",
                                              borderRadius: "6px",
                                              background: "#fee2e2",
                                              color: "#b91c1c",
                                              fontWeight: 800,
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
                              ))}
                            </tbody>
                            <tfoot>
                              <tr style={{ position: "sticky", bottom: 0, zIndex: 3, background: "#f0fdf4", borderTop: "2px solid #86efac" }}>
                                <td
                                  style={{
                                    position: "sticky",
                                    left: 0,
                                    zIndex: 4,
                                    background: "#f0fdf4",
                                    padding: "9px 14px",
                                    fontWeight: 800,
                                    color: "#166534",
                                    borderRight: "1px solid #86efac",
                                    whiteSpace: "nowrap"
                                  }}
                                >
                                  Total Present
                                </td>
                                {facRecordMatrix.dates.map((d) => (
                                  <td
                                    key={d}
                                    style={{
                                      padding: "8px 4px",
                                      textAlign: "center",
                                      fontWeight: 800,
                                      color: "#15803d",
                                      borderRight: "1px solid #dcfce7"
                                    }}
                                  >
                                    {facRecordMatrix.dailyPresentCounts[d] || 0}
                                  </td>
                                ))}
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : myFacultyAssignments.length === 0 ? (
                    <div className="dashboard-card" style={{ textAlign: "center", padding: "40px 20px" }}>
                      <Clock size={40} color="#713494" style={{ margin: "0 auto 12px" }} />
                      <h3>No Sections or Subjects Assigned Yet</h3>
                      <p style={{ color: "#64748b" }}>
                        Ask the HOD to assign you a section and subject in <strong>SessionsAssignments</strong>.
                      </p>
                    </div>
                  ) : facAttRosterLoading ? (
                    <div className="dashboard-card" style={{ textAlign: "center", padding: "36px" }}>
                      Loading section student roster...
                    </div>
                  ) : (
                    <div className="dashboard-card" style={{ padding: 0, overflow: "hidden" }}>
                      {/* Scrollable Student Table (~20 rows visible) */}
                      <div style={{ maxHeight: "620px", overflowY: "auto" }}>
                        <table className="data-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                          <thead style={{ position: "sticky", top: 0, zIndex: 2, background: "#f8f4fc" }}>
                            <tr>
                              <th style={{ textAlign: "left", padding: "12px 16px", minWidth: "155px" }}>
                                Student Roll Number
                              </th>
                              <th style={{ textAlign: "left", padding: "12px 16px" }}>
                                Student Name
                              </th>
                              <th style={{ textAlign: "center", padding: "10px 12px", width: "170px" }}>
                                <button
                                  type="button"
                                  onClick={() => setFacAttAbsentIds([])}
                                  style={{
                                    background: "#16a34a",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "8px",
                                    padding: "7px 12px",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    width: "100%"
                                  }}
                                >
                                  Mark All as Present
                                </button>
                              </th>
                              <th style={{ textAlign: "center", padding: "10px 12px", width: "170px" }}>
                                <button
                                  type="button"
                                  onClick={() => setFacAttAbsentIds(facAttRoster.map((s) => String(s.studentId)))}
                                  style={{
                                    background: "#dc2626",
                                    color: "#ffffff",
                                    border: "none",
                                    borderRadius: "8px",
                                    padding: "7px 12px",
                                    fontSize: "12px",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    width: "100%"
                                  }}
                                >
                                  Mark All as Absent
                                </button>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {facAttRoster.length === 0 ? (
                              <tr>
                                <td colSpan="4" style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>
                                  Select an assigned section above to load students.
                                </td>
                              </tr>
                            ) : (
                              facAttRoster.map((student) => {
                                const sid = String(student.studentId);
                                const isAbsent = absentSet.has(sid);
                                return (
                                  <tr key={sid} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <td style={{ padding: "8px 16px", fontWeight: 700, color: "#1e1b4b", fontSize: "13px" }}>
                                      {student.rollNumber}
                                    </td>
                                    <td style={{ padding: "8px 16px", color: "#334155", fontSize: "13px" }}>
                                      {student.name}
                                    </td>
                                    <td style={{ padding: "6px 12px", textAlign: "center" }}>
                                      <button
                                        type="button"
                                        onClick={() => setFacAttAbsentIds((prev) => prev.filter((id) => String(id) !== sid))}
                                        style={{
                                          padding: "5px 16px",
                                          borderRadius: "7px",
                                          fontSize: "12px",
                                          fontWeight: 600,
                                          cursor: "pointer",
                                          width: "100%",
                                          background: !isAbsent ? "#16a34a" : "#ffffff",
                                          color: !isAbsent ? "#ffffff" : "#15803d",
                                          border: "1.5px solid #16a34a"
                                        }}
                                      >
                                        Present
                                      </button>
                                    </td>
                                    <td style={{ padding: "6px 12px", textAlign: "center" }}>
                                      <button
                                        type="button"
                                        onClick={() => setFacAttAbsentIds((prev) => (prev.includes(sid) ? prev : [...prev, sid]))}
                                        style={{
                                          padding: "5px 16px",
                                          borderRadius: "7px",
                                          fontSize: "12px",
                                          fontWeight: 600,
                                          cursor: "pointer",
                                          width: "100%",
                                          background: isAbsent ? "#dc2626" : "#ffffff",
                                          color: isAbsent ? "#ffffff" : "#b91c1c",
                                          border: "1.5px solid #dc2626"
                                        }}
                                      >
                                        Absent
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Footer: Live Present / Absent Counts + Submit Button */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          padding: "14px 18px",
                          background: "#faf8fc",
                          borderTop: "1px solid #e9e2f0",
                          flexWrap: "wrap",
                          gap: "12px"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                          <span style={{ padding: "6px 12px", borderRadius: "999px", background: "#ede9fe", color: "#5b21b6", fontSize: "13px", fontWeight: 700 }}>
                            Total: {totalCount}
                          </span>
                          <span style={{ padding: "6px 12px", borderRadius: "999px", background: "#dcfce7", color: "#15803d", fontSize: "13px", fontWeight: 700 }}>
                            Present: {presentCount}
                          </span>
                          <span style={{ padding: "6px 12px", borderRadius: "999px", background: "#fee2e2", color: "#b91c1c", fontSize: "13px", fontWeight: 700 }}>
                            Absent: {absentCount}
                          </span>
                        </div>
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => setShowFacAttConfirmModal(true)}
                          disabled={facAttSubmitting || totalCount === 0}
                          style={{
                            padding: "10px 24px",
                            borderRadius: "10px",
                            background: "linear-gradient(135deg, #6d28d9, #9333ea)",
                            fontSize: "14px",
                            fontWeight: 700
                          }}
                        >
                          {facAttSubmitting ? "Submitting..." : "Submit Attendance"}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Submit Attendance Confirmation Floating Popup Card */}
                  {showFacAttConfirmModal && (
                    <div
                      onClick={() => !facAttSubmitting && setShowFacAttConfirmModal(false)}
                      style={{
                        position: "fixed",
                        inset: 0,
                        zIndex: 9999,
                        background: "rgba(15, 23, 42, 0.55)",
                        backdropFilter: "blur(4px)",
                        WebkitBackdropFilter: "blur(4px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "16px"
                      }}
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          background: "#ffffff",
                          borderRadius: "20px",
                          padding: "24px 26px",
                          maxWidth: "430px",
                          width: "100%",
                          textAlign: "center",
                          boxShadow: "0 24px 60px rgba(15, 23, 42, 0.30)",
                          border: "1px solid #e9d5ff"
                        }}
                      >
                        <div className="modal-header" style={{ justifyContent: "center", position: "relative" }}>
                          <h3 style={{ margin: 0, color: "#301342" }}>Confirm Attendance Submission</h3>
                          <button
                            type="button"
                            className="modal-close"
                            onClick={() => setShowFacAttConfirmModal(false)}
                            disabled={facAttSubmitting}
                            style={{ position: "absolute", right: 0 }}
                          >
                            <X size={18} />
                          </button>
                        </div>

                        <p style={{ fontSize: "13px", color: "#64748b", margin: "10px 0 16px" }}>
                          Date: <strong>{attendanceDate}</strong> · Period: <strong>P{facAttPeriod}</strong>
                          {currentAssignment ? ` · Sec ${currentAssignment.sectionName} (${currentAssignment.courseCode})` : ""}
                        </p>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "20px" }}>
                          <div style={{ padding: "12px 8px", borderRadius: "12px", background: "#ede9fe", border: "1px solid #ddd6fe" }}>
                            <div style={{ fontSize: "22px", fontWeight: 800, color: "#5b21b6" }}>{totalCount}</div>
                            <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#5b21b6" }}>Total</div>
                          </div>
                          <div style={{ padding: "12px 8px", borderRadius: "12px", background: "#dcfce7", border: "1px solid #86efac" }}>
                            <div style={{ fontSize: "22px", fontWeight: 800, color: "#15803d" }}>{presentCount}</div>
                            <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#15803d" }}>Present</div>
                          </div>
                          <div style={{ padding: "12px 8px", borderRadius: "12px", background: "#fee2e2", border: "1px solid #fca5a5" }}>
                            <div style={{ fontSize: "22px", fontWeight: 800, color: "#b91c1c" }}>{absentCount}</div>
                            <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#b91c1c" }}>Absent</div>
                          </div>
                        </div>

                        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => setShowFacAttConfirmModal(false)}
                            disabled={facAttSubmitting}
                            style={{ flex: 1, justifyContent: "center" }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={handleSubmitFacAttendance}
                            disabled={facAttSubmitting}
                            style={{
                              flex: 1,
                              justifyContent: "center",
                              background: "linear-gradient(135deg, #16a34a, #059669)"
                            }}
                          >
                            {facAttSubmitting ? "Submitting..." : "Submit"}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* SUBTAB 4: FACULTY ATTENDANCE AUDIT LOG */}
            {facultyTab === "audit" && (
              <div className="dashboard-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "14px" }}>
                  <div>
                    <h3 style={{ margin: 0, display: "flex", alignItems: "center", gap: "8px" }}>
                      <FileCheck size={18} color="#713494" />
                      Attendance Audit Log
                    </h3>
                    <p style={{ margin: "3px 0 0", fontSize: "12px", color: "#64748b" }}>
                      Submitted & locked attendance records synced directly with Student & HOD portals.
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <select
                      className="select-box"
                      value={facAuditSectionFilter}
                      onChange={(e) => setFacAuditSectionFilter(e.target.value)}
                    >
                      <option value="ALL">All Assigned Sections</option>
                      {myFacultyAssignments
                        .filter((a, i, arr) => arr.findIndex((x) => String(x.sectionId) === String(a.sectionId)) === i)
                        .map((a) => (
                          <option key={a.sectionId} value={a.sectionId}>
                            Year {a.yearNumber} - Sec {a.sectionName}
                          </option>
                        ))}
                    </select>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => fetchFacAuditLogs()}
                    >
                      <RefreshCw size={14} /> Refresh
                    </button>
                  </div>
                </div>

                {facAuditLoading ? (
                  <p style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>Loading attendance records...</p>
                ) : facAuditLogs.length === 0 ? (
                  <p style={{ textAlign: "center", padding: "30px", color: "#64748b" }}>No attendance sessions submitted yet.</p>
                ) : (
                  <div style={{ overflowX: "auto" }}>
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Period</th>
                          <th>Section</th>
                          <th>Subject</th>
                          <th style={{ textAlign: "center" }}>Total</th>
                          <th style={{ textAlign: "center" }}>Present</th>
                          <th style={{ textAlign: "center" }}>Absent</th>
                          <th>Status</th>
                          <th style={{ textAlign: "center" }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {facAuditLogs.map((sess) => (
                          <tr key={sess._id}>
                            <td>{sess.date ? new Date(sess.date).toLocaleDateString() : "—"}</td>
                            <td>P{sess.periodNumber} ({sess.dayOfWeek})</td>
                            <td><strong>Sec {sess.sectionId?.sectionName || "—"}</strong></td>
                            <td>{sess.subjectId?.courseTitle || sess.subjectId?.courseCode || "—"}</td>
                            <td style={{ textAlign: "center" }}>{sess.totalEnrolled}</td>
                            <td style={{ textAlign: "center", color: "#15803d", fontWeight: 700 }}>{sess.totalPresent}</td>
                            <td style={{ textAlign: "center", color: "#b91c1c", fontWeight: 700 }}>{sess.totalAbsent}</td>
                            <td><span className="status-badge active">{sess.status}</span></td>
                            <td style={{ textAlign: "center" }}>
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{ padding: "5px 10px", fontSize: "12px" }}
                                onClick={() => handleViewSubmittedSession({ sessionId: sess._id })}
                              >
                                View
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB 2: OFFICIAL TIMETABLE (IMAGE / GRID) */}
            {facultyTab === "timetable" && (
              <div className="dashboard-card">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                  <div>
                    <h3>
                      <Clock size={18} />
                      Section Teaching Schedule & Timetable
                    </h3>
                    <p style={{ fontSize: "13px", color: "#666", marginTop: "4px" }}>
                      View published section timetable document or interactive grid.
                    </p>
                  </div>

                  <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", width: "100%", marginTop: "12px" }}>
                    {/* 1. Academic Year */}
                    <select
                      className="select-box"
                      value={timetableYearFilter}
                      onChange={(e) => handleTimetableFilterChange("year", e.target.value)}
                      title="Filter by Academic Year"
                      style={{ minWidth: "140px" }}
                    >
                      <option value="ALL">All Academic Years</option>
                      {academicYears.map((ay) => (
                        <option key={ay._id} value={ay.yearLabel || ay._id}>
                          Year: {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                        </option>
                      ))}
                      <option value="2026">2026-27 (2026)</option>
                      <option value="2025">2025-26 (2025)</option>
                      <option value="2024">2024-25 (2024)</option>
                    </select>

                    {/* 2. Batch (Started - Passing) */}
                    <select
                      className="select-box"
                      value={timetableBatchFilter}
                      onChange={(e) => handleTimetableFilterChange("batch", e.target.value)}
                      title="Filter by Batch (Started - Passing)"
                      style={{ minWidth: "155px" }}
                    >
                      <option value="ALL">All Batches (4-Yr Span)</option>
                      <option value="2024">2024 - 2028 Batch</option>
                      <option value="2023">2023 - 2027 Batch</option>
                      <option value="2022">2022 - 2026 Batch</option>
                      <option value="2021">2021 - 2025 Batch</option>
                      <option value="2020">2020 - 2024 Batch</option>
                    </select>

                    {/* 3. Current Year */}
                    <select
                      className="select-box"
                      value={timetableCurrentYearFilter}
                      onChange={(e) => handleTimetableFilterChange("currentYear", e.target.value)}
                      title="Filter by Current Year"
                      style={{ minWidth: "130px" }}
                    >
                      <option value="ALL">All Years (I-IV)</option>
                      <option value="I">I Year (1st Year)</option>
                      <option value="II">II Year (2nd Year)</option>
                      <option value="III">III Year (3rd Year)</option>
                      <option value="IV">IV Year (4th Year)</option>
                    </select>

                    {/* 4. Semester */}
                    <select
                      className="select-box"
                      value={timetableSemFilter}
                      onChange={(e) => handleTimetableFilterChange("sem", e.target.value)}
                      title="Filter by Semester"
                      style={{ minWidth: "140px" }}
                    >
                      <option value="ALL">All Semesters (1-8)</option>
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem} {sem <= 2 ? "(I Year)" : sem <= 4 ? "(II Year)" : sem <= 6 ? "(III Year)" : "(IV Year)"}
                        </option>
                      ))}
                    </select>

                    {/* 5. Section */}
                    <select
                      className="select-box"
                      value={timetableSectionFilter}
                      onChange={(e) => handleTimetableFilterChange("section", e.target.value)}
                      title="Filter by Section"
                      style={{ minWidth: "155px" }}
                    >
                      <option value="ALL">All Sections ({sectionCounts.ALL || 335})</option>
                      <option value="A">Section A ({sectionCounts.A || 65})</option>
                      <option value="B">Section B ({sectionCounts.B || 62})</option>
                      <option value="C">Section C ({sectionCounts.C || 64})</option>
                      <option value="D">Section D ({sectionCounts.D || 72})</option>
                      <option value="E">Section E ({sectionCounts.E || 72})</option>
                    </select>

                    {/* Section Count Indicator */}
                    <div
                      className="section-count-chip"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "8px",
                        padding: "7px 14px",
                        borderRadius: "8px",
                        background: "#f3e8ff",
                        border: "1.5px solid #d8b4fe",
                        color: "#6b21a8",
                        fontSize: "13px",
                        fontWeight: 700,
                        whiteSpace: "nowrap"
                      }}
                    >
                      <Users size={16} />
                      <span>
                        {timetableSectionFilter !== "ALL" ? (
                          <>
                            Section <strong>CSE-{timetableSectionFilter}</strong>:{" "}
                            <strong style={{ fontSize: "14px", color: "#4a044e" }}>{sectionCounts[timetableSectionFilter] || 65}</strong> Students
                          </>
                        ) : (
                          <>
                            Total: <strong style={{ fontSize: "14px", color: "#4a044e" }}>{sectionCounts.ALL || 335}</strong> Students (5 Sections)
                          </>
                        )}
                      </span>
                    </div>

                    <div className="timetable-view-toggle" style={{ marginLeft: "auto" }}>
                      <button
                        type="button"
                        className={timetableViewMode === "image" ? "active" : ""}
                        onClick={() => setTimetableViewMode("image")}
                      >
                        <FileText size={14} style={{ marginRight: "4px" }} />
                        Official Document (Image)
                      </button>
                      <button
                        type="button"
                        className={timetableViewMode === "grid" ? "active" : ""}
                        onClick={() => setTimetableViewMode("grid")}
                      >
                        <Table size={14} style={{ marginRight: "4px" }} />
                        Data Matrix Grid
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadTimetablePdf(selectedSectionId)}
                      className="btn-secondary"
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", padding: "6px 12px" }}
                    >
                      <Download size={14} /> Download PDF
                    </button>
                  </div>
                </div>

                {!isTimetableMatch ? (
                  <div style={{ textAlign: "center", padding: "50px 20px", border: "1.5px dashed #cbd5e1", borderRadius: "14px", background: "#fbfbfe", marginTop: "12px" }}>
                    <div style={{ width: "60px", height: "60px", borderRadius: "50%", background: "#fee2e2", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px" }}>
                      <CalendarX size={30} color="#dc2626" />
                    </div>
                    <h3 style={{ color: "#991b1b", fontSize: "19px", fontWeight: 700, marginBottom: "8px" }}>
                      Timetable Not Added
                    </h3>
                    <p style={{ color: "#64748b", maxWidth: "500px", margin: "0 auto 18px", fontSize: "14px", lineHeight: "1.5" }}>
                      {selectedSectionId ? (
                        <>No official timetable is present or has been published for Section CSE-{sections.find((s) => s._id === selectedSectionId)?.sectionName || ""}.</>
                      ) : (
                        <>No timetable or section is registered for the selected filters ({timetableCurrentYearFilter !== "ALL" ? `${timetableCurrentYearFilter} Year, ` : ""}{timetableSemFilter !== "ALL" ? `Semester ${timetableSemFilter}, ` : ""}{timetableSectionFilter !== "ALL" ? `Section ${timetableSectionFilter}` : "All Sections"}).</>
                      )}
                    </p>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ display: "inline-flex", alignItems: "center", gap: "6px", margin: "0 auto" }}
                      onClick={() => {
                        setTimetableYearFilter("ALL");
                        setTimetableBatchFilter("ALL");
                        setTimetableCurrentYearFilter("III");
                        setTimetableSemFilter("5");
                        setTimetableSectionFilter("A");
                        const secA = sections.find((s) => s.sectionName === "A" && s.semesterNumber === 5) || sections[0];
                        if (secA) {
                          setSelectedSectionId(secA._id);
                          fetchSectionTimetable(secA._id);
                        }
                      }}
                    >
                      <RefreshCw size={14} /> Reset to Active Class (Year III, Sem 5 - Sec A)
                    </button>
                  </div>
                ) : timetableViewMode === "image" ? (
                  <div className="timetable-paper-wrapper">
                    {selectedSectionId && timetableBlobUrl ? (
                      <img
                        key={selectedSectionId}
                        src={timetableBlobUrl}
                        alt="Official Section Timetable Document"
                        className="timetable-paper-image"
                      />
                    ) : (
                      <div style={{ textAlign: "center", padding: "40px 20px" }}>
                        <CalendarX size={32} color="#dc2626" style={{ margin: "0 auto 10px" }} />
                        <h4 style={{ color: "#991b1b" }}>Timetable Document Not Available</h4>
                        <p style={{ color: "#666", fontSize: "13px" }}>Timetable document file not available for this section.</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="timetable-matrix-wrapper">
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
                              const cell = activeSectionTimetable.grid?.find(
                                (c) => c.dayOfWeek === day && c.periodNumber === pNum
                              );
                              const isMyClass = cell?.facultyShortCode === (user?.profile?.facultyCode || "KR");

                              return (
                                <td
                                  key={`${day}-${pNum}`}
                                  className={`period-cell ${cell?.isLabSession ? "lab-cell" : ""}`}
                                  style={{
                                    background: isMyClass ? "#f8fafc" : "#fff"
                                  }}
                                >
                                  <div className="matrix-cell-content">
                                    <div className="matrix-subject-title">
                                      {cell?.subjectName || cell?.subjectCode || "—"}
                                      {cell?.isLabSession && <span className="matrix-lab-badge">LAB</span>}
                                    </div>
                                    <div className="matrix-faculty-name" style={{ color: isMyClass ? "#0f172a" : "#475569", fontWeight: isMyClass ? "700" : "600" }}>
                                      {cell?.facultyId?.name ? cell.facultyId.name : cell?.facultyShortCode || "—"}
                                      {isMyClass && " (You)"}
                                    </div>
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* SUBTAB 3: TEACHING PROFILE */}
            {facultyTab === "profile" && (
              <div className="dashboard-card" style={{ maxWidth: "600px" }}>
                <h3>
                  <Briefcase size={18} />
                  Faculty Profile Details
                </h3>
                <table className="profile-table" style={{ marginTop: "14px" }}>
                  <tbody>
                    <tr>
                      <td>Faculty Short Code:</td>
                      <td><strong>{user?.profile?.facultyCode || "KR"}</strong></td>
                    </tr>
                    <tr>
                      <td>Full Name:</td>
                      <td>{user?.name}</td>
                    </tr>
                    <tr>
                      <td>Designation:</td>
                      <td>{user?.profile?.designation || "Assistant Professor"}</td>
                    </tr>
                    <tr>
                      <td>Department:</td>
                      <td>{user?.profile?.department || "CSE"}</td>
                    </tr>
                    <tr>
                      <td>College Email:</td>
                      <td>{user?.email}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}

            {/* FACULTY SUBTAB 3: MID MARKS (Clean KPI Cards + Mid 1 / Mid 2 Popups + Combined Register) */}
            {facultyTab === "marks" && (() => {
              const sectionSubjects = myFacultyAssignments.filter(
                (a) => !facAttSectionId || String(a.sectionId) === String(facAttSectionId)
              );
              const uniqueSubjects = [];
              const seenSubIds = new Set();
              for (const a of sectionSubjects) {
                const sid = String(a.subjectId);
                if (!seenSubIds.has(sid)) {
                  seenSubIds.add(sid);
                  uniqueSubjects.push(a);
                }
              }

              const fmtMark = (val) => {
                if (val === null || val === undefined || val === "") return "—";
                const n = Number(val);
                if (Number.isNaN(n)) return "—";
                return Number.isInteger(n) ? String(n) : n.toFixed(1).replace(/\.0$/, "");
              };

              return (
                <div className="marks-management-container" style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
                  {/* 1. ONLY 4 KPI Cards: Total Students, Marks Assigned, Marks Not Assigned, Section Average */}
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
                      gap: "16px"
                    }}
                  >
                    <div
                      style={{
                        background: "linear-gradient(135deg, #ffffff 0%, #f5f3ff 100%)",
                        border: "1px solid #e9d5ff",
                        borderRadius: "16px",
                        padding: "18px 20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        boxShadow: "0 6px 20px rgba(109, 40, 217, 0.06)"
                      }}
                    >
                      <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#ede9fe", color: "#6d28d9", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Users size={22} />
                      </div>
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Total Students
                        </div>
                        <div style={{ fontSize: "26px", fontWeight: 800, color: "#2e1065", lineHeight: 1.15 }}>
                          {facCombinedSummary.totalStudents}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "linear-gradient(135deg, #ffffff 0%, #f0fdf4 100%)",
                        border: "1px solid #bbf7d0",
                        borderRadius: "16px",
                        padding: "18px 20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        boxShadow: "0 6px 20px rgba(22, 163, 74, 0.06)"
                      }}
                    >
                      <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#dcfce7", color: "#15803d", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <CheckCircle2 size={22} />
                      </div>
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Marks Assigned
                        </div>
                        <div style={{ fontSize: "26px", fontWeight: 800, color: "#14532d", lineHeight: 1.15 }}>
                          {facCombinedSummary.marksAssigned}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "linear-gradient(135deg, #ffffff 0%, #fff7ed 100%)",
                        border: "1px solid #fed7aa",
                        borderRadius: "16px",
                        padding: "18px 20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        boxShadow: "0 6px 20px rgba(234, 88, 12, 0.06)"
                      }}
                    >
                      <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#ffedd5", color: "#c2410c", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Clock size={22} />
                      </div>
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Marks Not Assigned
                        </div>
                        <div style={{ fontSize: "26px", fontWeight: 800, color: "#7c2d12", lineHeight: 1.15 }}>
                          {facCombinedSummary.marksNotAssigned}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        background: "linear-gradient(135deg, #ffffff 0%, #eff6ff 100%)",
                        border: "1px solid #bfdbfe",
                        borderRadius: "16px",
                        padding: "18px 20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "14px",
                        boxShadow: "0 6px 20px rgba(37, 99, 235, 0.06)"
                      }}
                    >
                      <div style={{ width: "46px", height: "46px", borderRadius: "12px", background: "#dbeafe", color: "#1d4ed8", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        <Award size={22} />
                      </div>
                      <div>
                        <div style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          Section Average
                        </div>
                        <div style={{ fontSize: "26px", fontWeight: 800, color: "#1e3a8a", lineHeight: 1.15 }}>
                          {fmtMark(facCombinedSummary.sectionAverage)} <span style={{ fontSize: "13px", fontWeight: 600, color: "#64748b" }}>/ 30</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 2. Action Bar: Subject selector + Enter Mid 1 Marks & Enter Mid 2 Marks Buttons */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px",
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "14px",
                      padding: "14px 18px",
                      boxShadow: "0 4px 16px rgba(15, 23, 42, 0.04)"
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      {uniqueSubjects.length > 0 && (
                        <select
                          className="select-box"
                          value={facAttSubjectId || String(uniqueSubjects[0]?.subjectId || "")}
                          onChange={(e) => {
                            setFacAttSubjectId(e.target.value);
                            setSelectedMarksSubjectId(e.target.value);
                          }}
                          style={{
                            minWidth: "230px",
                            borderRadius: "10px",
                            border: "1.5px solid #d8b4fe",
                            fontWeight: 600,
                            color: "#3b0764",
                            background: "#faf5ff",
                            padding: "8px 12px"
                          }}
                        >
                          {uniqueSubjects.map((item) => (
                            <option key={item.subjectId} value={String(item.subjectId)}>
                              {item.courseCode || item.subjectCode || "SUB"} — {item.courseTitle || item.subjectName || "Subject"}
                            </option>
                          ))}
                        </select>
                      )}
                      {facCombinedMeta.sectionName && (
                        <span
                          style={{
                            fontSize: "12.5px",
                            fontWeight: 700,
                            color: "#6d28d9",
                            background: "#f3e8ff",
                            padding: "6px 12px",
                            borderRadius: "999px"
                          }}
                        >
                          CSE-{facCombinedMeta.sectionName}
                        </span>
                      )}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        onClick={() => openFacMidModal("MID1")}
                        disabled={facCombinedLoading || facCombinedMarks.length === 0}
                        style={{
                          padding: "10px 20px",
                          borderRadius: "10px",
                          border: "none",
                          background: "linear-gradient(135deg, #6d28d9 0%, #9333ea 100%)",
                          color: "#ffffff",
                          fontSize: "13.5px",
                          fontWeight: 700,
                          cursor: facCombinedMarks.length === 0 ? "not-allowed" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          boxShadow: "0 4px 14px rgba(109, 40, 217, 0.28)",
                          opacity: facCombinedMarks.length === 0 ? 0.6 : 1
                        }}
                      >
                        <Edit size={15} />
                        Enter Mid 1 Marks
                      </button>

                      <button
                        type="button"
                        onClick={() => openFacMidModal("MID2")}
                        disabled={facCombinedLoading || facCombinedMarks.length === 0}
                        style={{
                          padding: "10px 20px",
                          borderRadius: "10px",
                          border: "none",
                          background: "linear-gradient(135deg, #0f766e 0%, #0284c7 100%)",
                          color: "#ffffff",
                          fontSize: "13.5px",
                          fontWeight: 700,
                          cursor: facCombinedMarks.length === 0 ? "not-allowed" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          boxShadow: "0 4px 14px rgba(2, 132, 199, 0.28)",
                          opacity: facCombinedMarks.length === 0 ? 0.6 : 1
                        }}
                      >
                        <Edit size={15} />
                        Enter Mid 2 Marks
                      </button>
                    </div>
                  </div>

                  {/* Feedback alert */}
                  {facCombinedFeedback.text && (
                    <div
                      style={{
                        padding: "11px 16px",
                        borderRadius: "10px",
                        fontSize: "13px",
                        fontWeight: 600,
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                        background: facCombinedFeedback.type === "success" ? "#dcfce7" : "#fee2e2",
                        color: facCombinedFeedback.type === "success" ? "#166534" : "#991b1b",
                        border: `1px solid ${facCombinedFeedback.type === "success" ? "#86efac" : "#fca5a5"}`
                      }}
                    >
                      {facCombinedFeedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                      {facCombinedFeedback.text}
                    </div>
                  )}

                  {/* 3. Main Combined Mid Marks Table */}
                  <div
                    style={{
                      background: "#ffffff",
                      border: "1px solid #e5e7eb",
                      borderRadius: "16px",
                      overflow: "hidden",
                      boxShadow: "0 8px 24px rgba(15, 23, 42, 0.05)"
                    }}
                  >
                    {facCombinedLoading ? (
                      <div style={{ textAlign: "center", padding: "48px 20px" }}>
                        <RefreshCw className="spin" size={26} color="#6d28d9" style={{ margin: "0 auto 10px" }} />
                        <p style={{ color: "#6b7280", margin: 0, fontWeight: 500 }}>Loading mid marks...</p>
                      </div>
                    ) : facCombinedMarks.length === 0 ? (
                      <div style={{ textAlign: "center", padding: "48px 20px" }}>
                        <Users size={38} color="#c4b5fd" style={{ margin: "0 auto 12px" }} />
                        <p style={{ color: "#6b7280", margin: 0, fontWeight: 500 }}>
                          Select an assigned section above to view or enter mid marks.
                        </p>
                      </div>
                    ) : (
                      <div style={{ overflowX: "auto", maxHeight: "560px", overflowY: "auto" }}>
                        <table className="data-table" style={{ width: "100%", borderCollapse: "collapse", margin: 0, fontSize: "12.5px" }}>
                          <thead style={{ position: "sticky", top: 0, zIndex: 2, background: "linear-gradient(90deg, #4c1d95 0%, #6d28d9 100%)" }}>
                            <tr>
                              <th style={{ width: "58px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>S.No</th>
                              <th style={{ width: "135px", color: "#ffffff", padding: "10px 12px", fontSize: "11.5px", fontWeight: 600 }}>Roll Number</th>
                              <th style={{ color: "#ffffff", padding: "10px 12px", fontSize: "11.5px", fontWeight: 600 }}>Name</th>
                              <th style={{ width: "92px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Max Marks</th>
                              <th style={{ width: "115px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Mid 1 Marks</th>
                              <th style={{ width: "115px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Mid 2 Marks</th>
                              <th style={{ width: "155px", color: "#ffffff", padding: "10px 12px", textAlign: "center", fontSize: "11.5px", fontWeight: 600 }}>Total (80% Best + 20% Min)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {facCombinedMarks.map((student, idx) => {
                              const m1Entered = student.mid1?.entered;
                              const m2Entered = student.mid2?.entered;
                              const m1Val = m1Entered ? student.mid1.totalMarks : null;
                              const m2Val = m2Entered ? student.mid2.totalMarks : null;
                              const v1 = Number(m1Val) || 0;
                              const v2 = Number(m2Val) || 0;
                              const autoTotal =
                                m1Entered || m2Entered
                                  ? Math.max(v1, v2) * 0.8 + Math.min(v1, v2) * 0.2
                                  : null;

                              return (
                                <tr
                                  key={student.studentId}
                                  style={{
                                    borderBottom: "1px solid #f1f5f9",
                                    background: idx % 2 === 0 ? "#ffffff" : "#faf9ff"
                                  }}
                                >
                                  <td style={{ textAlign: "center", color: "#64748b", fontWeight: 500, padding: "8px 12px", fontSize: "12px" }}>
                                    {idx + 1}
                                  </td>
                                  <td style={{ padding: "8px 12px", fontWeight: 600, color: "#1e1b4b", fontSize: "12px" }}>
                                    {student.rollNumber}
                                  </td>
                                  <td style={{ padding: "8px 12px", color: "#334155", fontWeight: 500, fontSize: "12px" }}>
                                    {student.name}
                                  </td>
                                  <td style={{ textAlign: "center", color: "#64748b", fontWeight: 500, padding: "8px 12px", fontSize: "12px" }}>
                                    {student.maxMarks || 30}
                                  </td>
                                  <td style={{ textAlign: "center", padding: "12px 16px" }}>
                                    {m1Entered ? (
                                      <span style={{ display: "inline-block", minWidth: "46px", padding: "2px 8px", borderRadius: "6px", background: "#f3e8ff", color: "#6b21a8", fontWeight: 700, fontSize: "12px" }}>
                                        {fmtMark(m1Val)}
                                      </span>
                                    ) : (
                                      <span style={{ color: "#94a3b8", fontWeight: 600 }}>—</span>
                                    )}
                                  </td>
                                  <td style={{ textAlign: "center", padding: "12px 16px" }}>
                                    {m2Entered ? (
                                      <span style={{ display: "inline-block", minWidth: "46px", padding: "2px 8px", borderRadius: "6px", background: "#e0f2fe", color: "#0369a1", fontWeight: 700, fontSize: "12px" }}>
                                        {fmtMark(m2Val)}
                                      </span>
                                    ) : (
                                      <span style={{ color: "#94a3b8", fontWeight: 600 }}>—</span>
                                    )}
                                  </td>
                                  <td style={{ textAlign: "center", padding: "12px 16px" }}>
                                    {autoTotal !== null ? (
                                      <span style={{ display: "inline-block", minWidth: "54px", padding: "3px 10px", borderRadius: "999px", background: "#dcfce7", color: "#15803d", fontWeight: 700, fontSize: "12px" }}>
                                        {fmtMark(autoTotal)}
                                      </span>
                                    ) : (
                                      <span style={{ color: "#94a3b8", fontWeight: 600 }}>—</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* 4. Floating Popup Modal for Mid 1 / Mid 2 Entry (Matches Sketch: Roll number | Assignment | Descriptive | total (30)) */}
                  {facMidModal && (
                    <div
                      onClick={() => !facCombinedSaving && setFacMidModal(null)}
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(15, 23, 42, 0.55)",
                        backdropFilter: "blur(4px)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: "20px",
                        zIndex: 9999
                      }}
                    >
                      <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          width: "100%",
                          maxWidth: "820px",
                          maxHeight: "88vh",
                          background: "#ffffff",
                          borderRadius: "20px",
                          boxShadow: "0 24px 60px rgba(15, 23, 42, 0.28)",
                          display: "flex",
                          flexDirection: "column",
                          overflow: "hidden"
                        }}
                      >
                        {/* Modal Header */}
                        <div
                          style={{
                            padding: "18px 24px",
                            background: facMidModal === "MID2"
                              ? "linear-gradient(135deg, #0f766e 0%, #0284c7 100%)"
                              : "linear-gradient(135deg, #5b21b6 0%, #7c3aed 100%)",
                            color: "#ffffff",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center"
                          }}
                        >
                          <div>
                            <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 800, letterSpacing: "0.01em" }}>
                              {facMidModal === "MID2" ? "Mid 2" : "Mid 1"}
                            </h3>
                            <p style={{ margin: "3px 0 0", fontSize: "12.5px", opacity: 0.9 }}>
                              CSE-{facCombinedMeta.sectionName} · {facCombinedMeta.subjectCode} {facCombinedMeta.subjectName}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => !facCombinedSaving && setFacMidModal(null)}
                            style={{
                              width: "34px",
                              height: "34px",
                              borderRadius: "10px",
                              border: "1px solid rgba(255,255,255,0.35)",
                              background: "rgba(255,255,255,0.14)",
                              color: "#ffffff",
                              cursor: "pointer",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center"
                            }}
                          >
                            <X size={18} />
                          </button>
                        </div>

                        {/* Modal Scrollable Table */}
                        <div style={{ overflowY: "auto", flex: 1, padding: "0" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead style={{ position: "sticky", top: 0, background: "#f8fafc", zIndex: 2, borderBottom: "2px solid #e2e8f0" }}>
                              <tr>
                                <th style={{ padding: "13px 20px", textAlign: "left", fontSize: "13px", fontWeight: 700, color: "#1e293b", borderRight: "1px solid #e2e8f0" }}>
                                  Roll number
                                </th>
                                <th style={{ padding: "13px 16px", textAlign: "center", fontSize: "13px", fontWeight: 700, color: "#1e293b", borderRight: "1px solid #e2e8f0" }}>
                                  Assignment
                                </th>
                                <th style={{ padding: "13px 16px", textAlign: "center", fontSize: "13px", fontWeight: 700, color: "#1e293b", borderRight: "1px solid #e2e8f0" }}>
                                  Descriptive
                                </th>
                                <th style={{ padding: "13px 20px", textAlign: "center", fontSize: "13px", fontWeight: 700, color: "#1e293b" }}>
                                  Total (30)
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {facMidDraftRows.map((row, idx) => (
                                <tr
                                  key={row.studentId}
                                  style={{
                                    borderBottom: "1px solid #f1f5f9",
                                    background: idx % 2 === 0 ? "#ffffff" : "#f8fafc"
                                  }}
                                >
                                  <td style={{ padding: "10px 20px", fontWeight: 700, color: "#1e1b4b", borderRight: "1px solid #f1f5f9", whiteSpace: "nowrap" }}>
                                    {row.rollNumber}
                                  </td>
                                  <td style={{ padding: "8px 14px", textAlign: "center", borderRight: "1px solid #f1f5f9" }}>
                                    <input
                                      type="number"
                                      min="0"
                                      max="30"
                                      step="0.5"
                                      placeholder="0"
                                      value={row.assignmentMarks}
                                      onChange={(e) => handleFacMidDraftChange(row.studentId, "assignmentMarks", e.target.value)}
                                      style={{
                                        width: "92px",
                                        padding: "7px 10px",
                                        borderRadius: "8px",
                                        border: "1.5px solid #cbd5e1",
                                        textAlign: "center",
                                        fontWeight: 700,
                                        color: "#0f172a",
                                        background: "#ffffff",
                                        outline: "none"
                                      }}
                                    />
                                  </td>
                                  <td style={{ padding: "8px 14px", textAlign: "center", borderRight: "1px solid #f1f5f9" }}>
                                    <input
                                      type="number"
                                      min="0"
                                      max="30"
                                      step="0.5"
                                      placeholder="0"
                                      value={row.descriptiveMarks}
                                      onChange={(e) => handleFacMidDraftChange(row.studentId, "descriptiveMarks", e.target.value)}
                                      style={{
                                        width: "92px",
                                        padding: "7px 10px",
                                        borderRadius: "8px",
                                        border: "1.5px solid #cbd5e1",
                                        textAlign: "center",
                                        fontWeight: 700,
                                        color: "#0f172a",
                                        background: "#ffffff",
                                        outline: "none"
                                      }}
                                    />
                                  </td>
                                  <td style={{ padding: "8px 20px", textAlign: "center" }}>
                                    <span
                                      style={{
                                        display: "inline-block",
                                        minWidth: "56px",
                                        padding: "6px 12px",
                                        borderRadius: "8px",
                                        background: row.totalMarks === "" ? "#f1f5f9" : "#dcfce7",
                                        color: row.totalMarks === "" ? "#94a3b8" : "#15803d",
                                        fontWeight: 800,
                                        fontSize: "14px"
                                      }}
                                    >
                                      {row.totalMarks === "" ? "—" : row.totalMarks}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* Modal Footer */}
                        <div
                          style={{
                            padding: "14px 24px",
                            background: "#f8fafc",
                            borderTop: "1px solid #e2e8f0",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: "12px"
                          }}
                        >
                          <span style={{ fontSize: "12.5px", color: "#64748b", fontWeight: 600 }}>
                            Total auto-calculates as Assignment + Descriptive (max 30)
                          </span>
                          <div style={{ display: "flex", gap: "10px" }}>
                            <button
                              type="button"
                              onClick={() => setFacMidModal(null)}
                              disabled={facCombinedSaving}
                              style={{
                                padding: "9px 18px",
                                borderRadius: "10px",
                                border: "1.5px solid #cbd5e1",
                                background: "#ffffff",
                                color: "#334155",
                                fontWeight: 700,
                                cursor: "pointer"
                              }}
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveFacMidModal}
                              disabled={facCombinedSaving}
                              style={{
                                padding: "9px 22px",
                                borderRadius: "10px",
                                border: "none",
                                background: facMidModal === "MID2"
                                  ? "linear-gradient(135deg, #0f766e 0%, #0284c7 100%)"
                                  : "linear-gradient(135deg, #6d28d9 0%, #9333ea 100%)",
                                color: "#ffffff",
                                fontWeight: 700,
                                cursor: facCombinedSaving ? "not-allowed" : "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                boxShadow: "0 4px 12px rgba(109, 40, 217, 0.25)"
                              }}
                            >
                              <Check size={16} />
                              {facCombinedSaving ? "Saving..." : `Save ${facMidModal === "MID2" ? "Mid 2" : "Mid 1"} Marks`}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

      </main>

      {/* MULTI-STEP EXCEL IMPORT MODAL */}
      {showImportModal && (
        <div className="modal-backdrop">
          <div className="modal-card wide">
            <div className="modal-header">
              <h3>
                <FileSpreadsheet size={20} style={{ verticalAlign: "middle", marginRight: "6px" }} />
                Student Excel Roster Importer
              </h3>
              <button className="modal-close" onClick={resetImportModal}>
                <X size={18} />
              </button>
            </div>

            {/* Step Wizard Header */}
            <div className="modal-step-wizard">
              <div className={`modal-step-tab ${importStep === 1 ? "active" : "completed"}`}>
                <span className="step-badge">{importStep > 1 ? "✓" : "1"}</span>
                <span>Section & Excel Upload</span>
              </div>
              <span className="modal-step-separator">→</span>
              <div className={`modal-step-tab ${importStep === 2 ? "active" : importStep > 2 ? "completed" : ""}`}>
                <span className="step-badge">{importStep > 2 ? "✓" : "2"}</span>
                <span>Review & Commit</span>
              </div>
              <span className="modal-step-separator">→</span>
              <div className={`modal-step-tab ${importStep === 3 ? "active" : ""}`}>
                <span className="step-badge">3</span>
                <span>Success</span>
              </div>
            </div>

            {/* STEP 1: CONFIGURE TARGET COORDINATES & UPLOAD SPREADSHEET */}
            {importStep === 1 && (
              <form onSubmit={handleUploadAndPreview} className="modal-scroll-body">
                <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", marginBottom: "16px", border: "1px solid #e2e8f0" }}>
                  <h4 style={{ margin: "0 0 12px 0", fontSize: "13px", color: "#334155", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Target Academic Batch & Section Placement
                  </h4>

                  {/* 1. Academic Year */}
                  <div className="form-field" style={{ marginBottom: "12px" }}>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }}>
                      1. Academic Year
                    </label>
                    <select
                      className="select-box"
                      style={{ width: "100%", marginTop: "6px" }}
                      value={importAcademicYear}
                      onChange={(e) => setImportAcademicYear(Number(e.target.value))}
                    >
                      {academicYears.map((ay) => {
                        const yrNum = parseInt(ay.yearLabel?.split("-")[0], 10) || 2026;
                        return (
                          <option key={ay._id} value={yrNum}>
                            Academic Year: {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                          </option>
                        );
                      })}
                      {!academicYears.some((ay) => ay.yearLabel?.startsWith(String(importAcademicYear))) && (
                        <option value={importAcademicYear}>
                          Academic Year: {importAcademicYear}-{(Number(importAcademicYear) + 1).toString().slice(-2)}
                        </option>
                      )}
                    </select>
                  </div>

                  {/* 2. Program Batch: Started and Passing Years (4-year diff) */}
                  <div className="form-grid-2" style={{ marginBottom: "6px" }}>
                    <div className="form-field">
                      <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }}>
                        2a. Year of Started (e.g. 2024)
                      </label>
                      <input
                        type="number"
                        min="2000"
                        max="2099"
                        className="search-input-box"
                        placeholder="e.g. 2024"
                        value={importStartYear}
                        onChange={(e) => {
                          const s = Number(e.target.value);
                          setImportStartYear(s);
                          setImportPassingYear(s + 4);
                        }}
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }}>
                        2b. Year of Passing (e.g. 2028)
                      </label>
                      <input
                        type="number"
                        min="2000"
                        max="2099"
                        className="search-input-box"
                        placeholder="e.g. 2028"
                        value={importPassingYear}
                        onChange={(e) => setImportPassingYear(Number(e.target.value))}
                        required
                      />
                    </div>
                  </div>
                  <div style={{ fontSize: "12px", marginBottom: "14px", fontWeight: 600 }}>
                    {Number(importPassingYear) - Number(importStartYear) === 4 ? (
                      <span style={{ color: "#166534" }}>✓ Exact 4-Year B.Tech Program Span ({importStartYear} - {importPassingYear})</span>
                    ) : (
                      <span style={{ color: "#dc2626" }}>⚠ Difference must be exactly 4 years (currently {Number(importPassingYear) - Number(importStartYear)} years)</span>
                    )}
                  </div>

                  {/* 3. Which Year & 4. Which Semester */}
                  <div className="form-grid-2" style={{ marginBottom: "14px" }}>
                    <div className="form-field">
                      <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }}>
                        3. Which Year (I, II, III, IV)
                      </label>
                      <select
                        className="select-box"
                        style={{ width: "100%", marginTop: "6px" }}
                        value={importCurrentYear}
                        onChange={(e) => {
                          const yr = e.target.value;
                          setImportCurrentYear(yr);
                          const defaultSem = yr === "I" ? 1 : yr === "II" ? 3 : yr === "III" ? 5 : 7;
                          setImportSemesterNumber(defaultSem);
                        }}
                        required
                      >
                        <option value="I">I Year (1st Year)</option>
                        <option value="II">II Year (2nd Year)</option>
                        <option value="III">III Year (3rd Year)</option>
                        <option value="IV">IV Year (4th Year)</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }}>
                        4. Which Semester (1 - 8)
                      </label>
                      <select
                        className="select-box"
                        style={{ width: "100%", marginTop: "6px" }}
                        value={importSemesterNumber}
                        onChange={(e) => {
                          const sem = Number(e.target.value);
                          setImportSemesterNumber(sem);
                          const yr = sem <= 2 ? "I" : sem <= 4 ? "II" : sem <= 6 ? "III" : "IV";
                          setImportCurrentYear(yr);
                        }}
                        required
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                          <option key={sem} value={sem}>
                            Semester {sem} ({sem <= 2 ? "I Year" : sem <= 4 ? "II Year" : sem <= 6 ? "III Year" : "IV Year"})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* 5. Which Section */}
                  <div className="form-field" style={{ marginBottom: "14px" }}>
                    <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151" }}>
                      5. Which Section (A, B, C, D, E or Custom)
                    </label>
                    <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                      <select
                        className="select-box"
                        style={{ flex: 1 }}
                        value={["A", "B", "C", "D", "E"].includes(importSectionName) ? importSectionName : "OTHER"}
                        onChange={(e) => {
                          if (e.target.value !== "OTHER") {
                            setImportSectionName(e.target.value);
                          } else {
                            setImportSectionName("");
                          }
                        }}
                      >
                        <option value="A">Section A</option>
                        <option value="B">Section B</option>
                        <option value="C">Section C</option>
                        <option value="D">Section D</option>
                        <option value="E">Section E</option>
                        <option value="OTHER">Custom Section Letter...</option>
                      </select>
                      {!["A", "B", "C", "D", "E"].includes(importSectionName) && (
                        <input
                          type="text"
                          className="input-box"
                          style={{ width: "100px", padding: "8px 10px", borderRadius: "8px", textTransform: "uppercase", fontWeight: 600 }}
                          placeholder="e.g. F"
                          value={importSectionName}
                          onChange={(e) => setImportSectionName(e.target.value.toUpperCase())}
                          maxLength={3}
                          autoFocus
                          required
                        />
                      )}
                    </div>
                  </div>

                  {/* Live Section Intelligence Badge */}
                  {sections.some((s) => Number(s.semesterNumber) === Number(importSemesterNumber) && s.sectionName?.toUpperCase() === (importSectionName || "A").toUpperCase()) ? (
                    <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", padding: "10px 14px", borderRadius: "8px", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
                      <CheckCircle2 size={16} color="#16a34a" />
                      <span>
                        Target: <strong>Section CSE-{importSectionName || "A"} (Semester {importSemesterNumber})</strong> exists in system. Students will be enrolled here.
                      </span>
                    </div>
                  ) : (
                    <div style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", color: "#6b21a8", padding: "10px 14px", borderRadius: "8px", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
                      <Plus size={16} color="#9333ea" />
                      <span>
                        New Semester Section: <strong>Section CSE-{importSectionName || "A"} (Year {importCurrentYear}, Semester {importSemesterNumber})</strong> will be registered automatically and all students enrolled into it!
                      </span>
                    </div>
                  )}
                </div>

                {/* Upload Spreadsheet Dropzone */}
                <label style={{ fontWeight: 600, fontSize: "13px", display: "block", marginBottom: "8px", color: "#334155" }}>
                  Upload Student Roster Spreadsheet (.xlsx, .xls)
                </label>
                <div
                  className="upload-dropzone"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ cursor: "pointer", border: "2px dashed #9333ea", borderRadius: "10px", padding: "24px", textAlign: "center", background: "#fdf4ff" }}
                >
                  <Upload size={32} color="#9333ea" style={{ margin: "0 auto 8px" }} />
                  <p style={{ fontWeight: 600, color: "#4a044e", margin: "0 0 4px 0" }}>
                    Click to browse or drag and drop college student Excel sheet
                  </p>
                  <span style={{ fontSize: "12px", color: "#6b7280" }}>
                    Expected columns: S.No., Roll Number, Name of the Student, Sex
                  </span>
                  {importFile && (
                    <div style={{ marginTop: "12px" }}>
                      <span className="file-selected-pill" style={{ background: "#f3e8ff", color: "#6b21a8", border: "1px solid #d8b4fe", padding: "6px 14px", borderRadius: "20px", fontWeight: 600, fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "6px" }}>
                        <FileCheck size={16} />
                        {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
                      </span>
                    </div>
                  )}
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: "none" }}
                  accept=".xlsx, .xls"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setImportFile(e.target.files[0]);
                  }}
                />

                <div className="modal-footer" style={{ marginTop: "20px" }}>
                  <button type="button" className="btn-secondary" onClick={resetImportModal}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary" disabled={importLoading || !importFile}>
                    {importLoading ? "Parsing Workbook..." : "Upload & Validate Roster →"}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2: REVIEW IMPORT PREVIEW & ERRORS */}
            {importStep === 2 && importPreviewData && (
              <div className="modal-scroll-body">
                {/* PROMINENT TARGET SECTION BANNER */}
                <div className="target-section-banner">
                  <Layers size={20} />
                  <div>
                    <strong>Target Academic Section: </strong>
                    <span>
                      B.Tech Sem {importSemesterNumber || 5} • Section CSE-
                      {importSectionName || importPreviewData.targetSection?.name || "A"} (Lecture Hall{" "}
                      {importPreviewData.targetSection?.lectureHall || "316"})
                    </span>
                  </div>
                </div>

                <p style={{ fontSize: "13px", color: "#666", margin: "6px 0 12px 0" }}>
                  File: <strong>{importPreviewData.fileName}</strong> • Review the validation summary below before committing to the database.
                </p>

                <div className="preview-metrics-grid">
                  <div className="metric-pill total">
                    <h4>{importPreviewData.totalRows}</h4>
                    <span>Total Rows</span>
                  </div>
                  <div className="metric-pill valid">
                    <h4>{importPreviewData.validRowsCount}</h4>
                    <span>Valid Students</span>
                  </div>
                  <div className="metric-pill existing">
                    <h4>{importPreviewData.warningsCount}</h4>
                    <span>Existing / Warning</span>
                  </div>
                  <div className="metric-pill errors">
                    <h4>{importPreviewData.invalidRowsCount}</h4>
                    <span>Row Errors</span>
                  </div>
                </div>

                <div className="preview-scroll-table" style={{ maxHeight: "260px", overflowY: "auto" }}>
                  <table className="cams-table">
                    <thead>
                      <tr>
                        <th>Row #</th>
                        <th>Roll Number</th>
                        <th>Student Name</th>
                        <th>Gender</th>
                        <th>Validation Status</th>
                        <th>Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importPreviewData.preview.map((row) => (
                        <tr key={row.rowNumber}>
                          <td>{row.rowNumber}</td>
                          <td><strong>{row.rollNumber}</strong></td>
                          <td>{row.name}</td>
                          <td>{row.gender}</td>
                          <td>
                            <span
                              className={`status-badge ${row.status === "VALID"
                                ? "valid"
                                : row.status === "EXISTING"
                                  ? "existing"
                                  : "error"
                                }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td style={{ fontSize: "11px", color: row.errorMessage ? "#b91c1c" : "#666" }}>
                            {row.errorMessage || (row.isExisting ? "Existing student identity" : "Ready to enroll")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      setImportStep(1);
                    }}
                  >
                    ← Back to Configure & File
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={importLoading || importPreviewData.validRowsCount === 0}
                    onClick={handleConfirmImport}
                  >
                    {importLoading
                      ? "Enrolling Students..."
                      : `Confirm & Commit (${importPreviewData.validRowsCount} Students)`}
                  </button>
                </div>
              </div>
            )}

            {/* STEP 3: SUCCESS FEEDBACK */}
            {importStep === 3 && (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <CheckCircle2 size={48} color="#15803d" style={{ margin: "0 auto 12px" }} />
                <h3>Student Roster Processed Successfully!</h3>
                <p style={{ color: "#444", fontSize: "14px", marginTop: "8px" }}>
                  All validated records have been processed and enrolled into{" "}
                  <strong>
                    Section CSE-{importPreviewData?.targetSection?.name || "Selected Section"}
                  </strong>.
                </p>
                <div style={{ display: "inline-flex", gap: "12px", marginTop: "12px", marginBottom: "16px" }}>
                  <span className="status-badge active" style={{ padding: "6px 14px", fontSize: "13px" }}>
                    +{importSuccessResult?.createdCount || 0} Newly Enrolled
                  </span>
                  <span className="status-badge" style={{ background: "#fef3c7", color: "#92400e", border: "1px solid #fde68a", padding: "6px 14px", fontSize: "13px" }}>
                    {importSuccessResult?.duplicateCount || 0} Duplicates Indicated & Updated
                  </span>
                </div>
                {importSuccessResult?.activationSlips?.length > 0 && (
                  <div style={{ margin: "12px auto", maxWidth: "460px", background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: "8px", padding: "12px" }}>
                    <p style={{ margin: "0 0 8px", fontSize: "13px", color: "#5b21b6", fontWeight: 600 }}>
                      {importSuccessResult.activationSlips.length} new student activation codes generated (valid 7 days).
                    </p>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        const rows = [
                          ["Roll Number", "College Email", "Activation Code", "Expires At"],
                          ...importSuccessResult.activationSlips.map((s) => [s.rollNumber, s.email, s.activationCode, s.expiresAt])
                        ];
                        const csv = rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
                        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `activation-codes-CSE-${importSuccessResult.targetSectionName || "Section"}.csv`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      }}
                    >
                      <Download size={14} /> Download Student Activation Codes (CSV)
                    </button>
                  </div>
                )}
                <div className="modal-footer" style={{ justifyContent: "center", marginTop: "20px" }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      const targetSecId =
                        importPreviewData?.targetSection?.id ||
                        importTargetSectionId;
                      const targetSem = String(importPreviewData?.targetSection?.semesterNumber || importSemesterNumber || 5);
                      const targetSecName = (importPreviewData?.targetSection?.name || importSectionName || "A").toUpperCase();
                      const targetYear = importCurrentYear || "III";

                      setSelectedStudentSemFilter(targetSem);
                      setStudentFilterSection(targetSecName);
                      setStudentFilterCurrentYear(targetYear);
                      if (targetSecId) setSelectedSectionId(targetSecId);
                      resetImportModal();
                      setActiveTab("students");
                      fetchStudents(1);
                    }}
                  >
                    View CSE-{importPreviewData?.targetSection?.name || importSectionName || "A"} (Sem {importPreviewData?.targetSection?.semesterNumber || importSemesterNumber || 5}) Section Roster
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD SECTION */}
      {showSectionModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "540px" }}>
            <div className="modal-header">
              <h3>Add Academic Section</h3>
              <button className="modal-close" onClick={() => setShowSectionModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateSection}>
              {/* 1. Academic Year */}
              <div className="form-field">
                <label>1. Academic Year</label>
                <select
                  className="select-box"
                  style={{ width: "100%", marginTop: "6px" }}
                  value={newSectionData.academicYearId || (academicYears.find((y) => y.isActive)?._id || academicYears[0]?._id || "")}
                  onChange={(e) =>
                    setNewSectionData({
                      ...newSectionData,
                      academicYearId: e.target.value
                    })
                  }
                  required
                >
                  {academicYears.map((ay) => (
                    <option key={ay._id} value={ay._id}>
                      Academic Year: {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Semester & Year Number */}
              <div className="form-grid-2">
                <div className="form-field">
                  <label>2. Semester Number</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={newSectionData.semesterNumber || 5}
                    onChange={(e) => {
                      const sem = Number(e.target.value);
                      const yr = Math.ceil(sem / 2);
                      setNewSectionData({
                        ...newSectionData,
                        semesterNumber: sem,
                        yearNumber: yr
                      });
                    }}
                    required
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>
                        Semester {s} ({s <= 2 ? "I Year" : s <= 4 ? "II Year" : s <= 6 ? "III Year" : "IV Year"})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Academic Year Level</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={newSectionData.yearNumber || 3}
                    onChange={(e) =>
                      setNewSectionData({
                        ...newSectionData,
                        yearNumber: Number(e.target.value)
                      })
                    }
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                  </select>
                </div>
              </div>

              {/* 3. Section Letter & 4. Lecture Hall */}
              <div className="form-grid-2">
                <div className="form-field">
                  <label>3. Section Letter (e.g. F)</label>
                  <input
                    type="text"
                    className="search-input-box"
                    placeholder="e.g. F"
                    value={newSectionData.sectionName}
                    onChange={(e) =>
                      setNewSectionData({
                        ...newSectionData,
                        sectionName: e.target.value.toUpperCase()
                      })
                    }
                    required
                  />
                </div>
                <div className="form-field">
                  <label>4. Lecture Hall (e.g. 321)</label>
                  <input
                    type="text"
                    className="search-input-box"
                    placeholder="e.g. 321"
                    value={newSectionData.lectureHall}
                    onChange={(e) =>
                      setNewSectionData({
                        ...newSectionData,
                        lectureHall: e.target.value
                      })
                    }
                    required
                  />
                </div>
              </div>

              {/* Class Teacher & Department */}
              <div className="form-grid-2">
                <div className="form-field">
                  <label>Class Teacher (from Timetable)</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={newSectionData.classTeacherFacultyId || ""}
                    onChange={(e) =>
                      setNewSectionData({
                        ...newSectionData,
                        classTeacherFacultyId: e.target.value
                      })
                    }
                  >
                    <option value="">-- Select Class Teacher (Optional) --</option>
                    {allFaculty.map((f) => (
                      <option key={f._id} value={f._id}>
                        {f.name} ({f.facultyCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-field">
                  <label>Department</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={newSectionData.department || "CSE"}
                    onChange={(e) =>
                      setNewSectionData({
                        ...newSectionData,
                        department: e.target.value.toUpperCase()
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ marginTop: "18px" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowSectionModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Section
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REGISTER FACULTY */}
      {showFacultyModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "560px" }}>
            <div className="modal-header">
              <h3>Register New Faculty Member</h3>
              <button className="modal-close" onClick={() => setShowFacultyModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateFaculty}>
              <div className="form-grid-2">
                <div className="form-field">
                  <label>Faculty Short Code (e.g. MVR)</label>
                  <input
                    type="text"
                    className="search-input-box"
                    placeholder="e.g. MVR"
                    value={newFacultyData.facultyCode}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        facultyCode: e.target.value.toUpperCase()
                      })
                    }
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Full Name</label>
                  <input
                    type="text"
                    className="search-input-box"
                    placeholder="e.g. Dr. Ramesh Babu"
                    value={newFacultyData.name}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        name: e.target.value
                      })
                    }
                    required
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label>Designation</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={newFacultyData.designation}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        designation: e.target.value
                      })
                    }
                    required
                  >
                    <option value="Professor & HOD">Professor & HOD</option>
                    <option value="Professor">Professor</option>
                    <option value="Associate Professor">Associate Professor</option>
                    <option value="Assistant Professor">Assistant Professor</option>
                    <option value="Lecturer">Lecturer</option>
                  </select>
                </div>
                <div className="form-field">
                  <label>Department</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={newFacultyData.department}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        department: e.target.value
                      })
                    }
                    required
                  >
                    <option value="CSE">CSE</option>
                    <option value="ECE">ECE</option>
                    <option value="EEE">EEE</option>
                    <option value="MECH">MECH</option>
                    <option value="CIVIL">CIVIL</option>
                    <option value="H&S">H&S</option>
                  </select>
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label>College Email</label>
                  <input
                    type="email"
                    className="search-input-box"
                    placeholder="e.g. rameshbabu@svrec.ac.in"
                    value={newFacultyData.collegeEmail}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        collegeEmail: e.target.value
                      })
                    }
                    required
                  />
                </div>
                <div className="form-field">
                  <label>Phone Number</label>
                  <input
                    type="text"
                    className="search-input-box"
                    placeholder="e.g. 9848012345"
                    value={newFacultyData.phone}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        phone: e.target.value
                      })
                    }
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-field">
                  <label>Initial Password (Optional, min 8 chars; leave blank for Activation Code)</label>
                  <input
                    type="text"
                    className="search-input-box"
                    placeholder="Leave blank to generate activation code"
                    value={newFacultyData.initialPassword}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        initialPassword: e.target.value
                      })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Account Status</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={newFacultyData.status}
                    onChange={(e) =>
                      setNewFacultyData({
                        ...newFacultyData,
                        status: e.target.value
                      })
                    }
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="ON_LEAVE">ON_LEAVE</option>
                    <option value="RELIEVED">RELIEVED</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer" style={{ marginTop: "18px" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowFacultyModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Register Faculty
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD STUDENT */}
      {showStudentModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "620px" }}>
            <div className="modal-header">
              <h3>
                <User size={19} style={{ verticalAlign: "middle", marginRight: "6px" }} />
                Register & Enroll Individual Student
              </h3>
              <button className="modal-close" onClick={() => setShowStudentModal(false)}>
                <X size={18} />
              </button>
            </div>

            {/* Step Wizard Header */}
            <div className="modal-step-wizard">
              <button
                type="button"
                className={`modal-step-tab ${studentModalStep === 1 ? "active" : "completed"}`}
                onClick={() => setStudentModalStep(1)}
              >
                <span className="step-badge">{studentModalStep > 1 ? "✓" : "1"}</span>
                <span>Placement Coordinates</span>
              </button>
              <span className="modal-step-separator">→</span>
              <button
                type="button"
                className={`modal-step-tab ${studentModalStep === 2 ? "active" : ""}`}
                onClick={() => {
                  const diff = Number(newStudentData.passingYear) - Number(newStudentData.startYear);
                  if (diff === 4 && newStudentData.sectionName) {
                    setStudentModalStep(2);
                  } else {
                    alert("Please ensure the passing year is exactly 4 years after start year (Difference must be 4 years), and enter section.");
                  }
                }}
              >
                <span className="step-badge">2</span>
                <span>Student Dossier</span>
              </button>
            </div>

            <form onSubmit={handleCreateStudent} style={{ display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0 }}>
              {/* STEP 1: ACADEMIC & SECTION COORDINATES */}
              {studentModalStep === 1 && (
                <div className="modal-scroll-body">
                  <div style={{ background: "#f8fafc", padding: "16px", borderRadius: "10px", marginBottom: "16px", border: "1px solid #e2e8f0" }}>
                    <h4 style={{ margin: "0 0 12px 0", fontSize: "13px", color: "#334155", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Step 1: Academic Registration & Section Coordinates
                    </h4>

                    {/* 1. Academic Year (Number Input) */}
                    <div className="form-field" style={{ marginBottom: "12px" }}>
                      <label>1. Academic Year (Number Input e.g. 2026)</label>
                      <input
                        type="number"
                        min="2000"
                        max="2099"
                        className="search-input-box"
                        placeholder="e.g. 2026"
                        value={newStudentData.academicYear}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            academicYear: Number(e.target.value)
                          })
                        }
                        required
                      />
                      <small style={{ color: "#64748b", fontSize: "11px" }}>Academic Term: {newStudentData.academicYear}-{Number(newStudentData.academicYear) + 1}</small>
                    </div>

                    {/* 2. Year of Started and Year of Passing (Number inputs, 4-year diff) */}
                    <div className="form-grid-2" style={{ marginBottom: "6px" }}>
                      <div className="form-field">
                        <label>2a. Year of Started (e.g. 2024)</label>
                        <input
                          type="number"
                          min="2000"
                          max="2099"
                          className="search-input-box"
                          placeholder="e.g. 2024"
                          value={newStudentData.startYear}
                          onChange={(e) => {
                            const s = Number(e.target.value);
                            setNewStudentData({
                              ...newStudentData,
                              startYear: s,
                              passingYear: s + 4
                            });
                          }}
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label>2b. Year of Passing (e.g. 2028)</label>
                        <input
                          type="number"
                          min="2000"
                          max="2099"
                          className="search-input-box"
                          placeholder="e.g. 2028"
                          value={newStudentData.passingYear}
                          onChange={(e) =>
                            setNewStudentData({
                              ...newStudentData,
                              passingYear: Number(e.target.value)
                            })
                          }
                          required
                        />
                      </div>
                    </div>
                    <div style={{ fontSize: "12px", marginBottom: "12px", fontWeight: 600 }}>
                      {Number(newStudentData.passingYear) - Number(newStudentData.startYear) === 4 ? (
                        <span style={{ color: "#166534" }}>✓ Exact 4-Year B.Tech Program Span ({newStudentData.startYear} - {newStudentData.passingYear})</span>
                      ) : (
                        <span style={{ color: "#dc2626" }}>⚠ Difference must be exactly 4 years (currently {Number(newStudentData.passingYear) - Number(newStudentData.startYear)} years)</span>
                      )}
                    </div>

                    {/* 3. Current Year (Dropdown) & Semester (Dropdown 1-8) */}
                    <div className="form-grid-2" style={{ marginBottom: "12px" }}>
                      <div className="form-field">
                        <label>3. Current Year (Dropdown)</label>
                        <select
                          className="select-box"
                          style={{ width: "100%", marginTop: "6px" }}
                          value={newStudentData.currentYear}
                          onChange={(e) =>
                            setNewStudentData({
                              ...newStudentData,
                              currentYear: e.target.value
                            })
                          }
                          required
                        >
                          <option value="I">I Year (1st Year)</option>
                          <option value="II">II Year (2nd Year)</option>
                          <option value="III">III Year (3rd Year)</option>
                          <option value="IV">IV Year (4th Year)</option>
                        </select>
                      </div>
                      <div className="form-field">
                        <label>4. Semester (Dropdown 1-8)</label>
                        <select
                          className="select-box"
                          style={{ width: "100%", marginTop: "6px" }}
                          value={newStudentData.semesterNumber}
                          onChange={(e) =>
                            setNewStudentData({
                              ...newStudentData,
                              semesterNumber: Number(e.target.value)
                            })
                          }
                          required
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                            <option key={sem} value={sem}>
                              Semester {sem}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* 4. Section (Text input eg. A, B) & Room */}
                    <div className="form-grid-2">
                      <div className="form-field">
                        <label>5. Section (Text Input e.g. A, B)</label>
                        <input
                          type="text"
                          className="search-input-box"
                          placeholder="e.g. A or B"
                          maxLength={2}
                          value={newStudentData.sectionName}
                          onChange={(e) =>
                            setNewStudentData({
                              ...newStudentData,
                              sectionName: e.target.value.toUpperCase()
                            })
                          }
                          required
                        />
                      </div>
                      <div className="form-field">
                        <label>Lecture Hall / Room Number (Optional)</label>
                        <input
                          type="text"
                          className="search-input-box"
                          placeholder="e.g. 316"
                          value={newStudentData.roomNumber || ""}
                          onChange={(e) =>
                            setNewStudentData({
                              ...newStudentData,
                              roomNumber: e.target.value
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button type="button" className="btn-secondary" onClick={() => setShowStudentModal(false)}>
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        const diff = Number(newStudentData.passingYear) - Number(newStudentData.startYear);
                        if (diff !== 4) {
                          alert(`Year of passing (${newStudentData.passingYear}) must be exactly 4 years after year of started (${newStudentData.startYear}). Difference must be 4 years.`);
                          return;
                        }
                        if (!newStudentData.sectionName) {
                          alert("Please enter the target section letter (e.g. A or B).");
                          return;
                        }
                        setStudentModalStep(2);
                      }}
                    >
                      Next: Student Dossier →
                    </button>
                  </div>
                </div>
              )}

              {/* STEP 2: STUDENT IDENTITY & PERSONAL DOSSIER */}
              {studentModalStep === 2 && (
                <div className="modal-scroll-body">
                  {/* Step Summary Placement Banner */}
                  <div className="step-summary-banner">
                    <Building size={16} color="#713494" />
                    <span>
                      Enrolling into: <strong>Academic Year {newStudentData.academicYear}</strong> • Batch <strong>{newStudentData.startYear} - {newStudentData.passingYear}</strong> • Year <strong>{newStudentData.currentYear} (Sem {newStudentData.semesterNumber})</strong> • Section <strong>CSE-{newStudentData.sectionName}</strong>
                    </span>
                  </div>

                  {/* Roll Number & Name */}
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>Roll Number (e.g. 24AM1A0502)</label>
                      <input
                        type="text"
                        className="search-input-box"
                        placeholder="e.g. 24AM1A0502"
                        value={newStudentData.rollNumber}
                        onChange={(e) => {
                          const roll = e.target.value.toUpperCase();
                          setNewStudentData((prev) => ({
                            ...prev,
                            rollNumber: roll,
                            collegeEmail: (!prev.collegeEmail || prev.collegeEmail.endsWith("@svrec.ac.in")) ? (roll ? `${roll.toLowerCase()}@svrec.ac.in` : "") : prev.collegeEmail
                          }));
                        }}
                        required
                      />
                    </div>
                    <div className="form-field">
                      <label>Full Name of Student</label>
                      <input
                        type="text"
                        className="search-input-box"
                        placeholder="e.g. B. ANIL KUMAR"
                        value={newStudentData.name}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            name: e.target.value
                          })
                        }
                        required
                      />
                    </div>
                  </div>

                  {/* Gender & College Email */}
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>Gender</label>
                      <select
                        className="select-box"
                        style={{ width: "100%", marginTop: "6px" }}
                        value={newStudentData.gender}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            gender: e.target.value
                          })
                        }
                      >
                        <option value="M">Male (M)</option>
                        <option value="F">Female (F)</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div className="form-field">
                      <label>College Email</label>
                      <input
                        type="email"
                        className="search-input-box"
                        placeholder="e.g. 24am1a0502@svrec.ac.in"
                        value={newStudentData.collegeEmail}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            collegeEmail: e.target.value
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Student Phone & Parent Phone */}
                  <div className="form-grid-2">
                    <div className="form-field">
                      <label>Student Mobile Phone</label>
                      <input
                        type="text"
                        className="search-input-box"
                        placeholder="e.g. 9848011223"
                        value={newStudentData.phone}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            phone: e.target.value
                          })
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label>Parent Phone Number</label>
                      <input
                        type="text"
                        className="search-input-box"
                        placeholder="e.g. 9440011223"
                        value={newStudentData.parentPhone}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            parentPhone: e.target.value
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* DOB, Admission Year, Department */}
                  <div className="form-grid-3">
                    <div className="form-field">
                      <label>Date of Birth</label>
                      <input
                        type="date"
                        className="search-input-box"
                        value={newStudentData.dob}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            dob: e.target.value
                          })
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label>Admission Year</label>
                      <input
                        type="number"
                        className="search-input-box"
                        value={newStudentData.admissionYear}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            admissionYear: Number(e.target.value)
                          })
                        }
                      />
                    </div>
                    <div className="form-field">
                      <label>Department</label>
                      <input
                        type="text"
                        className="search-input-box"
                        value={newStudentData.department}
                        onChange={(e) =>
                          setNewStudentData({
                            ...newStudentData,
                            department: e.target.value.toUpperCase()
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-field">
                    <label>Profile Status</label>
                    <select
                      className="select-box"
                      style={{ width: "100%", marginTop: "6px" }}
                      value={newStudentData.profileStatus}
                      onChange={(e) =>
                        setNewStudentData({
                          ...newStudentData,
                          profileStatus: e.target.value
                        })
                      }
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="DETAINED">DETAINED</option>
                      <option value="TRANSFERRED">TRANSFERRED</option>
                      <option value="ALUMNI">ALUMNI</option>
                    </select>
                  </div>

                  <div className="modal-footer">
                    <button type="button" className="btn-secondary" onClick={() => setStudentModalStep(1)}>
                      ← Previous: Coordinates
                    </button>
                    <button type="submit" className="btn-primary" disabled={loading}>
                      {loading ? "Registering..." : "Register & Enroll Student ✓"}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT SECTION */}
      {showEditSectionModal && editingSection && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "540px" }}>
            <div className="modal-header">
              <h3>Edit Section: CSE-{editingSection.sectionName}</h3>
              <button className="modal-close" onClick={() => setShowEditSectionModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateSection}>
              <label>Academic Year</label>
              <select
                className="select-box"
                style={{ width: "100%", marginTop: "6px" }}
                value={editingSection.academicYearId || ""}
                onChange={(e) => setEditingSection({ ...editingSection, academicYearId: e.target.value })}
                required
              >
                {academicYears.map((ay) => (
                  <option key={ay._id} value={ay._id}>
                    {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                  </option>
                ))}
              </select>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginTop: "12px" }}>
                <div>
                  <label>Year Number</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={editingSection.yearNumber || 3}
                    onChange={(e) => setEditingSection({ ...editingSection, yearNumber: Number(e.target.value) })}
                  >
                    <option value={1}>1st Year</option>
                    <option value={2}>2nd Year</option>
                    <option value={3}>3rd Year</option>
                    <option value={4}>4th Year</option>
                  </select>
                </div>
                <div>
                  <label>Semester Number</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={editingSection.semesterNumber || 5}
                    onChange={(e) => setEditingSection({ ...editingSection, semesterNumber: Number(e.target.value) })}
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                      <option key={s} value={s}>Semester {s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginTop: "12px" }}>
                <div>
                  <label>Section Letter</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingSection.sectionName}
                    onChange={(e) => setEditingSection({ ...editingSection, sectionName: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
                <div>
                  <label>Lecture Hall</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingSection.lectureHall || ""}
                    onChange={(e) => setEditingSection({ ...editingSection, lectureHall: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: "12px" }}>
                <label>Class Teacher (extracted from timetable)</label>
                <select
                  className="select-box"
                  style={{ width: "100%", marginTop: "6px" }}
                  value={editingSection.classTeacherFacultyId || ""}
                  onChange={(e) => setEditingSection({ ...editingSection, classTeacherFacultyId: e.target.value || null })}
                >
                  <option value="">-- No Class Teacher Assigned --</option>
                  {allFaculty.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.name} ({f.facultyCode}) - {f.designation}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-footer" style={{ marginTop: "20px" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowEditSectionModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT FACULTY */}
      {showEditFacultyModal && editingFaculty && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "540px" }}>
            <div className="modal-header">
              <h3>Edit Faculty: {editingFaculty.name}</h3>
              <button className="modal-close" onClick={() => setShowEditFacultyModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateFaculty}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "14px" }}>
                <div>
                  <label>Short Code</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingFaculty.facultyCode}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, facultyCode: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
                <div>
                  <label>Full Name</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingFaculty.name}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginTop: "12px" }}>
                <div>
                  <label>Designation</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingFaculty.designation}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, designation: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>Department</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingFaculty.department}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, department: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: "12px" }}>
                <label>College Email</label>
                <input
                  type="email"
                  className="search-input-box"
                  value={editingFaculty.collegeEmail}
                  onChange={(e) => setEditingFaculty({ ...editingFaculty, collegeEmail: e.target.value })}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginTop: "12px" }}>
                <div>
                  <label>Phone Number</label>
                  <input
                    type="text"
                    className="search-input-box"
                    value={editingFaculty.phone || ""}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label>Status</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={editingFaculty.status || "ACTIVE"}
                    onChange={(e) => setEditingFaculty({ ...editingFaculty, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="RELIEVED">RELIEVED</option>
                  </select>
                </div>
              </div>

              <div className="modal-footer" style={{ marginTop: "20px" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowEditFacultyModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Faculty Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT STUDENT */}
      {showEditStudentModal && editingStudent && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "580px" }}>
            <div className="modal-header">
              <h3>Edit Student: {editingStudent.rollNumber}</h3>
              <button className="modal-close" onClick={() => setShowEditStudentModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleUpdateStudent} style={{ display: "flex", flexDirection: "column", flex: "1 1 auto", minHeight: 0 }}>
              <div className="modal-scroll-body">
                <div className="form-grid-2">
                  <div className="form-field">
                    <label>Roll Number</label>
                    <input
                      type="text"
                      className="search-input-box"
                      value={editingStudent.rollNumber}
                      onChange={(e) => setEditingStudent({ ...editingStudent, rollNumber: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="form-field">
                    <label>Student Full Name</label>
                    <input
                      type="text"
                      className="search-input-box"
                      value={editingStudent.name}
                      onChange={(e) => setEditingStudent({ ...editingStudent, name: e.target.value })}
                      required
                    />
                  </div>
                </div>

                {/* Academic Section Re-enrollment */}
                <div className="form-field">
                  <label>Academic Section & Lecture Hall</label>
                  <select
                    className="select-box"
                    style={{ width: "100%", marginTop: "6px" }}
                    value={editingStudent.sectionId || ""}
                    onChange={(e) => {
                      const sec = sections.find((s) => s._id === e.target.value);
                      setEditingStudent({
                        ...editingStudent,
                        sectionId: e.target.value,
                        semesterNumber: sec?.semesterNumber || editingStudent.semesterNumber,
                        academicYearId: sec?.academicYearId?._id || sec?.academicYearId || editingStudent.academicYearId
                      });
                    }}
                  >
                    <option value="">-- Keep Current Section --</option>
                    {sections.map((s) => (
                      <option key={s._id} value={s._id}>
                        Sem {s.semesterNumber} • Section CSE-{s.sectionName} (Hall {s.lectureHall || "316"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>Gender</label>
                    <select
                      className="select-box"
                      style={{ width: "100%", marginTop: "6px" }}
                      value={editingStudent.gender || "M"}
                      onChange={(e) => setEditingStudent({ ...editingStudent, gender: e.target.value })}
                    >
                      <option value="M">Male (M)</option>
                      <option value="F">Female (F)</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label>Profile Status</label>
                    <select
                      className="select-box"
                      style={{ width: "100%", marginTop: "6px" }}
                      value={editingStudent.profileStatus || "ACTIVE"}
                      onChange={(e) => setEditingStudent({ ...editingStudent, profileStatus: e.target.value })}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="DETAINED">DETAINED</option>
                      <option value="TRANSFERRED">TRANSFERRED</option>
                      <option value="ALUMNI">ALUMNI</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>College Email</label>
                    <input
                      type="email"
                      className="search-input-box"
                      value={editingStudent.collegeEmail || ""}
                      onChange={(e) => setEditingStudent({ ...editingStudent, collegeEmail: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Student Phone</label>
                    <input
                      type="text"
                      className="search-input-box"
                      value={editingStudent.phone || ""}
                      onChange={(e) => setEditingStudent({ ...editingStudent, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>Parent Phone</label>
                    <input
                      type="text"
                      className="search-input-box"
                      value={editingStudent.parentPhone || ""}
                      onChange={(e) => setEditingStudent({ ...editingStudent, parentPhone: e.target.value })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Date of Birth</label>
                    <input
                      type="date"
                      className="search-input-box"
                      value={editingStudent.dob || ""}
                      onChange={(e) => setEditingStudent({ ...editingStudent, dob: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-field">
                    <label>Admission Year</label>
                    <input
                      type="number"
                      className="search-input-box"
                      value={editingStudent.admissionYear || 2024}
                      onChange={(e) => setEditingStudent({ ...editingStudent, admissionYear: Number(e.target.value) })}
                    />
                  </div>
                  <div className="form-field">
                    <label>Department</label>
                    <input
                      type="text"
                      className="search-input-box"
                      value={editingStudent.department || "CSE"}
                      onChange={(e) => setEditingStudent({ ...editingStudent, department: e.target.value.toUpperCase() })}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer" style={{ marginTop: "16px" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowEditStudentModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Student Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD ACADEMIC YEAR */}
      {showAddYearModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "480px" }}>
            <div className="modal-header">
              <h3>Add New Academic Year</h3>
              <button className="modal-close" onClick={() => setShowAddYearModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateAcademicYear}>
              <label>Academic Year Label (e.g. 2027-28)</label>
              <input
                type="text"
                className="search-input-box"
                placeholder="e.g. 2027-28"
                value={newYearData.yearLabel}
                onChange={(e) => setNewYearData({ ...newYearData, yearLabel: e.target.value })}
                required
              />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px", marginTop: "12px" }}>
                <div>
                  <label>Start Date</label>
                  <input
                    type="date"
                    className="search-input-box"
                    value={newYearData.startDate}
                    onChange={(e) => setNewYearData({ ...newYearData, startDate: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label>End Date</label>
                  <input
                    type="date"
                    className="search-input-box"
                    value={newYearData.endDate}
                    onChange={(e) => setNewYearData({ ...newYearData, endDate: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ marginTop: "14px", display: "flex", alignItems: "center", gap: "8px" }}>
                <input
                  type="checkbox"
                  id="isYearActive"
                  checked={newYearData.isActive}
                  onChange={(e) => setNewYearData({ ...newYearData, isActive: e.target.checked })}
                />
                <label htmlFor="isYearActive" style={{ cursor: "pointer", fontSize: "13px" }}>
                  Set as Current Active Academic Year
                </label>
              </div>

              <div className="modal-footer" style={{ marginTop: "20px" }}>
                <button type="button" className="btn-secondary" onClick={() => setShowAddYearModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Create Academic Year
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UNIVERSAL DESTRUCTIVE CASCADE DELETE CONFIRMATION */}
      {deleteModal.isOpen && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "520px" }}>
            <div className="modal-header" style={{ borderBottom: "1px solid #fee2e2" }}>
              <h3 style={{ color: "#9f1239", display: "flex", alignItems: "center", gap: "8px" }}>
                <AlertTriangle size={22} color="#e11d48" />
                {deleteModal.title}
              </h3>
              <button
                className="modal-close"
                onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                disabled={deleteModal.isProcessing}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ padding: "16px 0" }}>
              <div className="danger-warning-banner">
                <AlertCircle size={24} color="#e11d48" style={{ flexShrink: 0, marginTop: "2px" }} />
                <div className="danger-warning-text">
                  <h4>Destructive Cascade Deletion</h4>
                  <p>{deleteModal.warningDetails}</p>
                </div>
              </div>

              <p style={{ fontSize: "14px", color: "#334155", margin: "10px 0" }}>
                Target: <strong>{deleteModal.itemName}</strong>
              </p>
              <p style={{ fontSize: "13px", color: "#64748b" }}>
                This operation is permanent. The selected {deleteModal.itemType.toLowerCase()} and ALL linked records across all modules will be completely erased.
              </p>
            </div>

            <div className="modal-footer" style={{ borderTop: "1px solid #fee2e2", paddingTop: "14px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setDeleteModal({ ...deleteModal, isOpen: false })}
                disabled={deleteModal.isProcessing}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger-confirm"
                disabled={deleteModal.isProcessing}
                onClick={async () => {
                  try {
                    setDeleteModal((prev) => ({ ...prev, isProcessing: true }));
                    await deleteModal.onConfirm();
                    setDeleteModal({ isOpen: false, title: "", itemName: "", itemType: "", warningDetails: "", onConfirm: null, isProcessing: false });
                  } catch (err) {
                    alert(err.response?.data?.message || "Failed to complete deletion");
                    setDeleteModal((prev) => ({ ...prev, isProcessing: false }));
                  }
                }}
              >
                <Trash2 size={16} />
                {deleteModal.isProcessing ? "Deleting Everything..." : "Yes, Must Delete Everything"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: UPLOAD TIMETABLE */}
      {showTimetableUploadModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "600px", width: "95%" }}>
            <div className="modal-header">
              <h3>Upload Section Timetable</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => {
                  setShowTimetableUploadModal(false);
                  setTimetableFile(null);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUploadTimetableFile}>
              {/* Flexible Option Selectors: Academic Year, Year, Semester, Section */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "14px", marginBottom: "20px" }}>
                {/* 1. Academic Year */}
                <div style={{ flex: "1 1 220px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151", display: "block", marginBottom: "6px" }}>
                    1. Academic Year
                  </label>
                  <select
                    className="select-box"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px" }}
                    value={uploadTimetableYearId}
                    onChange={(e) => setUploadTimetableYearId(e.target.value)}
                  >
                    {academicYears.map((ay) => (
                      <option key={ay._id} value={ay._id}>
                        {ay.yearLabel} {ay.isActive ? "(Active)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. Year (Current Year: I, II, III, IV) */}
                <div style={{ flex: "1 1 220px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151", display: "block", marginBottom: "6px" }}>
                    2. Year (I, II, III, IV)
                  </label>
                  <select
                    className="select-box"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px" }}
                    value={uploadTimetableCurrentYear}
                    onChange={(e) => {
                      const yr = e.target.value;
                      setUploadTimetableCurrentYear(yr);
                      const defaultSem = yr === "I" ? "1" : yr === "II" ? "3" : yr === "III" ? "5" : "7";
                      setUploadTimetableSem(defaultSem);
                    }}
                    required
                  >
                    <option value="I">I Year (1st Year)</option>
                    <option value="II">II Year (2nd Year)</option>
                    <option value="III">III Year (3rd Year)</option>
                    <option value="IV">IV Year (4th Year)</option>
                  </select>
                </div>

                {/* 3. Semester (1 - 8) */}
                <div style={{ flex: "1 1 220px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151", display: "block", marginBottom: "6px" }}>
                    3. Semester (1 - 8)
                  </label>
                  <select
                    className="select-box"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px" }}
                    value={uploadTimetableSem}
                    onChange={(e) => setUploadTimetableSem(e.target.value)}
                    required
                  >
                    <option value="1">Semester 1 (I Year)</option>
                    <option value="2">Semester 2 (I Year)</option>
                    <option value="3">Semester 3 (II Year)</option>
                    <option value="4">Semester 4 (II Year)</option>
                    <option value="5">Semester 5 (III Year)</option>
                    <option value="6">Semester 6 (III Year)</option>
                    <option value="7">Semester 7 (IV Year)</option>
                    <option value="8">Semester 8 (IV Year)</option>
                  </select>
                </div>

                {/* 4. Section (A, B, C, D, E or Custom) */}
                <div style={{ flex: "1 1 220px" }}>
                  <label style={{ fontSize: "12px", fontWeight: 700, color: "#374151", display: "block", marginBottom: "6px" }}>
                    4. Section (A, B, C...)
                  </label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <select
                      className="select-box"
                      style={{ flex: 1, padding: "9px 12px", borderRadius: "8px" }}
                      value={["A", "B", "C", "D", "E"].includes(uploadTimetableSection) ? uploadTimetableSection : "OTHER"}
                      onChange={(e) => {
                        if (e.target.value !== "OTHER") {
                          setUploadTimetableSection(e.target.value);
                        } else {
                          setUploadTimetableSection("");
                        }
                      }}
                    >
                      <option value="A">Section A ({sectionCounts.A || 65})</option>
                      <option value="B">Section B ({sectionCounts.B || 62})</option>
                      <option value="C">Section C ({sectionCounts.C || 64})</option>
                      <option value="D">Section D ({sectionCounts.D || 72})</option>
                      <option value="E">Section E ({sectionCounts.E || 72})</option>
                      <option value="OTHER">Custom Section...</option>
                    </select>
                    {!["A", "B", "C", "D", "E"].includes(uploadTimetableSection) && (
                      <input
                        type="text"
                        className="input-box"
                        style={{ width: "90px", padding: "8px 10px", borderRadius: "8px", textTransform: "uppercase", fontWeight: 600 }}
                        placeholder="e.g. F"
                        value={uploadTimetableSection}
                        onChange={(e) => setUploadTimetableSection(e.target.value.toUpperCase())}
                        maxLength={5}
                        autoFocus
                        required
                      />
                    )}
                  </div>
                </div>
              </div>

              <label>Timetable Document (PDF, Word, or Excel)</label>
              <div
                className="dropzone-area"
                onClick={() => timetableFileInputRef.current?.click()}
                style={{
                  border: "2px dashed #ded8e3",
                  borderRadius: "12px",
                  padding: "24px",
                  textAlign: "center",
                  cursor: "pointer",
                  marginTop: "8px",
                  background: timetableFile ? "#fdfaff" : "#faf7fc"
                }}
              >
                <input
                  type="file"
                  ref={timetableFileInputRef}
                  style={{ display: "none" }}
                  accept=".pdf,.docx,.doc,.xlsx,.xls"
                  onChange={(e) => {
                    if (e.target.files?.[0]) setTimetableFile(e.target.files[0]);
                  }}
                />
                <FileUp size={36} color="#713494" style={{ margin: "0 auto 10px" }} />
                {timetableFile ? (
                  <div>
                    <strong style={{ color: "#713494", display: "block" }}>{timetableFile.name}</strong>
                    <span style={{ fontSize: "12px", color: "#666" }}>
                      ({(timetableFile.size / 1024).toFixed(1)} KB) - Click to change
                    </span>
                  </div>
                ) : (
                  <div>
                    <strong>Choose a file or drag & drop here</strong>
                    <p style={{ fontSize: "12px", color: "#777", marginTop: "4px" }}>
                      Supports official SVREC PDF timetables (e.g. <code>3-1 timetable- CSE A.pdf</code>), Word, or Excel
                    </p>
                  </div>
                )}
              </div>

              <div className="modal-footer" style={{ marginTop: "24px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowTimetableUploadModal(false);
                    setTimetableFile(null);
                  }}
                  disabled={timetableLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={!timetableFile || timetableLoading}
                >
                  {timetableLoading ? "Extracting Schedule..." : "Upload & Parse Timetable"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAKE PERIOD ATTENDANCE */}
      {showAttendanceModal && activeAttendanceClass && (
        <div className="modal-backdrop">
          <div className="modal-card wide" style={{ maxWidth: "800px", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
            <div className="modal-header">
              <div>
                <h3>
                  <CheckCircle2 size={20} color="#713494" style={{ verticalAlign: "middle", marginRight: "8px" }} />
                  Period {activeAttendanceClass.periodNumber} Attendance — Section CSE-{activeAttendanceClass.section?.sectionName}
                </h3>
                <p style={{ fontSize: "13px", color: "#666", margin: "4px 0 0" }}>
                  {activeAttendanceClass.subject?.subjectCode} — {activeAttendanceClass.subject?.subjectName} | Timing: <strong>{activeAttendanceClass.timing}</strong> | Date: <strong>{attendanceDate}</strong>
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => {
                  setShowAttendanceModal(false);
                  setActiveAttendanceClass(null);
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Top Stats Bar with Live Counts and Quick Toggles */}
            <div className="attendance-stats-bar">
              <div className="stats-counter-group">
                <span className="stat-chip total">
                  Enrolled: <strong>{attendanceRoster.length}</strong>
                </span>
                <span className="stat-chip present">
                  Present: <strong>{attendanceRoster.length - absentStudentIds.length}</strong>
                </span>
                <span className="stat-chip absent">
                  Absent: <strong>{absentStudentIds.length}</strong>
                </span>
              </div>

              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "11px", padding: "4px 10px" }}
                  onClick={handleMarkAllPresent}
                >
                  <UserCheck size={13} /> Mark All Present
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: "11px", padding: "4px 10px", color: "#b91c1c" }}
                  onClick={handleMarkAllAbsent}
                >
                  <UserX size={13} /> Mark All Absent
                </button>
              </div>
            </div>

            {/* Search Input for fast roster filtering */}
            <div style={{ marginBottom: "10px" }}>
              <input
                type="text"
                className="search-input-box"
                placeholder="Filter roster by roll number or student name..."
                value={attendanceSearchQuery}
                onChange={(e) => setAttendanceSearchQuery(e.target.value)}
              />
            </div>

            {/* Instruction alert */}
            <div style={{ background: "#f8fdf9", border: "1px solid #bbf7d0", padding: "8px 12px", borderRadius: "8px", fontSize: "12px", color: "#166534", marginBottom: "10px" }}>
              <strong>Instruction:</strong> All students are default marked <strong>PRESENT</strong>. Click on any student row or status button to toggle them <strong>ABSENT</strong>.
            </div>

            {/* Scrollable Roster Table */}
            <div style={{ overflowY: "auto", flex: "1 1 auto", maxHeight: "400px", border: "1px solid #eedef5", borderRadius: "8px" }}>
              <table className="roster-marking-table">
                <thead>
                  <tr>
                    <th style={{ width: "60px" }}>S.No.</th>
                    <th style={{ width: "160px" }}>Roll Number</th>
                    <th>Student Name</th>
                    <th style={{ width: "80px" }}>Gender</th>
                    <th style={{ width: "130px", textAlign: "center" }}>Status Action</th>
                  </tr>
                </thead>
                <tbody>
                  {attendanceRoster
                    .filter((st) => {
                      if (!attendanceSearchQuery.trim()) return true;
                      const q = attendanceSearchQuery.toLowerCase();
                      return st.rollNumber?.toLowerCase().includes(q) || st.name?.toLowerCase().includes(q);
                    })
                    .map((student, idx) => {
                      const studentKey = student.studentId || student._id;
                      const isAbsent = absentStudentIds.includes(studentKey);
                      return (
                        <tr
                          key={studentKey}
                          className={isAbsent ? "absent-row" : ""}
                          onClick={() => toggleStudentAbsent(studentKey)}
                          style={{ cursor: "pointer" }}
                        >
                          <td>{idx + 1}</td>
                          <td><strong>{student.rollNumber}</strong></td>
                          <td>{student.name}</td>
                          <td>{student.gender || "M"}</td>
                          <td style={{ textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className={`attendance-toggle-btn ${isAbsent ? "absent" : "present"}`}
                              onClick={() => toggleStudentAbsent(studentKey)}
                            >
                              {isAbsent ? "ABSENT" : "PRESENT"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>

            {/* Modal Footer with Confirmation Notice */}
            <div className="modal-footer" style={{ marginTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "#666" }}>
                ⚠️ Submission is final and creates an indelible audit record.
              </span>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowAttendanceModal(false);
                    setActiveAttendanceClass(null);
                  }}
                  disabled={attendanceSubmitting}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={handleSubmitAttendance}
                  disabled={attendanceSubmitting}
                >
                  {attendanceSubmitting ? "Locking Attendance..." : "Confirm & Lock Attendance"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: VIEW SUBMITTED ATTENDANCE RECORD */}
      {showAttendanceViewModal && selectedSessionDetail && (
        <div className="modal-backdrop">
          <div className="modal-card wide" style={{ maxWidth: "750px", maxHeight: "90vh", display: "flex", flexDirection: "column" }}>
            <div className="modal-header">
              <div>
                <h3>
                  <FileCheck size={20} color="#16a34a" style={{ verticalAlign: "middle", marginRight: "8px" }} />
                  Official Attendance Record (Locked)
                </h3>
                <p style={{ fontSize: "13px", color: "#666", margin: "4px 0 0" }}>
                  Section CSE-{selectedSessionDetail.session?.sectionId?.sectionName} | Period {selectedSessionDetail.session?.periodNumber} | {selectedSessionDetail.session?.subjectId?.courseCode} - {selectedSessionDetail.session?.subjectId?.courseTitle}
                </p>
              </div>
              <button
                type="button"
                className="modal-close"
                onClick={() => {
                  setShowAttendanceViewModal(false);
                  setSelectedSessionDetail(null);
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="attendance-stats-bar">
              <div className="stats-counter-group">
                <span className="stat-chip total">
                  Enrolled: <strong>{selectedSessionDetail.session?.totalEnrolled}</strong>
                </span>
                <span className="stat-chip present">
                  Present: <strong>{selectedSessionDetail.session?.totalPresent}</strong>
                </span>
                <span className="stat-chip absent">
                  Absent: <strong>{selectedSessionDetail.session?.totalAbsent}</strong>
                </span>
              </div>
              <span className="status-badge active">LOCKED & AUDITED</span>
            </div>

            <div style={{ fontSize: "12px", color: "#666", marginBottom: "12px" }}>
              Marked by Faculty: <strong>{selectedSessionDetail.session?.facultyId?.name} ({selectedSessionDetail.session?.facultyId?.facultyCode})</strong> | Submitted at: <strong>{new Date(selectedSessionDetail.session?.submittedAt).toLocaleString()}</strong>
            </div>

            <div style={{ overflowY: "auto", flex: "1 1 auto", maxHeight: "400px", border: "1px solid #eedef5", borderRadius: "8px" }}>
              <table className="roster-marking-table">
                <thead>
                  <tr>
                    <th style={{ width: "60px" }}>S.No.</th>
                    <th style={{ width: "160px" }}>Roll Number</th>
                    <th>Student Name</th>
                    <th style={{ width: "120px", textAlign: "center" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSessionDetail.entries?.map((entry, idx) => (
                    <tr key={entry._id} className={entry.status === "ABSENT" ? "absent-row" : ""}>
                      <td>{idx + 1}</td>
                      <td><strong>{entry.studentId?.rollNumber}</strong></td>
                      <td>{entry.studentId?.name}</td>
                      <td style={{ textAlign: "center" }}>
                        <span className={`status-badge ${entry.status === "PRESENT" ? "active" : "danger"}`}>
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="modal-footer" style={{ marginTop: "16px" }}>
              <button
                type="button"
                className="btn-primary"
                onClick={() => {
                  setShowAttendanceViewModal(false);
                  setSelectedSessionDetail(null);
                }}
              >
                Close Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UNIVERSAL CHANGE PASSWORD MODAL (HOD / FACULTY / STUDENTS) */}
      {showUniversalPasswordModal && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: "480px" }}>
            <div className="modal-header">
              <h3>
                <LockKeyhole size={18} style={{ verticalAlign: "middle", marginRight: "8px", color: "#713494" }} />
                Change Account Password
              </h3>
              <button
                className="modal-close"
                onClick={() => {
                  setShowUniversalPasswordModal(false);
                  setChangePasswordMsg({ text: "", type: "" });
                }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUniversalChangePassword}>
              <p style={{ fontSize: "13px", color: "#666", marginBottom: "16px" }}>
                Update your security credentials for <strong>{user?.email}</strong>.
              </p>

              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label>Current Password</label>
                <div className="input-wrapper" style={{ position: "relative" }}>
                  <LockKeyhole size={16} />
                  <input
                    type={showChangePasswordCurrent ? "text" : "password"}
                    placeholder="Enter current password"
                    value={changePasswordCurrent}
                    onChange={(e) => {
                      setChangePasswordCurrent(e.target.value);
                      setChangePasswordMsg({ text: "", type: "" });
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowChangePasswordCurrent(!showChangePasswordCurrent)}
                    style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#777" }}
                  >
                    {showChangePasswordCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: "14px" }}>
                <label>New Password</label>
                <div className="input-wrapper" style={{ position: "relative" }}>
                  <LockKeyhole size={16} />
                  <input
                    type={showChangePasswordNew ? "text" : "password"}
                    placeholder="Enter new password (min. 6 characters)"
                    value={changePasswordNew}
                    onChange={(e) => {
                      setChangePasswordNew(e.target.value);
                      setChangePasswordMsg({ text: "", type: "" });
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowChangePasswordNew(!showChangePasswordNew)}
                    style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#777" }}
                  >
                    {showChangePasswordNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div className="form-field" style={{ marginBottom: "16px" }}>
                <label>Confirm New Password</label>
                <div className="input-wrapper" style={{ position: "relative" }}>
                  <LockKeyhole size={16} />
                  <input
                    type={showChangePasswordConfirm ? "text" : "password"}
                    placeholder="Re-enter new password"
                    value={changePasswordConfirm}
                    onChange={(e) => {
                      setChangePasswordConfirm(e.target.value);
                      setChangePasswordMsg({ text: "", type: "" });
                    }}
                    required
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowChangePasswordConfirm(!showChangePasswordConfirm)}
                    style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "#777" }}
                  >
                    {showChangePasswordConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {changePasswordMsg.text && (
                <div
                  className={`form-message ${changePasswordMsg.type}`}
                  style={{
                    padding: "10px 14px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    marginBottom: "16px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    background: changePasswordMsg.type === "success" ? "#dcfce7" : "#fee2e2",
                    color: changePasswordMsg.type === "success" ? "#166534" : "#991b1b",
                    border: `1px solid ${changePasswordMsg.type === "success" ? "#bbf7d0" : "#fecaca"}`
                  }}
                >
                  {changePasswordMsg.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                  {changePasswordMsg.text}
                </div>
              )}

              <div className="modal-footer" style={{ marginTop: "18px" }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setShowUniversalPasswordModal(false);
                    setChangePasswordMsg({ text: "", type: "" });
                  }}
                  disabled={changePasswordLoading}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={changePasswordLoading}
                >
                  {changePasswordLoading ? "Updating Password..." : "Change Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

