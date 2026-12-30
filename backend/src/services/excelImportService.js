const xlsx = require("xlsx");
const fs = require("fs");
const bcrypt = require("bcryptjs");
const {
  ImportJob,
  Student,
  User,
  StudentEnrollment,
  Section,
  AcademicYear
} = require("../models");
const { logAuditEvent } = require("./auditService");
const {
  escapeRegex,
  generateSecurePlaceholderHash,
  createActivationToken
} = require("../utils/securityHelpers");

/**
 * Normalizes headers and identifies column indices.
 */
const detectStudentColumns = (row) => {
  let rollCol = -1;
  let nameCol = -1;
  let sexCol = -1;
  let snoCol = -1;

  row.forEach((cell, idx) => {
    if (!cell) return;
    const str = String(cell).trim().toLowerCase();

    if (/roll\s*(no|number)?|reg\s*(no|number)?|ht\s*no|hall\s*ticket/i.test(str)) {
      rollCol = idx;
    } else if (/name(\s*of\s*the\s*student)?|student\s*name/i.test(str)) {
      nameCol = idx;
    } else if (/sex|gender/i.test(str)) {
      sexCol = idx;
    } else if (/s\.?\s*no\.?|sl\.?\s*no\.?/i.test(str)) {
      snoCol = idx;
    }
  });

  return { rollCol, nameCol, sexCol, snoCol };
};

/**
 * Parses and validates an uploaded student roster workbook.
 * Does NOT commit to database. Generates an ImportJob with preview data.
 */
