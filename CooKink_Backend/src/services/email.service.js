const nodemailer = require('nodemailer');

const getEmailConfig = () => {
  const port = Number(process.env.EMAIL_PORT || 587);
  return {
    host: process.env.EMAIL_HOST,
    port: Number.isFinite(port) ? port : 587,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    from: process.env.EMAIL_FROM || 'CooKink <no-reply@cookink.local>',
  };
};

const createTransporter = () => {
  const config = getEmailConfig();
  if (!config.host || !config.user || !config.pass) {
    throw new Error('Missing email SMTP configuration');
  }

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });
};

const sendPasswordResetEmail = async ({ to, resetLink }) => {
  if (!to || !resetLink) {
    throw new Error('Missing password reset email data');
  }

  const config = getEmailConfig();
  const transporter = createTransporter();

  return transporter.sendMail({
    from: config.from,
    to,
    subject: 'Đặt lại mật khẩu CooKink',
    text: [
      'Bạn vừa yêu cầu đặt lại mật khẩu cho tài khoản CooKink.',
      '',
      'Bấm vào liên kết bên dưới để đặt lại mật khẩu:',
      resetLink,
      '',
      'Liên kết có hiệu lực trong 15 phút.',
      '',
      'Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email.',
    ].join('\n'),
  });
};

const sendEmailVerificationOtp = async ({ to, otp }) => {
  if (!to || !otp) {
    throw new Error('Missing email verification data');
  }

  const config = getEmailConfig();
  const transporter = createTransporter();

  return transporter.sendMail({
    from: config.from,
    to,
    subject: 'Xác thực email CooKink',
    text: [
      'Bạn vừa yêu cầu xác thực email cho tài khoản CooKink.',
      '',
      `Mã xác thực của bạn là: ${otp}`,
      '',
      'Mã có hiệu lực trong 10 phút.',
      '',
      'Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email.',
    ].join('\n'),
  });
};

const sendPasswordResetOtpEmail = async ({ to, otp }) => {
  if (!to || !otp) {
    throw new Error('Missing password reset OTP data');
  }

  const config = getEmailConfig();
  const transporter = createTransporter();

  return transporter.sendMail({
    from: config.from,
    to,
    subject: 'Mã xác nhận đặt lại mật khẩu CooKink',
    text: [
      'Bạn vừa yêu cầu đặt lại mật khẩu bằng mã xác nhận trên thiết bị di động.',
      '',
      `Mã xác nhận của bạn là: ${otp}`,
      '',
      'Mã có hiệu lực trong 10 phút.',
      '',
      'Nếu bạn không yêu cầu thao tác này, hãy bỏ qua email và bảo mật tài khoản của mình.',
    ].join('\n'),
  });
};

module.exports = { sendPasswordResetEmail, sendEmailVerificationOtp, sendPasswordResetOtpEmail };
