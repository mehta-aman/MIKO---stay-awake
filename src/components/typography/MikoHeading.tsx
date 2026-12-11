import { MikoText, type MikoTextProps } from './MikoText';

export type MikoHeadingLevel = 'display' | 'h1' | 'h2' | 'h3';

export interface MikoHeadingProps extends Omit<MikoTextProps, 'variant'> {
  /** Heading scale level rendered in rounded Fredoka font. */
  level?: MikoHeadingLevel;
}

/**
 * Rounded Fredoka heading component with accessible header semantics.
 */
export function MikoHeading({
  level = 'h2',
  accessibilityRole = 'header',
  ...rest
}: MikoHeadingProps) {
  return <MikoText variant={level} accessibilityRole={accessibilityRole} {...rest} />;
}
