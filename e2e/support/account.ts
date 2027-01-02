import { test as base, expect } from '@playwright/test';
import { mockLobby } from './lobby.ts';

export const test = base.extend({
  context: async ({ context }, use) => {
    let member = {
      email: '',
      nickname: null,
      avatarId: null,
      careerLevel: null,
      ticketBalance: 2,
      createdAt: '2026-12-01T00:00:00Z',
    };
    let password = '';
    await context.route('**/api/v1/**', (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname.slice('/api/v1/'.length);
      const token = { accessToken: 'test' };
      switch (path) {
        case 'terms/privacy':
          return route.fulfill({
            json: { version: 'v1', content: '개인정보 수집·이용 본문' },
          });
        case 'auth/email-verifications':
        case 'auth/logout':
          return route.fulfill({ status: 204 });
        case 'auth/email-verifications/confirm': {
          const { email, purpose, code } = req.postDataJSON();
          if (
            code !== '123456' ||
            (purpose === 'SIGNUP' && email.toLowerCase() === member.email)
          )
            return route.fulfill({
              status: 400,
              json: { code: 'EMAIL_CODE_MISMATCH' },
            });
          return route.fulfill({
            json: { verificationToken: 'test-verification', expiresIn: 600 },
          });
        }
        case 'auth/signup': {
          const body = req.postDataJSON();
          expect(body.verificationToken).toBe('test-verification');
          member.email = body.email.toLowerCase();
          password = body.password;
          return route.fulfill({ json: token });
        }
        case 'auth/password-reset':
          password = req.postDataJSON().newPassword;
          return route.fulfill({ status: 204 });
        case 'auth/login': {
          const body = req.postDataJSON();
          if (
            body.email.toLowerCase() !== member.email ||
            body.password !== password
          )
            return route.fulfill({
              status: 401,
              json: { code: 'INVALID_CREDENTIALS' },
            });
          return route.fulfill({ json: token });
        }
        case 'auth/reissue':
          return route.fulfill({ json: token });
      }
      expect(req.headers().authorization).toBe('Bearer test');
      switch (path) {
        case 'members/me':
          if (req.method() === 'PATCH')
            Object.assign(member, req.postDataJSON());
          if (req.method() === 'DELETE') {
            member = { ...member, email: '', avatarId: null, nickname: null };
            return route.fulfill({ status: 204 });
          }
          return route.fulfill({ json: member });
        case 'members/me/onboarding':
          member = { ...member, ...req.postDataJSON() };
          return route.fulfill({ json: member });
        case 'members/me/experiences':
        case 'members/me/cover-letters':
          if (req.method() === 'POST')
            return route.fulfill({
              status: 201,
              json: { ...req.postDataJSON(), id: 1 },
            });
          return route.fulfill({ json: { items: [] } });
        case 'members/me/portfolios':
        case 'reservations':
          return route.fulfill({ json: { items: [] } });
        default:
          throw new Error(`Unexpected API request: ${req.method()} ${path}`);
      }
    });
    await mockLobby(context);
    await use(context);
  },
});
