const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { User, Student, Faculty, StudentEnrollment, Section } = require("../models");
const { logAuditEvent } = require("../services/auditService");
const { COOKIE_NAME } = require("../middleware/authMiddleware");
const {
  escapeRegex,
  createActivationToken,
  hashActivationToken
} = require("../utils/securityHelpers");

const TOKEN_EXPIRY = process.env.TOKEN_EXPIRY || "8h";
const COOKIE_MAX_AGE = 8 * 60 * 60 * 1000; // 8 hours

const getCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
  path: "/",
  maxAge: COOKIE_MAX_AGE
});

const createToken = (user) => {
  if (!process.env.JWT_ACCESS_SECRET) {
    throw new Error("JWT_ACCESS_SECRET is missing from .env");
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      id: user._id.toString(),
      role: user.role,
      mustChangePassword: user.mustChangePassword
    },
    process.env.JWT_ACCESS_SECRET,
    {
      expiresIn: TOKEN_EXPIRY
    }
  );
};

/**
 * POST /api/auth/login
 * Universal login for HOD, Faculty, and Students.
 * Accepts email, roll number (students), or faculty code (faculty).
 */
const login = async (req, res) => {
  try {
    const { identifier, email, password, role: requestedRole } = req.body;
    const loginInput = (identifier || email || "").trim();

    if (!loginInput || !password) {
      return res.status(400).json({
        success: false,
        message: "Login identifier and password are required."
      });
    }

    const isEmail = loginInput.includes("@");

    // 1. Domain Authorization Check: only institutional @svrec.ac.in emails allowed
    if (isEmail) {
      const emailDomain = loginInput.toLowerCase().split("@")[1];
      if (emailDomain !== "svrec.ac.in") {
        return res.status(403).json({
          success: false,
          message: `Not authorized: '${emailDomain}' is not an authorized domain. Only official institutional emails (@svrec.ac.in) are permitted to access this portal.`
        });
      }
    }

    let user = null;
    let matchedStudent = null;
    let matchedFaculty = null;

    if (isEmail) {
      user = await User.findOne({
        email: loginInput.toLowerCase()
      }).select("+passwordHash");

      if (user && user.role === "STUDENT") {
        matchedStudent = await Student.findOne({
          $or: [{ userId: user._id }, { collegeEmail: loginInput.toLowerCase() }]
        });
      }

      // If user entered institutional email but no account exists in DB:
      if (!user) {
        return res.status(404).json({
          success: false,
          message: `No account found with email '${loginInput}'. Please check your email or contact HOD.`
        });
      }
    } else {
      // HOD tab strictly accepts ONLY the registered HOD email address
      if (requestedRole === "HOD") {
        return res.status(403).json({
          success: false,
          message: "HOD login accepts only the registered HOD email address."
        });
      }

      // Identifier is roll number or faculty code
      const safeInput = escapeRegex(loginInput);
      // 1. Try student roll number match (case-insensitive)
      if (requestedRole !== "FACULTY") {
        const rollNumberRegex = new RegExp(`^${safeInput}$`, "i");
        matchedStudent = await Student.findOne({ rollNumber: rollNumberRegex });

        if (matchedStudent) {
          if (matchedStudent.userId) {
            user = await User.findById(matchedStudent.userId).select("+passwordHash");
          }
          if (!user) {
            user = await User.findOne({
              $or: [
                { email: matchedStudent.collegeEmail },
                { email: `${matchedStudent.rollNumber.toLowerCase()}@svrec.ac.in` },
                { profileRef: matchedStudent._id }
              ]
            }).select("+passwordHash");
          }

          if (!user) {
            return res.status(403).json({
              success: false,
              message: "Student portal account is not yet activated. Please contact your HOD."
            });
          }
        }
      }

      // 2. Try faculty short code match (e.g. KR, NMMH, MVR)
      if (!user && requestedRole !== "STUDENT") {
        const facultyCodeRegex = new RegExp(`^${safeInput}$`, "i");
        matchedFaculty = await Faculty.findOne({ facultyCode: facultyCodeRegex });

        if (matchedFaculty) {
          if (matchedFaculty.userId) {
            user = await User.findById(matchedFaculty.userId).select("+passwordHash");
          }
          if (!user) {
            user = await User.findOne({ email: matchedFaculty.collegeEmail }).select("+passwordHash");
          }
        }
      }

      // 3. Fallback check by constructed email (only when no role conflict)
      if (!user && requestedRole !== "FACULTY" && requestedRole !== "STUDENT") {
        user = await User.findOne({
          email: `${loginInput.toLowerCase()}@svrec.ac.in`
        }).select("+passwordHash");
        if (user && user.role === "STUDENT" && !matchedStudent) {
          matchedStudent = await Student.findOne({ userId: user._id });
        }
      }

      // If requestedRole is STUDENT and student is not in database:
      if (requestedRole === "STUDENT" && !matchedStudent) {
        return res.status(403).json({
          success: false,
          message: "Student portal allows only enrolled Student accounts."
        });
      }

      // If requestedRole is FACULTY and faculty is not in database:
      if (requestedRole === "FACULTY" && (!matchedFaculty || !user || user.role !== "FACULTY")) {
        return res.status(403).json({
          success: false,
          message: "Faculty portal allows only registered Faculty emails or faculty short codes."
        });
      }

      if (!user) {
        return res.status(404).json({
          success: false,
          message: `Account '${loginInput}' not found in database. Please contact HOD.`
        });
      }
    }

    // Strict Role check: Ensure portal tab / frontend matches user's registered role
    if (requestedRole && user.role !== requestedRole) {
      return res.status(403).json({
        success: false,
        message:
          requestedRole === "HOD"
            ? "HOD portal allows only the HOD account."
            : requestedRole === "FACULTY"
            ? "Faculty portal allows only Faculty accounts."
            : "Student portal allows only Student accounts."
      });
    }

    // Check if student profile is inactive
    if (matchedStudent && matchedStudent.profileStatus && matchedStudent.profileStatus !== "ACTIVE") {
      return res.status(403).json({
        success: false,
        message: `Your student profile (${matchedStudent.rollNumber}) is inactive. Please contact HOD / College Administrator to activate.`
      });
    }

    // Check if user account is inactive
    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your profile is inactive. Please contact HOD / College Administrator."
      });
    }

    // Check temporary account lock
    if (user.lockUntil && user.lockUntil > new Date()) {
      const waitMinutes = Math.ceil((user.lockUntil - new Date()) / 60000);
      return res.status(423).json({
        success: false,
        message: `Account temporarily locked due to multiple failed attempts. Try again in ${waitMinutes} minutes.`
      });
    }

    // Verify Password strictly against bcrypt hash
    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      const failedAttempts = (user.failedLoginAttempts || 0) + 1;
      const updates = { failedLoginAttempts: failedAttempts };

      if (failedAttempts >= 5) {
        updates.lockUntil = new Date(Date.now() + 15 * 60 * 1000); // 15-minute lock
      }

      await User.updateOne({ _id: user._id }, { $set: updates });

      return res.status(401).json({
        success: false,
        message: "Invalid credentials. If your account is not activated yet, please use an HOD-issued activation code."
      });
    }

    // Reset failed login state & record login time
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          failedLoginAttempts: 0,
          lockUntil: null,
          lastLoginAt: new Date()
        }
      }
    );

    const token = createToken(user);
    res.cookie(COOKIE_NAME, token, getCookieOptions());

    // Resolve profile details for immediate frontend state
    let profileData = null;
    if (user.role === "STUDENT") {
      profileData = await Student.findOne({ userId: user._id }).lean();
      if (profileData) {
        let enrollment = await StudentEnrollment.findOne({
          studentId: profileData._id,
          enrollmentStatus: "ACTIVE"
        }).populate("sectionId");

        // If enrollment or sectionId is missing, automatically link to student's respected section
        if (!enrollment || !enrollment.sectionId) {
          const targetSem = profileData.semesterNumber || 5;
          const targetSecLetter = (profileData.sectionName || "A").trim().toUpperCase();
          const targetYear =
            profileData.currentYearNumber ||
            (profileData.currentYear === "I" ? 1 : profileData.currentYear === "II" ? 2 : profileData.currentYear === "III" ? 3 : 4);

          let sec = await Section.findOne({
            sectionName: targetSecLetter,
            semesterNumber: targetSem
          });
          if (!sec) {
            sec = await Section.findOne({
              sectionName: targetSecLetter,
              yearNumber: targetYear
            });
          }
          if (sec) {
            enrollment = await StudentEnrollment.findOneAndUpdate(
              { studentId: profileData._id, enrollmentStatus: "ACTIVE" },
              {
                $set: {
                  studentId: profileData._id,
                  sectionId: sec._id,
                  academicYearId: sec.academicYearId,
                  enrollmentStatus: "ACTIVE"
                }
              },
              { upsert: true, returnDocument: "after" }
            ).populate("sectionId");
          }
        }

        if (enrollment && enrollment.sectionId) {
          profileData.sectionId = enrollment.sectionId;
        }
      }
    } else if (user.role === "FACULTY") {
      profileData = await Faculty.findOne({ userId: user._id }).lean();
    }

    // Audit log
    await logAuditEvent({
      req,
      actorUserId: user._id,
      actorRole: user.role,
      action: "USER_LOGIN",
      targetEntity: "users",
      targetEntityId: user._id
    });

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        profile: profileData
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      success: false,
      message: "An internal error occurred during authentication."
    });
  }
};

