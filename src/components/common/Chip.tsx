import type { ComponentPropsWithRef } from 'react';
import { type ChipTone, chip } from './Chip.css';

export type ChipProps = ComponentPropsWithRef<'span'> & {
  /** 라벨형 칩의 색. 선택형 칩은 Checkbox·Radio의 variant='chip'을 쓴다. */
  tone?: Exclude<ChipTone, 'neutral'>;
};

/** 켜고 끄는 기능 없이 표시만 하는 라벨형 칩 */
export const Chip = ({ tone = 'tint', className, ...props }: ChipProps) => (
  <span
    className={[chip({ tone }), className].filter(Boolean).join(' ')}
    {...props}
  />
);
