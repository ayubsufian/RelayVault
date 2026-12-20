import { forwardRef, type ButtonHTMLAttributes } from 'react';

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: 'primary' | 'secondary' | 'quiet' | 'danger';
  size?: 'normal' | 'small' | 'icon';
};

const tones = {
  primary: 'bg-relay-action text-white hover:bg-relay-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-paper',
  quiet: 'bg-transparent text-ink hover:bg-paper',
  danger: 'bg-berry-action text-white hover:bg-berry-hover',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(({
  tone = 'primary',
  size = 'normal',
  className = '',
  type = 'button',
  ...props
}, ref) => (
  <button
    ref={ref}
    type={type}
    className={[
      'inline-flex min-h-11 items-center justify-center gap-2 rounded-control font-sans font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-relay disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:transition-none',
      size === 'icon' ? 'h-11 w-11 p-0' : size === 'small' ? 'px-3 py-2 text-sm' : 'px-4 py-2.5 text-sm',
      tones[tone],
      className,
    ]
      .filter(Boolean)
      .join(' ')}
    {...props}
  />
));

Button.displayName = 'Button';
