import type { ComponentProps } from 'react';

type ButtonProps = ComponentProps<'button'> & {
  /** Use primary for the one main action. Reserve danger for actions that discard visitor data. */
  tone?: 'neutral' | 'primary' | 'danger';
};
const tones = { primary: 'action-main', neutral: '', danger: 'action-danger' };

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
      className={`action ${tones[tone]} ${className}`}
      {...props}
    />
  );
}
