const assert = require('node:assert/strict');
const { PassThrough } = require('node:stream');
const { test } = require('node:test');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { app } = require('../server');
const Contact = require('../models/models');
const Notification = require('../models/notificationModel');
const Resume = require('../models/resumeModel');
const SignUpForm = require('../models/signupModles');
const resumeStorage = require('../services/resumeStorage');

test('resume management and admin dashboard API', async (t) => {
  const originalSecret = process.env.SECRET_KEY;
  const originalAdminFindById = SignUpForm.findById;
  const originalResumeFindById = Resume.findById;
  const originalResumeFindOneAndUpdate = Resume.findOneAndUpdate;
  const originalResumeFindOneAndDelete = Resume.findOneAndDelete;
  const originalContactCountDocuments = Contact.countDocuments;
  const originalContactFind = Contact.find;
  const originalNotificationCountDocuments = Notification.countDocuments;
  const originalNotificationFind = Notification.find;
  const originalStorage = {
    storeResume: resumeStorage.storeResume,
    findStoredResume: resumeStorage.findStoredResume,
    openResumeStream: resumeStorage.openResumeStream,
    deleteStoredResume: resumeStorage.deleteStoredResume,
  };
  const secret = crypto.randomBytes(32).toString('hex');
  const admin = {
    _id: '507f1f77bcf86cd799439011',
    username: 'Portfolio Admin',
    email: 'admin@example.com',
    role: 'admin',
    authVersion: 0,
  };
  const token = jwt.sign(
    { userId: admin._id, authVersion: admin.authVersion },
    secret,
    { expiresIn: '1h', algorithm: 'HS256' }
  );
  const resumeBuffer = Buffer.from('%PDF-1.7\nresume contents\n%%EOF');
  const contacts = [
    {
      _id: '507f1f77bcf86cd799439031',
      name: 'Recent Visitor',
      email: 'recent@example.com',
      message: 'Please contact me about a project.',
      submitedAt: new Date('2026-12-29T10:00:00.000Z'),
    },
  ];
  const notifications = [
    {
      _id: '507f1f77bcf86cd799439041',
      relatedEntity: contacts[0]._id,
      status: 'unread',
    },
  ];
  let activeResume = null;
  let nextStorageId = 0;
  let failNextStorageUpload = false;
  const deletedStorageIds = [];
  let server;

  process.env.SECRET_KEY = secret;
  SignUpForm.findById = (id) => ({
    select: async () => (String(id) === admin._id ? admin : null),
  });
  Resume.findById = () => ({
    select() {
      return this;
    },
    lean: async () => activeResume,
  });
  Resume.findOneAndUpdate = async (filter, update) => {
    assert.equal(filter._id, 'active');
    const previous = activeResume;
    activeResume = { _id: 'active', ...update };
    return previous;
  };
  Resume.findOneAndDelete = async (filter) => {
    if (
      activeResume &&
      filter._id === 'active' &&
      filter.storageId === activeResume.storageId
    ) {
      const deleted = activeResume;
      activeResume = null;
      return deleted;
    }
    return null;
  };
  Contact.countDocuments = async () => contacts.length;
  Contact.find = () => ({
    sort() {
      return this;
    },
    limit() {
      return this;
    },
    lean: async () => contacts,
  });
  Notification.countDocuments = async ({ status }) =>
    notifications.filter((notification) => notification.status === status).length;
  Notification.find = () => ({
    select() {
      return this;
    },
    lean: async () => notifications,
  });
  resumeStorage.storeResume = async () => {
    if (failNextStorageUpload) {
      failNextStorageUpload = false;
      throw new Error('Simulated GridFS write failure');
    }
    nextStorageId += 1;
    return `storage-${nextStorageId}`;
  };
  resumeStorage.deleteStoredResume = async (storageId) => {
    deletedStorageIds.push(storageId);
  };
  resumeStorage.findStoredResume = async () =>
    activeResume ? { _id: activeResume.storageId, length: activeResume.size } : null;
  resumeStorage.openResumeStream = () => {
    const stream = new PassThrough();
    process.nextTick(() => stream.end(resumeBuffer));
    return stream;
  };

  try {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const authHeaders = { Authorization: `Bearer ${token}` };

    await t.test('rejects unauthenticated metadata, upload, delete, and dashboard requests', async () => {
      const metadata = await fetch(`${baseUrl}/api/admin/resume`);
      const upload = await fetch(`${baseUrl}/api/admin/resume`, { method: 'POST' });
      const deletion = await fetch(`${baseUrl}/api/admin/resume`, { method: 'DELETE' });
      const dashboard = await fetch(`${baseUrl}/api/admin/dashboard`);
      assert.equal(metadata.status, 401);
      assert.equal(upload.status, 401);
      assert.equal(deletion.status, 401);
      assert.equal(dashboard.status, 401);
    });

    await t.test('rejects non-PDF content and uploads larger than 5 MB', async () => {
      const invalid = new FormData();
      invalid.append(
        'resume',
        new Blob(['not a PDF'], { type: 'application/pdf' }),
        'resume.pdf'
      );
      const invalidResponse = await fetch(`${baseUrl}/api/admin/resume`, {
        method: 'POST',
        headers: authHeaders,
        body: invalid,
      });
      assert.equal(invalidResponse.status, 400);
      assert.match((await invalidResponse.json()).error, /valid PDF/);

      const oversized = new FormData();
      oversized.append(
        'resume',
        new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], {
          type: 'application/pdf',
        }),
        'large.pdf'
      );
      const oversizedResponse = await fetch(`${baseUrl}/api/admin/resume`, {
        method: 'POST',
        headers: authHeaders,
        body: oversized,
      });
      assert.equal(oversizedResponse.status, 413);
    });

    await t.test('uploads, replaces, and returns current resume metadata', async () => {
      const createUpload = () => {
        const formData = new FormData();
        formData.append(
          'resume',
          new Blob([resumeBuffer], { type: 'application/pdf' }),
          'portfolio.pdf'
        );
        return fetch(`${baseUrl}/api/admin/resume`, {
          method: 'POST',
          headers: authHeaders,
          body: formData,
        });
      };

      const firstUpload = await createUpload();
      const firstData = await firstUpload.json();
      assert.equal(firstUpload.status, 200);
      assert.equal(firstData.resume.filename, 'Kefyalew_Kindie_Resume.pdf');
      assert.equal(firstData.resume.mimeType, 'application/pdf');
      assert.equal(firstData.resume.size, resumeBuffer.length);
      assert.ok(firstData.resume.uploadedAt);

      const secondUpload = await createUpload();
      const secondData = await secondUpload.json();
      assert.equal(secondUpload.status, 200);
      assert.equal(secondData.resume.filename, 'Kefyalew_Kindie_Resume.pdf');
      assert.deepEqual(deletedStorageIds, ['storage-1']);

      const metadataResponse = await fetch(`${baseUrl}/api/admin/resume`, {
        headers: authHeaders,
      });
      const metadata = await metadataResponse.json();
      assert.equal(metadataResponse.status, 200);
      assert.equal(metadata.resume.size, resumeBuffer.length);
      assert.equal(activeResume.storageId, 'storage-2');
    });

    await t.test('keeps the active resume when storing its replacement fails', async () => {
      const currentResume = activeResume;
      failNextStorageUpload = true;
      const formData = new FormData();
      formData.append(
        'resume',
        new Blob([resumeBuffer], { type: 'application/pdf' }),
        'replacement.pdf'
      );
      const response = await fetch(`${baseUrl}/api/admin/resume`, {
        method: 'POST',
        headers: authHeaders,
        body: formData,
      });
      assert.equal(response.status, 500);
      assert.equal(activeResume, currentResume);
      assert.equal(activeResume.storageId, 'storage-2');
    });

    await t.test('publicly downloads the latest PDF with a stable filename', async () => {
      const response = await fetch(`${baseUrl}/api/public/resume/download`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), 'application/pdf');
      assert.equal(
        response.headers.get('content-disposition'),
        'attachment; filename="Kefyalew_Kindie_Resume.pdf"'
      );
      assert.deepEqual(Buffer.from(await response.arrayBuffer()), resumeBuffer);
    });

    await t.test('serves real dashboard statistics and recent message status', async () => {
      const response = await fetch(`${baseUrl}/api/admin/dashboard`, {
        headers: authHeaders,
      });
      const dashboard = await response.json();
      assert.equal(response.status, 200);
      assert.equal(dashboard.admin.username, admin.username);
      assert.deepEqual(dashboard.stats, {
        totalMessages: 1,
        unreadNotifications: 1,
        hasResume: true,
        latestMessageAt: contacts[0].submitedAt.toISOString(),
      });
      assert.equal(dashboard.recentMessages[0].name, contacts[0].name);
      assert.equal(dashboard.recentMessages[0].status, 'unread');
      assert.equal(dashboard.recentMessages[0].notificationId, notifications[0]._id);
    });

    await t.test('deletes the current resume and returns a clear public 404', async () => {
      const deletion = await fetch(`${baseUrl}/api/admin/resume`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      assert.equal(deletion.status, 200);
      assert.deepEqual(deletedStorageIds, ['storage-1', 'storage-2']);

      const download = await fetch(`${baseUrl}/api/public/resume/download`);
      assert.equal(download.status, 404);
      assert.match((await download.json()).error, /No resume has been uploaded/);
    });
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (originalSecret === undefined) delete process.env.SECRET_KEY;
    else process.env.SECRET_KEY = originalSecret;
    SignUpForm.findById = originalAdminFindById;
    Resume.findById = originalResumeFindById;
    Resume.findOneAndUpdate = originalResumeFindOneAndUpdate;
    Resume.findOneAndDelete = originalResumeFindOneAndDelete;
    Contact.countDocuments = originalContactCountDocuments;
    Contact.find = originalContactFind;
    Notification.countDocuments = originalNotificationCountDocuments;
    Notification.find = originalNotificationFind;
    Object.assign(resumeStorage, originalStorage);
  }
});
