import { isCancel } from 'axios';
import { useEffect, useRef } from 'react';
import { create } from 'zustand';
import { useAuthStore } from '@/stores/authStore';

type Failure = {
  title: string;
  description?: string;
  retry: () => void;
  owner: symbol;
};

export const useRequestDialog = create<{ failure?: Failure }>(() => ({}));

export function useRequestError() {
  const owner = useRef(Symbol());
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const id = owner.current;
    return () => {
      mounted.current = false;
      if (useRequestDialog.getState().failure?.owner === id)
        useRequestDialog.setState({ failure: undefined });
    };
  }, []);
  return (
    error: unknown,
    title: string,
    retry: () => void,
    description?: string,
  ) => {
    if (!mounted.current || isCancel(error) || useAuthStore.getState().expired)
      return;
    useRequestDialog.setState({
      failure: { title, description, retry, owner: owner.current },
    });
  };
}
