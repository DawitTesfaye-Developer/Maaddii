import type { LucideIcon } from 'lucide-react';

type IconProps = {
  icon: LucideIcon;
  size?: number;
  className?: string;
};

/**
 * One wrapper. One stroke width. One accessibility default.
 * Every icon in the app flows through this.
 */
export function Icon({ icon: IconComponent, size = 18, className = '' }: IconProps) {
  return (
    <IconComponent
      size={size}
      strokeWidth={1.75}
      className={className}
      aria-hidden="true"
    />
  );
}