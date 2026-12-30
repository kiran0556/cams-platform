const fs = require("fs");
const path = require("path");
const { PDFParse } = require("pdf-parse");
const mammoth = require("mammoth");
const XLSX = require("xlsx");
const Timetable = require("../models/Timetable");
const Faculty = require("../models/Faculty");
const Subject = require("../models/Subject");
const Section = require("../models/Section");
const AcademicYear = require("../models/AcademicYear");

const STANDARD_PERIODS = [
  { periodNumber: 1, startTime: "09:30", endTime: "10:20", isBreak: false },
  { periodNumber: 2, startTime: "10:20", endTime: "11:10", isBreak: false },
  { periodNumber: 0, startTime: "11:10", endTime: "11:30", isBreak: true }, // Tea Break
  { periodNumber: 3, startTime: "11:30", endTime: "12:20", isBreak: false },
  { periodNumber: 4, startTime: "12:20", endTime: "13:10", isBreak: false },
  { periodNumber: 0, startTime: "13:10", endTime: "14:00", isBreak: true }, // Lunch Break
  { periodNumber: 5, startTime: "14:00", endTime: "14:50", isBreak: false },
  { periodNumber: 6, startTime: "14:50", endTime: "15:40", isBreak: false },
  { periodNumber: 7, startTime: "15:40", endTime: "16:30", isBreak: false }
];

const STANDARD_ACRONYM_TO_CODE = {
  AI: "24AI3001",
  CNIP: "24CS5001",
  ATCD: "24CS5002",
  IQAT: "24CS5003",
  MPMC: "24EC5003",
  ESPS: "24EE5006",
  "AI - LAB": "24CS5010",
  "AI-LAB": "24CS5010",
  "AI LAB": "24CS5010",
  "CNIP - LAB": "24CS5011",
  "CNIP–LAB": "24CS5011",
  "CNIP LAB": "24CS5011",
  "FSD - II LAB": "24CS5012",
  "FSD–II LAB": "24CS5012",
  "FSD II LAB": "24CS5012",
  "TINKERING - LAB": "24ME5013",
  "TINKERING–LAB": "24ME5013",
  "TINKERING LAB": "24ME5013",
  CRT: "CRT",
  "CRT CLASS": "CRT",
  MENTOR: "MENTOR",
  SPORTS: "SPORTS",
  LIBRARY: "LIBRARY"
};

/**
 * Ensure non-credit / institutional subjects exist in DB so foreign keys resolve cleanly
 */
async function ensureAuxiliarySubjects() {
  const auxSubjects = [
    { courseCode: "CRT", courseTitle: "Campus Recruitment Training (CRT)", type: "CRT", credits: 0 },
    { courseCode: "MENTOR", courseTitle: "Mentorship Session", type: "MANDATORY_NON_CREDIT", credits: 0 },
    { courseCode: "SPORTS", courseTitle: "Sports & Physical Education", type: "MANDATORY_NON_CREDIT", credits: 0 },
    { courseCode: "LIBRARY", courseTitle: "Library Hour", type: "MANDATORY_NON_CREDIT", credits: 0 }
  ];

  for (const aux of auxSubjects) {
    const exists = await Subject.findOne({ courseCode: aux.courseCode });
    if (!exists) {
      await Subject.create({
        courseCode: aux.courseCode,
        courseTitle: aux.courseTitle,
        type: aux.type,
        credits: aux.credits,
        hoursRequired: 2,
        status: "ACTIVE"
      });
    }
  }
}

/**
 * Extract raw text from supported document types
 */
async function extractRawDocumentText(filePath, fileExt) {
  const ext = fileExt.toLowerCase();

  if (ext === ".pdf") {
    const data = fs.readFileSync(filePath);
    const parser = new PDFParse({ data });
    await parser.load();
    const result = await parser.getText();
    return result.text || "";
  }

  if (ext === ".docx" || ext === ".doc") {
    const result = await mammoth.extractRawText({ path: filePath });
    return result.value || "";
  }

  if (ext === ".xlsx" || ext === ".xls") {
    const workbook = XLSX.readFile(filePath);
    let fullText = "";
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 });
      rows.forEach(r => {
        fullText += r.filter(Boolean).join(" ") + "\n";
      });
    }
    return fullText;
  }

  throw new Error(`Unsupported document extension: ${fileExt}`);
}

/**
 * Parse structured timetable details from extracted document text
 */
