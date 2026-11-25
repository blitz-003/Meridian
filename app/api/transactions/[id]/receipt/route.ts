import { NextResponse } from 'next/server';
import { handleApiError, apiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { prisma } from '@/server/data/prisma';

function escapePdf(text: string) {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function buildReceiptPdf(tx: any) {
  const lines = [
    'Meridian Bank - Transaction Receipt',
    `Reference: ${tx.reference}`,
    `Date: ${new Date(tx.createdAt).toISOString()}`,
    `Status: ${tx.status}`,
    `Amount: ${(tx.amountCents / 100).toFixed(2)}`,
    `Fee: ${(tx.feeCents / 100).toFixed(2)}`,
    `From: ${tx.fromAccount?.number ?? 'N/A'}`,
    `To: ${tx.toAccount?.number ?? 'N/A'}`,
    `Description: ${tx.description}`,
    'Thank you for banking with Meridian.'
  ];
  const content = ['BT', '/F1 12 Tf', '50 780 Td', `(${escapePdf(lines[0])}) Tj`, ...lines.slice(1).map((l) => `0 -24 Td (${escapePdf(l)}) Tj`), 'ET'].join('\n');
  const objects: string[] = [];
  objects.push('1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj');
  objects.push('2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj');
  objects.push('3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj');
  objects.push(`4 0 obj << /Length ${Buffer.byteLength(content, 'utf8')} >> stream\n${content}\nendstream endobj`);
  objects.push('5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj');
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj + '\n';
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

async function buildReceipt(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const tx = await prisma.transaction.findUnique({ where: { id }, include: { fromAccount: true, toAccount: true } });
    if (!tx) throw apiError(404, 'NOT_FOUND', 'Transaction not found.');
    if (user.role === 'CUSTOMER') {
      const owns = await prisma.bankAccount.count({ where: { customerId: user.id, id: { in: [tx.fromAccountId ?? '', tx.toAccountId ?? ''] } } });
      if (!owns) throw apiError(403, 'FORBIDDEN', 'You can only access your own information.');
    }
    if (tx.status !== 'COMPLETED' && tx.status !== 'REVERSED') throw apiError(422, 'INVALID_STATE', 'Receipt unavailable for this transaction status.');
    const pdf = buildReceiptPdf(tx);
    return new NextResponse(pdf, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="receipt-${tx.reference}.pdf"` } });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return buildReceipt(request, context);
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return buildReceipt(request, context);
}
