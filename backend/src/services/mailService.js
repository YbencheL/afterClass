import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: "true",
  auth: process.env.SMTP_USER
    ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
    : undefined,
  connectionTimeout: 8000,
  greetingTimeout: 5000,
});

export async function sendMail(to, subject, text, attachments) {
  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to,
      subject,
      text,
      attachments,
    });
    return true;
  } catch (err) {
    console.error('Mail send failed:', err.message);
    return false;
  }
}