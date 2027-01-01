import glyphSprite from '@/assets/icons/glyphs.svg?no-inline';
import wordmark from '@/assets/icons/moingLogo.svg?raw';
import moingSymbol from '@/assets/icons/moingSymbol.svg?raw';
import {
  color,
  fontFamily,
  fontWeight,
  gradientSpec,
  type LinearGradientSpec,
} from '@/styles/token';
import {
  getPassLabels,
  type PassCardData,
  passLayouts,
} from './passCardLayout';

const dateFormatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

const passStyles = {
  visitor: {
    background: gradientSpec.badge.interviewee,
    photo: color.primary[200],
    badge: color.periwinkle[500],
    // Figma glow/sky-fade(#B2D3FE21)에 가장 가까운 토큰
    rule: `${color.sky[300]}21`,
    stripe: [color.sky[400], color.periwinkle[300]],
  },
  employee: {
    background: gradientSpec.badge.interviewer,
    photo: color.neutral[0],
    badge: color.primary[600],
    rule: color.neutral[700],
    stripe: [color.primary[400], color.periwinkle[400]],
  },
} as const;

const passInk = '#2A2068';
const mediumFrontStyles = {
  visitor: {
    base: color.neutral[0],
    topGlow: color.primary[100],
    bottomGlow: color.sky[200],
    watermarkColor: color.neutral[0],
    watermarkOpacity: 0.5,
    name: color.neutral[900],
    label: passInk,
    value: passInk,
    rule: color.primary[300],
    stripe: [color.primary[300], color.periwinkle[400]],
    border: color.periwinkle[200],
    slotBorder: color.neutral[300],
  },
  employee: {
    base: color.neutral[900],
    topGlow: color.primary[800],
    bottomGlow: color.periwinkle[500],
    watermarkColor: color.primary[200],
    watermarkOpacity: 0.07,
    name: color.neutral[0],
    label: color.neutral[300],
    value: color.neutral[0],
    rule: color.neutral[700],
    stripe: [passInk, color.periwinkle[700]],
    border: color.neutral[700],
    slotBorder: color.neutral[500],
  },
} as const;

function resolveAngle(
  direction: LinearGradientSpec['direction'],
  width: number,
  height: number,
) {
  if (typeof direction === 'number') return direction;
  if (direction === 'to right') return 90;
  if (direction === 'to bottom') return 180;
  // CSS의 to bottom right처럼 50% 선이 반대쪽 두 모서리를 지나는 각도
  return 180 - (Math.atan2(height, width) * 180) / Math.PI;
}

/** CSS linear-gradient와 같은 결과가 나오도록 canvas 그라데이션을 만든다. */
function createLinearGradient(
  ctx: CanvasRenderingContext2D,
  { direction, stops }: LinearGradientSpec,
  width: number,
  height: number,
) {
  const angle = (resolveAngle(direction, width, height) * Math.PI) / 180;
  const dx = Math.sin(angle);
  const dy = -Math.cos(angle);
  const length = Math.abs(width * dx) + Math.abs(height * dy);
  const point = (offset: number) =>
    [
      width / 2 + dx * length * (offset - 0.5),
      height / 2 + dy * length * (offset - 0.5),
    ] as const;
  // canvas는 0~1 밖의 정지점을 받지 않아 첫·끝 정지점을 선의 양 끝으로 옮긴다.
  const first = stops[0][1];
  const last = stops[stops.length - 1][1];
  const gradient = ctx.createLinearGradient(...point(first), ...point(last));
  for (const [stopColor, offset] of stops)
    gradient.addColorStop((offset - first) / (last - first), stopColor);
  return gradient;
}

const svgNamespace = 'http://www.w3.org/2000/svg';
// Glyph 'interviewer'(32×32)에서 넥타이가 차지하는 높이 비율
const tieHeightRatio = 25.2 / 32;
let watermarkImage: Promise<HTMLImageElement> | undefined;

