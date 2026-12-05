import React from 'react';
import Button from './Button';

type SecondaryButtonSize = 'sm' | 'md' | 'lg';

type SecondaryButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  size?: SecondaryButtonSize;
  icon?: React.ReactNode;
  label?: string;
};

export default function SecondaryButton({
  size = 'sm',
  className = '',
  icon,
  label,
  children,
  ...props
}: SecondaryButtonProps) {
  const labelText =
    typeof label === 'string'
      ? label
      : typeof children === 'string'
        ? children
        : undefined;

  const content = icon ? (
    <span className="relative inline-flex items-center justify-center">
      <span className="opacity-0 transition-opacity duration-200 group-hover:opacity-100">
        {labelText ?? children}
      </span>
      <span className="absolute inset-0 m-auto flex items-center justify-center opacity-100 transition-opacity duration-200 group-hover:opacity-0">
        {icon}
      </span>
    </span>
  ) : (
    children
  );

  return (
    <Button
      {...props}
      variant="outline"
      size={size}
      className={`group border border-line dark:border-white/12 ${className}`}
      aria-label={props['aria-label'] || labelText}
    >
      {content}
    </Button>
  );
}
