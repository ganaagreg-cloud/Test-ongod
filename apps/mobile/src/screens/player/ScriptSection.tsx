import { useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  layout,
  nativeFontFamily,
  nativeTextStyle,
  spacing,
  type ThemeColors,
} from '@ongod/tokens';
import { useEpisodeScript } from '../../data/queries';
import { mn } from '../../i18n/mn';
import { scriptBlocks } from '../../lib/script';
import { Button, Icon, PressableScale, Skeleton, useThemedStyles } from '../../ui';

/**
 * "Зохиол": the full text of the episode to read along with (ADR-0131). Closed until the member
 * opens it, and only then loaded. Without access the tap explains that instead (`onLocked`).
 */
export function ScriptSection({
  episodeId,
  locked,
  onLocked,
  onClosedAtEnd,
}: {
  episodeId: string;
  locked: boolean;
  onLocked: () => void;
  /** Closed with the button under the text: `y` of this section, to scroll back to it. */
  onClosedAtEnd: (y: number) => void;
}) {
  const styles = useThemedStyles(makeStyles);
  const [wanted, setWanted] = useState(false);
  const top = useRef(0);
  // Access that ends while reading closes the text.
  const open = wanted && !locked;
  const script = useEpisodeScript(episodeId, open);
  const blocks = useMemo(() => scriptBlocks(script.data ?? ''), [script.data]);

  return (
    <View
      style={styles.root}
      onLayout={(e) => {
        top.current = e.nativeEvent.layout.y;
      }}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={mn.player.script}
        accessibilityState={{ expanded: open }}
        onPress={() => (locked ? onLocked() : setWanted(!open))}
        style={styles.head}
      >
        <Text style={styles.title}>{mn.player.script}</Text>
        <Text style={styles.action}>{open ? mn.player.less : mn.player.scriptOpen}</Text>
        <View style={open ? styles.up : undefined}>
          <Icon name="chevronDown" size="small" />
        </View>
      </PressableScale>

      {!open ? null : script.isPending ? (
        <View style={styles.loading} aria-hidden>
          <Skeleton width="90%" />
          <Skeleton width="100%" />
          <Skeleton width="70%" />
        </View>
      ) : script.isError ? (
        <View style={styles.loading}>
          <Text style={styles.error}>{mn.player.scriptError}</Text>
          <Button
            label={mn.common.retry}
            variant="secondary"
            onPress={() => void script.refetch()}
          />
        </View>
      ) : (
        <>
          {blocks.map((block, index) => (
            <Text
              key={index}
              style={[styles.text, block.paragraph && index > 0 ? styles.paragraph : null]}
            >
              {block.text}
            </Text>
          ))}
          <PressableScale
            accessibilityRole="button"
            onPress={() => {
              setWanted(false);
              onClosedAtEnd(top.current);
            }}
            style={styles.close}
          >
            <Text style={styles.action}>{mn.player.less}</Text>
          </PressableScale>
        </>
      )}
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: {
      borderTopWidth: layout.borderWidth,
      borderTopColor: c.hairline,
      paddingTop: spacing.xs,
    },
    head: {
      minHeight: layout.touchTarget,
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
    },
    title: {
      flex: 1,
      color: c.textPrimary,
      ...nativeTextStyle('body'),
      fontFamily: nativeFontFamily.ui[600],
    },
    action: {
      color: c.accentText,
      ...nativeTextStyle('small'),
      fontFamily: nativeFontFamily.ui[600],
    },
    up: { transform: [{ rotate: '180deg' }] },
    loading: { gap: spacing.sm, paddingTop: spacing.xs },
    error: { color: c.textSecondary, ...nativeTextStyle('small') },
    text: { color: c.textPrimary, ...nativeTextStyle('reading') },
    paragraph: { marginTop: spacing.md },
    close: { minHeight: layout.touchTarget, justifyContent: 'center', alignSelf: 'flex-start' },
  });