/** Glyph 스프라이트의 넥타이 심볼을 흰색 단독 SVG 이미지로 만든다. */
function loadWatermark() {
  watermarkImage ??= fetch(glyphSprite)
    .then((response) => {
      if (!response.ok) throw new Error('워터마크를 불러올 수 없어요.');
      return response.text();
    })
    .then((sprite) => {
      const symbol = new DOMParser()
        .parseFromString(sprite, 'image/svg+xml')
        .getElementById('interviewer');
      if (!symbol) throw new Error('워터마크를 불러올 수 없어요.');
      const svg = document.createElementNS(svgNamespace, 'svg');
      svg.setAttribute('xmlns', svgNamespace);
      svg.setAttribute(
        'viewBox',
        symbol.getAttribute('viewBox') ?? '0 0 32 32',
      );
      svg.setAttribute('width', '256');
      svg.setAttribute('height', '256');
      for (const shape of symbol.children) {
        const clone = shape.cloneNode(true) as Element;
        clone.setAttribute('fill', color.neutral[0]);
        svg.append(clone);
      }
      return loadImage(
        `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`,
      );
    });
  watermarkImage.catch(() => {
    watermarkImage = undefined;
  });
  return watermarkImage;
}

function drawBackground(
  ctx: CanvasRenderingContext2D,
  data: PassCardData,
  watermark: HTMLImageElement,
) {
  const layout = passLayouts[data.size];
  const { width, height, stripe } = layout;
  const style = passStyles[data.kind];
  ctx.save();
  ctx.fillStyle = createLinearGradient(ctx, style.background, width, height);
  ctx.fillRect(0, 0, width, height);

  const [tieX, tieY, tieHeight] = layout.tie;
  const tieSize = tieHeight / tieHeightRatio;
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.globalCompositeOperation = 'lighten';
  ctx.translate(tieX, tieY);
  ctx.rotate((12 * Math.PI) / 180);
  ctx.drawImage(watermark, -tieSize / 2, -tieSize / 2, tieSize, tieSize);
  ctx.restore();

  if (stripe) {
    const [y, stripeWidth, stripeHeight] = stripe;
    const gradient = ctx.createLinearGradient(0, 0, stripeWidth, 0);
    gradient.addColorStop(0, style.stripe[0]);
    gradient.addColorStop(1, style.stripe[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, y, stripeWidth, stripeHeight);
  }
  ctx.restore();
}

function drawVisitorFront(
  ctx: CanvasRenderingContext2D,
  logo: HTMLImageElement,
  watermark: HTMLImageElement,
) {
  const { width, height } = passLayouts.L;
  const background = ctx.createLinearGradient(0, 0, width * 0.45, height);
  background.addColorStop(0, color.periwinkle[200]);
  background.addColorStop(0.36, color.primary[100]);
  background.addColorStop(0.55, color.periwinkle[50]);
  background.addColorStop(1, color.sky[200]);
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.drawImage(watermark, 80, 174, 228, 228);
  ctx.restore();
  ctx.drawImage(logo, 123, 364, 42, 13);
  const accent = ctx.createLinearGradient(0, 0, width, 0);
  accent.addColorStop(0, color.primary[300]);
  accent.addColorStop(1, color.periwinkle[400]);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 384, width, 8);
}

function drawMediumFront(
  ctx: CanvasRenderingContext2D,
  theme: (typeof mediumFrontStyles)[PassCardData['kind']],
  logo: HTMLImageElement,
  watermark: HTMLImageElement,
) {
  const { width, height } = passLayouts.M;
  ctx.fillStyle = theme.base;
  ctx.fillRect(0, 0, width, height);
  // 회전 전 카드 좌표계에서 시안의 번짐 효과를 그린다. 필터는 캔버스 픽셀 단위다.
  ctx.save();
  const blur = 42.01;
  const canBlur = typeof ctx.filter === 'string';
  if (canBlur) ctx.filter = `blur(${blur * ctx.getTransform().a}px)`;
  const glow = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    shade: string,
  ) => {
    if (!canBlur) {
      const fade = ctx.createRadialGradient(x, y, ry - blur, x, y, rx + blur);
      fade.addColorStop(0, shade);
      fade.addColorStop(1, `${shade}00`);
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width, height);
      return;
    }
    ctx.fillStyle = shade;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  glow(217.32, 321.86, 177.61, 127.19, theme.bottomGlow);
  glow(48.13, 27, 162.71, 118.79, theme.topGlow);
  if (theme === mediumFrontStyles.visitor)
    glow(22.92, -43.16, 162.71, 118.79, color.periwinkle[200]);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = theme.watermarkOpacity;
  ctx.globalCompositeOperation = 'lighten';
  ctx.drawImage(watermark, 64.93, 139.04, 170.82, 174.17);
  ctx.restore();
  ctx.drawImage(logo, 88.54, 266, 42, 12.9);

  const accent = ctx.createLinearGradient(0, 0, width, 0);
  accent.addColorStop(0, theme.stripe[0]);
  accent.addColorStop(1, theme.stripe[1]);
  ctx.fillStyle = accent;
  ctx.fillRect(0, height - 6, width, 6);
}

