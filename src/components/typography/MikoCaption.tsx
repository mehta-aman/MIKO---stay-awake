import { MikoText, type MikoTextProps } from './MikoText';

export type MikoCaptionProps = Omit<MikoTextProps, 'variant'>;

/**
 * Compact Nunito Sans caption text for metadata, attributions, and helper copy.
 */
export function MikoCaption({ tone = 'secondary', ...rest }: MikoCaptionProps) {
  return <MikoText variant="caption" tone={tone} {...rest} />;
}
