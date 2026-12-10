import { Asset } from 'expo-asset';
import { Cairo_700Bold } from '@expo-google-fonts/cairo';
import { readFontFileBytes, type FontFileSystem } from './fontBytes';

// This is the same bundled module already loaded by the app's font provider.
export async function readBundledFont(): Promise<Uint8Array> {
  const asset = Asset.fromModule(Cairo_700Bold);
  if (!asset.localUri) await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Bundled Cairo font is not available locally');
  // The root entry works with both Expo filesystem API generations. Loading it
  // only here prevents optional native initialization from blocking app launch.
  const fileSystem = await import('expo-file-system');
  return readFontFileBytes(fileSystem as unknown as FontFileSystem, asset.localUri);
}
