import { color } from './primitives';

/** CSS 각도(deg) 또는 상자 비율을 따르는 방향 키워드 */
export type GradientDirection =
  | number
  | 'to right'
  | 'to bottom'
  | 'to bottom right';

/** [색, 위치]. 위치는 그라데이션 선 길이에 대한 비율이며 0~1을 벗어날 수 있다. */
export type GradientStop = readonly [color: string, offset: number];

export type LinearGradientSpec = {
  direction: GradientDirection;
  stops: readonly GradientStop[];
};

export function toCssGradient({ direction, stops }: LinearGradientSpec) {
  const angle = typeof direction === 'number' ? `${direction}deg` : direction;
  const colorStops = stops.map(
    ([stopColor, offset]) => `${stopColor} ${+(offset * 100).toFixed(3)}%`,
  );
  return `linear-gradient(${[angle, ...colorStops].join(', ')})`;
}

// Figma 핸들이 대각선 양 끝에서 1/7씩 안쪽에 있어 정지점이 14.286%·85.714%에 놓인다.
const diagonalStart = 1 / 7;
const diagonalEnd = 6 / 7;

/** Figma Paint Style `Gradient/{역할}/{이름}`. 그라데이션 하나로 이루어진 스타일만 담는다. */
export const gradientSpec = {
  background: {
    auroraSoft: {
      direction: 'to bottom right',
      stops: [
        [color.primary[200], diagonalStart],
        [color.sky[50], 0.5],
        [color.neutral[0], diagonalEnd],
      ],
    },
    skyMist: {
      direction: 'to bottom',
      stops: [
        [color.sky[200], 0],
        [color.neutral[0], 1],
      ],
    },
    lavenderMist: {
      direction: 'to bottom right',
      stops: [
        [color.primary[100], diagonalStart],
        [color.sky[100], diagonalEnd],
      ],
    },
  },
  button: {
    primary: {
      direction: 'to right',
      stops: [
        [color.primary[500], 0],
        [color.periwinkle[500], 1],
      ],
    },
  },
  highlight: {
    banner: {
      direction: 'to bottom right',
      stops: [
        [color.primary[500], diagonalStart],
        [color.sky[600], diagonalEnd],
      ],
    },
    progress: {
      direction: 'to right',
      stops: [
        [color.periwinkle[500], 0],
        [color.sky[600], 1],
      ],
    },
  },
  text: {
    inkViolet: {
      direction: 'to right',
      stops: [
        [color.periwinkle[700], 0],
        [color.primary[500], 0.5],
        [color.primary[400], 1],
      ],
    },
    inkSky: {
      direction: 'to right',
      stops: [
        [color.neutral[700], 0],
        [color.sky[600], 0.5],
        [color.periwinkle[500], 1],
      ],
    },
  },
  stroke: {
    selected: {
      direction: 'to bottom right',
      stops: [
        [color.primary[700], 0],
        [color.primary[500], 1],
      ],
    },
  },
  surface: {
    deepInk: {
      direction: 'to bottom right',
      stops: [
        [color.neutral[900], diagonalStart],
        [color.primary[700], diagonalEnd],
      ],
    },
  },
  badge: {
    // 출입증(L 288×392) 기준 값. 출입증 세 크기의 비율이 거의 같아 그대로 쓴다.
    interviewee: {
      direction: 142.527,
      stops: [
        [color.primary[800], 0.18831],
        [color.sky[500], 1.3541],
      ],
    },
    interviewer: {
      direction: 'to bottom right',
      stops: [
        [color.neutral[900], diagonalStart],
        [color.neutral[800], 0.5],
        [color.primary[700], diagonalEnd],
      ],
    },
  },
  icon: {
    violetLavender: {
      direction: 'to bottom right',
      stops: [
        [color.primary[500], diagonalStart],
        [color.primary[200], diagonalEnd],
      ],
    },
  },
} as const satisfies Record<string, Record<string, LinearGradientSpec>>;

const { background, button, highlight, text, stroke, surface, badge, icon } =
  gradientSpec;

/** `background`·`background-image`에 바로 쓰는 CSS 값 */
export const gradient = {
  background: {
    // 흰 바탕 위에 두 radial 레이어를 multiply로 겹친 스타일이라 CSS 레이어로 옮겼다.
    auroraGlow: [
      `radial-gradient(160% 230% at -36% -36%, ${color.sky[400]}78, transparent)`,
      `radial-gradient(120% 210% at 128% 134%, ${color.primary[200]}A3, transparent)`,
      color.neutral[0],
    ].join(', '),
    auroraSoft: toCssGradient(background.auroraSoft),
    skyMist: toCssGradient(background.skyMist),
    lavenderMist: toCssGradient(background.lavenderMist),
  },
  button: { primary: toCssGradient(button.primary) },
  highlight: {
    banner: toCssGradient(highlight.banner),
    progress: toCssGradient(highlight.progress),
  },
  text: {
    inkViolet: toCssGradient(text.inkViolet),
    inkSky: toCssGradient(text.inkSky),
  },
  stroke: { selected: toCssGradient(stroke.selected) },
  surface: { deepInk: toCssGradient(surface.deepInk) },
  badge: {
    interviewee: toCssGradient(badge.interviewee),
    interviewer: toCssGradient(badge.interviewer),
  },
  icon: { violetLavender: toCssGradient(icon.violetLavender) },
} as const;
