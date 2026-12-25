import { storeLinks } from '@ongod/shared';
import { Linking, Platform } from 'react-native';
import { env } from './env';

/** Opens the app's own page in this phone's store, where the update button is. */
export function openStore() {
  const url =
    Platform.OS === 'ios'
      ? (env.iosStoreUrl ?? storeLinks.ios)
      : (env.androidStoreUrl ?? storeLinks.android);
  void Linking.openURL(url).catch(() => undefined);
}
