import { parseSiteText } from '@ongod/shared';
import { defaultHelp } from '@ongod/shared/default-help';
import { useQuery } from '@tanstack/react-query';
import { Linking, StyleSheet, Text, View } from 'react-native';
import {
  layout,
  nativeFontFamily,
  nativeTextStyle,
  radius,
  spacing,
  type ThemeColors,
} from '@ongod/tokens';
import { api } from '../../src/api';
import { useAppConfig } from '../../src/config/useAppConfig';
import { mn } from '../../src/i18n/mn';
import { BackHeader } from '../../src/screens/BackHeader';
import { Button, Screen, Skeleton, useThemedStyles } from '../../src/ui';

/**
 * Тусламж: the admin's help text ("Апп тохиргоо", ADR-0129) or the built-in one, without the
 * sections the admin keeps out of the app, and the support address (`SUPPORT_EMAIL`, which the
 * server publishes in /v1/app-config; the published address stands in while it is not set).
 */
export default function Help() {
  const styles = useThemedStyles(makeStyles);
  const email = useAppConfig().supportEmail ?? mn.help.email;
  const content = useQuery({
    queryKey: ['site-content'],
    queryFn: ({ signal }) => api.siteContent(signal),
    staleTime: 5 * 60_000,
    retry: false, // offline: straight to the built-in text
  });
  const sections = (content.data?.help?.sections ?? defaultHelp).filter((s) => !s.hideInApp);
  return (
    <Screen>
      <BackHeader title={mn.help.title} />
      {content.isPending ? (
        <Skeleton shape="block" height={layout.categoryCardHeight} />
      ) : sections.length > 0 ? (
        <View style={styles.group}>
          {sections.map((section, index) => (
            <View key={index} style={styles.item}>
              {section.title ? (
                <Text style={styles.title} accessibilityRole="header">
                  {section.title}
                </Text>
              ) : null}
              {parseSiteText(section.text).map((part, i) => (
                <Text key={i} style={styles.text}>
                  {typeof part === 'string' ? part : part.map((item) => `• ${item}`).join('\n')}
                </Text>
              ))}
            </View>
          ))}
        </View>
      ) : null}
      <View style={styles.contact}>
        <Text style={styles.email} selectable>
          {email}
        </Text>
        <Button
          label={mn.help.writeEmail}
          icon="mail"
          variant="secondary"
          fullWidth
          onPress={() => void Linking.openURL(`mailto:${email}`).catch(() => undefined)}
        />
      </View>
    </Screen>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    group: {
      borderRadius: radius.cardLarge,
      borderWidth: layout.borderWidth,
      borderColor: c.hairline,
      backgroundColor: c.surface,
      overflow: 'hidden',
    },
    item: {
      gap: spacing.xxs,
      padding: spacing.md,
      borderBottomWidth: layout.borderWidth,
      borderBottomColor: c.hairline,
    },
    contact: { gap: spacing.sm },
    title: {
      color: c.textPrimary,
      ...nativeTextStyle('body'),
      fontFamily: nativeFontFamily.ui[600],
    },
    text: { color: c.textSecondary, ...nativeTextStyle('small') },
    email: { color: c.accentText, ...nativeTextStyle('body') },
  });
