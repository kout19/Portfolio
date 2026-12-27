const nodemailer = require('nodemailer');

const sendNotification = async (formData) => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, NOTIFICATION_EMAIL } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASS || !NOTIFICATION_EMAIL) {
    return { sent: false, reason: 'SMTP is not configured' };
  }

  const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const mailOptions = {
    from: SMTP_USER,
    replyTo: formData.email,
    to: NOTIFICATION_EMAIL,
    subject: `New portfolio contact from ${formData.name}`,
    text: `You received a message:\n\n${formData.message}\n\nFrom: ${formData.email}`,
  };

  await transporter.sendMail(mailOptions);
  return { sent: true };
};

module.exports = sendNotification;