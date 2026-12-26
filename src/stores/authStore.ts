import { create } from 'zustand';

type AuthSession = {
  expired?: boolean;
  email: string | null;
};

export const useAuthStore = create<AuthSession>(() => ({ email: null }));
