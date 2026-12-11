import type { ComponentPropsWithRef } from 'react';
import symbols from '@/assets/icons/glyphs.svg?no-inline';
import { type GlyphVariants, glyph } from './Glyph.css';

export type GlyphName =
  | 'ticket'
  | 'pass'
  | 'chair'
  | 'microphone'
  | 'calendar'
  | 'questionCard'
  | 'keyword'
  | 'trophy'
  | 'resultEnvelope'
  | 'chat'
  | 'notification'
  | 'interviewer'
  | 'example'
  | 'delivery'
  | 'insufficientEvidence';

export type GlyphProps = Omit<
  ComponentPropsWithRef<'svg'>,
  'children' | 'color' | 'name'
> &
  GlyphVariants & {
    name: GlyphName;
    tile?: boolean;
  };

export function Glyph({
  name,
  color,
  tile = false,
  className,
  ...props
}: GlyphProps) {
  const size = tile ? 48 : 28;
  const viewBoxSize = tile ? 48 : 32;
  const iconSize = tile ? 28 : 32;
  const inset = tile ? 10 : 0;
  const named = Boolean(props['aria-label'] || props['aria-labelledby']);
  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
      role='img'
      aria-label={props['aria-label']}
      aria-labelledby={props['aria-labelledby']}
      aria-hidden={named ? undefined : true}
      className={[glyph({ color }), className].filter(Boolean).join(' ')}
      {...props}
    >
      {tile && <rect width='48' height='48' rx='12' />}
      <use
        href={`${symbols}#${name}`}
        x={inset}
        y={inset}
        width={iconSize}
        height={iconSize}
      />
    </svg>
  );
}
