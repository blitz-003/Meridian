import { NextResponse } from 'next/server';
import { apiError, ApiError, handleApiError } from '@/server/api/errors';
import { requireUser } from '@/server/auth/guards';
import { TRANSACTION_TYPE_LABEL } from '@/src/lib/constants';
import type { TransactionDTO, UserDTO } from '@/src/lib/types';
import { getTransactionById, listTransactions } from '@/server/domain/transactions';

type ExportFormat = 'csv' | 'pdf';

type ExportQuery = {
  accountId?: string;
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  search?: string;
  period?: string;
};

const TRANSACTION_TYPES = new Set([
  'DEPOSIT',
  'WITHDRAWAL',
  'FUND_TRANSFER',
  'LOAN_DISBURSEMENT',
  'LOAN_REPAYMENT'
]);

const TRANSACTION_STATUSES = new Set(['PENDING', 'COMPLETED', 'FAILED', 'REVERSED']);

const TYPE_ALIASES: Record<string, string> = {
  DEPOSIT: 'DEPOSIT',
  WITHDRAWAL: 'WITHDRAWAL',
  TRANSFER: 'FUND_TRANSFER',
  FUND_TRANSFER: 'FUND_TRANSFER',
  LOAN_DISBURSEMENT: 'LOAN_DISBURSEMENT',
  LOAN_REPAYMENT: 'LOAN_REPAYMENT'
};

const PERIOD_ALIASES: Record<string, string> = {
  'last-7-days': '7',
  'last-30-days': '30',
  'last-90-days': '90'
};

function param(params: URLSearchParams, ...names: string[]) {
  for (const name of names) {
    const value = params.get(name);
    if (value) return value;
  }
  return undefined;
}

function normalizeType(value?: string) {
  if (!value) return undefined;
  const key = value.trim().toUpperCase();
  const type = TYPE_ALIASES[key];
  if (!type || !TRANSACTION_TYPES.has(type)) throw apiError(400, 'VALIDATION_ERROR', 'Invalid transaction type.');
  return type;
}

function normalizeStatus(value?: string) {
  if (!value) return undefined;
  const status = value.trim().toUpperCase();
  if (!TRANSACTION_STATUSES.has(status)) throw apiError(400, 'VALIDATION_ERROR', 'Invalid transaction status.');
  return status;
}

function dateInput(date: Date) {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function periodRange(period: string, params: URLSearchParams) {
  const key = PERIOD_ALIASES[period] ?? period;
  if (key === 'all') return { from: undefined, to: undefined };
  if (key === 'custom') return { from: param(params, 'from'), to: param(params, 'to') };
  if (key === '7' || key === '30' || key === '90') {
    const now = new Date();
    const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - Number(key));
    return { from: dateInput(from), to: undefined };
  }
  if (key === 'this-month') {
    const now = new Date();
    return { from: dateInput(new Date(now.getFullYear(), now.getMonth(), 1)), to: undefined };
  }
  if (key === 'last-3-months' || key === 'last-6-months') {
    const now = new Date();
    const months = key === 'last-3-months' ? 3 : 6;
    return { from: dateInput(new Date(now.getFullYear(), now.getMonth() - months, 1)), to: undefined };
  }
  throw apiError(400, 'VALIDATION_ERROR', 'Invalid statement period.');
}

function looksLikeTransactionId(value: string) {
  const trimmed = value.trim();
  return trimmed.length >= 12 && !/\s/.test(trimmed) && !/^(MRD-|REQ-)/i.test(trimmed);
}

function matchesFilters(transaction: TransactionDTO, query: ExportQuery) {
  if (query.accountId && transaction.fromAccountId !== query.accountId && transaction.toAccountId !== query.accountId) return false;
  if (query.type && transaction.type !== query.type) return false;
  if (query.status && transaction.status !== query.status) return false;
  if (query.from && new Date(transaction.createdAt) < new Date(query.from)) return false;
  if (query.to && new Date(transaction.createdAt) > new Date(query.to)) return false;
  return true;
}

async function collectTransactions(user: UserDTO, query: ExportQuery) {
  const search = query.search?.trim();
  if (search && looksLikeTransactionId(search)) {
    try {
      const transaction = await getTransactionById(search, user);
      return matchesFilters(transaction, query) ? [transaction] : [];
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 404)) throw error;
    }
  }
  const rows: TransactionDTO[] = [];
  for (let page = 1; ; page += 1) {
    const result = await listTransactions(user, { ...query, page, pageSize: 100 });
    rows.push(...result.items);
    if (!result.items.length || rows.length >= result.total) break;
  }
  return rows;
}

function accountLabel(transaction: TransactionDTO) {
  const number = transaction.direction === 'OUT'
    ? transaction.fromAccountNumber ?? transaction.toAccountNumber
    : transaction.toAccountNumber ?? transaction.fromAccountNumber;
  return number ? `••${number.slice(-4)}` : '—';
}