export async function makePassArtwork(data: PassCardData) {
  const { kind, size } = data;
  const layout = passLayouts[size];
  const { width, height, details } = layout;
  const labels = getPassLabels(data);
  const style = passStyles[kind];
  const largeVisitor = kind === 'visitor' && size === 'L';
  const mediumTheme = size === 'M' ? mediumFrontStyles[kind] : null;
  const logoColor = largeVisitor ? passInk : mediumTheme?.value;
  const [portrait, watermark, logo, mediumSymbol] = await Promise.all([
    loadImage(data.portraitUrl),
    loadWatermark(),
    logoColor
      ? loadImage(
          `data:image/svg+xml;charset=utf-8,${encodeURIComponent(wordmark.replace(color.primary[700], logoColor))}`,
        )
      : null,
    mediumTheme
      ? loadImage(
          `data:image/svg+xml;charset=utf-8,${encodeURIComponent(moingSymbol.replace('white', mediumTheme.watermarkColor))}`,
        )
      : null,
    Promise.allSettled([
      document.fonts.load('700 24px Pretendard'),
      document.fonts.load('600 14px Pretendard'),
      document.fonts.load('400 14px Pretendard'),
    ]),
  ]);

  const canvas = document.createElement('canvas');
  const scale = 3;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('출입증 이미지를 만들 수 없어요.');
  ctx.scale(scale, scale);

  const drawBase = () => {
    drawBackground(ctx, data, watermark);
    ctx.fillStyle = color.neutral[0];
  };
  const setFont = (size: number, weight: number) => {
    ctx.font = `${weight} ${size}px ${fontFamily.pretendard}`;
  };
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    weight: number = fontWeight.regular,
    maxWidth?: number,
  ) => {
    setFont(size, weight);
    ctx.fillText(value, x, y, maxWidth);
  };

  drawBase();
  ctx.textAlign = 'center';
  text(
    'MOING',
    width / 2,
    height * 0.47,
    size === 'M' ? 30 : layout.name[2] + 10,
    fontWeight.bold,
  );
  text('INTERVIEW PASS', width / 2, height * 0.54, 12, fontWeight.semibold);
  const back = canvas.toDataURL('image/png');
  if (mediumTheme && logo && mediumSymbol)
    drawMediumFront(ctx, mediumTheme, logo, mediumSymbol);
  else if (largeVisitor && logo) drawVisitorFront(ctx, logo, watermark);
  else drawBase();

  const [photoX, photoY, photoWidth, photoHeight, photoRadius] = largeVisitor
    ? [86.75, 49, 114.5, 111, 18]
    : layout.photo;
  ctx.save();
  ctx.fillStyle = largeVisitor || mediumTheme ? color.neutral[0] : style.photo;
  ctx.beginPath();
  ctx.roundRect(photoX, photoY, photoWidth, photoHeight, photoRadius);
  ctx.fill();
  ctx.clip();
  const photoScale = mediumTheme
    ? kind === 'visitor'
      ? 78.61 / portrait.width
      : 97 / portrait.height
    : Math.max(photoWidth / portrait.width, photoHeight / portrait.height);
  const imageWidth = portrait.width * photoScale;
  const imageHeight = portrait.height * photoScale;
  ctx.drawImage(
    portrait,
    photoX + (photoWidth - imageWidth) / 2,
    mediumTheme && kind === 'employee'
      ? photoY - 2.53
      : photoY + (photoHeight - imageHeight) / 2,
    imageWidth,
    imageHeight,
  );
  ctx.restore();

  if (size === 'M' || largeVisitor) {
    const [nameX, nameY, nameSize] = largeVisitor
      ? [width / 2, 196, 24]
      : layout.name;
    ctx.fillStyle = mediumTheme?.name ?? color.neutral[900];
    if (mediumTheme) ctx.letterSpacing = '-0.1833px';
    text(
      data.name,
      nameX,
      nameY,
      nameSize,
      fontWeight.bold,
      largeVisitor ? 244 : passLayouts.M.details.dividerWidth,
    );
  } else if ('roleY' in layout) {
    const [nameX, nameY, nameSize] = layout.name;
    ctx.textAlign = details ? 'start' : 'center';
    text(
      data.name,
      nameX,
      nameY,
      nameSize,
      fontWeight.bold,
      details ? width - nameX - details.x : width - 20,
    );
    text(labels.role, nameX, layout.roleY, size === 'S' ? 12 : 14);
    setFont(14, fontWeight.semibold);
    const badgeWidth = Math.min(
      Math.ceil(ctx.measureText(labels.badge).width) + 24,
      details ? width - nameX - details.x : width - 20,
    );
    ctx.fillStyle = style.badge;
    ctx.beginPath();
    ctx.roundRect(
      details ? nameX : (width - badgeWidth) / 2,
      layout.badgeY,
      badgeWidth,
      28,
      14,
    );
    ctx.fill();
    ctx.fillStyle = color.neutral[0];
    text(
      labels.badge,
      details ? nameX + 12 : nameX,
      layout.badgeY + 19,
      14,
      fontWeight.semibold,
      badgeWidth - 24,
    );
  }
  if (details) {
    ctx.fillStyle = largeVisitor
      ? color.primary[300]
      : (mediumTheme?.rule ?? style.rule);
    ctx.fillRect(
      largeVisitor ? 21.8 : details.x,
      largeVisitor ? 220 : details.dividerY,
      details.dividerWidth,
      size === 'L' ? 1.3 : 1,
    );
    ctx.fillStyle = largeVisitor ? passInk : color.neutral[0];
    const date = dateFormatter.format(data.issuedAt).replaceAll('-', '.');
    for (const [index, [label, value]] of [
      ['소속', 'MOING'],
      ['가입일', date],
      [labels.stats, `${data.interviews}회`],
    ].entries()) {
      if (largeVisitor) {
        const y = 257 + index * 29;
        ctx.textAlign = 'left';
        text(label, 22, y, 16);
        ctx.textAlign = 'right';
        text(value, width - 22, y, 18, fontWeight.semibold);
        continue;
      }
      const y = details.rowY + index * details.gap;
      if (size === 'M') {
        const theme = mediumFrontStyles[kind];
        ctx.letterSpacing = '-0.037px';
        ctx.fillStyle = theme.label;
        ctx.textAlign = 'left';
        text(label, details.x, y, 12.22);
        ctx.letterSpacing = '-0.041px';
        ctx.fillStyle = theme.value;
        ctx.textAlign = 'right';
        text(value, details.valueX, y, 13.75, fontWeight.semibold);
      } else {
        text(label, details.x, y, 14);
        text(value, details.valueX, y, 14, fontWeight.semibold);
      }
    }
  }

  const front = canvas.toDataURL('image/png');
  // 3D 모델의 구멍은 형상에서 뚫고, 정적 카드에는 시안의 슬롯을 그린다.
  const [slotY, slotWidth, slotHeight] = largeVisitor
    ? [22, 46.8, 10.4]
    : layout.slot;
  ctx.fillStyle = color.neutral[0];
  ctx.beginPath();
  ctx.roundRect(
    (width - slotWidth) / 2,
    slotY,
    slotWidth,
    slotHeight,
    slotHeight / 2,
  );
  ctx.fill();
  ctx.lineWidth = mediumTheme
    ? 0.76
    : largeVisitor
      ? 1
      : size === 'L'
        ? 2.6
        : 2;
  ctx.strokeStyle = largeVisitor
    ? color.neutral[200]
    : (mediumTheme?.slotBorder ?? color.neutral[500]);
  ctx.stroke();
  // 3D 카드의 테두리는 모델의 옆면으로 표현한다.
  const borderWidth = size === 'L' ? 1.3 : 1;
  ctx.beginPath();
  ctx.roundRect(
    borderWidth / 2,
    borderWidth / 2,
    width - borderWidth,
    height - borderWidth,
    layout.radius - borderWidth / 2,
  );
  ctx.lineWidth = borderWidth;
  ctx.strokeStyle = largeVisitor
    ? color.periwinkle[200]
    : (mediumTheme?.border ?? color.neutral[0]);
  ctx.stroke();
  return { front, back, staticFront: canvas.toDataURL('image/png') };
}
