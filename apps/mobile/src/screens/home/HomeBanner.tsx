import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { aspect, layout, motion, radius } from '@ongod/tokens';
import { useAppConfig } from '../../config/useAppConfig';

/**
 * The picture the admin set for Нүүр ("Апп тохиргоо", ADR-0129), under the greeting. Nothing is
 * drawn while there is none or it cannot load. Decorative.
 */
export function HomeBanner() {
  const { homeImageUrl: uri } = useAppConfig();
  const [failedUri, setFailedUri] = useState<string>();
  if (!uri || uri === failedUri) return null;
  return (
    <View style={styles.box} aria-hidden>
      <Image
        // The signature in the query changes daily; the file under the path never does.
        source={{ uri, cacheKey: uri.split('?')[0]! }}
        onError={() => setFailedUri(uri)}
        contentFit="cover"
        transition={motion.durationMs}
        accessible={false}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    marginHorizontal: layout.screenPadding,
    aspectRatio: aspect.artwork,
    borderRadius: radius.hero,
    overflow: 'hidden',
  },
});
