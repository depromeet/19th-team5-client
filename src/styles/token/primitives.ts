type Hex = `#${string}`;
type Px = `${number}px`;

export const color = {
  ink: {
    100: '#E0E5F4',
    200: '#C6CCDE',
    500: '#5E6982',
    700: '#354762',
    800: '#243447',
    900: '#192839',
  },
  violet: {
    50: '#F2EFFE',
    500: '#6A56E6',
    600: '#5743D1',
  },
  periwinkle: {
    50: '#E9ECFF',
    400: '#6F8AEA',
    500: '#5868D6',
    600: '#4651B0',
  },
  sky: {
    50: '#F2FAFE',
    100: '#E5F3FF',
    400: '#55ADF5',
    600: '#2870BE',
  },
  mint: {
    50: '#E7FBF6',
    500: '#03A78B',
  },
  rose: {
    50: '#FFF2F4',
    100: '#FEE3E8',
    500: '#EC5164',
  },
  neutral: {
    0: '#FFFFFF',
    25: '#F4F7FB',
    50: '#EAEEF7',
    100: '#E0E5F4',
    200: '#D3D9EA',
    300: '#C6CCDE',
    400: '#9097AE',
    500: '#5E6982',
    600: '#4A5772',
    700: '#354762',
    800: '#243447',
    900: '#192839',
  },
  primary: {
    50: '#F2EFFE',
    100: '#E6E0FD',
    200: '#DBCBFF',
    300: '#B7A9F6',
    400: '#8E7CF0',
    500: '#6A56E6',
    600: '#5743D1',
    700: '#4434A8',
    800: '#372A88',
  },
  periwinkle: {
    50: '#F1F3FE',
    100: '#E9ECFF',
    200: '#D3D9FB',
    300: '#A9B5F3',
    400: '#8A9BEE',
    500: '#6F8AEA',
    600: '#5868D6',
    700: '#4651B0',
    800: '#333A8F',
  },
  sky: {
    50: '#F2FAFE',
    100: '#E5F3FF',
    200: '#CFE8FF',
    300: '#B1D7FE',
    400: '#86C5FF',
    500: '#55ADF5',
    600: '#3A87DA',
    700: '#2870BE',
    800: '#195AA0',
  },
  danger: {
    50: '#FFF2F4',
    100: '#FEE3E8',
    200: '#FECCD3',
    300: '#FDA9B5',
    400: '#F87E8E',
    500: '#EC5164',
    600: '#CC3A48',
    700: '#A72D35',
    800: '#822427',
  },
  success: {
    50: '#E7FBF6',
    100: '#CEF5EB',
    200: '#A4ECDA',
    300: '#6BDCC2',
    400: '#14C4A6',
    500: '#03A78B',
    600: '#068B73',
    700: '#03715C',
    800: '#005846',
  },
} as const satisfies Record<string, Record<number, Hex>>;

export const fontFamily = {
  pretendard:
    "Pretendard, -apple-system, BlinkMacSystemFont, system-ui, 'Apple SD Gothic Neo', sans-serif",
} as const;

export const fontSize = {
  12: '12px',
  14: '14px',
  16: '16px',
  18: '18px',
  20: '20px',
  24: '24px',
  32: '32px',
  40: '40px',
  56: '56px',
} as const satisfies Record<number, Px>;

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const lineHeight = {
  16: '16px',
  20: '20px',
  24: '24px',
  28: '28px',
  32: '32px',
  44: '44px',
  52: '52px',
  64: '64px',
} as const satisfies Record<number, Px>;

export const space = {
  4: '4px',
  8: '8px',
  12: '12px',
  16: '16px',
  20: '20px',
  24: '24px',
  32: '32px',
  40: '40px',
  48: '48px',
  64: '64px',
  80: '80px',
} as const satisfies Record<number, Px>;

export const radius = {
  4: '4px',
  8: '8px',
  12: '12px',
  16: '16px',
  24: '24px',
  full: '999px',
} as const satisfies Record<string, Px>;
