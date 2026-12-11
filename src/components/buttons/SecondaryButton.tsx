import { BaseButton, type MikoButtonProps } from './BaseButton';

/** Secondary bordered surface button for alternative actions. */
export function SecondaryButton(props: MikoButtonProps) {
  return <BaseButton variant="secondary" {...props} />;
}
