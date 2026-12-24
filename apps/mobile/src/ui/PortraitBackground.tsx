import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { motion, withAlpha } from '@ongod/tokens';
import portrait from '../../assets/login-portrait.jpg';
import { useSurface } from './surface';

/** How much of the screen height the painting covers, and where its fade into the page starts. */
const COVER_SHARE = 0.58;
const FADE_FROM = 0.5;
const MIN_SHARE = 0.33;

/**
 * Welcome and Login background: the painting at the top, fading into the page colour (white by
 * day, the dark forest by night) so the title and the buttons below sit on a plain page. It
 * only draws the picture; the screen decides what goes over it. The painting's signature, in
 * its bottom corner, falls inside the fade.
 * `uri`: the picture the admin set instead (ADR-0129); the painting comes back if it cannot load.
 */
export function PortraitBackground({
  cover: coverHeight,
  uri,
}: { cover?: number | undefined; uri?: string | null | undefined } = {}) {
  const { height } = useWindowDimensions();
  const { colors } = useSurface();
  const [failedUri, setFailedUri] = useState<string>();
  const custom = uri && uri !== failedUri ? uri : undefined;
  // `cover` lets a screen with a lot of content on a short phone shrink the painting so the
  // text starts below the face; never taller than the usual share, never under a third.
  const max = Math.round(height * COVER_SHARE);
  const cover =
    coverHeight === undefined
      ? max
      : Math.round(Math.min(max, Math.max(height * MIN_SHARE, coverHeight)));
  return (
    <View pointerEvents="none" style={[styles.box, { height: cover }]}>
      <Image
        // The signature in the query changes daily; the file under the path never does.
        source={custom ? { uri: custom, cacheKey: custom.split('?')[0]! } : portrait}
        onError={() => setFailedUri(custom)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        contentPosition="top"
        accessible={false}
        transition={custom ? motion.durationMs : 0}
      />
      <LinearGradient
        colors={[withAlpha(colors.bg, 0), colors.bg]}
        locations={[FADE_FROM, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({ box: { position: 'absolute', top: 0, left: 0, right: 0 } });