/**
 * POST /api/auth/change-password
 * Mandatory for first login or voluntary user password update.
 */
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required."
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long."
      });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({
        success: false,
        message: "New password cannot be the same as your current password."
      });
    }

    const user = await User.findById(req.user.id).select("+passwordHash");

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "User account is unavailable."
      });
    }

    const currentMatches = await bcrypt.compare(
      currentPassword,
      user.passwordHash
    );

    if (!currentMatches) {
      return res.status(400).json({
        success: false,
        message: "Current password does not match our records."
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    user.passwordHash = newPasswordHash;
    user.mustChangePassword = false;
    await user.save();

    const freshToken = createToken(user);
    res.cookie(COOKIE_NAME, freshToken, getCookieOptions());

    await logAuditEvent({
      req,
      actorUserId: user._id,
      actorRole: user.role,
      action: "USER_PASSWORD_CHANGE",
      targetEntity: "users",
      targetEntityId: user._id
    });

    return res.status(200).json({
      success: true,
      message: "Password changed successfully.",
      token: freshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword
      }
    });
  } catch (error) {
    console.error("Change password error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update password. Please try again."
    });
  }
};

/**
 * POST /api/auth/logout
 */
const logout = async (req, res) => {
  try {
    if (req.user) {
      await logAuditEvent({
        req,
        actorUserId: req.user.id,
        actorRole: req.user.role,
        action: "USER_LOGOUT",
        targetEntity: "users",
        targetEntityId: req.user.id
      });
    }

    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "strict" : "lax",
      path: "/"
    });

    return res.status(200).json({
      success: true,
      message: "Logged out successfully."
    });
  } catch (error) {
    console.error("Logout error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Logout error occurred."
    });
  }
};

