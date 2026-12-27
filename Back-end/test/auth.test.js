const assert = require('node:assert/strict');
const { test } = require('node:test');
const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const jwt = require('jsonwebtoken');
const { app } = require('../server');
const Contact = require('../models/models');
const Notification = require('../models/notificationModel');
const SignUpForm = require('../models/signupModles');

test('administrator auth and contact API contracts', async (t) => {
  const originalSecret = process.env.SECRET_KEY;
  const smtpKeys = [
    'SMTP_HOST',
    'SMTP_PORT',
    'SMTP_USER',
    'SMTP_PASS',
    'SMTP_SECURE',
    'NOTIFICATION_EMAIL',
  ];
  const originalSmtp = Object.fromEntries(
    smtpKeys.map((key) => [key, process.env[key]])
  );
  const originalFindOne = SignUpForm.findOne;
  const originalFindById = SignUpForm.findById;
  const originalFindByIdAndUpdate = SignUpForm.findByIdAndUpdate;
  const originalAdminCountDocuments = SignUpForm.countDocuments;
  const originalCountDocuments = Notification.countDocuments;
  const originalNotificationFind = Notification.find;
  const originalNotificationFindById = Notification.findById;
  const originalNotificationFindByIdAndUpdate = Notification.findByIdAndUpdate;
  const originalNotificationFindByIdAndDelete = Notification.findByIdAndDelete;
  const originalContactSave = Contact.prototype.save;
  const originalNotificationSave = Notification.prototype.save;
  const secret = crypto.randomBytes(32).toString('hex');
  const user = {
    _id: '507f1f77bcf86cd799439011',
    username: 'Portfolio Admin',
    email: 'admin@example.com',
    password: await bcrypt.hash('correct-password', 4),
    role: 'admin',
    authVersion: 0,
  };
  let administratorCount = 1;
  const notification = {
    _id: '507f1f77bcf86cd799439022',
    message: 'New contact message from Portfolio Visitor',
    type: 'info',
    status: 'unread',
    relatedEntity: '507f1f77bcf86cd799439023',
    createdAt: new Date('2026-01-01T12:00:00.000Z'),
  };
  const contactMessage = {
    _id: notification.relatedEntity,
    name: 'Portfolio Visitor',
    email: 'visitor@example.com',
    message: 'Please contact me about a project.',
    submitedAt: new Date('2026-01-01T11:59:00.000Z'),
  };
  let savedContact;
  let savedNotifications = [];
  let server;

  process.env.SECRET_KEY = secret;
  smtpKeys.forEach((key) => {
    process.env[key] = '';
  });
  SignUpForm.countDocuments = async ({ role }) =>
    role === 'admin' ? administratorCount : 0;
  SignUpForm.findOne = (filter) => ({
    select: async () =>
      filter.email === user.email &&
      filter.role === 'admin' &&
      user.role === 'admin'
        ? user
        : null,
  });
  SignUpForm.findById = (id) => ({
    select: async () => (String(id) === user._id ? user : null),
  });
  SignUpForm.findByIdAndUpdate = (id, update) => ({
    select: async () => {
      if (String(id) !== user._id) return null;
      user.authVersion = (user.authVersion || 0) + update.$inc.authVersion;
      return user;
    },
  });
  Notification.countDocuments = async () => 2;
  Notification.find = () => ({
    sort() {
      return this;
    },
    limit: async () => [notification],
  });
  Notification.findById = (id) => ({
    populate: async () =>
      String(id) === notification._id
        ? { ...notification, relatedEntity: contactMessage }
        : null,
  });
  Notification.findByIdAndUpdate = async (id, changes) => {
    if (String(id) !== notification._id) return null;
    Object.assign(notification, changes);
    return notification;
  };
  Notification.findByIdAndDelete = async (id) =>
    String(id) === notification._id ? notification : null;

  try {
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    await t.test('allows browser preflight from a configured frontend origin', async () => {
      const configuredOrigins = (process.env.CORS_ORIGINS || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
      const allowsAnyOrigin =
        !configuredOrigins.length || configuredOrigins.includes('*');
      const origin = allowsAnyOrigin ? 'http://localhost:3000' : configuredOrigins[0];
      const response = await fetch(`${baseUrl}/submit-contact`, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      });

      assert.equal(response.status, 204);
      assert.equal(
        response.headers.get('access-control-allow-origin'),
        allowsAnyOrigin ? '*' : origin
      );
      assert.match(response.headers.get('access-control-allow-methods'), /POST/);
    });

    await t.test('rejects invalid credentials without revealing account details', async () => {
      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: 'wrong-password' }),
      });
      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'Invalid email or password' });
    });

    await t.test('verifies bcrypt and issues a signed, expiring admin token', async () => {
      const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: 'correct-password' }),
      });
      const data = await response.json();
      const claims = jwt.verify(data.token, secret, { algorithms: ['HS256'] });
      assert.equal(response.status, 200);
      assert.equal(claims.userId, user._id);
      assert.equal(claims.authVersion, 0);
      assert.equal(data.expiresIn, 3600);
      assert.deepEqual(data.admin, {
        id: user._id,
        username: user.username,
        email: user.email,
        role: 'admin',
      });
      assert.equal(Object.prototype.hasOwnProperty.call(data.admin, 'password'), false);

      const dashboardResponse = await fetch(`${baseUrl}/notifications/count`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      assert.equal(dashboardResponse.status, 200);
      assert.deepEqual(await dashboardResponse.json(), { unreadCount: 2 });

      const profileResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      assert.equal(profileResponse.status, 200);
      assert.deepEqual((await profileResponse.json()).admin, data.admin);

      const notificationResponse = await fetch(`${baseUrl}/notifications`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      assert.equal(notificationResponse.status, 200);
      assert.equal((await notificationResponse.json())[0]._id, notification._id);

      const detailsResponse = await fetch(
        `${baseUrl}/notifications/${notification._id}`,
        { headers: { Authorization: `Bearer ${data.token}` } }
      );
      const details = await detailsResponse.json();
      assert.equal(detailsResponse.status, 200);
      assert.equal(details.relatedEntity.email, contactMessage.email);
      assert.equal(details.relatedEntity.message, contactMessage.message);

      const markReadResponse = await fetch(
        `${baseUrl}/notifications/messages/${notification._id}/read`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${data.token}` },
        }
      );
      const markReadData = await markReadResponse.json();
      assert.equal(markReadResponse.status, 200);
      assert.equal(markReadData.data.status, 'read');
      assert.ok(markReadData.data.readAt);

      const deleteNotificationResponse = await fetch(
        `${baseUrl}/notifications/${notification._id}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${data.token}` },
        }
      );
      assert.equal(deleteNotificationResponse.status, 200);

      const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${data.token}` },
      });
      assert.equal(logoutResponse.status, 200);
      const revokedTokenResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${data.token}` },
      });
      assert.equal(revokedTokenResponse.status, 401);
    });

    await t.test('rejects missing and expired admin tokens', async () => {
      const missing = await fetch(`${baseUrl}/notifications`);
      const missingRead = await fetch(
        `${baseUrl}/notifications/messages/${notification._id}/read`,
        { method: 'PATCH' }
      );
      const missingBlogToken = await fetch(`${baseUrl}/admin/blogs/data`);
      const expiredToken = jwt.sign(
        { userId: user._id },
        secret,
        { expiresIn: -1, algorithm: 'HS256' }
      );
      const expired = await fetch(`${baseUrl}/notifications`, {
        headers: { Authorization: `Bearer ${expiredToken}` },
      });
      assert.equal(missing.status, 401);
      assert.equal(missingRead.status, 401);
      assert.equal(missingBlogToken.status, 401);
      assert.equal(expired.status, 401);
      assert.equal((await expired.json()).error, 'Authentication token expired');
    });

    await t.test('disables public signup and blocks non-admin accounts', async () => {
      const signup = await fetch(`${baseUrl}/api/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      });
      assert.equal(signup.status, 410);

      administratorCount = 0;
      const noAdminLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: 'correct-password' }),
      });
      assert.equal(noAdminLogin.status, 503);

      administratorCount = 2;
      const duplicateAdminsLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: 'correct-password' }),
      });
      assert.equal(duplicateAdminsLogin.status, 503);
      administratorCount = 1;

      user.role = 'user';
      const login = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email, password: 'correct-password' }),
      });
      const token = jwt.sign({ userId: user._id }, secret, { expiresIn: '1h' });
      const dashboard = await fetch(`${baseUrl}/notifications/count`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(login.status, 401);
      assert.equal(dashboard.status, 403);
      user.role = 'admin';
    });

    await t.test('validates and stores a contact with its admin notification', async () => {
      Contact.prototype.save = async function saveContact() {
        savedContact = this;
        return this;
      };
      Notification.prototype.save = async function saveNotification() {
        savedNotifications.push(this);
        return this;
      };

      const invalid = await fetch(`${baseUrl}/submit-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'A', email: 'invalid', message: 'x' }),
      });
      assert.equal(invalid.status, 400);

      const valid = await fetch(`${baseUrl}/submit-contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: '  Portfolio Visitor  ',
          email: 'VISITOR@example.com',
          message: 'Please contact me about a project.',
        }),
      });
      const data = await valid.json();
      assert.equal(valid.status, 200);
      assert.equal(data.data.name, 'Portfolio Visitor');
      assert.equal(data.data.email, 'visitor@example.com');
      assert.equal(savedNotifications.length, 1);
      assert.equal(String(savedNotifications[0].relatedEntity), String(savedContact._id));
    });
  } finally {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (originalSecret === undefined) delete process.env.SECRET_KEY;
    else process.env.SECRET_KEY = originalSecret;
    smtpKeys.forEach((key) => {
      if (originalSmtp[key] === undefined) delete process.env[key];
      else process.env[key] = originalSmtp[key];
    });
    SignUpForm.findOne = originalFindOne;
    SignUpForm.findById = originalFindById;
    SignUpForm.findByIdAndUpdate = originalFindByIdAndUpdate;
    SignUpForm.countDocuments = originalAdminCountDocuments;
    Notification.countDocuments = originalCountDocuments;
    Notification.find = originalNotificationFind;
    Notification.findById = originalNotificationFindById;
    Notification.findByIdAndUpdate = originalNotificationFindByIdAndUpdate;
    Notification.findByIdAndDelete = originalNotificationFindByIdAndDelete;
    Contact.prototype.save = originalContactSave;
    Notification.prototype.save = originalNotificationSave;
  }
});
