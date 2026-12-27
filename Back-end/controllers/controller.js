const Contact = require("../models/models");
const express = require('express');
const Notification = require('../models/notificationModel');
const sendEmailNotification = require('../notification/notifications');
const router = express.Router();

router.post('/', async (req, res) => {
  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  const errors = [];
  if (name.length < 3 || name.length > 50) {
    errors.push('Name must be between 3 and 50 characters');
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.push('A valid email address is required');
  }
  if (message.length < 4 || message.length > 500) {
    errors.push('Message must be between 4 and 500 characters');
  }
  if (errors.length) {
    return res.status(400).json({ errors });
  }

  try {
    const contactData = new Contact({
      name,
      email,
      message
    });
    const savedContactData = await contactData.save();
    const notify= new Notification({
      message: `New contact message from ${name}`,
      type: 'info',
      relatedEntity: contactData._id,
    });
    await notify.save();
    sendEmailNotification(savedContactData).catch((err) => {
      console.error('Contact email notification failed:', err.name);
    });
    return res.status(200).json({ message: 'Message sent', data: savedContactData });
  } catch (err) {
    if (err.name === "ValidationError") {
      const errors = Object.values(err.errors).map((e) => e.message);
      return res.status(400).json({ errors });
    }
    console.error('Contact submission failed:', err.name);
    return res.status(500).json({ error: 'Unable to save your message right now' });
  }
});

module.exports = router;