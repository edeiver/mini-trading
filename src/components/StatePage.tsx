// Page frame for the non-list states: section header on top, then the state, above the tab bar.
import { useMemo, type ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';

import { makeStyles, useThemedStyles } from '../theme';
import { useTabBarSpace } from './FloatingTabBar';
import { SectionHeader } from './SectionHeader';

type StatePageProps = { title: string; meta: string; children: ReactNode };

const createStyles = makeStyles(({ colors, spacing }) => ({
  page: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterLg,
  },
  header: { marginBottom: spacing.gutterMd },
}));

// The tab bar space depends on the device inset, so this style is built at runtime.
const withBottomSpace = (paddingBottom: number): ViewStyle => ({ paddingBottom });

export function StatePage({ title, meta, children }: StatePageProps) {
  const styles = useThemedStyles(createStyles);
  const bottomSpace = useTabBarSpace();
  const space = useMemo(() => withBottomSpace(bottomSpace), [bottomSpace]);

  return (
    <View style={[styles.page, space]}>
      <View style={styles.header}>
        <SectionHeader title={title} meta={meta} />
      </View>
      {children}
    </View>
  );
}