/**
 * GET /api/auth/me
 * Restores session & returns authenticated user with role-specific profile.
 */
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account not found or inactive."
      });
    }

    let profile = null;
    if (user.role === "STUDENT") {
      profile = await Student.findOne({ userId: user._id }).lean();
      if (profile) {
        let enrollment = await StudentEnrollment.findOne({
          studentId: profile._id,
          enrollmentStatus: "ACTIVE"
        }).populate("sectionId");

        // If enrollment or sectionId is missing, automatically link to student's respected section
        if (!enrollment || !enrollment.sectionId) {
          const targetSem = profile.semesterNumber || 5;
          const targetSecLetter = (profile.sectionName || "A").trim().toUpperCase();
          const targetYear =
            profile.currentYearNumber ||
            (profile.currentYear === "I" ? 1 : profile.currentYear === "II" ? 2 : profile.currentYear === "III" ? 3 : 4);

          let sec = await Section.findOne({
            sectionName: targetSecLetter,
            semesterNumber: targetSem
          });
          if (!sec) {
            sec = await Section.findOne({
              sectionName: targetSecLetter,
              yearNumber: targetYear
            });
          }
          if (sec) {
            enrollment = await StudentEnrollment.findOneAndUpdate(
              { studentId: profile._id, enrollmentStatus: "ACTIVE" },
              {
                $set: {
                  studentId: profile._id,
                  sectionId: sec._id,
                  academicYearId: sec.academicYearId,
                  enrollmentStatus: "ACTIVE"
                }
              },
              { upsert: true, returnDocument: "after" }
            ).populate("sectionId");
          }
        }

        if (enrollment && enrollment.sectionId) {
          profile.sectionId = enrollment.sectionId;
        }
      }
    } else if (user.role === "FACULTY") {
      profile = await Faculty.findOne({ userId: user._id }).lean();
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
        profile
      }
    });
  } catch (error) {
    console.error("Get user error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve session profile."
    });
  }
};

