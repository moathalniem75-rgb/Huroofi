import Tabs from 'expo-router/tabs';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/constants/theme';
export function TabLayout(){
 const insets=useSafeAreaInsets();
 return <Tabs screenOptions={{headerShown:false,tabBarStyle:{display:'none',height:Platform.OS==='web'?70:insets.bottom+60,paddingTop:8,paddingBottom:Platform.OS==='web'?8:insets.bottom+8,paddingHorizontal:16,backgroundColor:colors.cream}}}><Tabs.Screen name="index" options={{title:'حروفي'}}/></Tabs>;
}
export default TabLayout;
