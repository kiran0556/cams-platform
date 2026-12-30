const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { Faculty, User, FacultyAssignment, Section, Subject, Timetable, StudentEnrollment } = require("../models");
const { logAuditEvent } = require("../services/auditService");
const {
  escapeRegex,
  generateSecurePlaceholderHash,
  createActivationToken
} = require("../utils/securityHelpers");

// GET /api/faculty
const getFacultyList = async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.department = req.query.department;
    if (req.query.status) filter.status = req.query.status;

    let query = Faculty.find(filter);

    if (req.query.search) {
      const s = escapeRegex(req.query.search.trim());
      query = query.where({
        $or: [
          { name: { $regex: s, $options: "i" } },
          { facultyCode: { $regex: s, $options: "i" } },
          { collegeEmail: { $regex: s, $options: "i" } }
        ]
      });
    }

    const totalCount = await Faculty.countDocuments(query.getFilter());

    // If page is specified, apply pagination
    if (req.query.page) {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.max(1, Number(req.query.limit) || 10);
      const skip = (page - 1) * limit;

      const faculty = await query
        .populate("userId", "email isActive mustChangePassword")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit);

      return res.status(200).json({
        success: true,
        totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
        data: faculty
      });
    }

    // Otherwise return all faculty (useful for dropdown selects)
    const faculty = await query.populate("userId", "email isActive mustChangePassword").sort({ name: 1 });

    return res.status(200).json({
      success: true,
      totalCount,
      data: faculty
    });
  } catch (error) {
    console.error("Get faculty error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve faculty records."
    });
  }
};

// GET /api/faculty/:id
const getFacultyById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid faculty ID format."
      });
    }
    const faculty = await Faculty.findById(req.params.id).populate("userId", "email isActive mustChangePassword");
    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: "Faculty record not found."
      });
    }

    return res.status(200).json({
      success: true,
      data: faculty
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve faculty details."
    });
  }
};

// POST /api/faculty
const createFaculty = async (req, res) => {
  try {
    const {
      facultyCode,
      name,
      designation = "Assistant Professor",
      department = "CSE",
      collegeEmail,
      phone,
      initialPassword,
      status = "ACTIVE"
    } = req.body;

    if (!facultyCode || !name || !collegeEmail) {
      return res.status(400).json({
        success: false,
        message: "Faculty code, name, and college email are required."
      });
    }

    if (initialPassword && initialPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Initial password must be at least 8 characters long."
      });
    }

    const emailNorm = collegeEmail.trim().toLowerCase();
    const codeNorm = facultyCode.trim().toUpperCase();

    // Check uniqueness
    const existingUser = await User.findOne({ email: emailNorm });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: `Account with email '${emailNorm}' already exists.`
      });
    }

    const existingCode = await Faculty.findOne({ facultyCode: codeNorm });
    if (existingCode) {
      return res.status(409).json({
        success: false,
        message: `Faculty short code '${codeNorm}' is already assigned to ${existingCode.name}.`
      });
    }

    // 1. Create User with secure activation token (or explicit >=8 char password)
    let passwordHash;
    let activationCode = null;
    let activationTokenHash = null;
    let activationExpiresAt = null;

    if (initialPassword) {
      passwordHash = await bcrypt.hash(initialPassword, 12);
    } else {
      passwordHash = await generateSecurePlaceholderHash();
      const act = createActivationToken(168);
      activationCode = act.code;
      activationTokenHash = act.hash;
      activationExpiresAt = act.expiresAt;
    }

    const user = await User.create({
      name: name.trim(),
      email: emailNorm,
      passwordHash,
      role: "FACULTY",
      mustChangePassword: true,
      isActive: true,
      profileModel: "Faculty",
      activationTokenHash,
      activationExpiresAt
    });

    // 2. Create Faculty Profile
    const faculty = await Faculty.create({
      userId: user._id,
      facultyCode: codeNorm,
      name: name.trim(),
      designation: designation.trim(),
      department: department.trim(),
      collegeEmail: emailNorm,
      phone: phone?.trim() || null,
      status: status || "ACTIVE"
    });

    // 3. Link Profile Ref
    user.profileRef = faculty._id;
    await user.save();

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "FACULTY_CREATED",
      targetEntity: "faculty",
      targetEntityId: faculty._id,
      afterState: faculty.toObject(),
      reason: `Registered faculty member ${name} (${codeNorm})`
    });

    return res.status(201).json({
      success: true,
      message: "Faculty profile and account created successfully.",
      data: faculty,
      ...(activationCode ? { activation: { email: emailNorm, activationCode, expiresAt: activationExpiresAt } } : {})
    });
  } catch (error) {
    console.error("Create faculty error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to create faculty record."
    });
  }
};

