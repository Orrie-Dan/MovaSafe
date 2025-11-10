// SMS Service - Structure for SMS notifications
// Integrate with SMS providers like Twilio, Africa's Talking, or local providers

const sendSMS = async (phone, message) => {
  try {
    // Skip SMS sending if not configured
    if (!process.env.SMS_API_KEY || !process.env.SMS_PROVIDER) {
      console.log(`📱 [SMS Skipped] To: ${phone}, Message: ${message.substring(0, 50)}...`);
      return { success: true, skipped: true };
    }

    // TODO: Integrate with SMS provider
    // Example providers:
    // - Twilio
    // - Africa's Talking
    // - MTN SMS Gateway
    // - Airtel SMS Gateway

    const provider = process.env.SMS_PROVIDER || 'africas_talking';

    switch (provider) {
      case 'twilio':
        // return await sendViaTwilio(phone, message);
        break;
      case 'africas_talking':
        // return await sendViaAfricasTalking(phone, message);
        break;
      default:
        console.log(`📱 [SMS] To: ${phone}, Message: ${message}`);
        return { success: true, skipped: true };
    }

    return { success: true };
  } catch (error) {
    console.error('❌ SMS sending failed:', error);
    return { success: false, error: error.message };
  }
};

// SMS templates
const smsTemplates = {
  transaction: (type, amount, balance) => 
    `Fintech Wallet: ${type} of ${amount.toLocaleString()} RWF ${type === 'Deposit' ? 'completed' : 'processed'}. New balance: ${balance.toLocaleString()} RWF`,

  jobAssigned: (jobDescription, amount) => 
    `Fintech Wallet: Job assigned! ${jobDescription.substring(0, 50)}. Amount: ${amount.toLocaleString()} RWF. Check app for details.`,

  jobApproved: (amount) => 
    `Fintech Wallet: Job approved! Payment of ${amount.toLocaleString()} RWF has been released to your wallet.`,

  withdrawal: (amount, status) => 
    `Fintech Wallet: Withdrawal ${status === 'Completed' ? 'processed' : 'requested'}: ${amount.toLocaleString()} RWF.`,

  kycApproved: () => 
    `Fintech Wallet: Your KYC verification has been approved! You now have full access.`,

  kycRejected: (reason) => 
    `Fintech Wallet: KYC verification rejected. Reason: ${reason || 'Please resubmit with clearer documents'}.`,
};

const sendTransactionSMS = async (phone, type, amount, balance) => {
  const message = smsTemplates.transaction(type, amount, balance);
  return await sendSMS(phone, message);
};

const sendJobAssignedSMS = async (phone, jobDescription, amount) => {
  const message = smsTemplates.jobAssigned(jobDescription, amount);
  return await sendSMS(phone, message);
};

const sendJobApprovedSMS = async (phone, amount) => {
  const message = smsTemplates.jobApproved(amount);
  return await sendSMS(phone, message);
};

const sendWithdrawalSMS = async (phone, amount, status) => {
  const message = smsTemplates.withdrawal(amount, status);
  return await sendSMS(phone, message);
};

const sendKYCApprovedSMS = async (phone) => {
  const message = smsTemplates.kycApproved();
  return await sendSMS(phone, message);
};

const sendKYCRejectedSMS = async (phone, reason) => {
  const message = smsTemplates.kycRejected(reason);
  return await sendSMS(phone, message);
};

module.exports = {
  sendSMS,
  sendTransactionSMS,
  sendJobAssignedSMS,
  sendJobApprovedSMS,
  sendWithdrawalSMS,
  sendKYCApprovedSMS,
  sendKYCRejectedSMS,
};
