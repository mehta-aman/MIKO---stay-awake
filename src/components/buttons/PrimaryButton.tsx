import { BaseButton, type MikoButtonProps } from './BaseButton';

/** Primary Terracotta CTA button with Espresso high-contrast label. */
export function PrimaryButton(props: MikoButtonProps) {
  return <BaseButton variant="primary" {...props} />;
}
