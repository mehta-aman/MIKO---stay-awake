import { MikoText, type MikoTextProps } from './MikoText';

export interface MikoLabelProps extends Omit<MikoTextProps, 'variant'> {
  /** Appends an accessible required indicator when true. */
  required?: boolean;
}

/**
 * Interface label component for form controls, sections, and prominent tags.
 */
export function MikoLabel({ required = false, children, ...rest }: MikoLabelProps) {
  return (
    <MikoText variant="label" {...rest}>
      {children}
      {required ? ' *' : ''}
    </MikoText>
  );
}