const parseAndPreviewStudentExcel = async ({
  filePath,
  fileName,
  fileSize,
  mimeType,
  uploadedByUserId,
  sectionId,
  academicYearId,
  academicYear,
  startYear,
  passingYear,
  currentYear = "III",
  semesterNumber = 5,
  sectionName,
  roomNumber
}) => {
  // 1. Resolve Academic Year
  let resolvedYearId = academicYearId;
  let yearNum = academicYear ? parseInt(academicYear, 10) : 2026;
  let yearLabel = yearNum ? `${yearNum}-${(yearNum + 1).toString().slice(-2)}` : "2026-27";

  if (academicYear) {
    let yr = await AcademicYear.findOne({
      $or: [
        { yearLabel: { $regex: new RegExp(`^${escapeRegex(yearLabel)}$`, "i") } },
        { yearLabel: { $regex: new RegExp(`^${escapeRegex(academicYear)}$`, "i") } }
      ]
    });
    if (!yr) {
      yr = await AcademicYear.create({
        yearLabel,
        startDate: new Date(`${yearNum}-06-01`),
        endDate: new Date(`${yearNum + 1}-05-31`),
        isActive: true
      });
    }
    resolvedYearId = yr._id;
  } else if (!resolvedYearId) {
    const activeYr = await AcademicYear.findOne({ isActive: true });
    resolvedYearId = activeYr ? activeYr._id : null;
  }

  // 2. Resolve Section
  let section = null;
  const resolvedSemester = Number(semesterNumber) || 5;
  const secName = (sectionName || "A").trim().toUpperCase();
  const cYearNum = currentYear === "I" ? 1 : currentYear === "II" ? 2 : currentYear === "III" ? 3 : (currentYear === "IV" ? 4 : Math.ceil(resolvedSemester / 2));

  // First priority: Match by academicYearId, semesterNumber, and sectionName
  if (secName) {
    section = await Section.findOne({
      ...(resolvedYearId ? { academicYearId: resolvedYearId } : {}),
      semesterNumber: resolvedSemester,
      sectionName: secName
    });
  }

  // Second priority: If not found but sectionId was given, verify if sectionId matches semester and sectionName
  if (!section && sectionId && mongoose.Types.ObjectId.isValid(sectionId)) {
    const sById = await Section.findById(sectionId).populate("academicYearId");
    if (sById && sById.semesterNumber === resolvedSemester && sById.sectionName?.toUpperCase() === secName) {
      section = sById;
    }
  }

  // Third: If section does NOT exist for this semester and section, auto-create it!
  if (!section) {
    section = await Section.create({
      academicYearId: resolvedYearId,
      department: "CSE",
      yearNumber: cYearNum,
      semesterNumber: resolvedSemester,
      sectionName: secName,
      sectionCode: `B.Tech-${resolvedSemester} Sem-CSE ${secName}/S`,
      lectureHall: roomNumber || "316",
      status: "ACTIVE"
    });
  }

  if (!section) {
    throw new Error("Target academic section could not be resolved. Please specify Section (e.g. A, B).");
  }

  const workbook = xlsx.readFile(filePath, { cellDates: true });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];

  // Raw array of rows
  const rawRows = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: "" });

  if (!rawRows || rawRows.length < 2) {
    throw new Error("The uploaded Excel workbook contains no data rows.");
  }

  // 1. Locate header row
  let headerRowIndex = -1;
  let cols = null;

  for (let r = 0; r < Math.min(10, rawRows.length); r++) {
    const detected = detectStudentColumns(rawRows[r]);
    if (detected.rollCol !== -1 && detected.nameCol !== -1) {
      headerRowIndex = r;
      cols = detected;
      break;
    }
  }

  if (headerRowIndex === -1 || !cols) {
    throw new Error(
      "Could not detect required columns. Workbook must have 'Roll Number' and 'Name of the Student' headers."
    );
  }

  const { rollCol, nameCol, sexCol } = cols;

  const validRows = [];
  const previewRows = [];
  const validationErrors = [];
  const seenRollNumbersInFile = new Map();

  let warningsCount = 0;

  // 2. Iterate and validate each data row
  for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    const rowNum = r + 1; // 1-based Excel row number

    // Skip empty rows
    const isRowEmpty = row.every((val) => String(val).trim() === "");
    if (isRowEmpty) continue;

    const rawRoll = row[rollCol] !== undefined ? String(row[rollCol]).trim() : "";
    const rawName = row[nameCol] !== undefined ? String(row[nameCol]).trim() : "";
    const rawSex = sexCol !== -1 && row[sexCol] !== undefined ? String(row[sexCol]).trim() : "";

    const rollNorm = rawRoll.toUpperCase().replace(/\s+/g, "");
    const nameNorm = rawName.toUpperCase().trim();

    let rowHasError = false;

    // Check Roll Number
    if (!rollNorm) {
      validationErrors.push({
        rowNumber: rowNum,
        rollNumber: "N/A",
        field: "Roll Number",
        message: "Missing roll number.",
        rawValue: rawRoll
      });
      rowHasError = true;
    } else if (rollNorm.length < 4 || rollNorm.length > 20) {
      validationErrors.push({
        rowNumber: rowNum,
        rollNumber: rollNorm,
        field: "Roll Number",
        message: "Invalid roll number format or length.",
        rawValue: rawRoll
      });
      rowHasError = true;
    }

    // Check Name
    if (!nameNorm) {
      validationErrors.push({
        rowNumber: rowNum,
        rollNumber: rollNorm || "N/A",
        field: "Name",
        message: "Student name is required.",
        rawValue: rawName
      });
      rowHasError = true;
    }

    // Check in-file duplicate roll number
    if (rollNorm) {
      if (seenRollNumbersInFile.has(rollNorm)) {
        const priorRow = seenRollNumbersInFile.get(rollNorm);
        validationErrors.push({
          rowNumber: rowNum,
          rollNumber: rollNorm,
          field: "Roll Number",
          message: `Duplicate roll number in uploaded workbook (already seen at row ${priorRow}).`,
          rawValue: rollNorm
        });
        rowHasError = true;
      } else {
        seenRollNumbersInFile.set(rollNorm, rowNum);
      }
    }

    // Normalize Sex / Gender
    let sexNorm = "M";
    if (rawSex) {
      const s = rawSex.toUpperCase();
      if (s === "F" || s === "FEMALE") sexNorm = "F";
      else if (s === "M" || s === "MALE") sexNorm = "M";
      else sexNorm = "OTHER";
    }

    const rowItem = {
      rowNumber: rowNum,
      rollNumber: rollNorm,
      name: nameNorm,
      gender: sexNorm,
      status: rowHasError ? "ERROR" : "VALID",
      errorMessage: rowHasError ? "Validation failed" : null
    };

    if (rowHasError) {
      rowItem.errorMessage = validationErrors[validationErrors.length - 1].message;
    } else {
      validRows.push(rowItem);
    }

    // Keep preview rows (up to 100)
    if (previewRows.length < 100) {
      previewRows.push(rowItem);
    }
  }

  // 3. Check for existing database conflicts / already enrolled students
  const rollNumbers = validRows.map((v) => v.rollNumber);
  const existingStudents = await Student.find({
    rollNumber: { $in: rollNumbers }
  }).select("rollNumber name");

  const existingRollSet = new Set(existingStudents.map((s) => s.rollNumber));

  // Annotate preview rows with existing status
  previewRows.forEach((p) => {
    if (p.status === "VALID" && existingRollSet.has(p.rollNumber)) {
      p.isExisting = true;
      p.status = "EXISTING";
      warningsCount++;
    }
  });

  const totalRowsCount = validRows.length + validationErrors.length;

  // 4. Create ImportJob document with persistent filePath
  const importJob = await ImportJob.create({
    importType: "STUDENTS",
    uploadedBy: uploadedByUserId,
    fileName,
    filePath,
    fileSize,
    mimeType,
    sectionId: section._id,
    academicYearId: resolvedYearId,
    totalRows: totalRowsCount,
    validRows: validRows.length,
    invalidRows: validationErrors.length,
    warningsCount,
    status: "PREVIEW_GENERATED",
    previewData: previewRows,
    validationErrors,
    metadata: {
      academicYearNumber: yearNum,
      academicYearLabel: yearLabel,
      startYear: startYear ? Number(startYear) : 2024,
      passingYear: passingYear ? Number(passingYear) : 2028,
      currentYear: currentYear || "III",
      currentYearNumber: currentYear === "I" ? 1 : currentYear === "II" ? 2 : currentYear === "III" ? 3 : 4,
      semesterNumber: resolvedSemester,
      sectionName: section.sectionName
    },
    confirmedAt: null
  });

  return {
    jobId: importJob._id,
    fileName,
    targetSection: {
      id: section._id,
      name: section.sectionName,
      code: section.sectionCode,
      lectureHall: section.lectureHall,
      semesterNumber: resolvedSemester
    },
    totalRows: totalRowsCount,
    validRowsCount: validRows.length,
    invalidRowsCount: validationErrors.length,
    warningsCount,
    preview: previewRows,
    errors: validationErrors.slice(0, 50)
  };
};

