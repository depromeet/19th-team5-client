import { type ComponentPropsWithRef, createContext, useContext } from 'react';
import * as styles from './Tabs.css';

export type TabsSize = styles.TabsSize;

const TabsContext = createContext<{ size: TabsSize } | null>(null);

function joinClassNames(...classNames: (string | undefined)[]) {
  return classNames.filter(Boolean).join(' ');
}

export type TabsProps = ComponentPropsWithRef<'div'> & {
  /** 탭 글자 크기와 여백. 기본값은 large */
  size?: TabsSize;
};

const _TabsRoot = ({ size = 'large', className, ...props }: TabsProps) => (
  <TabsContext value={{ size }}>
    <div
      role='tablist'
      className={joinClassNames(styles.root, className)}
      {...props}
    />
  </TabsContext>
);

export type TabsItemProps = Omit<ComponentPropsWithRef<'button'>, 'role'> & {
  selected: boolean;
};

const _TabsItem = ({
  selected,
  className,
  children,
  type = 'button',
  ...props
}: TabsItemProps) => {
  const context = useContext(TabsContext);
  if (!context) {
    throw new Error('Tabs.Item는 Tabs 안에서 사용해야 합니다.');
  }

  return (
    <button
      type={type}
      role='tab'
      aria-selected={selected}
      className={joinClassNames(
        styles.item({ size: context.size, selected }),
        className,
      )}
      {...props}
    >
      <span className={styles.label}>{children}</span>
    </button>
  );
};

export const Tabs = Object.assign(_TabsRoot, {
  Item: _TabsItem,
});
