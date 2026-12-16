import { Audio } from 'expo-av';

// DRAWING SUCCESS SOUND — the single configuration point.
// First add assets/drawing-success.mp3, then replace null below with:
// require('../assets/drawing-success.mp3')
// Leave this as null while the file is absent (no missing-file Metro import).
// This optional recording belongs ONLY to the Letter Drawing game.
export const SUCCESS_SOUND: number | null = null;

let player: Audio.Sound | null = null;
let generation = 0;
let operations: Promise<void> = Promise.resolve();

function enqueue(operation: () => Promise<void>): Promise<void> {
  const result = operations.then(operation, operation);
  operations = result.catch(() => undefined);
  return operations;
}

async function releasePlayer(): Promise<void> {
  const previous = player;
  player = null;
  if (!previous) return;
  previous.setOnPlaybackStatusUpdate(null);
  try { await previous.stopAsync(); } catch { /* Optional feedback stays silent. */ }
  try { await previous.unloadAsync(); } catch { /* Optional feedback stays silent. */ }
}

export function stopDrawingSuccessSound(): Promise<void> {
  generation += 1;
  return enqueue(releasePlayer);
}

export function playDrawingSuccessSound(muted: boolean): Promise<void> {
  const source = SUCCESS_SOUND;
  if (muted || source === null) return Promise.resolve();
  const request = ++generation;
  return enqueue(async () => {
    await releasePlayer();
    if (request !== generation) return;
    let created: Audio.Sound | null = null;
    try {
      const result = await Audio.Sound.createAsync(source, { shouldPlay: false });
      created = result.sound;
      if (request !== generation) {
        await created.unloadAsync();
        return;
      }
      const current = created;
      player = current;
      current.setOnPlaybackStatusUpdate(status => {
        if (player !== current) return;
        if ((status.isLoaded && status.didJustFinish) || (!status.isLoaded && status.error)) {
          void enqueue(async () => { if (player === current) await releasePlayer(); });
        }
      });
      await current.playAsync();
      if (request !== generation && player === current) await releasePlayer();
    } catch {
      // Unavailable/invalid optional feedback must never interrupt tracing.
      if (created && player === created) await releasePlayer();
      else if (created) { try { await created.unloadAsync(); } catch { /* Silent skip. */ } }
    }
  });
}