// PUT / PATCH /api/faculty/:id
const updateFaculty = async (req, res) => {
  try {
    const { name, facultyCode, designation, department, collegeEmail, phone, status } = req.body;
    const faculty = await Faculty.findById(req.params.id);

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: "Faculty record not found."
      });
    }

    const beforeState = faculty.toObject();

    if (name) faculty.name = name.trim();
    if (facultyCode) faculty.facultyCode = facultyCode.trim().toUpperCase();
    if (designation) faculty.designation = designation.trim();
    if (department) faculty.department = department.trim();
    if (collegeEmail) faculty.collegeEmail = collegeEmail.trim().toLowerCase();
    if (phone !== undefined) faculty.phone = phone ? phone.trim() : null;
    if (status) faculty.status = status;

    await faculty.save();

    // Sync with linked User record
    const userUpdate = {};
    if (name) userUpdate.name = name.trim();
    if (collegeEmail) userUpdate.email = collegeEmail.trim().toLowerCase();
    if (status === "RELIEVED") userUpdate.isActive = false;
    else if (status === "ACTIVE") userUpdate.isActive = true;

    if (Object.keys(userUpdate).length > 0 && faculty.userId) {
      await User.updateOne({ _id: faculty.userId }, { $set: userUpdate });
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "FACULTY_UPDATED",
      targetEntity: "faculty",
      targetEntityId: faculty._id,
      beforeState,
      afterState: faculty.toObject(),
      reason: `Updated faculty details for ${faculty.name}`
    });

    return res.status(200).json({
      success: true,
      message: "Faculty record updated successfully.",
      data: faculty
    });
  } catch (error) {
    console.error("Update faculty error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to update faculty record."
    });
  }
};

// DELETE /api/faculty/:id
// Cascade-deletes faculty member, linked user, assignments, and clears class teacher assignments
const deleteFaculty = async (req, res) => {
  try {
    const { id } = req.params;
    const faculty = await Faculty.findById(id);

    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: "Faculty record not found."
      });
    }

    // 1. Delete linked user account
    if (faculty.userId) {
      await User.deleteOne({ _id: faculty.userId });
    }

    // 2. Cascade delete faculty assignments
    await FacultyAssignment.deleteMany({ facultyId: faculty._id });

    // 3. Clear class teacher reference from any sections
    await Section.updateMany(
      { classTeacherFacultyId: faculty._id },
      { $set: { classTeacherFacultyId: null } }
    );

    // 4. Delete faculty profile
    await Faculty.deleteOne({ _id: faculty._id });

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "FACULTY_DELETED",
      targetEntity: "faculty",
      targetEntityId: faculty._id,
      beforeState: faculty.toObject(),
      reason: `Permanently deleted faculty member ${faculty.name} (${faculty.facultyCode}) and associated user account.`
    });

    return res.status(200).json({
      success: true,
      message: `Faculty ${faculty.name} (${faculty.facultyCode}) deleted successfully.`
    });
  } catch (error) {
    console.error("Delete faculty error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to delete faculty member."
    });
  }
};

