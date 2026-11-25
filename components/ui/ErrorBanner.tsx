import type { ReactNode } from 'react';

interface ErrorBannerProps {
  message?: string;
  title?: string;
  children?: ReactNode;
  onRetry?: () => void;
}

export function ErrorBanner({ message, title, children, onRetry }: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-option bg-[#fbe6e6] px-4 py-3 text-sm text-[#a42a2a]"
    >
      <span>
        {title ? <strong className="mr-2 font-semibold">{title}</strong> : null}
        {message ?? children}
      </span>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="btn btn-ghost btn-sm">
          Try again
        </button>
      ) : null}
    </div>
  );
}

export default ErrorBanner;
