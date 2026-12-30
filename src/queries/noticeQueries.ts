import { queryOptions } from '@tanstack/react-query';
import { getNoticeBanner, getNotices } from '@/apis/noticeApi';

/** 공지는 실시간으로 오지 않으므로 화면에 들어올 때마다 다시 받는다. */
export const noticeBannerQuery = queryOptions({
  queryKey: ['notice-banner'],
  queryFn: ({ signal }) => getNoticeBanner(signal),
  retry: false,
});

/** 공지 탭 목록. 로그인 회원만 볼 수 있다. */
export const noticesQuery = (email: string | null) =>
  queryOptions({
    queryKey: ['notices', email],
    queryFn: ({ signal }) => getNotices(signal),
    enabled: !!email,
    retry: false,
  });