async function parseTimetableDocument({
  filePath,
  originalFilename,
  fileSize,
  sectionId,
  academicYearId,
  userId
}) {
  await ensureAuxiliarySubjects();

  const fileExt = path.extname(originalFilename).toLowerCase();
  let fileType = "PDF";
  if ([".docx", ".doc"].includes(fileExt)) fileType = "WORD";
  if ([".xlsx", ".xls"].includes(fileExt)) fileType = "EXCEL";

  const rawText = await extractRawDocumentText(filePath, fileExt);

  // Load section and academic year
  const section = await Section.findById(sectionId);
  if (!section) throw new Error("Target academic section not found.");

  let academicYear = null;
  if (academicYearId) {
    academicYear = await AcademicYear.findById(academicYearId);
  } else {
    academicYear = await AcademicYear.findById(section.academicYearId);
  }
  if (!academicYear) throw new Error("Academic Year not found.");

  // Extract Metadata
  const commencementMatch = rawText.match(
    /(?:COMMENCEMENT OF INSTRUCTION|w\.e\.f\.)\s*[:\.]?\s*(\d{2}[–-]\d{2}[–-]\d{4})/i
  );
  const closureMatch = rawText.match(
    /CLOSURE OF INSTRUCTION\s*[:\.]?\s*(\d{2}[–-]\d{2}[–-]\d{4})/i
  );
  const hallMatch = rawText.match(/Lecture Hall\s*:\s*([^\n\r]+)/i);

  const parseDateStr = str => {
    if (!str) return null;
    const parts = str.split(/[–-]/);
    if (parts.length === 3) {
      return new Date(parts[2], parseInt(parts[1], 10) - 1, parts[0]);
    }
    return null;
  };

  const effectiveFrom =
    parseDateStr(commencementMatch ? commencementMatch[1] : null) ||
    academicYear.startDate ||
    new Date();

  const instructionClosure =
    parseDateStr(closureMatch ? closureMatch[1] : null) ||
    academicYear.endDate ||
    null;

  const lectureHall = hallMatch ? hallMatch[1].trim() : section.lectureHall || "316";

  // Pre-fetch all faculty and subjects for fast lookups
  const allFaculty = await Faculty.find({ status: "ACTIVE" });
  const allSubjects = await Subject.find({ status: "ACTIVE" });

  const facultyByCode = new Map();
  allFaculty.forEach(f => facultyByCode.set(f.facultyCode.toUpperCase(), f));

  const subjectByCode = new Map();
  allSubjects.forEach(s => subjectByCode.set(s.courseCode.toUpperCase(), s));

  // Extract courses table from bottom of document
  const extractedCourses = [];
  const lines = rawText.split("\n").map(l => l.trim()).filter(Boolean);
  const courseHeaderIdx = lines.findIndex(l => /Course Code/i.test(l));

  if (courseHeaderIdx !== -1) {
    for (let i = courseHeaderIdx + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/TOTAL/i.test(line) || /-- \d+ of \d+ --/i.test(line)) break;

      const courseMatch = line.match(
        /^([0-9A-Z]{8})\s+(.+?)\s+([0-9.]+)\s+([A-Z]{2,5})\s+(.+?)\s+(\d+)\s+(\d+)$/
      );
      if (courseMatch) {
        extractedCourses.push({
          code: courseMatch[1].trim(),
          title: courseMatch[2].trim(),
          credits: parseFloat(courseMatch[3]),
          facultyCode: courseMatch[4].trim(),
          facultyName: courseMatch[5].trim(),
          hoursAllotted: parseInt(courseMatch[7], 10)
        });
      } else {
        const altMatch = line.match(/^(.+?)\s+([A-Z]{2,5})\s+(.+?)\s+(\d+)\s+(\d+)$/);
        if (altMatch && !/Library|Sports/i.test(altMatch[1])) {
          extractedCourses.push({
            code: altMatch[1].trim().toUpperCase().replace(/\s+/g, "_"),
            title: altMatch[1].trim(),
            credits: 0,
            facultyCode: altMatch[2].trim(),
            facultyName: altMatch[3].trim(),
            hoursAllotted: parseInt(altMatch[5], 10)
          });
        }
      }
    }
  }

  // Parse Days and Grid Cells
  const daysOfWeek = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const grid = [];
  const warnings = [];

  // Parse day blocks
  const daySlices = {};
  for (let i = 0; i < daysOfWeek.length; i++) {
    const curDay = daysOfWeek[i];
    const nextBoundary = daysOfWeek[i + 1] || "Course Code";
    const startIdx = rawText.indexOf(curDay);
    const endIdx = rawText.indexOf(nextBoundary, startIdx + 3);
    if (startIdx !== -1 && endIdx !== -1) {
      daySlices[curDay] = rawText.substring(startIdx + 3, endIdx);
    }
  }

  for (const day of daysOfWeek) {
    const dayText = daySlices[day] || "";
    const STANDALONE_SLOTS = new Set(["SPORTS", "LIBRARY", "MENTOR"]);

    // 1. Flatten day slice and tokenize left-to-right so "(KLN) SPORTS MENTOR (MVR) LIBRARY ESPS (SML)"
    //    never drops subjects or double-emits standalone keywords!
    const flatDay = dayText.replace(/\s+/g, " ").trim();
    const rawEntries = [];
    const chunkRegex = /([^()]+?)\s*\(([A-Z]{2,5})\)|([^()]+)/gi;
    let m;
    while ((m = chunkRegex.exec(flatDay)) !== null) {
      if (m[2]) {
        // Chunk ending with (FAC)
        const fCode = m[2].toUpperCase();
        const words = m[1].trim().split(/\s+/).filter(Boolean);
        // If there are leading standalone keywords BEFORE a real subject (e.g. "SPORTS MENTOR (MVR)" -> SPORTS, MENTOR(MVR))
        // or "LIBRARY ESPS (SML)" -> LIBRARY, ESPS(SML)
        while (words.length > 1 && STANDALONE_SLOTS.has(words[0].toUpperCase())) {
          rawEntries.push({ subjectToken: words.shift().toUpperCase(), facultyCode: "" });
        }
        const subjectToken = words.join(" ").trim();
        if (subjectToken) {
          rawEntries.push({ subjectToken, facultyCode: fCode });
        }
      } else if (m[3]) {
        // Trailing text without (FAC) — extract standalone keywords
        for (const w of m[3].trim().split(/\s+/).filter(Boolean)) {
          if (STANDALONE_SLOTS.has(w.toUpperCase())) {
            rawEntries.push({ subjectToken: w.toUpperCase(), facultyCode: "" });
          }
        }
      }
    }

    // 2. Collapse consecutive identical lab entries (PDFs split 3-hr labs across the BREAK column!)
    const normalizeLabKey = (entry) =>
      `${entry.subjectToken.toUpperCase().replace(/[–—-]/g, "-").replace(/\s+/g, " ").trim()}|${entry.facultyCode}`;

    const dayEntries = [];
    for (const entry of rawEntries) {
      const isLab = entry.subjectToken.toUpperCase().includes("LAB");
      const prev = dayEntries[dayEntries.length - 1];
      if (isLab && prev && prev.subjectToken.toUpperCase().includes("LAB") && normalizeLabKey(prev) === normalizeLabKey(entry)) {
        // Same lab repeated across BREAK column — skip duplicate so it spans 3 periods total, NOT 6!
        continue;
      }
      dayEntries.push(entry);
    }

    // 3. Expand dayEntries into exact 7 periods
    const computeBaseSpan = (entry) => {
      const subUpper = entry.subjectToken.toUpperCase();
      if (subUpper.includes("TINKERING") && subUpper.includes("LAB")) return 2;
      if (subUpper.includes("LAB")) return 3;
      return 1;
    };

    const spans = dayEntries.map((e) => computeBaseSpan(e));
    let totalSpan = spans.reduce((acc, n) => acc + n, 0);

    // If fewer than 7 periods because of merged 2-period blocks (IQAT, SPORTS, CRT), expand those first
    if (totalSpan < 7) {
      const MERGEABLE_2P = ["IQAT", "SPORTS", "CRT"];
      for (let idx = 0; idx < dayEntries.length && totalSpan < 7; idx++) {
        const subUpper = dayEntries[idx].subjectToken.toUpperCase();
        if (spans[idx] === 1 && MERGEABLE_2P.some((kw) => subUpper.includes(kw))) {
          spans[idx] = 2;
          totalSpan += 1;
        }
      }
    }

    const expandedDayPeriods = [];
    for (let idx = 0; idx < dayEntries.length && expandedDayPeriods.length < 7; idx++) {
      const entry = dayEntries[idx];
      const isLab = entry.subjectToken.toUpperCase().includes("LAB");
      const count = Math.min(spans[idx], 7 - expandedDayPeriods.length);
      for (let s = 0; s < count; s++) {
        expandedDayPeriods.push({
          subjectToken: entry.subjectToken,
          facultyCode: entry.facultyCode,
          isLab
        });
      }
    }

    // If day STILL has fewer than 7 periods, warn HOD instead of fabricating wrong LIBRARY cells
    if (expandedDayPeriods.length < 7) {
      warnings.push(
        `${day}: Extracted ${expandedDayPeriods.length}/7 periods; please verify remaining slot(s) in the Draft Editor before publishing.`
      );
    }
    while (expandedDayPeriods.length < 7) {
      expandedDayPeriods.push({
        subjectToken: "LIBRARY",
        facultyCode: "",
        isLab: false
      });
    }

    // Build grid cells for this day
    for (let p = 1; p <= 7; p++) {
      const item = expandedDayPeriods[p - 1];

      // Resolve Subject Code and Title
      let resolvedSubjectCode = STANDARD_ACRONYM_TO_CODE[item.subjectToken.toUpperCase()] || item.subjectToken;
      // Clean up common symbols
      resolvedSubjectCode = resolvedSubjectCode.replace(/[–—]/g, "-").trim();

      // Check if there is an exact match in DB
      let matchedSubject = subjectByCode.get(resolvedSubjectCode.toUpperCase());
      if (!matchedSubject) {
        // Search by acronym or partial course title
        matchedSubject = allSubjects.find(s =>
          s.courseTitle.toUpperCase().includes(item.subjectToken.toUpperCase()) ||
          s.courseCode.toUpperCase() === resolvedSubjectCode.toUpperCase()
        );
      }

      const finalSubjectCode = matchedSubject ? matchedSubject.courseCode : resolvedSubjectCode;
      const finalSubjectName = matchedSubject ? matchedSubject.courseTitle : item.subjectToken;
      const finalSubjectId = matchedSubject ? matchedSubject._id : null;

      // Resolve Faculty
      const facultyShortCode = item.facultyCode.toUpperCase();
      let matchedFaculty = facultyByCode.get(facultyShortCode);

      // Also check extractedCourses table if faculty code was found there
      if (!matchedFaculty && facultyShortCode) {
        const ec = extractedCourses.find(c => c.facultyCode.toUpperCase() === facultyShortCode);
        if (ec) {
          // Try to match by faculty name
          matchedFaculty = allFaculty.find(f =>
            f.name.toLowerCase().includes(ec.facultyName.toLowerCase().split(" ").pop())
          );
        }
      }

      // Warn if faculty is unmatched and period is an academic class
      if (!matchedFaculty && facultyShortCode && !["SPORTS", "LIBRARY"].includes(finalSubjectCode)) {
        warnings.push({
          dayOfWeek: day,
          periodNumber: p,
          subjectCode: finalSubjectCode,
          facultyShortCode,
          message: `Faculty code '${facultyShortCode}' for ${finalSubjectCode} is unmatched. HOD review required.`
        });
      }

      grid.push({
        dayOfWeek: day,
        periodNumber: p,
        subjectCode: finalSubjectCode,
        subjectName: finalSubjectName,
        subjectId: finalSubjectId,
        facultyShortCode: facultyShortCode || (finalSubjectCode === "LIBRARY" ? "LIB" : "GEN"),
        facultyId: matchedFaculty ? matchedFaculty._id : null,
        room: lectureHall,
        isLabSession: item.isLab,
        labBatch: null
      });
    }
  }

  // Calculate version number
  const latestTimetable = await Timetable.findOne({ sectionId }).sort({ versionNumber: -1 });
  const versionNumber = latestTimetable ? latestTimetable.versionNumber + 1 : 1;

  // Create Timetable document with status DRAFT
  const draftTimetable = new Timetable({
    sectionId: section._id,
    academicYearId: academicYear._id,
    versionNumber,
    status: "DRAFT",
    effectiveFrom,
    instructionClosure,
    sourceDocument: {
      fileName: originalFilename,
      fileType,
      filePath,
      fileSize,
      uploadedAt: new Date(),
      uploadedBy: userId
    },
    periodsConfiguration: STANDARD_PERIODS.filter(p => !p.isBreak),
    grid
  });

  await draftTimetable.save();

  // Populate preview data
  const populated = await Timetable.findById(draftTimetable._id)
    .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber lectureHall")
    .populate("academicYearId", "yearLabel isActive startDate endDate")
    .populate("grid.facultyId", "facultyCode name designation collegeEmail")
    .populate("grid.subjectId", "courseCode courseTitle type credits");

  const totalCells = grid.length;
  const matchedCells = grid.filter(c => c.facultyId !== null).length;
  const unmatchedCells = totalCells - matchedCells;

  return {
    timetable: populated,
    stats: {
      totalCells,
      matchedCells,
      unmatchedCells,
      warningCount: warnings.length,
      versionNumber
    },
    warnings
  };
}

/**
 * Generate and cache a high-resolution PNG image of a timetable PDF
 */
async function generateTimetableScreenshot(pdfFilePath, outputPngPath) {
  if (fs.existsSync(outputPngPath)) {
    return outputPngPath;
  }

  const data = fs.readFileSync(pdfFilePath);
  const parser = new PDFParse({ data });
  await parser.load();
  const shot = await parser.getScreenshot({ page: 1, scale: 2.0 });

  if (shot?.pages?.[0]?.dataUrl) {
    const base64Data = shot.pages[0].dataUrl.replace(/^data:image\/png;base64,/, "");
    fs.writeFileSync(outputPngPath, Buffer.from(base64Data, "base64"));
    return outputPngPath;
  }

  throw new Error("Failed to generate image from timetable PDF.");
}

module.exports = {
  STANDARD_PERIODS,
  STANDARD_ACRONYM_TO_CODE,
  parseTimetableDocument,
  generateTimetableScreenshot
};