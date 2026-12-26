// Lazy native import: missing modules or AudioFocus/mode failures become a silent no-op.
let initialization: Promise<typeof import('expo-av')['Audio'] | null> | null = null;
export function getAudioPlaybackRuntime(): Promise<typeof import('expo-av')['Audio'] | null> {
  if (!initialization) {
    initialization = (async () => {
      try {
        const { Audio } = await import('expo-av');
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
          playThroughEarpieceAndroid: false,
        });
        return Audio;
      } catch {
        initialization = null;
        return null;
      }
    })();
  }
  return initialization;
}
