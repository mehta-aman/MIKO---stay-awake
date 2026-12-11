import { BaseButton, type MikoButtonProps } from './BaseButton';

/** Low-emphasis text button for inline links, cancel, and dismiss actions. */
export function TertiaryButton(props: MikoButtonProps) {
  return <BaseButton variant="tertiary" {...props} />;
}