// POST /api/faculty/:id/reset-password
// HOD action: resets faculty password to `<facultycode>@123` and requires password change on next login
const resetFacultyPassword = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid faculty ID format."
      });
    }

    const faculty = await Faculty.findById(req.params.id);
    if (!faculty) {
      return res.status(404).json({
        success: false,
        message: "Faculty record not found."
      });
    }

    const defaultPassword = `${faculty.facultyCode.trim().toLowerCase()}@123`;
    const passwordHash = await bcrypt.hash(defaultPassword, 12);

    let user = faculty.userId ? await User.findById(faculty.userId) : null;
    if (!user) {
      user = await User.findOne({ email: faculty.collegeEmail });
    }

    if (!user) {
      user = await User.create({
        name: faculty.name,
        email: faculty.collegeEmail,
        passwordHash,
        role: "FACULTY",
        department: faculty.department || "CSE",
        mustChangePassword: true,
        isActive: true,
        profileModel: "Faculty",
        profileRef: faculty._id,
        activationTokenHash: null,
        activationExpiresAt: null
      });
      faculty.userId = user._id;
      await faculty.save();
    } else {
      user.passwordHash = passwordHash;
      user.mustChangePassword = true;
      user.isActive = true;
      user.failedLoginAttempts = 0;
      user.lockUntil = null;
      user.activationTokenHash = null;
      user.activationExpiresAt = null;
      await user.save();
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "USER_PASSWORD_RESET",
      targetEntity: "users",
      targetEntityId: user._id,
      reason: `HOD reset password for faculty ${faculty.name} (${faculty.facultyCode}) to default pattern.`
    });

    return res.status(200).json({
      success: true,
      message: `Password reset for ${faculty.name} (${faculty.facultyCode}).`,
      data: {
        email: user.email,
        facultyCode: faculty.facultyCode,
        defaultPassword
      }
    });
  } catch (error) {
    console.error("Reset faculty password error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to reset faculty password."
    });
  }
};

// GET /api/faculty/assignments/overview
// HOD: returns ALL faculty (assigned + unassigned) with their assigned sections & subjects from published timetables / manual overrides
const getSessionsAssignmentsOverview = async (req, res) => {
  try {
    const { sectionId } = req.query;
    const allFaculty = await Faculty.find({})
      .select("facultyCode name designation department collegeEmail phone status")
      .sort({ name: 1 })
      .lean();

    const assignFilter = { approvalStatus: "APPROVED" };
    if (sectionId && sectionId !== "ALL" && mongoose.isValidObjectId(sectionId)) {
      assignFilter.sectionId = sectionId;
    }

    const assignments = await FacultyAssignment.find(assignFilter)
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber department lectureHall")
      .populate("subjectId", "courseCode courseTitle type credits")
      .populate("timetableId", "status versionNumber")
      .lean();

    // Group assignments per facultyId -> sectionId -> subjects
    const facMap = new Map();
    for (const a of assignments) {
      if (!a.facultyId || !a.sectionId || !a.subjectId) continue;
      const fId = a.facultyId.toString();
      const sId = a.sectionId._id.toString();
      const subId = a.subjectId._id.toString();

      if (!facMap.has(fId)) facMap.set(fId, new Map());
      const secMap = facMap.get(fId);
      if (!secMap.has(sId)) {
        secMap.set(sId, {
          sectionId: a.sectionId._id,
          sectionName: a.sectionId.sectionName,
          yearNumber: a.sectionId.yearNumber,
          semesterNumber: a.sectionId.semesterNumber,
          department: a.sectionId.department,
          lectureHall: a.sectionId.lectureHall,
          label: `Year ${a.sectionId.yearNumber} - Sec ${a.sectionId.sectionName}`,
          subjects: [],
          _seenSubs: new Set()
        });
      }
      const secEntry = secMap.get(sId);
      if (!secEntry._seenSubs.has(subId)) {
        secEntry._seenSubs.add(subId);
        secEntry.subjects.push({
          assignmentId: a._id,
          subjectId: a.subjectId._id,
          courseCode: a.subjectId.courseCode,
          courseTitle: a.subjectId.courseTitle,
          dayOfWeek: a.dayOfWeek,
          periodNumber: a.periodNumber,
          isManualOverride: Boolean(a.isManualOverride)
        });
      }
    }

    const data = allFaculty.map((fac) => {
      const secMap = facMap.get(fac._id.toString());
      const assignedSections = secMap
        ? Array.from(secMap.values()).map(({ _seenSubs, ...rest }) => rest)
        : [];
      return {
        ...fac,
        isAssigned: assignedSections.length > 0,
        assignedSections
      };
    });

    const assignedFacultyCount = data.filter((f) => f.isAssigned).length;
    const unassignedFacultyCount = data.length - assignedFacultyCount;

    return res.status(200).json({
      success: true,
      summary: {
        totalFaculty: data.length,
        assignedFacultyCount,
        unassignedFacultyCount
      },
      data
    });
  } catch (error) {
    console.error("Get sessions assignments overview error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve sessions assignments overview."
    });
  }
};

