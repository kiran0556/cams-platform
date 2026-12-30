const { AuditLog } = require("../models");

/**
 * Creates an audit log record for security, administrative, and academic events.
 * @param {Object} params
 * @param {Object} [params.req] - Express request object (extracts IP & User Agent)
 * @param {string|ObjectId} params.actorUserId - ID of user performing action
 * @param {string} params.actorRole - Role of user ('HOD'|'FACULTY'|'STUDENT')
 * @param {string} params.action - Event action string
 * @param {string} params.targetEntity - Name of affected collection / entity
 * @param {string|ObjectId} [params.targetEntityId] - Target document ID
 * @param {Object} [params.beforeState] - Snapshot before change
 * @param {Object} [params.afterState] - Snapshot after change
 * @param {string} [params.reason] - Explanation or reason
 */
const logAuditEvent = async ({
  req,
  actorUserId,
  actorRole,
  action,
  targetEntity,
  targetEntityId = null,
  beforeState = null,
  afterState = null,
  reason = null
}) => {
  try {
    let ipAddress = null;
    let userAgent = null;

    if (req) {
      ipAddress =
        req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
        req.socket?.remoteAddress ||
        req.ip ||
        null;
      userAgent = req.headers["user-agent"] || null;
    }

    await AuditLog.create({
      actorUserId,
      actorRole,
      action,
      targetEntity,
      targetEntityId,
      ipAddress,
      userAgent,
      beforeState,
      afterState,
      reason,
      timestamp: new Date()
    });
  } catch (err) {
    // Audit failure should not crash the primary operational request, but must be logged
    console.error("Audit log failed to record:", err.message);
  }
};

module.exports = {
  logAuditEvent
};
