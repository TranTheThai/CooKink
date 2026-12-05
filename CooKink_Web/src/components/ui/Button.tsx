import React from 'react';
import { NavLink, type NavLinkProps } from 'react-router-dom';

type ButtonVariant = 'primary' | 'outline' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

type ButtonBaseProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children?: React.ReactNode;
};

type ButtonAsButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonBaseProps & {
    to?: undefined;
  };

type ButtonAsNavLinkProps = Omit<NavLinkProps, 'className'> &
  ButtonBaseProps & {
    to: NavLinkProps['to'];
    disabled?: boolean;
  };

type ButtonProps = ButtonAsButtonProps | ButtonAsNavLinkProps;

const baseClass =
  'inline-flex items-center justify-center gap-2 rounded-[14px] font-semibold transition duration-200 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60';

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-[48px] px-4 text-[15px]',
  md: 'h-[50px] px-5 text-[15px]',
  lg: 'h-[52px] px-6 text-[15px]',
};

const variantClass: Record<ButtonVariant, string> = {
  primary:
    'relative overflow-hidden bg-gradient-to-r from-[#FF7AE8] via-[#8B5CF6] to-[#3BA4FF] text-white shadow-[0_4px_14px_0_rgba(139,92,246,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/50 focus-visible:ring-offset-2 transition-all duration-300 hover:shadow-[inset_0_0_0_2px_rgba(255,255,255,0.8),0_8px_24px_rgba(139,92,246,0.5)] dark:shadow-[0_10px_24px_rgba(139,92,246,0.3)] dark:hover:shadow-[inset_0_0_0_2px_rgba(255,255,255,0.4),0_12px_28px_rgba(139,92,246,0.4)]',
  outline:
    'border border-line bg-surface text-ink shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:border-[#8fa8ff] hover:bg-[#f8faff] hover:shadow-[0_0_0_2px_rgba(143,168,255,0.26),0_12px_24px_rgba(108,99,255,0.2)] dark:border-[#33415f] dark:bg-[#172237] dark:text-[#dce6ff] dark:hover:border-[#8da0da] dark:hover:bg-[#1d2b45] dark:hover:shadow-[0_0_0_2px_rgba(141,160,218,0.26),0_12px_24px_rgba(2,6,23,0.8)]',
  danger:
    'border border-red-300 bg-white text-red-500 hover:border-red-500 hover:text-red-600 hover:shadow-[0_10px_22px_rgba(239,68,68,0.22)] dark:border-red-400/50 dark:bg-surface dark:text-red-300 dark:hover:border-red-400 dark:hover:text-red-200 dark:hover:shadow-[0_12px_26px_rgba(248,113,113,0.25)]',
};

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const resolvedClassName = `${baseClass} ${sizeClass[size]} ${variantClass[variant]} ${className}`;

  if ('to' in props && props.to !== undefined) {
    const { to, disabled, ...linkProps } = props;
    return (
      <NavLink
        to={to}
        {...linkProps}
        className={`${resolvedClassName} ${disabled ? 'pointer-events-none opacity-60' : ''}`}
        aria-disabled={disabled || undefined}
      >
        {children}
      </NavLink>
    );
  }

  return (
    <button
      {...props}
      className={resolvedClassName}
    >
      {children}
    </button>
  );
}
