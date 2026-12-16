import { type KeyboardEvent, useRef } from 'react';
import { getAdjacentIndices } from '@/utils/getAdjacentIndices';

/** 방향키로 포커스를 옮길 때 해당 탭도 바로 선택한다. */
export function useTabNavigation(
  count: number,
  onSelect: (index: number) => void,
) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  return function getTabProps(index: number, selected: boolean) {
    return {
      selected,
      tabIndex: selected ? 0 : -1,
      ref(button: HTMLButtonElement | null) {
        buttons.current[index] = button;
      },
      onClick: () => onSelect(index),
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        const { previous, next } = getAdjacentIndices(index, count);
        const target = {
          ArrowLeft: previous,
          ArrowRight: next,
          Home: 0,
          End: count - 1,
        }[event.key];
        if (target === undefined) return;

        event.preventDefault();
        buttons.current[target]?.focus();
        onSelect(target);
      },
    };
  };
}
