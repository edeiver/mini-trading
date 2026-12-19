import { Text, View } from 'react-native';

import { makeStyles, useThemedStyles } from '../../theme';

const createStyles = makeStyles(({ colors, typography }) => ({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  text: { ...typography.titleMd, color: colors.onSurface },
}));

export default function Markets() {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Markets</Text>
    </View>
  );
}
