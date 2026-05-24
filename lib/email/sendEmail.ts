import nodemailer from "nodemailer";

export type SendEmailOptions = {
  to: string;
  cc?: string | null;
  subject: string;
  html: string;
  text?: string;
  attachments?: Array<{ filename: string; content: Buffer | string; contentType?: string }>;
};

export type SendEmailResult = {
  ok: boolean;
  simulated: boolean;
  messageId?: string;
  error?: string;
};

function isEmailSendingEnabled(): boolean {
  return process.env.ENABLE_EMAIL_SENDING === "true";
}

function smtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASSWORD
  );
}

export async function sendEmail(options: SendEmailOptions): Promise<SendEmailResult> {
  const to = options.to?.trim();
  if (!to) {
    return { ok: false, simulated: false, error: "Destinataire e-mail manquant" };
  }

  if (!isEmailSendingEnabled() || !smtpConfigured()) {
    return { ok: true, simulated: true, messageId: `sim-${Date.now()}` };
  }

  try {
    const port = Number(process.env.SMTP_PORT ?? 587);
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    });

    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME ?? "CCME"}" <${process.env.SMTP_FROM_EMAIL ?? process.env.SMTP_USER}>`,
      to,
      cc: options.cc?.trim() || undefined,
      subject: options.subject,
      html: options.html,
      text: options.text,
      attachments: options.attachments,
    });

    return { ok: true, simulated: false, messageId: info.messageId };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur envoi e-mail";
    return { ok: false, simulated: false, error: message };
  }
}

export function emailSendingEnabled(): boolean {
  return isEmailSendingEnabled() && smtpConfigured();
}
