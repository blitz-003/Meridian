import { Prisma } from '@prisma/client';
import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import type { ApiErrorBody } from '@/src/lib/types';

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  fieldErrors?: Record<string, string>;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.fieldErrors = fieldErrors;
  }
}

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
  fieldErrors?: Record<string, string>
) {
  return new ApiError(status, code, message, details, fieldErrors);
}

function conflictError(error: unknown): ApiError | null {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') return null;
  const meta = error.meta as { target?: unknown } | undefined;
  const rawTarget = meta?.target;
  const targets = Array.isArray(rawTarget) ? rawTarget.map(String) : [String(rawTarget ?? '')];
  if (targets.some((target) => target.toLowerCase().includes('email'))) {
    return apiError(409, 'EMAIL_EXISTS', 'A user with this email already exists.');
  }
  return apiError(409, 'CONFLICT', 'This record already exists.');
}

export function handleApiError(error: unknown) {
  const conflict = conflictError(error);
  if (conflict) return handleApiError(conflict);
  if (error instanceof ApiError) {
    const body: ApiErrorBody = {
      error: {
        code: error.code,
        message: error.message,
        details: error.details,
        fieldErrors: error.fieldErrors
      }
    };
    return NextResponse.json(body, { status: error.status });
  }
  const body: ApiErrorBody = {
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' }
  };
  return NextResponse.json(body, { status: 500 });
}

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const raw = await request.json().catch(() => null);
  const result = schema.safeParse(raw);
  if (!result.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'form';
      fieldErrors[key] = issue.message;
    }
    throw apiError(400, 'VALIDATION_ERROR', 'Check the highlighted fields.', undefined, fieldErrors);
  }
  return result.data;
}

export function paginate<T>(items: T[], page: number, pageSize: number) {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  return {
    items: items.slice((safePage - 1) * pageSize, safePage * pageSize),
    total,
    page: safePage,
    pageSize,
    totalPages
  };
}
