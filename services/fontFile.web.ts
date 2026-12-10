import { Asset } from 'expo-asset';
import { Cairo_700Bold } from '@expo-google-fonts/cairo';

// Fetch only the font asset served with this app, never an external font URL.
export async function readBundledFont(): Promise<Uint8Array> {
  const asset = Asset.fromModule(Cairo_700Bold);
  const response = await fetch(asset.localUri || asset.uri);
  if (!response.ok) throw new Error(`Bundled Cairo font could not be read (${response.status})`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.byteLength) throw new Error('Bundled Cairo font is empty');
  return bytes;
}
