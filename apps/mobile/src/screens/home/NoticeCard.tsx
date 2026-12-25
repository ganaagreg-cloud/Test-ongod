import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  layout,
  motion,
  nativeFontFamily,
  nativeTextStyle,
  radius,
  spacing,
  type ThemeColors,
} from '@ongod/tokens';
import { getItem, setItem } from '../../storage/secureStore';
import { Icon, PressableScale, useSurface, useThemedStyles } from '../../ui';

/**
 * A card at the top of Нүүр that stays closed on this phone once closed: the announcement
 * (ADR-0130) and the newer version (ADR-0132). `storageKey` keeps the last closed `id`; another
 * id shows again.
 */
export function NoticeCard({
  id,
  storageKey,
  title,
  text,
  closeLabel,
  action,
}: {
  id: string;
  storageKey: string;
  title: string;
  text: string;
  closeLabel: string;
  action?: ReactNode;
}) {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useSurface();
  // undefined = not read yet: nothing is drawn, so a closed one never flashes.
  const [closed, setClosed] = useState<string | null>();

  useEffect(() => {
    getItem(storageKey)
      .then(setClosed)
      .catch(() => setClosed(null));
  }, [storageKey]);

  if (closed === undefined || closed === id) return null;

  const close = () => {
    setClosed(id);
    void setItem(storageKey, id).catch(() => undefined);
  };
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Icon name="bell" color={colors.accentText} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
        <Text style={styles.text}>{text}</Text>
        {action ? <View style={styles.action}>{action}</View> : null}
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        onPress={close}
        scale={motion.pressScaleRound}
        style={styles.close}
      >
        <Icon name="close" size="small" color={colors.textSecondary} />
      </PressableScale>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginHorizontal: layout.screenPadding,
      paddingLeft: spacing.md,
      borderRadius: radius.cardLarge,
      borderWidth: layout.borderWidth,
      borderColor: c.hairlineStrong,
      backgroundColor: c.surfaceRaised,
    },
    icon: { paddingTop: spacing.md },
    body: { flex: 1, gap: spacing.xxs, paddingVertical: spacing.md, paddingLeft: spacing.sm },
    title: {
      color: c.textPrimary,
      ...nativeTextStyle('body'),
      fontFamily: nativeFontFamily.ui[600],
    },
    text: { color: c.textSecondary, ...nativeTextStyle('small') },
    action: { alignItems: 'flex-start', paddingTop: spacing.sm },
    close: {
      width: layout.touchTarget,
      height: layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
