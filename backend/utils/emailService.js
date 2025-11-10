const nodemailer = require('nodemailer');

// Email transporter configuration
const createTransporter = () => {
  // Use environment variables for email configuration
  // For development, you can use Gmail or other SMTP services
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER || 'your-email@gmail.com',
      pass: process.env.SMTP_PASS || 'your-app-password',
    },
  });

  return transporter;
};

// Send email notification
const sendEmail = async (to, subject, html, text = '') => {
  try {
    // Skip email sending if not configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log(`📧 [Email Skipped] To: ${to}, Subject: ${subject}`);
      return { success: true, skipped: true };
    }

    const transporter = createTransporter();
    
    const mailOptions = {
      from: `"Fintech Wallet" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      html,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`✅ Email sent: ${info.messageId}`);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('❌ Email sending failed:', error);
    return { success: false, error: error.message };
  }
};

// Email templates
const emailTemplates = {
  welcome: (name) => ({
    subject: 'Welcome to Fintech Digital Wallet',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6200ee;">Welcome to Fintech Digital Wallet!</h2>
        <p>Hello ${name},</p>
        <p>Thank you for joining Fintech Digital Wallet. Your account has been successfully created.</p>
        <p>You can now:</p>
        <ul>
          <li>Deposit funds into your wallet</li>
          <li>Create jobs and hire guardians</li>
          <li>Transfer money to other users</li>
          <li>Withdraw funds to your mobile money</li>
        </ul>
        <p>If you have any questions, please contact our support team.</p>
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),

  transaction: (name, type, amount, balance) => ({
    subject: `Transaction ${type} - Fintech Wallet`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6200ee;">Transaction Notification</h2>
        <p>Hello ${name},</p>
        <p>Your transaction has been ${type === 'Deposit' ? 'completed' : 'processed'}.</p>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Type:</strong> ${type}</p>
          <p><strong>Amount:</strong> ${amount.toLocaleString()} RWF</p>
          <p><strong>New Balance:</strong> ${balance.toLocaleString()} RWF</p>
        </div>
        <p>If you did not make this transaction, please contact us immediately.</p>
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),

  jobAssigned: (name, jobDescription, amount) => ({
    subject: 'Job Assigned - Fintech Wallet',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6200ee;">Job Assigned!</h2>
        <p>Hello ${name},</p>
        <p>A job has been assigned to you:</p>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Description:</strong> ${jobDescription}</p>
          <p><strong>Amount:</strong> ${amount.toLocaleString()} RWF</p>
        </div>
        <p>Please complete the job and mark it as complete in the app.</p>
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),

  jobApproved: (name, amount, commission) => ({
    subject: 'Payment Released - Fintech Wallet',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6200ee;">Payment Released!</h2>
        <p>Hello ${name},</p>
        <p>Your job has been approved and payment has been released to your wallet.</p>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Amount Received:</strong> ${amount.toLocaleString()} RWF</p>
          <p><strong>Commission:</strong> ${commission.toLocaleString()} RWF</p>
        </div>
        <p>You can now withdraw these funds to your mobile money account.</p>
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),

  kycApproved: (name) => ({
    subject: 'KYC Verification Approved - Fintech Wallet',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #4caf50;">KYC Verification Approved!</h2>
        <p>Hello ${name},</p>
        <p>Congratulations! Your KYC verification has been approved.</p>
        <p>You now have full access to all Fintech Wallet features.</p>
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),

  kycRejected: (name, reason) => ({
    subject: 'KYC Verification Rejected - Fintech Wallet',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #f44336;">KYC Verification Rejected</h2>
        <p>Hello ${name},</p>
        <p>Unfortunately, your KYC verification has been rejected.</p>
        <p><strong>Reason:</strong> ${reason || 'Documents do not meet requirements'}</p>
        <p>Please submit your documents again with clearer images and valid identification.</p>
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),

  withdrawal: (name, amount, status) => ({
    subject: `Withdrawal ${status} - Fintech Wallet`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #6200ee;">Withdrawal ${status}</h2>
        <p>Hello ${name},</p>
        <p>Your withdrawal request has been ${status === 'Completed' ? 'processed' : 'received'}.</p>
        <div style="background: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <p><strong>Amount:</strong> ${amount.toLocaleString()} RWF</p>
          <p><strong>Status:</strong> ${status}</p>
        </div>
        ${status === 'Completed' ? '<p>Funds have been transferred to your mobile money account.</p>' : '<p>Your request is being processed. You will receive a notification once completed.</p>'}
        <p>Best regards,<br>Fintech Wallet Team</p>
      </div>
    `,
  }),
};

// Send notification functions
const sendWelcomeEmail = async (email, name) => {
  const template = emailTemplates.welcome(name);
  return await sendEmail(email, template.subject, template.html);
};

const sendTransactionEmail = async (email, name, type, amount, balance) => {
  const template = emailTemplates.transaction(name, type, amount, balance);
  return await sendEmail(email, template.subject, template.html);
};

const sendJobAssignedEmail = async (email, name, jobDescription, amount) => {
  const template = emailTemplates.jobAssigned(name, jobDescription, amount);
  return await sendEmail(email, template.subject, template.html);
};

const sendJobApprovedEmail = async (email, name, amount, commission) => {
  const template = emailTemplates.jobApproved(name, amount, commission);
  return await sendEmail(email, template.subject, template.html);
};

const sendKYCApprovedEmail = async (email, name) => {
  const template = emailTemplates.kycApproved(name);
  return await sendEmail(email, template.subject, template.html);
};

const sendKYCRejectedEmail = async (email, name, reason) => {
  const template = emailTemplates.kycRejected(name, reason);
  return await sendEmail(email, template.subject, template.html);
};

const sendWithdrawalEmail = async (email, name, amount, status) => {
  const template = emailTemplates.withdrawal(name, amount, status);
  return await sendEmail(email, template.subject, template.html);
};

module.exports = {
  sendEmail,
  sendWelcomeEmail,
  sendTransactionEmail,
  sendJobAssignedEmail,
  sendJobApprovedEmail,
  sendKYCApprovedEmail,
  sendKYCRejectedEmail,
  sendWithdrawalEmail,
};
