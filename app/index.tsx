import { Redirect } from 'expo-router';
import { LoadingSplash } from '@/components/feature/LoadingSplash';
import { useLaunchSplash } from '@/hooks/useLaunchSplash';
import { holdNativeSplash } from '@/services/splash';

// Hold only the launch splash; the existing home destination stays unchanged.
holdNativeSplash();

export function EntryPage() {
  const { finished, markArtworkReady } = useLaunchSplash();
  return finished ? <Redirect href="/(tabs)"/> : <LoadingSplash onArtworkReady={markArtworkReady}/>;
}
export default EntryPage;