/**
 * POST /api/auth/activate
 * Activates a new or password-reset account using a one-time HOD-issued activation code.
 */
const activateAccount = async (req, res) => {
  try {
    const { identifier, activationCode, newPassword } = req.body;
    const loginInput = (identifier || "").trim();

    if (!loginInput || !activationCode || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Identifier, activation code, and new password are required."
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must be at least 8 characters long."
      });
    }

    const tokenHash = hashActivationToken(activationCode);
    const safeInput = escapeRegex(loginInput);

    let user = null;
    if (loginInput.includes("@")) {
      user = await User.findOne({ email: loginInput.toLowerCase() }).select("+activationTokenHash");
    } else {
      const stu = await Student.findOne({ rollNumber: new RegExp(`^${safeInput}$`, "i") });
      if (stu?.userId) {
        user = await User.findById(stu.userId).select("+activationTokenHash");
      } else {
        const fac = await Faculty.findOne({ facultyCode: new RegExp(`^${safeInput}$`, "i") });
        if (fac?.userId) {
          user = await User.findById(fac.userId).select("+activationTokenHash");
        }
      }
    }

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Invalid identifier or activation code."
      });
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Atomic single-use activation: prevents race conditions and rejects expired/invalid/reused codes
    const activatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        isActive: true,
        activationTokenHash: tokenHash,
        activationExpiresAt: { $gt: new Date() }
      },
      {
        $set: {
          passwordHash: newPasswordHash,
          mustChangePassword: false,
          activationTokenHash: null,
          activationExpiresAt: null,
          failedLoginAttempts: 0,
          lockUntil: null
        }
      },
      { returnDocument: "after" }
    );

    if (!activatedUser) {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired activation code."
      });
    }

    await logAuditEvent({
      req,
      actorUserId: activatedUser._id,
      actorRole: activatedUser.role,
      action: "ACCOUNT_ACTIVATED",
      targetEntity: "users",
      targetEntityId: activatedUser._id,
      reason: "User activated account via one-time activation code"
    });

    return res.status(200).json({
      success: true,
      message: "Account activated successfully. You can now sign in with your new password."
    });
  } catch (error) {
    console.error("Account activation error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to activate account."
    });
  }
};

/**
 * POST /api/auth/activation-code
 * HOD-only endpoint to generate a one-time activation code for a user without exposing passwords.
 */
const issueActivationCode = async (req, res) => {
  try {
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ success: false, message: "userId is required." });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    const { code, hash, expiresAt } = createActivationToken(72);
    user.activationTokenHash = hash;
    user.activationExpiresAt = expiresAt;
    await user.save();

    await logAuditEvent({
      req,
      actorUserId: req.user.id,
      actorRole: req.user.role,
      action: "USER_PASSWORD_RESET",
      targetEntity: "users",
      targetEntityId: user._id,
      reason: `HOD issued 72h activation code for ${user.email}`
    });

    return res.status(200).json({
      success: true,
      message: "One-time activation code generated.",
      data: {
        email: user.email,
        activationCode: code,
        expiresAt
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to generate activation code." });
  }
};

module.exports = {
  login,
  changePassword,
  logout,
  getCurrentUser,
  activateAccount,
  issueActivationCode
};
