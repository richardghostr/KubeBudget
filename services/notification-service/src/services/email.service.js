const nodemailer = require('nodemailer');
const logger = require('../config/logger');
const { notificationsSent } = require('../config/metrics');

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST   || 'localhost',
  port:   parseInt(process.env.SMTP_PORT || '1025'),
  secure: process.env.SMTP_SECURE === 'true',
  auth:   process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
});

async function sendBudgetExceededAlert({ userId, budgetId, spent, limit, overage }) {
  // In a real system: look up user email from user-service (HTTP call or event-stored cache)
  const to = process.env.ALERT_EMAIL_FALLBACK || 'user@example.com';

  const subject = 'KubeBudget — Budget limit exceeded';
  const text = [
    `Your budget has been exceeded.`,
    ``,
    `  Budget ID : ${budgetId}`,
    `  Spent     : ${spent.toFixed(2)}`,
    `  Limit     : ${limit.toFixed(2)}`,
    `  Overage   : +${overage.toFixed(2)}`,
    ``,
    `Log in to KubeBudget to review your spending.`,
  ].join('\n');

  try {
    await transporter.sendMail({ from: 'noreply@kubebudget.io', to, subject, text });
    notificationsSent.inc({ channel: 'email', status: 'success' });
    logger.info({ message: 'Budget exceeded email sent', userId, budgetId });
  } catch (err) {
    notificationsSent.inc({ channel: 'email', status: 'failure' });
    logger.error({ message: 'Failed to send email', error: err.message, userId });
  }
}

module.exports = { sendBudgetExceededAlert };