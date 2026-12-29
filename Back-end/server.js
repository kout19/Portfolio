const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const runDB = require('./config/db');
const contactFormRouter = require("./controllers/controller");
const signUpFormRouter = require('./routes/signUpRoutes');
const adminPortfolioRouter = require('./routes/adminPortfolioRoutes');
const notifications = require('./routes/notificationsRoute');
const blogs = require('./routes/blogRoutes');
const app = express();
const PORT = process.env.PORT || 5000;

const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = !configuredOrigins.length || configuredOrigins.includes('*')
  ? '*'
  : configuredOrigins;

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '16kb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/api', signUpFormRouter);
app.use('/api', adminPortfolioRouter);
app.use('/notifications', notifications);
app.use('/submit-contact', contactFormRouter);
app.use('/admin/blogs', blogs);

app.use((req, res) => {
  return res.status(404).json({ error: 'Endpoint not found' });
});

app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large' });
  }
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Invalid JSON request body' });
  }
  console.error('Unhandled API error:', err.name || 'Error');
  return res.status(500).json({ error: 'Internal server error' });
});

function validateStartupEnvironment() {
  const missing = ['SECRET_KEY', 'MONGO_URI'].filter((key) => !process.env[key]);
  if (missing.length) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
}

function formatStartupError(error) {
  let stack = error && error.stack
    ? error.stack
    : `${error && error.name ? error.name : 'Error'}: ${error && error.message ? error.message : String(error)}`;

  ['MONGO_URI', 'SECRET_KEY', 'GEMINI_API_KEY', 'SMTP_PASS', 'SMTP_USER'].forEach((key) => {
    const secret = process.env[key];
    if (secret) stack = stack.split(secret).join('[REDACTED]');
  });

  return stack
    .replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[REDACTED_MONGODB_URI]')
    .replace(/\bBearer\s+[A-Za-z0-9._~-]+/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED_TOKEN]')
    .replace(/\b(password|passwd|token|secret|api[_ -]?key)\b\s*([:=])\s*(['"]?)[^\s,;"']+/gi, '$1$2[REDACTED]')
    .replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED_API_KEY]');
}

function listen(port) {
  return new Promise((resolve, reject) => {
    const server = app.listen(port);
    const onListening = () => {
      server.removeListener('error', onError);
      console.log(`Server is listening on port ${port}`);
      resolve(server);
    };
    const onError = (error) => {
      server.removeListener('listening', onListening);
      reject(error);
    };

    server.once('listening', onListening);
    server.once('error', onError);
  });
}

async function startServer() {
  validateStartupEnvironment();
  try {
    await runDB();
    return await listen(PORT);
  } catch (error) {
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      console.error('MongoDB cleanup after startup failure:', formatStartupError(disconnectError));
    }
    throw error;
  }
}

if (require.main === module) {
  startServer().catch((error) => {
    console.error('Server startup failed:\n' + formatStartupError(error));
    process.exitCode = 1;
  });
}

module.exports = {
  app,
  formatStartupError,
  listen,
  startServer,
  validateStartupEnvironment,
};