/**
 * Commits the validated student records from an import job.
 */
const confirmStudentImportJob = async ({
  jobId,
  confirmedByUserId,
  filePath
}) => {
  const job = await ImportJob.findById(jobId).populate("sectionId");
  if (!job) {
    throw new Error("Import job not found.");
  }

  if (job.status === "CONFIRMED") {
    throw new Error("This import job has already been confirmed and committed.");
  }

  const targetSectionId = job.sectionId?._id || job.sectionId;
  const section = await Section.findById(targetSectionId);
  if (!section) {
    throw new Error("Target academic section for this import job does not exist.");
  }

  const semNum = section.semesterNumber || 5;
  const yearId = section.academicYearId || job.academicYearId;

  // Resolve file path safely
  let targetFile = filePath || job.filePath;
  if (!targetFile || !fs.existsSync(targetFile)) {
    // If original temp file is missing, check job.fileName or fallback
    if (fs.existsSync(job.fileName)) {
      targetFile = job.fileName;
    } else {
      throw new Error("The uploaded spreadsheet file was not found on the server. Please re-upload.");
    }
  }

  // Re-read file to commit full dataset
  const workbook = xlsx.readFile(targetFile);
  const worksheet = workbook.Sheets[workbook.SheetNames[0]];
  const rawRows = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: "" });

  let headerRowIndex = -1;
  let cols = null;
  for (let r = 0; r < Math.min(10, rawRows.length); r++) {
    const detected = detectStudentColumns(rawRows[r]);
    if (detected.rollCol !== -1 && detected.nameCol !== -1) {
      headerRowIndex = r;
      cols = detected;
      break;
    }
  }

  if (!cols) {
    throw new Error("Could not parse column headers during confirmation.");
  }

  const { rollCol, nameCol, sexCol } = cols;

  // Extract registration parameters from job metadata once
  const meta = job.metadata || {};
  const academicYearNum = meta.academicYearNumber || 2026;
  const academicYearLbl = meta.academicYearLabel || `${academicYearNum}-${(academicYearNum + 1).toString().slice(-2)}`;
  const sYear = meta.startYear ? Number(meta.startYear) : 2024;
  const pYear = meta.passingYear ? Number(meta.passingYear) : (sYear + 4);
  const cYear = meta.currentYear || "III";
  const cYearNum = meta.currentYearNumber || (cYear === "I" ? 1 : cYear === "II" ? 2 : cYear === "III" ? 3 : 4);
  const semNumber = semNum || meta.semesterNumber || 5;
  const secLetter = section.sectionName || meta.sectionName || "A";

  // 1. Parse and deduplicate rows in memory first
  const processedRolls = new Set();
  const parsedRows = [];

  for (let r = headerRowIndex + 1; r < rawRows.length; r++) {
    const row = rawRows[r];
    const rawRoll = row[rollCol] !== undefined ? String(row[rollCol]).trim() : "";
    const rawName = row[nameCol] !== undefined ? String(row[nameCol]).trim() : "";
    const rawSex = sexCol !== -1 && row[sexCol] !== undefined ? String(row[sexCol]).trim() : "";

    const rollNorm = rawRoll.toUpperCase().replace(/\s+/g, "");
    const nameNorm = rawName.toUpperCase().trim();

    if (!rollNorm || !nameNorm || processedRolls.has(rollNorm)) continue;
    processedRolls.add(rollNorm);

    let sexNorm = "M";
    if (rawSex) {
      const s = rawSex.toUpperCase();
      if (s === "F" || s === "FEMALE") sexNorm = "F";
      else if (s === "M" || s === "MALE") sexNorm = "M";
      else sexNorm = "OTHER";
    }

    const email = `${rollNorm.toLowerCase()}@svrec.ac.in`;
    parsedRows.push({ rollNorm, nameNorm, sexNorm, email });
  }

  let createdCount = 0;
  let enrolledCount = 0;
  let duplicateCount = 0;
  const activationSlips = [];

  if (parsedRows.length > 0) {
    const allRolls = parsedRows.map((p) => p.rollNorm);
    const allEmails = parsedRows.map((p) => p.email);

    // 2. Bulk-fetch existing Students and Users in just two queries
    const [existingStudents, existingUsers] = await Promise.all([
      Student.find({ rollNumber: { $in: allRolls } }).lean(),
      User.find({ email: { $in: allEmails } }).select("_id email profileRef").lean()
    ]);

    const studentByRoll = new Map(existingStudents.map((s) => [s.rollNumber, s]));
    const userByEmail = new Map(existingUsers.map((u) => [u.email, u]));

    const newRows = parsedRows.filter((p) => !studentByRoll.has(p.rollNorm));
    const dupRows = parsedRows.filter((p) => studentByRoll.has(p.rollNorm));

    // 3. Create missing User accounts in bulk (using one discarded high-entropy 12-round bcrypt placeholder
    // hash for unactivated accounts in this batch; every new account still receives its own unique
    // single-use activation code & SHA-256 token hash which replaces passwordHash upon activation).
    const usersToCreate = [];
    const newUserRowsNeedingUser = newRows.filter((p) => !userByEmail.has(p.email));

    if (newUserRowsNeedingUser.length > 0) {
      const placeholderPasswordHash = await generateSecurePlaceholderHash();
      for (const p of newUserRowsNeedingUser) {
        const { code: activationCode, hash: activationTokenHash, expiresAt: activationExpiresAt } = createActivationToken(168);
        usersToCreate.push({
          name: p.nameNorm,
          email: p.email,
          passwordHash: placeholderPasswordHash,
          role: "STUDENT",
          mustChangePassword: true,
          isActive: true,
          profileModel: "Student",
          activationTokenHash,
          activationExpiresAt
        });
        activationSlips.push({ rollNumber: p.rollNorm, email: p.email, activationCode, expiresAt: activationExpiresAt });
      }

      const insertedUsers = await User.insertMany(usersToCreate, { ordered: false });
      for (const u of insertedUsers) {
        userByEmail.set(u.email, u);
      }
    }

    // 4. Create new Student documents in bulk
    const studentsToCreate = newRows
      .filter((p) => userByEmail.has(p.email))
      .map((p) => ({
        userId: userByEmail.get(p.email)._id,
        rollNumber: p.rollNorm,
        name: p.nameNorm,
        gender: p.sexNorm,
        collegeEmail: p.email,
        admissionYear: sYear,
        academicYearNumber: academicYearNum,
        academicYearLabel: academicYearLbl,
        startYear: sYear,
        passingYear: pYear,
        currentYear: cYear,
        currentYearNumber: cYearNum,
        semesterNumber: semNumber,
        sectionName: secLetter,
        department: "CSE",
        profileStatus: "ACTIVE"
      }));

    if (studentsToCreate.length > 0) {
      const insertedStudents = await Student.insertMany(studentsToCreate, { ordered: false });
      const userProfileBulkOps = [];
      for (const s of insertedStudents) {
        studentByRoll.set(s.rollNumber, s);
        userProfileBulkOps.push({
          updateOne: {
            filter: { _id: s.userId },
            update: { $set: { profileRef: s._id } }
          }
        });
      }
      if (userProfileBulkOps.length > 0) {
        await User.bulkWrite(userProfileBulkOps, { ordered: false });
      }
      createdCount = insertedStudents.length;
    }

    // 5. Update duplicate students in bulk (never overwriting existing passwords)
    if (dupRows.length > 0) {
      const stuDupOps = [];
      const userNameOps = [];
      for (const p of dupRows) {
        const st = studentByRoll.get(p.rollNorm);
        stuDupOps.push({
          updateOne: {
            filter: { _id: st._id },
            update: {
              $set: {
                name: p.nameNorm,
                gender: p.sexNorm,
                academicYearNumber: academicYearNum,
                academicYearLabel: academicYearLbl,
                startYear: sYear,
                passingYear: pYear,
                currentYear: cYear,
                currentYearNumber: cYearNum,
                semesterNumber: semNumber,
                sectionName: secLetter
              }
            }
          }
        });
        if (st.userId) {
          userNameOps.push({
            updateOne: {
              filter: { _id: st.userId },
              update: { $set: { name: p.nameNorm } }
            }
          });
        }
      }
      await Promise.all([
        stuDupOps.length > 0 ? Student.bulkWrite(stuDupOps, { ordered: false }) : Promise.resolve(),
        userNameOps.length > 0 ? User.bulkWrite(userNameOps, { ordered: false }) : Promise.resolve()
      ]);
      duplicateCount = dupRows.length;
    }

    // 6. Bulk upsert StudentEnrollment records for all processed students
    const enrollmentBulkOps = [];
    const now = new Date();
    for (const p of parsedRows) {
      const st = studentByRoll.get(p.rollNorm);
      if (!st) continue;
      enrollmentBulkOps.push({
        updateOne: {
          filter: {
            studentId: st._id,
            academicYearId: yearId,
            semesterNumber: semNum
          },
          update: {
            $set: {
              sectionId: section._id,
              enrollmentStatus: "ACTIVE"
            },
            $setOnInsert: {
              studentId: st._id,
              academicYearId: yearId,
              semesterNumber: semNum,
              rollNumberSnapshot: p.rollNorm,
              effectiveDate: now
            }
          },
          upsert: true
        }
      });
    }

    if (enrollmentBulkOps.length > 0) {
      await StudentEnrollment.bulkWrite(enrollmentBulkOps, { ordered: false });
      enrolledCount = enrollmentBulkOps.length;
    }
  }

  // 3. Mark ImportJob as CONFIRMED
  job.status = "CONFIRMED";
  job.confirmedAt = new Date();
  await job.save();

  // 4. Audit Log
  await logAuditEvent({
    actorUserId: confirmedByUserId,
    actorRole: "HOD",
    action: "STUDENT_IMPORT_CONFIRMED",
    targetEntity: "importJobs",
    targetEntityId: job._id,
    reason: `Confirmed student Excel import for Section CSE-${section.sectionName}. Created ${createdCount} new students, updated ${duplicateCount} existing students (duplicate indicated), enrolled ${enrolledCount}.`
  });

  return {
    jobId: job._id,
    targetSectionId: section._id,
    targetSectionName: section.sectionName,
    createdCount,
    duplicateCount,
    enrolledCount,
    totalProcessed: processedRolls.size,
    activationSlips
  };
};

module.exports = {
  parseAndPreviewStudentExcel,
  confirmStudentImportJob
};