function amountText(transaction: TransactionDTO) {
  const amount = (transaction.direction === 'IN' ? 1 : -1) * Math.abs(transaction.amountCents) / 100;
  return amount.toFixed(2);
}

function typeLabel(type: string) {
  return type === 'FUND_TRANSFER' ? 'Transfer' : TRANSACTION_TYPE_LABEL[type] ?? type;
}

function csvValue(value: string | number) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function buildCsv(rows: TransactionDTO[]) {
  const lines = [
    ['Transaction ID', 'Date', 'Description', 'Type', 'Account', 'Status', 'Amount'],
    ...rows.map((transaction) => [
      transaction.id,
      transaction.createdAt.slice(0, 10),
      transaction.description,
      typeLabel(transaction.type),
      accountLabel(transaction),
      transaction.status,
      amountText(transaction)
    ])
  ];
  return lines.map((line) => line.map(csvValue).join(',')).join('\r\n');
}

function pdfEscape(value: string) {
  return value
    .replace(/[^\x20-\x7E]/g, '?')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function buildStatementPdf(lines: string[]) {
  const perPage = 54;
  const chunks: string[][] = [];
  for (let index = 0; index < lines.length; index += perPage) chunks.push(lines.slice(index, index + perPage));
  if (!chunks.length) chunks.push(['No transactions found']);
  const pages = chunks.map((chunk, index) => {
    const content = [
      'BT',
      '/F1 9 Tf',
      '12 TL',
      '44 756 Td',
      ...chunk.map((line) => `(${pdfEscape(line)}) Tj T*`),
      `(${pdfEscape(`Page ${index + 1} of ${chunks.length}`)}) Tj`,
      'ET'
    ].join('\n');
    return { pageId: 4 + index * 2, contentId: 5 + index * 2, content };
  });
  const objects: string[] = [];
  objects[1] = '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj';
  objects[2] = `2 0 obj << /Type /Pages /Kids [${pages.map((page) => `${page.pageId} 0 R`).join(' ')}] /Count ${pages.length} >> endobj`;
  objects[3] = '3 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj';
  for (const page of pages) {
    objects[page.pageId] = `${page.pageId} 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${page.contentId} 0 R /Resources << /Font << /F1 3 0 R >> >> >> endobj`;
    objects[page.contentId] = `${page.contentId} 0 obj << /Length ${Buffer.byteLength(page.content, 'utf8')} >> stream\n${page.content}\nendstream endobj`;
  }
  let pdf = '%PDF-1.4\n';
  const offsets: string[] = [];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = String(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${objects[id]}\n`;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) pdf += `${offsets[id].padStart(10, '0')} 00000 n \n`;
  pdf += `trailer << /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;
  return Buffer.from(pdf, 'utf8');
}

function buildStatementLines(rows: TransactionDTO[], query: ExportQuery) {
  const lines = [
    'Meridian Bank - Transaction Statement',
    `Generated: ${new Date().toISOString()}`,
    `Account: ${query.accountId ? 'Selected account' : 'All your accounts'}`,
    `Period: ${query.from ?? 'All time'}${query.to ? ` to ${query.to}` : ''}`,
    `Type: ${query.type ? typeLabel(query.type) : 'All'}`,
    `Status: ${query.status ?? 'All'}`,
    `Transactions: ${rows.length}`,
    '',
    'ID | Date | Description | Type | Status | Amount'
  ];
  for (const transaction of rows) {
    lines.push(
      `${transaction.id} | ${transaction.createdAt.slice(0, 10)} | ${transaction.description.slice(0, 28)} | ${typeLabel(transaction.type)} | ${transaction.status} | ${amountText(transaction)}`
    );
  }
  return lines;
}

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    const { searchParams } = new URL(request.url);
    const formatValue = (param(searchParams, 'format') ?? 'csv').trim().toLowerCase();
    if (formatValue !== 'csv' && formatValue !== 'pdf') throw apiError(400, 'VALIDATION_ERROR', 'Invalid statement format.');
    const format: ExportFormat = formatValue;
    const period = (param(searchParams, 'period') ?? 'all').trim().toLowerCase();
    const { from, to } = periodRange(period, searchParams);
    const query: ExportQuery = {
      accountId: param(searchParams, 'account', 'accountId'),
      type: normalizeType(param(searchParams, 'type')),
      status: normalizeStatus(param(searchParams, 'status')),
      from,
      to,
      search: param(searchParams, 'search', 'q'),
      period
    };
    const rows = await collectTransactions(user, query);
    const filename = `meridian-statement.${format}`;
    if (format === 'csv') {
      return new NextResponse(buildCsv(rows), {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}"`
        }
      });
    }
    return new NextResponse(buildStatementPdf(buildStatementLines(rows, query)), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}"`
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
