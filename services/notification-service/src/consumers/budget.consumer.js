const { sendBudgetExceededAlert } = require('../services/email.service');
const logger = require('../config/logger');

async function onBudgetExceeded(payload) {
  logger.info({ message: 'budget.exceeded event received', payload });
  await sendBudgetExceededAlert(payload);
}

module.exports = { onBudgetExceeded };