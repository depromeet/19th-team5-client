import { type ReactNode, useEffect, useState } from 'react';
import * as styles from './PassCard.css';
import { makePassArtwork } from './passCardArtwork';
import {
  getPassLabels,
  type PassCardData,
  passLayouts,
} from './passCardLayout';

type Artwork = Awaited<ReturnType<typeof makePassArtwork>>;

type PassCardProps = {
  data: PassCardData;
  className?: string;
  renderArtwork?: (artwork: Artwork | null, staticCard: ReactNode) => ReactNode;
};

export function PassCard({ data, className, renderArtwork }: PassCardProps) {
  const [result, setResult] = useState<{
    data: PassCardData;
    artwork: Artwork;
  }>();

  useEffect(() => {
    let active = true;
    makePassArtwork(data)
      .then((artwork) => {
        if (active) setResult({ data, artwork });
      })
      .catch(() => {
        if (active) setResult(undefined);
      });
    return () => {
      active = false;
    };
  }, [data]);

  const { width, height, radius } = passLayouts[data.size];
  const borderRadius = `${(radius / width) * 100}% / ${(radius / height) * 100}%`;
  const labels = getPassLabels(data);
  const summary =
    data.size === 'M' ? `${labels.stats} ${data.interviews}회` : labels.badge;
  const artwork = result?.data === data ? result.artwork : null;
  const staticCard = artwork ? (
    <img
      className={styles.image}
      data-pass-card={`${data.kind}-${data.size}`}
      src={artwork.staticFront}
      width={width}
      height={height}
      style={{ borderRadius }}
      alt=''
    />
  ) : (
    <div
      className={styles.placeholder}
      style={{ width, aspectRatio: width / height, borderRadius }}
    >
      <img src={data.portraitUrl} alt='' />
      <strong>{data.name}</strong>
      <span>
        {labels.role} · {summary}
      </span>
    </div>
  );

  return (
    <div
      className={className}
      role='img'
      aria-label={`${data.name}님의 MOING ${data.kind === 'visitor' ? '방문 출입증' : labels.type} · ${summary}`}
    >
      {renderArtwork ? renderArtwork(artwork, staticCard) : staticCard}
    </div>
  );
}
