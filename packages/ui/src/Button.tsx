import type { ComponentProps } from 'react';

type ButtonProps = ComponentProps<'button'> & {
  /** Reserve danger for actions that discard visitor data. */
  tone?: 'neutral' | 'primary' | 'danger';
};
const tones = {
  primary: 'bg-ink text-paper enabled:not-aria-disabled:hover:underline',
  neutral: 'bg-paper text-ink enabled:not-aria-disabled:hover:bg-hover',
  danger: 'bg-paper text-danger enabled:not-aria-disabled:hover:bg-hover',
};

/** A native button with a 44px target. Set type="submit" explicitly in forms. */
export function Button({
  tone = 'neutral',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`box-border min-h-11 cursor-pointer border border-solid border-current px-3 py-1 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
