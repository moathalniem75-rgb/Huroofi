import { Asset } from 'expo-asset';
import { Cairo_700Bold } from '@expo-google-fonts/cairo';
import { readAsStringAsync, EncodingType } from 'expo-file-system/legacy';
import { Buffer } from 'buffer';

// This is the same bundled module already loaded by the app's font provider.
export async function readBundledFont(): Promise<Buffer> {
  const asset = Asset.fromModule(Cairo_700Bold);
  if (!asset.localUri) await asset.downloadAsync();
  if (!asset.localUri) throw new Error('Bundled Cairo font is not available locally');
  const base64 = await readAsStringAsync(asset.localUri, { encoding: EncodingType.Base64 });
  return Buffer.from(base64, 'base64');
}
