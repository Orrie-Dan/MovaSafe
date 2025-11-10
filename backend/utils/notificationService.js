// Centralized notification service
const { 
  sendWelcomeEmail, 
  sendTransactionEmail, 
  sendJobAssignedEmail, 
  sendJobApprovedEmail,
  sendKYCApprovedEmail,
  sendKYCRejectedEmail,
  sendWithdrawalEmail
} = require('./emailService');

const {
  sendTransactionSMS,
  sendJobAssignedSMS,
  sendJobApprovedSMS,
  sendWithdrawalSMS,
  sendKYCApprovedSMS,
  sendKYCRejectedSMS
} = require('./smsService');

// Send notifications (email + SMS)
const sendNotifications = async (type, data) => {
  const results = { email: null, sms: null };

  try {
    switch (type) {
      case 'welcome':
        if (data.email && data.name) {
          results.email = await sendWelcomeEmail(data.email, data.name);
        }
        break;

      case 'transaction':
        if (data.email && data.name) {
          results.email = await sendTransactionEmail(
            data.email, 
            data.name, 
            data.type, 
            data.amount, 
            data.balance
          );
        }
        if (data.phone) {
          results.sms = await sendTransactionSMS(
            data.phone, 
            data.type, 
            data.amount, 
            data.balance
          );
        }
        break;

      case 'job_assigned':
        if (data.email && data.name) {
          results.email = await sendJobAssignedEmail(
            data.email, 
            data.name, 
            data.jobDescription, 
            data.amount
          );
        }
        if (data.phone) {
          results.sms = await sendJobAssignedSMS(
            data.phone, 
            data.jobDescription, 
            data.amount
          );
        }
        break;

      case 'job_approved':
        if (data.email && data.name) {
          results.email = await sendJobApprovedEmail(
            data.email, 
            data.name, 
            data.amount, 
            data.commission
          );
        }
        if (data.phone) {
          results.sms = await sendJobApprovedSMS(data.phone, data.amount);
        }
        break;

      case 'kyc_approved':
        if (data.email && data.name) {
          results.email = await sendKYCApprovedEmail(data.email, data.name);
        }
        if (data.phone) {
          results.sms = await sendKYCApprovedSMS(data.phone);
        }
        break;

      case 'kyc_rejected':
        if (data.email && data.name) {
          results.email = await sendKYCRejectedEmail(data.email, data.name, data.reason);
        }
        if (data.phone) {
          results.sms = await sendKYCRejectedSMS(data.phone, data.reason);
        }
        break;

      case 'withdrawal':
        if (data.email && data.name) {
          results.email = await sendWithdrawalEmail(
            data.email, 
            data.name, 
            data.amount, 
            data.status
          );
        }
        if (data.phone) {
          results.sms = await sendWithdrawalSMS(data.phone, data.amount, data.status);
        }
        break;
    }
  } catch (error) {
    console.error('Notification error:', error);
  }

  return results;
};

module.exports = {
  sendNotifications,
};
