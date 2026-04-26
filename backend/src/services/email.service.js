/**
 * ═══════════════════════════════════════════════════════════════
 * CUK CONNECT — Email Service (Nodemailer)
 * ═══════════════════════════════════════════════════════════════
 *
 * Handles all outbound email:
 *   - OTP codes for email verification (registration)
 *   - OTP codes for admin login (2FA)
 *   - Lecturer credentials (when admin creates their account)
 *   - Password reset confirmation
 *
 * Uses Gmail SMTP via Nodemailer.
 * ═══════════════════════════════════════════════════════════════
 */

const nodemailer = require('nodemailer');
const config = require('../config');
const logger = require('../shared/logger');

const log = logger.child({ module: 'email-service' });

// ── Create transporter ──
const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: false, // true for 465, false for 587
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

/**
 * Send an email. Wraps nodemailer with logging and error handling.
 */
const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: config.email.from,
      to,
      subject,
      html,
    });
    log.info('Email sent successfully', { to, subject, messageId: info.messageId });
    return info;
  } catch (error) {
    log.error('Failed to send email', { to, subject, error: error.message });
    throw error;
  }
};

/**
 * Send a 6-digit OTP for email verification (registration).
 */
const sendVerificationOTP = async (email, otp, name) => {
  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; background: #0a0a0a; color: #f0f0f0; padding: 32px; border: 1px solid #2a2a2a;">
      <h1 style="font-size: 24px; color: #00ff41; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 2px;">Ushirika</h1>
      <p style="color: #777; font-size: 12px; margin: 0 0 24px 0; text-transform: uppercase;">Email Verification</p>
      <p style="margin: 0 0 16px 0;">Hello ${name || 'there'},</p>
      <p style="margin: 0 0 24px 0;">Use the code below to verify your email address:</p>
      <div style="background: #141414; border: 2px solid #00ff41; padding: 20px; text-align: center; margin: 0 0 24px 0;">
        <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #00ff41; font-family: monospace;">${otp}</span>
      </div>
      <p style="color: #777; font-size: 13px; margin: 0 0 8px 0;">This code expires in 10 minutes.</p>
      <p style="color: #777; font-size: 13px; margin: 0;">If you didn't request this, ignore this email.</p>
      <hr style="border: none; border-top: 1px solid #2a2a2a; margin: 24px 0;" />
      <p style="color: #555; font-size: 11px; margin: 0;">Co-operative University of Kenya</p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: `${otp} — Ushirika Email Verification`,
    html,
  });
};

/**
 * Send a login OTP for admin 2FA.
 */
const sendLoginOTP = async (email, otp) => {
  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; background: #0a0a0a; color: #f0f0f0; padding: 32px; border: 1px solid #2a2a2a;">
      <h1 style="font-size: 24px; color: #00ff41; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 2px;">Ushirika</h1>
      <p style="color: #777; font-size: 12px; margin: 0 0 24px 0; text-transform: uppercase;">Admin Login Verification</p>
      <p style="margin: 0 0 24px 0;">Your login verification code:</p>
      <div style="background: #141414; border: 2px solid #f5a623; padding: 20px; text-align: center; margin: 0 0 24px 0;">
        <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #f5a623; font-family: monospace;">${otp}</span>
      </div>
      <p style="color: #777; font-size: 13px; margin: 0 0 8px 0;">This code expires in 10 minutes.</p>
      <p style="color: #ff2a2a; font-size: 13px; margin: 0;">If you didn't attempt to log in, secure your account immediately.</p>
      <hr style="border: none; border-top: 1px solid #2a2a2a; margin: 24px 0;" />
      <p style="color: #555; font-size: 11px; margin: 0;">Co-operative University of Kenya</p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: `${otp} — Ushirika Admin Login`,
    html,
  });
};

/**
 * Send lecturer credentials when admin creates their account.
 */
const sendLecturerCredentials = async (email, name, tempPassword) => {
  const html = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; background: #0a0a0a; color: #f0f0f0; padding: 32px; border: 1px solid #2a2a2a;">
      <h1 style="font-size: 24px; color: #00ff41; margin: 0 0 8px 0; text-transform: uppercase; letter-spacing: 2px;">Ushirika</h1>
      <p style="color: #777; font-size: 12px; margin: 0 0 24px 0; text-transform: uppercase;">Lecturer Account Created</p>
      <p style="margin: 0 0 16px 0;">Hello ${name},</p>
      <p style="margin: 0 0 24px 0;">An account has been created for you on the Ushirika Student-Lecturer Interaction Platform. Below are your login credentials:</p>
      <div style="background: #141414; border: 1px solid #2a2a2a; padding: 20px; margin: 0 0 24px 0;">
        <p style="margin: 0 0 8px 0;"><strong style="color: #777;">Email:</strong> ${email}</p>
        <p style="margin: 0;"><strong style="color: #777;">Temporary Password:</strong> <code style="background: #1c1c1c; padding: 2px 8px; color: #00ff41; font-size: 16px;">${tempPassword}</code></p>
      </div>
      <p style="color: #f5a623; font-size: 14px; font-weight: bold; margin: 0 0 16px 0;">⚠ You must change your password after your first login.</p>
      <p style="margin: 0 0 8px 0;">Login at: <a href="http://localhost:5173/login" style="color: #00ff41;">Ushirika</a></p>
      <hr style="border: none; border-top: 1px solid #2a2a2a; margin: 24px 0;" />
      <p style="color: #555; font-size: 11px; margin: 0;">Co-operative University of Kenya</p>
    </div>
  `;

  return sendEmail({
    to: email,
    subject: 'Your Ushirika Lecturer Account Has Been Created',
    html,
  });
};

module.exports = {
  sendVerificationOTP,
  sendLoginOTP,
  sendLecturerCredentials,
};
