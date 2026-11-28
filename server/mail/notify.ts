import { isMailConfigured, sendMail } from './mailer';
import { renderMailTemplate, type MailTemplateData, type MailTemplateName } from './templates';

export interface NotificationEmailInput {
  to: string | null | undefined;
  template: MailTemplateName;
  data?: MailTemplateData;
  eventKey?: string;
}

interface MailDeliveryResult {
  delivered: boolean;
}

const recentEvents = new Map<string, number>();
const DEDUPE_WINDOW_MS = 10 * 60 * 1000;

function isDuplicate(key: string): boolean {
  const now = Date.now();
  for (const [entry, sentAt] of recentEvents.entries()) {
    if (now - sentAt > DEDUPE_WINDOW_MS) recentEvents.delete(entry);
  }
  if (recentEvents.has(key)) return true;
  recentEvents.set(key, now);
  return false;
}

export async function sendNotificationEmail(input: NotificationEmailInput): Promise<MailDeliveryResult> {
  if (!input.to || !isMailConfigured()) return { delivered: false };
  const dedupeKey = input.eventKey ? `${input.to}:${input.eventKey}` : null;
  if (dedupeKey && isDuplicate(dedupeKey)) return { delivered: false };
  try {
    const rendered = renderMailTemplate(input.template, input.data ?? {});
    return await sendMail({ to: input.to, subject: rendered.subject, text: rendered.text });
  } catch {
    return { delivered: false };
  }
}
