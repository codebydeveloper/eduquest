'use client';

import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import { forwardRef, useId } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: Parameters<typeof clsx>): string {
  return twMerge(clsx(...inputs));
}

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string;
  options: SelectOption[];
  placeholder?: string;
  errorMessage?: string;
  helperText?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, placeholder, errorMessage, helperText, className, required, ...rest },
  ref,
) {
  const generatedId = useId();
  const selectId = `select-${generatedId}`;
  const helperId = helperText ? `${selectId}-helper` : undefined;
  const errorId = errorMessage ? `${selectId}-error` : undefined;
  const describedByIds = [helperId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="font-display text-sm font-semibold text-ink">
        {label}
        {required && (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={Boolean(errorMessage)}
          aria-describedby={describedByIds}
          className={cn(
            'h-12 w-full appearance-none rounded-2xl border bg-white px-4 pr-10 text-base text-ink',
            'transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-paper',
            errorMessage
              ? 'border-danger focus:ring-danger'
              : 'border-ink/10 focus:border-brand focus:ring-brand',
            className,
          )}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
          aria-hidden="true"
        />
      </div>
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


