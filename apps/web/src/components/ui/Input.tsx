'use client';

import clsx from 'clsx';
import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: Parameters<typeof clsx>): string {
  return twMerge(clsx(...inputs));
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string;
  errorMessage?: string;
  helperText?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, errorMessage, helperText, className, required, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = `input-${generatedId}`;
  const helperId = helperText ? `${inputId}-helper` : undefined;
  const errorId = errorMessage ? `${inputId}-error` : undefined;
  const describedByIds = [helperId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="font-display text-sm font-semibold text-ink">
        {label}
        {required && (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={Boolean(errorMessage)}
        aria-describedby={describedByIds}
        className={cn(
          'h-12 rounded-2xl border bg-white px-4 text-base text-ink placeholder:text-ink-soft/50',
          'transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-paper',
          errorMessage
            ? 'border-danger focus:ring-danger'
            : 'border-ink/10 focus:border-brand focus:ring-brand',
          className,
        )}
        {...rest}
      />
      {errorMessage ? (
        <p id={errorId} className="text-sm text-danger" role="alert">
          {errorMessage}
        </p>
      ) : helperText ? (
        <p id={helperId} className="text-sm text-ink-soft">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
