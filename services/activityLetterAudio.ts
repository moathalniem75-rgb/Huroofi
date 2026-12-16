import { letterSoundAssets } from '@/constants/letterSoundAssets';
import { letterSounds } from '@/constants/letterSounds';
import { playAudio } from './audio';

// Used only by Racing and Exercises. Reuse the synced assets/*.mp4 local
// require() loaders and existing Android expo-av player, mute and stop handling.
export async function playActivityLetterSound(id: number): Promise<boolean> {
  const letter = letterSounds.find(item => item.id === id);
  if (!letter || !letterSoundAssets[letter.file]) return false;
  // Skip unavailable loaders silently without changing other sections' errors.
  try {
    letter.loadAudio();
  } catch {
    return false;
  }
  return playAudio(letter.file);
}
