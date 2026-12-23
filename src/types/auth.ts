export type AuthCredentials = { email: string; password: string };

export type AuthResult =
  | 'success'
  | 'onboarding'
  | 'duplicate-email'
  | 'invalid-verification'
  | 'terms-changed'
  | 'invalid-password'
  | 'invalid-credentials';

export type AuthOperation = (
  credentials: AuthCredentials,
  signal?: AbortSignal,
) => Promise<AuthResult>;

export type AuthDataSource = {
  signup: (
    credentials: AuthCredentials & {
      verificationToken: string;
      privacyConsent: { agreed: true; version: string };
    },
    signal?: AbortSignal,
  ) => Promise<AuthResult>;
  login: AuthOperation;
  resetPassword: (
    credentials: { verificationToken: string; newPassword: string },
    signal?: AbortSignal,
  ) => Promise<AuthResult>;
  currentEmail: () => string | null;
  logout: () => void | Promise<void>;
  withdraw: () => Promise<void>;
};
