import "server-only";

import nodemailer, { type Transporter } from "nodemailer";
import { getServerEnv } from "@/lib/env";

let cachedTransporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (cachedTransporter) return cachedTransporter;
  const env = getServerEnv();

  cachedTransporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    tls: {
      rejectUnauthorized: false,
    },
  });

  return cachedTransporter;
}

export async function sendMail(params: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<{ messageId: string }> {
  const env = getServerEnv();
  const transporter = getTransporter();
  const info = await transporter.sendMail({
    from: env.SMTP_FROM,
    to: params.to,
    subject: params.subject,
    text: params.text,
    html: params.html,
  });
  return { messageId: info.messageId };
}

export async function sendPasswordResetEmail(params: {
  to: string;
  name?: string | null;
  resetUrl: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  try {
    const greeting = params.name ? `Hi ${params.name},` : "Hello,";
    const info = await sendMail({
      to: params.to,
      subject: "Reset your Group A ITSM password",
      text: `${greeting}\n\nClick the link below to reset your password:\n${params.resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
      html: `<p>${greeting}</p><p>Click the link below to reset your Group A ITSM password:</p><p><a href="${params.resetUrl}">${params.resetUrl}</a></p><p>If you did not request this, you can safely ignore this email.</p>`,
    });
    return { ok: true, messageId: info.messageId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to send email.",
    };
  }
}

export async function sendhandoverNotificationEmail(params: {
  to: string;
  recipientName: string;
  handoverNumber: string;
  entityName: string;
  verificationUrl: string;
  pdfDownloadUrl: string;
}): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  try {
    const info = await sendMail({
      to: params.to,
      subject: `[${params.handoverNumber}] Equipment Handover Note ready for review`,
      text: `Hello ${params.recipientName},\n\nA new Handover Note (${params.handoverNumber}) has been issued for ${params.entityName}.\n\nReview & Sign: ${params.verificationUrl}\nDownload PDF: ${params.pdfDownloadUrl}`,
      html: `<p>Hello <strong>${params.recipientName}</strong>,</p><p>A new Handover Note (<strong>${params.handoverNumber}</strong>) has been issued for ${params.entityName}.</p><p><a href="${params.verificationUrl}">Review & Sign Handover Note</a> · <a href="${params.pdfDownloadUrl}">Download Handover PDF</a></p>`,
    });
    return { ok: true, messageId: info.messageId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to send handover notification.",
    };
  }
}
