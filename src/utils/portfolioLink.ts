import type { ResumePortfolio } from '@/types/question-sheet/candidate';

export function isPortfolioLinkAvailable({
  downloadUrl,
  expiresAt,
}: Pick<ResumePortfolio, 'downloadUrl' | 'expiresAt'>) {
  return /^https:\/\//i.test(downloadUrl) && Date.parse(expiresAt) > Date.now();
}
