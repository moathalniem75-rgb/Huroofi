import { useLocalSearchParams } from 'expo-router';
import { Drawing } from '@/components/feature/Drawing';
import { useProgress } from '@/hooks/useProgress';
export function DrawingPage(){const {id}=useLocalSearchParams<{id:string}>();const {progress}=useProgress();const parsed=Number(id);const safe=Number.isInteger(parsed)&&parsed>=1&&parsed<=28?parsed:progress.lastLetter;return <Drawing initialId={safe}/>;}
export default DrawingPage;
