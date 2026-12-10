import { Asset } from 'expo-asset';
import { Cairo_700Bold } from '@expo-google-fonts/cairo';
import { Buffer } from 'buffer';

// Fetch only the font asset served with this app, never an external font URL.
export async function readBundledFont(): Promise<Buffer> {
  const asset = Asset.fromModule(Cairo_700Bold);
  const response = await fetch(asset.localUri || asset.uri);
  if (!response.ok) throw new Error(`Bundled Cairo font could not be read (${response.status})`);
  return Buffer.from(await response.arrayBuffer());
}
