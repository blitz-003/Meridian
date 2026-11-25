import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-[100svh] items-center justify-center bg-canvas px-6">
      <div className="surface w-full max-w-[520px] p-10 text-center">
        <p className="text-sm font-semibold text-blue">404</p>
        <h1 className="mt-3 text-[32px] font-bold leading-[1.12] tracking-tight">We couldn’t find that page</h1>
        <p className="mt-3 text-[17px] text-muted">
          The page may have moved, or the link might be out of date.
        </p>
        <Link href="/" className="btn btn-primary mt-8">
          Back to homepage
        </Link>
      </div>
    </main>
  );
}
