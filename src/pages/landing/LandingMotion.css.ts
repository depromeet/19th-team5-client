import {
  type CSSProperties,
  keyframes,
  type StyleRule,
} from '@vanilla-extract/css';

// Figma 랜딩 모션은 모두 6초짜리 타임라인 하나에서 반복한다.
const duration = '6s';

export const ease = {
  linear: 'linear',
  in: 'ease-in',
  out: 'ease-out',
  inOut: 'ease-in-out',
  standard: 'cubic-bezier(0.5, 0, 0.5, 1)',
  overshoot: 'cubic-bezier(0.45, 1.45, 0.8, 1)',
} as const;

/**
 * Figma 키프레임 트랙을 CSS keyframes로 만든다.
 * times는 0~1, eases는 각 구간(다음 키프레임까지)의 easing이다.
 */
export function track(
  times: readonly number[],
  eases: string | readonly string[],
  styles: readonly CSSProperties[],
) {
  return keyframes(
    Object.fromEntries(
      times.map((time, index) => {
        const easing = typeof eases === 'string' ? eases : eases[index];
        const frame =
          index < times.length - 1 && easing
            ? { ...styles[index], animationTimingFunction: easing }
            : styles[index];
        return [`${+(time * 100).toFixed(2)}%`, frame];
      }),
    ),
  );
}

/** useMotionTrigger가 data-motion='on'을 붙인 섹션 안에서만 재생한다. */
export function playWhenVisible(...animations: string[]): StyleRule {
  return loopWhenVisible(duration, ...animations);
}

/** 6초가 아닌 타임라인(기록02·03은 2초)을 반복할 때 쓴다. */
export function loopWhenVisible(
  duration: string,
  ...animations: string[]
): StyleRule {
  return {
    '@media': {
      '(prefers-reduced-motion: no-preference)': {
        selectors: {
          '[data-motion="on"] &': {
            animation: animations
              .map((name) => `${name} ${duration} infinite both`)
              .join(', '),
          },
        },
      },
    },
  };
}

/** 시안 크기 그대로 배치한 무대를 바깥 상자 너비에 맞춰 통째로 줄이고 늘린다. */
export function stageFrame(width: number, height: number): StyleRule {
  return {
    position: 'relative',
    containerType: 'inline-size',
    aspectRatio: `${width} / ${height}`,
    overflow: 'hidden',
  };
}

export function stage(width: number, height: number): StyleRule {
  return {
    position: 'absolute',
    top: 0,
    left: 0,
    width: `${width}px`,
    height: `${height}px`,
    transformOrigin: '0 0',
    // 길이끼리 나눌 수 없어 atan2로 단위 없는 비율(100cqw / width)을 만든다.
    scale: `tan(atan2(100cqw, ${width}px))`,
  };
}
