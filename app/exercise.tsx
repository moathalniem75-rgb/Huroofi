import { useLocalSearchParams } from 'expo-router';
import { ExerciseQuestion } from '@/components/feature/ExerciseQuestion';
export function ExercisePage(){const {id}=useLocalSearchParams<{id:string}>();const parsed=Number(id);const safe=Number.isInteger(parsed)&&parsed>=1&&parsed<=28?parsed:1;return <ExerciseQuestion key={safe} id={safe}/>;}
export default ExercisePage;
