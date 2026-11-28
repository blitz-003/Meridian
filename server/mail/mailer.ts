import nodemailer from 'nodemailer';

export interface MailInput {
  to: string;
  subject: string;
  text: string;
}

export interface MailResult {
  delivered: boolean;
}

type Transport = {
  sendMail(message: { from: string; to: string; subject: string; text: string }): Promise<unknown>;
};

function env(name: string): string {
  return (process.env[name] ?? '').trim();
}

export function isMailConfigured(): boolean {
  return Boolean(env('SMTP_HOST') && env('SMTP_PORT') && env('EMAIL_FROM'));
}

export async function sendMail(input: MailInput): Promise<MailResult> {
  if (!isMailConfigured() || !input.to) return { delivered: false };

  try {
    const port = Number(env('SMTP_PORT'));
    const user = env('SMTP_USER');
    const pass = env('SMTP_PASS');
    const transport = nodemailer.createTransport({
      host: env('SMTP_HOST'),
      port: Number.isFinite(port) ? port : 587,
      secure: port === 465,
      ...(user && pass ? { auth: { user, pass } } : {}),
      from: env('EMAIL_FROM')
    });
    await transport.sendMail({
      from: env('EMAIL_FROM'),
      to: input.to,
      subject: input.subject,
      text: input.text
    });
    return { delivered: true };
  } catch {
    return { delivered: false };
  }
}
