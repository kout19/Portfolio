const express = require('express');
const multer = require('multer');
const Contact = require('../models/models');
const Notification = require('../models/notificationModel');
const Resume = require('../models/resumeModel');
const requireAdmin = require('./authMiddleware');
const resumeStorage = require('../services/resumeStorage');

const router = express.Router();
const RESUME_ID = 'active';
const RESUME_FILENAME = 'Kefyalew_Kindie_Resume.pdf';
const MAX_RESUME_SIZE = 5 * 1024 * 1024;
const PDF_SIGNATURE = Buffer.from('%PDF-');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_SIZE },
  fileFilter: (req, file, callback) => {
    const isPdfName = /\.pdf$/i.test(file.originalname);
    if (!isPdfName || file.mimetype !== 'application/pdf') {
      return callback(new Error('Only PDF files are allowed'));
    }
    return callback(null, true);
  },
});

const parseResume = (req, res, next) => {
  upload.single('resume')(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Resume PDF must be 5 MB or smaller' });
    }
    if (error instanceof multer.MulterError || error instanceof Error) {
      return res.status(400).json({ error: error.message || 'Invalid resume upload' });
    }
    return next(error);
  });
};

const resumeMetadata = (resume) =>
  resume
    ? {
        filename: resume.filename,
        mimeType: resume.mimeType,
        size: resume.size,
        uploadedAt: resume.uploadedAt,
      }
    : null;

router.get('/admin/resume', requireAdmin, async (req, res) => {
  try {
    const resume = await Resume.findById(RESUME_ID).lean();
    return res.status(200).json({ resume: resumeMetadata(resume) });
  } catch (error) {
    console.error('Resume metadata lookup failed:', error.name);
    return res.status(500).json({ error: 'Unable to load resume information' });
  }
});

router.post('/admin/resume', requireAdmin, parseResume, async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Choose a PDF file to upload' });
  }
  const signatureIndex = req.file.buffer
    .subarray(0, 1024)
    .indexOf(PDF_SIGNATURE);
  if (signatureIndex < 0) {
    return res.status(400).json({ error: 'The selected file is not a valid PDF' });
  }

  const uploadedAt = new Date();
  let storageId;
  let metadataCommitted = false;
  let previousResume;

  try {
    storageId = await resumeStorage.storeResume(req.file.buffer, {
      uploadedBy: String(req.admin._id),
      originalFilename: req.file.originalname,
      uploadedAt,
    });
    previousResume = await Resume.findOneAndUpdate(
      { _id: RESUME_ID },
      {
        storageId,
        filename: RESUME_FILENAME,
        mimeType: 'application/pdf',
        size: req.file.size,
        uploadedAt,
        uploadedBy: String(req.admin._id),
      },
      {
        upsert: true,
        returnDocument: 'before',
        runValidators: true,
      }
    );
    metadataCommitted = true;

    let cleanupWarning;
    if (previousResume?.storageId) {
      try {
        const previousFile = await resumeStorage.findStoredResume(
          previousResume.storageId
        );
        if (previousFile) {
          await resumeStorage.deleteStoredResume(previousResume.storageId);
        }
      } catch (cleanupError) {
        cleanupWarning = 'The new resume is active, but the previous file could not be removed.';
        console.error('Previous resume cleanup failed:', cleanupError.name);
      }
    }

    const currentResume = await Resume.findById(RESUME_ID).lean();
    return res.status(200).json({
      message: 'Resume uploaded successfully',
      warning: cleanupWarning,
      resume: resumeMetadata(currentResume),
    });
  } catch (error) {
    if (storageId && !metadataCommitted) {
      try {
        await resumeStorage.deleteStoredResume(storageId);
      } catch (cleanupError) {
        console.error('Failed resume upload cleanup:', cleanupError.name);
      }
    }
    console.error('Resume upload failed:', error.name);
    return res.status(500).json({ error: 'Unable to save the uploaded resume' });
  }
});

router.delete('/admin/resume', requireAdmin, async (req, res) => {
  try {
    const resume = await Resume.findById(RESUME_ID).lean();
    if (!resume) {
      return res.status(404).json({ error: 'There is no resume to delete' });
    }

    const storedFile = await resumeStorage.findStoredResume(resume.storageId);
    if (storedFile) {
      await resumeStorage.deleteStoredResume(resume.storageId);
    }
    const deletedResume = await Resume.findOneAndDelete({
      _id: RESUME_ID,
      storageId: resume.storageId,
    });
    if (!deletedResume) {
      return res.status(409).json({ error: 'Resume changed during deletion; try again' });
    }
    return res.status(200).json({ message: 'Resume deleted successfully' });
  } catch (error) {
    console.error('Resume deletion failed:', error.name);
    return res.status(500).json({ error: 'Unable to delete the current resume' });
  }
});

router.get('/admin/dashboard', requireAdmin, async (req, res) => {
  try {
    const [totalMessages, unreadNotifications, resume, recentContacts] =
      await Promise.all([
        Contact.countDocuments(),
        Notification.countDocuments({ status: 'unread' }),
        Resume.findById(RESUME_ID).select('filename').lean(),
        Contact.find().sort({ submitedAt: -1 }).limit(5).lean(),
      ]);

    const contactIds = recentContacts.map((contact) => contact._id);
    const messageNotifications = contactIds.length
      ? await Notification.find({ relatedEntity: { $in: contactIds } })
          .select('_id relatedEntity status')
          .lean()
      : [];
    const notificationsByContact = new Map(
      messageNotifications.map((notification) => [
        String(notification.relatedEntity),
        notification,
      ])
    );
    const recentMessages = recentContacts.map((contact) => {
      const notification = notificationsByContact.get(String(contact._id));
      return {
        id: String(contact._id),
        notificationId: notification ? String(notification._id) : null,
        name: contact.name,
        email: contact.email,
        message: contact.message,
        submittedAt: contact.submitedAt,
        status: notification?.status || 'read',
      };
    });

    return res.status(200).json({
      admin: {
        id: String(req.admin._id),
        username: req.admin.username,
        email: req.admin.email,
        role: req.admin.role,
      },
      stats: {
        totalMessages,
        unreadNotifications,
        hasResume: Boolean(resume),
        latestMessageAt: recentMessages[0]?.submittedAt || null,
      },
      recentMessages,
    });
  } catch (error) {
    console.error('Admin dashboard summary failed:', error.name);
    return res.status(500).json({ error: 'Unable to load dashboard information' });
  }
});

router.get('/public/resume/download', async (req, res) => {
  try {
    const resume = await Resume.findById(RESUME_ID).lean();
    if (!resume) {
      return res.status(404).json({ error: 'No resume has been uploaded yet' });
    }

    const storedFile = await resumeStorage.findStoredResume(resume.storageId);
    if (!storedFile) {
      return res.status(404).json({ error: 'The current resume file is unavailable' });
    }

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${RESUME_FILENAME}"`,
      'Content-Length': String(resume.size),
      'Cache-Control': 'no-store',
    });

    const downloadStream = resumeStorage.openResumeStream(resume.storageId);
    downloadStream.once('error', (error) => {
      console.error('Public resume download failed:', error.name);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Unable to download the current resume' });
      } else {
        res.destroy(error);
      }
    });
    downloadStream.pipe(res);
    return undefined;
  } catch (error) {
    console.error('Public resume lookup failed:', error.name);
    return res.status(500).json({ error: 'Unable to download the current resume' });
  }
});

module.exports = router;
