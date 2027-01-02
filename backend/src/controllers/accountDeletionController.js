const mongoose = require('mongoose');
const AccountDeletionRequest = require('../models/AccountDeletionRequest');

const RECENT_LOGIN_WINDOW_MS = 15 * 60 * 1000;

function requireRecentLogin(req, res) {
  const issuedAt = Number(req.auth?.iat);

  if (!issuedAt) {
    res.status(401).json({
      success: false,
      message: 'Please log in again before requesting account deletion',
    });
    return false;
  }

  const tokenIssuedAt = issuedAt * 1000;
  const age = Date.now() - tokenIssuedAt;

  if (age < 0 || age > RECENT_LOGIN_WINDOW_MS) {
    res.status(401).json({
      success: false,
      message: 'For security, please log in again and retry within 15 minutes',
    });
    return false;
  }

  return true;
}

async function requestDeletion(req, res, next) {
  try {
    if (!['customer', 'labour'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Only customer and labour accounts can request deletion',
      });
    }

    if (!requireRecentLogin(req, res)) return;

    const reason =
      typeof req.body.reason === 'string'
        ? req.body.reason.trim().slice(0, 500)
        : '';

    const userId = req.user._id.toString();

    const existing = await AccountDeletionRequest.findOne({
      activeRequestKey: userId,
    }).lean();

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An active deletion request already exists',
        request: {
          id: existing._id,
          status: existing.status,
          requestedAt: existing.requestedAt,
        },
      });
    }

    const request = await AccountDeletionRequest.create({
      userId: req.user._id,
      role: req.user.role,
      reason,
      status: 'pending',
      activeRequestKey: userId,
      auditTrail: [{
        actorId: req.user._id,
        action: 'requested',
        at: new Date(),
      }],
    });

    return res.status(201).json({
      success: true,
      message: 'Account deletion request submitted successfully',
      request: {
        id: request._id,
        status: request.status,
        requestedAt: request.requestedAt,
      },
    });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An active deletion request already exists',
      });
    }

    next(err);
  }
}

async function getDeletionStatus(req, res, next) {
  try {
    const request = await AccountDeletionRequest.findOne({
      userId: req.user._id,
    })
      .select('status reason requestedAt cancelledAt processedAt')
      .sort({ requestedAt: -1 })
      .lean();

    return res.json({
      success: true,
      request: request || null,
    });
  } catch (err) {
    next(err);
  }
}

async function cancelDeletion(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid deletion request ID',
      });
    }

    const request = await AccountDeletionRequest.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user._id,
        status: 'pending',
      },
      {
        $set: {
          status: 'cancelled',
          cancelledAt: new Date(),
        },
        $push: {
          auditTrail: {
            actorId: req.user._id,
            action: 'cancelled',
            at: new Date(),
          },
        },
        $unset: {
          activeRequestKey: 1,
        },
      },
      { returnDocument: 'after' }
    );

    if (!request) {
      return res.status(404).json({
        success: false,
        message: 'Pending deletion request not found',
      });
    }

    return res.json({
      success: true,
      message: 'Account deletion request cancelled',
      request: {
        id: request._id,
        status: request.status,
        cancelledAt: request.cancelledAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  requestDeletion,
  getDeletionStatus,
  cancelDeletion,
};