// POST /api/faculty/assignments/manual
// HOD: assign or add a subject + section to a faculty member (immediately unlocks attendance & mid marks)
const assignFacultyToSectionSubject = async (req, res) => {
  try {
    const { facultyId, sectionId, subjectId, dayOfWeek = "MON", periodNumber = 1 } = req.body;

    if (!facultyId || !sectionId || !subjectId) {
      return res.status(400).json({
        success: false,
        message: "facultyId, sectionId, and subjectId are required."
      });
    }
    if (
      !mongoose.isValidObjectId(facultyId) ||
      !mongoose.isValidObjectId(sectionId) ||
      !mongoose.isValidObjectId(subjectId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid identifier format."
      });
    }

    const [faculty, section, subject] = await Promise.all([
      Faculty.findById(facultyId),
      Section.findById(sectionId),
      Subject.findById(subjectId)
    ]);

    if (!faculty || !section || !subject) {
      return res.status(404).json({
        success: false,
        message: "Referenced faculty, section, or subject not found."
      });
    }

    let timetable = await Timetable.findOne({ sectionId, status: "PUBLISHED" }).sort({ versionNumber: -1 });
    if (!timetable) {
      timetable = await Timetable.findOne({ sectionId }).sort({ versionNumber: -1 });
    }
    if (!timetable) {
      timetable = await Timetable.create({
        academicYearId: section.academicYearId,
        sectionId: section._id,
        semesterNumber: section.semesterNumber || 5,
        status: "PUBLISHED",
        versionNumber: 1,
        effectiveFrom: new Date(),
        publishedBy: req.user._id,
        publishedAt: new Date(),
        grid: []
      });
    }

    // Choose a non-conflicting period if default slot is already occupied by a different subject/faculty
    const validDays = ["MON", "TUE", "WED", "THU", "FRI", "SAT"];
    const targetDay = validDays.includes(String(dayOfWeek).toUpperCase())
      ? String(dayOfWeek).toUpperCase()
      : "MON";
    const targetPeriod = Math.min(8, Math.max(1, Number(periodNumber) || 1));

    const existingSame = await FacultyAssignment.findOne({
      timetableId: timetable._id,
      sectionId: section._id,
      subjectId: subject._id,
      facultyId: faculty._id
    });

    let assignment;
    if (existingSame) {
      existingSame.approvalStatus = "APPROVED";
      existingSame.isManualOverride = true;
      existingSame.approvedBy = req.user._id;
      existingSame.approvedAt = new Date();
      existingSame.history.push({
        action: "REAPPROVED_MANUAL",
        updatedBy: req.user._id,
        reason: `HOD reaffirmed ${faculty.facultyCode} for ${subject.courseCode} in Sec ${section.sectionName}`
      });
      await existingSame.save();
      assignment = existingSame;
    } else {
      // Find a free (day, period) slot if requested one is taken
      const taken = await FacultyAssignment.find({
        timetableId: timetable._id,
        sectionId: section._id
      }).select("dayOfWeek periodNumber").lean();
      const takenSet = new Set(taken.map((t) => `${t.dayOfWeek}-${t.periodNumber}`));

      let chosenDay = targetDay;
      let chosenPeriod = targetPeriod;
      if (takenSet.has(`${chosenDay}-${chosenPeriod}`)) {
        outer: for (const d of validDays) {
          for (let p = 1; p <= 8; p++) {
            if (!takenSet.has(`${d}-${p}`)) {
              chosenDay = d;
              chosenPeriod = p;
              break outer;
            }
          }
        }
      }

      assignment = await FacultyAssignment.findOneAndUpdate(
        {
          timetableId: timetable._id,
          sectionId: section._id,
          dayOfWeek: chosenDay,
          periodNumber: chosenPeriod
        },
        {
          $set: {
            academicYearId: section.academicYearId,
            subjectId: subject._id,
            facultyId: faculty._id,
            approvalStatus: "APPROVED",
            isManualOverride: true,
            approvedBy: req.user._id,
            approvedAt: new Date()
          },
          $push: {
            history: {
              action: "ASSIGNED_MANUAL",
              updatedBy: req.user._id,
              reason: `HOD assigned ${faculty.facultyCode} to ${subject.courseCode} in Year ${section.yearNumber} Sec ${section.sectionName}`
            }
          }
        },
        { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
      );
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "ASSIGNMENT_APPROVED",
      targetEntity: "facultyAssignments",
      targetEntityId: assignment._id,
      reason: `Assigned ${faculty.name} (${faculty.facultyCode}) to ${subject.courseCode} - Year ${section.yearNumber} Sec ${section.sectionName}`
    });

    return res.status(200).json({
      success: true,
      message: `${faculty.name} assigned to ${subject.courseCode} (Year ${section.yearNumber} - Sec ${section.sectionName}).`,
      data: assignment
    });
  } catch (error) {
    console.error("Assign faculty error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to assign faculty to section and subject."
    });
  }
};

