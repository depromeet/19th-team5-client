import * as styles from './ScenePlaceholder.css';

/** 3D 시안이 나오기 전까지 씬 자리를 채우는 배경. Figma의 "3D placeholder"와 같다. */
export function ScenePlaceholder({
  label,
  backgroundImage,
}: {
  label: string;
  backgroundImage?: string;
}) {
  return (
    <div
      className={styles.placeholder}
      aria-hidden='true'
      style={
        backgroundImage
          ? { backgroundImage: `url(${backgroundImage})` }
          : undefined
      }
    >
      <p className={styles.label}>{label}</p>
    </div>
  );
}
