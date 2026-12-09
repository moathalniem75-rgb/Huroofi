import {useLocalSearchParams} from 'expo-router';
import {Parent} from '@/components/feature/Parent';
export function ParentPage(){const {privacy}=useLocalSearchParams<{privacy:string}>();return <Parent showPrivacy={privacy==='1'}/>;}
export default ParentPage;
