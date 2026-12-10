// Pure byte handling shared by the native font reader and compatibility tests.
// No Buffer polyfill, browser globals, filesystem writes, or native imports.
export interface FontFileSystem {
  File?: new (uri: string) => {
    bytes?: () => Promise<Uint8Array>;
    arrayBuffer?: () => Promise<ArrayBuffer>;
    base64?: () => Promise<string>;
  };
  readAsStringAsync?: (uri: string, options: { encoding: 'base64' }) => Promise<string>;
}

export function decodeFontBase64(encoded: string): Uint8Array {
  const text = encoded.replace(/\s/g, '');
  const raw = text.replace(/=+$/, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(text) || raw.length % 4 === 1
    || (text.includes('=') && text.length % 4 !== 0)) {
    throw new Error('Bundled font contains invalid base64 data');
  }
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const output = new Uint8Array(Math.floor(raw.length * 6 / 8));
  let value = 0, bits = 0, index = 0;
  for (const character of raw) {
    value = (value << 6) | alphabet.indexOf(character);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      output[index++] = (value >> bits) & 255;
      value &= (1 << bits) - 1;
    }
  }
  return output;
}

export async function readFontFileBytes(fileSystem: FontFileSystem, uri: string): Promise<Uint8Array> {
  let bytes: Uint8Array;
  // Newer SDKs export File from the package root. Do not call their deprecated
  // root readAsStringAsync shim, which throws even though it is exported.
  if (typeof fileSystem.File === 'function') {
    const file = new fileSystem.File(uri);
    if (typeof file.bytes === 'function') bytes = await file.bytes();
    else if (typeof file.arrayBuffer === 'function') bytes = new Uint8Array(await file.arrayBuffer());
    else if (typeof file.base64 === 'function') bytes = decodeFontBase64(await file.base64());
    else throw new Error('The installed Expo File API cannot read the bundled font');
  } else if (typeof fileSystem.readAsStringAsync === 'function') {
    // SDKs with the original API expose this at expo-file-system, not /legacy.
    bytes = decodeFontBase64(await fileSystem.readAsStringAsync(uri, { encoding: 'base64' }));
  } else {
    throw new Error('The phone preview does not provide a compatible Expo filesystem API');
  }
  if (!(bytes instanceof Uint8Array) || bytes.byteLength === 0) {
    throw new Error('Bundled Cairo font is empty or unreadable');
  }
  return bytes;
}
