const PrivacyConsent = require('../models/PrivacyConsent');

const POLICY_VERSION = process.env.PRIVACY_POLICY_VERSION || '1.0.0';
const TERMS_VERSION = process.env.TERMS_VERSION || '1.0.0';

const PRIVACY_POLICY_URL = process.env.PRIVACY_POLICY_URL || '';
const TERMS_URL = process.env.TERMS_URL || '';

function getDocuments(_req, res) {
  return res.json({
    success: true,
    documents: {
      privacyPolicy: {
        version: POLICY_VERSION,
        url: PRIVACY_POLICY_URL,
      },
      terms: {
        version: TERMS_VERSION,
        url: TERMS_URL,
      },
    },
  });
}

async function acceptConsent(req, res, next) {
  try {
    const { documentType, version, accepted } = req.body;

    const currentVersion =
      documentType === 'privacy_policy'
        ? POLICY_VERSION
        : documentType === 'terms'
          ? TERMS_VERSION
          : null;

    if (!currentVersion) {
      return res.status(400).json({
        success: false,
        message: 'Invalid document type',
      });
    }

    if (version !== currentVersion) {
      return res.status(409).json({
        success: false,
        message: 'Document version has changed. Please review the latest version.',
        currentVersion,
      });
    }

    if (accepted !== true) {
      return res.status(400).json({
        success: false,
        message: 'Explicit acceptance is required',
      });
    }

    const consent = await PrivacyConsent.findOneAndUpdate(
      {
        userId: req.user._id,
        documentType,
        version: currentVersion,
      },
      {
        $setOnInsert: {
          userId: req.user._id,
          documentType,
          version: currentVersion,
          accepted: true,
          acceptedAt: new Date(),
          userAgent: String(req.headers['user-agent'] || '').slice(0, 500),
        },
      },
      {
        returnDocument: 'after',
        upsert: true,
        runValidators: true,
      }
    );

    return res.json({
      success: true,
      message: 'Consent recorded',
      consent: {
        documentType: consent.documentType,
        version: consent.version,
        accepted: consent.accepted,
        acceptedAt: consent.acceptedAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMyConsent(req, res, next) {
  try {
    const consents = await PrivacyConsent.find({
      userId: req.user._id,
    })
      .select('documentType version accepted acceptedAt')
      .sort({ acceptedAt: -1 })
      .lean();

    return res.json({
      success: true,
      consents,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDocuments,
  acceptConsent,
  getMyConsent,
};