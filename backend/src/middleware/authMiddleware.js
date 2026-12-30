const jwt = require("jsonwebtoken");
const { User, Student, Faculty } = require("../models");

const COOKIE_NAME = "cams_access_token";

/**
 * Validates JWT from HTTP-only cookie or Authorization Bearer header.
 */
const requireAuth = async (req, res, next) => {
  try {
    let token = null;

    if (req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      token = req.cookies?.[COOKIE_NAME];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Authentication required. Please sign in."
      });
    }

    if (!process.env.JWT_ACCESS_SECRET) {
      throw new Error("JWT_ACCESS_SECRET is missing from server configuration.");
    }

    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

    const user = await User.findById(decoded.sub || decoded.id);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Account not found or inactive. Please contact administration."
      });
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
      profileRef: user.profileRef,
      profileModel: user.profileModel
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        code: "TOKEN_EXPIRED",
        message: "Session expired. Please log in again."
      });
    }

    return res.status(401).json({
      success: false,
      message: "Session invalid. Please sign in again."
    });
  }
};

/**
 * Restricts access to specific role(s) (e.g. requireRole('HOD', 'FACULTY') or requireRole(['HOD', 'FACULTY'])).
 */
const requireRole = (...allowedRoles) => {
  const roles = allowedRoles.flat();
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required."
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Access is restricted to: ${roles.join(", ")}.`
      });
    }

    next();
  };
};

/**
 * Enforces first-login password reset before accessing application features.
 */
const requirePasswordChanged = (req, res, next) => {
  if (req.user?.mustChangePassword) {
    return res.status(403).json({
      success: false,
      code: "PASSWORD_CHANGE_REQUIRED",
      message: "Initial password change required before accessing academic records."
    });
  }

  next();
};

/**
 * Attaches student or faculty profile to req.student / req.faculty for record-level authorization.
 */
const attachProfileContext = async (req, res, next) => {
  try {
    if (!req.user) return next();

    if (req.user.role === "STUDENT") {
      const student = await Student.findOne({ userId: req.user._id });
      if (student) {
        req.student = student;
      }
    } else if (req.user.role === "FACULTY") {
      const faculty = await Faculty.findOne({ userId: req.user._id });
      if (faculty) {
        req.faculty = faculty;
      }
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = {
  requireAuth,
  requireRole,
  requirePasswordChanged,
  attachProfileContext,
  COOKIE_NAME
};