// DELETE /api/faculty/assignments/:assignmentId
// HOD: removes a faculty assignment
const deleteFacultyAssignment = async (req, res) => {
  try {
    const { assignmentId } = req.params;
    if (!mongoose.isValidObjectId(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid assignment ID format."
      });
    }

    const removed = await FacultyAssignment.findByIdAndDelete(assignmentId);
    if (!removed) {
      return res.status(404).json({
        success: false,
        message: "Assignment not found."
      });
    }

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "ASSIGNMENT_OVERRIDDEN",
      targetEntity: "facultyAssignments",
      targetEntityId: removed._id,
      reason: "HOD removed faculty assignment from SessionsAssignments."
    });

    return res.status(200).json({
      success: true,
      message: "Assignment removed successfully."
    });
  } catch (error) {
    console.error("Delete faculty assignment error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to remove faculty assignment."
    });
  }
};

// GET /api/faculty/my/assignments
// FACULTY: returns logged-in faculty's unique assigned sections & subjects for attendance and mid marks
const getMyFacultyAssignments = async (req, res) => {
  try {
    let facultyId = req.user.profileRef;
    if (!facultyId) {
      const fac = await Faculty.findOne({ userId: req.user._id }).lean();
      if (fac) facultyId = fac._id;
    }
    if (!facultyId) {
      return res.status(200).json({ success: true, data: [] });
    }

    const assignments = await FacultyAssignment.find({
      facultyId,
      approvalStatus: "APPROVED"
    })
      .populate("academicYearId", "yearLabel")
      .populate("sectionId", "sectionName sectionCode yearNumber semesterNumber department lectureHall")
      .populate("subjectId", "courseCode courseTitle type credits")
      .lean();

    const secIds = [...new Set(assignments.filter((a) => a.sectionId).map((a) => a.sectionId._id.toString()))];
    const enrollCounts = secIds.length
      ? await StudentEnrollment.aggregate([
          { $match: { sectionId: { $in: secIds.map((id) => new mongoose.Types.ObjectId(id)) }, enrollmentStatus: "ACTIVE" } },
          { $group: { _id: "$sectionId", count: { $sum: 1 } } }
        ])
      : [];
    const countMap = new Map(enrollCounts.map((e) => [e._id.toString(), e.count]));

    const grouped = new Map();
    for (const a of assignments) {
      if (!a.sectionId || !a.subjectId) continue;
      const key = `${a.sectionId._id}-${a.subjectId._id}`;
      const ayLabel = a.academicYearId?.yearLabel || "2026-27";
      if (!grouped.has(key)) {
        grouped.set(key, {
          sectionId: a.sectionId._id,
          sectionName: a.sectionId.sectionName,
          yearNumber: a.sectionId.yearNumber,
          semesterNumber: a.sectionId.semesterNumber,
          department: a.sectionId.department,
          lectureHall: a.sectionId.lectureHall,
          academicYearLabel: ayLabel,
          studentCount: countMap.get(a.sectionId._id.toString()) || 0,
          subjectId: a.subjectId._id,
          courseCode: a.subjectId.courseCode,
          courseTitle: a.subjectId.courseTitle,
          periods: []
        });
      }
      const entry = grouped.get(key);
      if (!entry.periods.some((p) => p.dayOfWeek === a.dayOfWeek && p.periodNumber === a.periodNumber)) {
        entry.periods.push({ dayOfWeek: a.dayOfWeek, periodNumber: a.periodNumber });
      }
    }

    return res.status(200).json({
      success: true,
      data: Array.from(grouped.values())
    });
  } catch (error) {
    console.error("Get my faculty assignments error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to retrieve assigned sections and subjects."
    });
  }
};

module.exports = {
  getFacultyList,
  getFacultyById,
  createFaculty,
  updateFaculty,
  deleteFaculty,
  resetFacultyPassword,
  getSessionsAssignmentsOverview,
  assignFacultyToSectionSubject,
  deleteFacultyAssignment,
  getMyFacultyAssignments
};
