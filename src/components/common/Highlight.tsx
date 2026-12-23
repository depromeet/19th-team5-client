import {
  IconChevronDownLine,
  IconChevronUpLine,
} from '@karrotmarket/react-monochrome-icon';
import {
  type CSSProperties,
  type ReactElement,
  type ReactNode,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { color, radius, space } from '@/styles/token';
import * as styles from './Highlight.css';

export type HighlightProps = {
  children: ReactNode;
  open: boolean;
  /** 강조 영역 바깥으로 더할 여백(px) */
  padding?: number;
  /** 강조 영역의 모서리 반경(px). 기본값은 16px이다. */
  cornerRadius?: number;
  /** 강조를 시작하기 전 대기 시간(초) */
  delay?: number;
  highlighterClassname?: string;
  message?:
    | string
    | ((props: { color?: string; style: CSSProperties }) => ReactElement);
  messageColor?: string;
  messageXAlignment?: 'left' | 'center' | 'right';
  messageYAlignment?: 'top' | 'bottom';
  onClick?: () => void;
  onExited?: () => void;
};

type Bounds = {
  rect: DOMRect;
  viewportWidth: number;
  viewportHeight: number;
};

// 화면에서 둥근 사각형을 빼서 강조 영역의 클릭은 원래 요소에 전달한다.
function getClipPath(
  { rect, viewportWidth, viewportHeight }: Bounds,
  cornerRadius = Number.parseFloat(radius[16]),
) {
  const { left, top, right, bottom, width, height } = rect;
  const r = Math.max(0, Math.min(cornerRadius, width / 2, height / 2));
  const hole = [
    `M ${left + r} ${top}`,
    `H ${right - r} Q ${right} ${top} ${right} ${top + r}`,
    `V ${bottom - r} Q ${right} ${bottom} ${right - r} ${bottom}`,
    `H ${left + r} Q ${left} ${bottom} ${left} ${bottom - r}`,
    `V ${top + r} Q ${left} ${top} ${left + r} ${top} Z`,
  ].join(' ');
  return `path(evenodd, "M 0 0 H ${viewportWidth} V ${viewportHeight} H 0 Z ${hole}")`;
}

function useHighlight(open: boolean, delay: number, onExited?: () => void) {
  const targetRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);
  const finishExit = useEffectEvent(() => {
    setBounds(null);
    onExited?.();
  });

  useLayoutEffect(() => {
    if (open || !overlayRef.current) return;
    const [exit] = overlayRef.current.getAnimations();
    if (!exit) {
      finishExit();
      return;
    }

    let cancelled = false;
    const finish = () => {
      if (!cancelled) finishExit();
    };
    exit.finished.then(finish, finish);
    return () => {
      cancelled = true;
    };
  }, [open]);

  useLayoutEffect(() => {
    const target = targetRef.current;
    if (!open || !target) return;

    const range = document.createRange();
    let previous: Bounds | undefined;
    let frame = 0;

    // 크기 변화가 없는 스크롤·이동 애니메이션도 열려 있는 동안만 추적한다.
    const measure = () => {
      const child = target.childNodes.length === 1 && target.firstElementChild;
      if (!child) range.selectNodeContents(target);
      const rect = (child || range).getBoundingClientRect();
      const { clientWidth: viewportWidth, clientHeight: viewportHeight } =
        document.documentElement;
      if (
        !previous ||
        previous.rect.x !== rect.x ||
        previous.rect.y !== rect.y ||
        previous.rect.width !== rect.width ||
        previous.rect.height !== rect.height ||
        previous.viewportWidth !== viewportWidth ||
        previous.viewportHeight !== viewportHeight
      ) {
        previous = { rect, viewportWidth, viewportHeight };
        setBounds(rect.width && rect.height ? previous : null);
      }
      frame = requestAnimationFrame(measure);
    };

    let timer: number | undefined;
    if (delay > 0) {
      setBounds(null);
      timer = window.setTimeout(measure, delay * 1000);
    } else measure();
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [open, delay]);

  return { targetRef, overlayRef, bounds };
}

export function Highlight({
  children,
  open,
  padding = 0,
  cornerRadius,
  delay = 0,
  highlighterClassname,
  message,
  messageColor = color.neutral[0],
  messageXAlignment,
  messageYAlignment,
  onClick,
  onExited,
}: HighlightProps) {
  const { targetRef, overlayRef, bounds } = useHighlight(open, delay, onExited);
  const target = (
    <div ref={targetRef} className={styles.target}>
      {children}
    </div>
  );
  if (!bounds) return target;

  const { rect, viewportWidth, viewportHeight } = bounds;
  const inset = Math.max(0, padding);
  const area = new DOMRect(
    rect.left - inset,
    rect.top - inset,
    rect.width + 2 * inset,
    rect.height + 2 * inset,
  );
  const center = area.left + area.width / 2;
  const align =
    messageXAlignment ??
    (center < viewportWidth / 3
      ? 'left'
      : center > (viewportWidth * 2) / 3
        ? 'right'
        : 'center');
  const above = messageYAlignment
    ? messageYAlignment === 'top'
    : area.top > viewportHeight - area.bottom;
  const Arrow = above ? IconChevronDownLine : IconChevronUpLine;
  const gutter = Number.parseFloat(space[12]);
  const offset = align === 'center' ? 2 * center - viewportWidth : 0;
  const messageStyle: CSSProperties = {
    color: messageColor,
    textAlign: align,
    marginLeft: Math.max(
      gutter,
      align === 'left' ? area.left : gutter + offset,
    ),
    marginRight: Math.max(
      gutter,
      align === 'right' ? viewportWidth - area.right : gutter - offset,
    ),
  };

  return (
    <>
      {target}
      {createPortal(
        <div ref={overlayRef} className={styles.overlay} data-open={open}>
          <button
            type='button'
            aria-label='강조 안내 닫기'
            disabled={!onClick}
            className={[styles.dim, highlighterClassname]
              .filter(Boolean)
              .join(' ')}
            style={{
              clipPath: getClipPath({ ...bounds, rect: area }, cornerRadius),
            }}
            onClick={(event) => {
              event.stopPropagation();
              if (open) onClick?.();
            }}
          />
          {message && (
            <div
              role='status'
              className={styles.message}
              data-above={above}
              style={{
                color: messageColor,
                ...(above
                  ? { bottom: viewportHeight - area.top }
                  : { top: area.bottom }),
              }}
            >
              <Arrow
                aria-hidden='true'
                size={20}
                className={styles.arrow}
                style={{ left: center }}
              />
              {typeof message === 'string' ? (
                <div className={styles.text} style={messageStyle}>
                  {message}
                </div>
              ) : (
                message({ color: messageColor, style: messageStyle })
              )}
            </div>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
