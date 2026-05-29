const nodemailer = require("nodemailer");

let transporter;

const getTransporter = () => {
  if (transporter) {
    return transporter;
  }

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error(
      "SMTP configuration is missing. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS.",
    );
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: `${process.env.SMTP_SECURE || "true"}` === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return transporter;
};

const sendContactSubmissionEmail = async ({
  to,
  subject,
  html,
  text,
  replyTo,
}) =>
  getTransporter().sendMail({
    from:
      process.env.MAIL_FROM || `"Edu Anchor" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
    text,
    replyTo,
  });

module.exports = {
  sendContactSubmissionEmail,
};
