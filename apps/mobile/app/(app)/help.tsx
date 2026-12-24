import { noContacts, parseSiteText } from '@ongod/shared';
import { defaultHelp } from '@ongod/shared/default-help';
import { Linking, StyleSheet, Text, View } from 'react-native';
import {
  layout,
  nativeFontFamily,
  nativeTextStyle,
  radius,
  spacing,
  type ThemeColors,
} from '@ongod/tokens';
import { useAppConfig } from '../../src/config/useAppConfig';
import { useSiteContent } from '../../src/data/siteContent';
import { mn } from '../../src/i18n/mn';
import { BackHeader } from '../../src/screens/BackHeader';
import { Button, ListItem, Screen, Skeleton, useThemedStyles } from '../../src/ui';

/**
 * Тусламж: the admin's help text ("Апп тохиргоо", ADR-0129) or the built-in one, without the
 * sections the admin keeps out of the app, and the support address (`SUPPORT_EMAIL`, which the
 * server publishes in /v1/app-config; the published address stands in while it is not set). Below
 * it, the phone and social pages the admin set (ADR-0130).
 */
export default function Help() {
  const styles = useThemedStyles(makeStyles);
  const email = useAppConfig().supportEmail ?? mn.help.email;
  const content = useSiteContent();
  const { phone, facebook, instagram } = content.data?.contacts ?? noContacts;
  const open = (url: string) => () => void Linking.openURL(url).catch(() => undefined);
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
          onPress={open(`mailto:${email}`)}
        />
      </View>
      {phone || facebook || instagram ? (
        <View style={styles.group}>
          {phone ? (
            <ListItem
              title={mn.help.phone}
              value={phone}
              onPress={open(`tel:${phone.replace(/[ -]/g, '')}`)}
            />
          ) : null}
          {facebook ? <ListItem title={mn.help.facebook} onPress={open(facebook)} /> : null}
          {instagram ? <ListItem title={mn.help.instagram} onPress={open(instagram)} /> : null}
        </View>
      ) : null}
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
