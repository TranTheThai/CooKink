import React from 'react';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Button from './ui/Button';

type DeleteButtonSize = 'sm' | 'md' | 'lg';

type DeleteButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  label?: string;
  size?: DeleteButtonSize;
  iconSize?: number;
};

export default function DeleteButton({
  label,
  size = 'sm',
  iconSize = 20,
  className = '',
  ...props
}: DeleteButtonProps) {
  const { t } = useTranslation();
  const resolvedLabel = label ?? t('common.delete');

  return (
    <Button
      {...props}
      variant="danger"
      size={size}
      className={`group ${className}`}
      aria-label={props['aria-label'] || resolvedLabel}
    >
      <span className="relative inline-flex min-w-[44px] items-center justify-center">
        <Trash2
          size={iconSize}
          className="absolute inset-0 m-auto opacity-100 transition-opacity duration-200 group-hover:opacity-0"
        />
        <span className="opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          {resolvedLabel}
        </span>
      </span>
    </Button>
  );
}
