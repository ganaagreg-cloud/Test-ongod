import { announcementIsOn } from '@ongod/shared';
import { useEffect, useState } from 'react';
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
import { useSiteContent } from '../../data/siteContent';
import { mn } from '../../i18n/mn';
import { getItem, setItem } from '../../storage/secureStore';
import { Icon, PressableScale, useSurface, useThemedStyles } from '../../ui';

/** The id of the announcement this phone closed; a new one has another id and shows again. */
const CLOSED_KEY = 'ongod.announcementClosed';

/** The admin's announcement (ADR-0130), above everything else on Нүүр until it ends or is closed. */
export function AnnouncementCard() {
  const styles = useThemedStyles(makeStyles);
  const { colors } = useSurface();
  const announcement = useSiteContent().data?.announcement;
  // undefined = not read yet: nothing is drawn, so a closed one never flashes.
  const [closed, setClosed] = useState<string | null>();

  useEffect(() => {
    getItem(CLOSED_KEY)
      .then(setClosed)
      .catch(() => setClosed(null));
  }, []);

  if (!announcement || closed === undefined || closed === announcement.id) return null;
  if (!announcementIsOn(announcement, new Date())) return null;

  const close = () => {
    setClosed(announcement.id);
    void setItem(CLOSED_KEY, announcement.id).catch(() => undefined);
  };
  return (
    <View style={styles.card}>
      <View style={styles.icon}>
        <Icon name="bell" color={colors.accentText} />
      </View>
      <View style={styles.body}>
        <Text style={styles.title} accessibilityRole="header">
          {announcement.title}
        </Text>
        <Text style={styles.text}>{announcement.text}</Text>
      </View>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={mn.home.closeAnnouncement}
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
    close: {
      width: layout.touchTarget,
      height: layout.touchTarget,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
