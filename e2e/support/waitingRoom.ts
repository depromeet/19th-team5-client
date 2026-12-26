import type { Page } from '@playwright/test';

export const micTestDialog = (page: Page) =>
  page.getByRole('dialog', { name: '아-아, 마이크 테스트' });

export const voiceReviewDialog = (page: Page) =>
  page.getByRole('dialog', { name: '목소리, 잘 들리나요?' });
