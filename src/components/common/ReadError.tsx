import type { UseQueryResult } from '@tanstack/react-query';

import { ErrorView, RetryButton } from './ErrorView';
import { compact } from './ErrorView.css';

type Props = {
  queries: UseQueryResult[];
  title?: string;
  description?: string;
};
function Retry({
  queries,
  small = false,
}: {
  queries: UseQueryResult[];
  small?: boolean;
}) {
  return (
    <RetryButton
      small={small}
      disabled={queries.some((q) => q.isFetching)}
      retry={() =>
        Promise.all(
          queries.map((query) => query.refetch({ cancelRefetch: false })),
        )
      }
    />
  );
}
export function ReadError({
  queries,
  title = '정보를 불러오지 못했어요.',
  description,
}: Props) {
  return (
    <ErrorView title={title} description={description}>
      <Retry queries={queries} />
    </ErrorView>
  );
}
export function FloatingError({
  queries,
  title = '정보를 불러오지 못했어요.',
}: Props) {
  return (
    <div className={compact} role='alert'>
      {title}
      <Retry queries={queries} small />
    </div>
  );
}
