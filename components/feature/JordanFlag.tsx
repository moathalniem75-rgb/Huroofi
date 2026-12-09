import { memo } from 'react';
import Svg,{Rect,Polygon} from 'react-native-svg';
import {colors} from '@/constants/theme';
import {starPoints} from '@/services/flag';
interface JordanFlagProps { small?:boolean; onSelect?:(id:string)=>void }
export const JordanFlag=memo(function JordanFlag({small=false,onSelect}:JordanFlagProps){return <Svg width="100%" height={small?30:170} viewBox="0 0 300 150" accessibilityLabel="علم الأردن: أسود وأبيض وأخضر، مثلث أحمر ونجمة سباعية"><Rect width={300} height={50} fill={colors.black} onPress={()=>onSelect?.('black')}/><Rect y={50} width={300} height={50} fill={colors.white} onPress={()=>onSelect?.('white')}/><Rect y={100} width={300} height={50} fill={colors.flagGreen} onPress={()=>onSelect?.('green')}/><Polygon points="0,0 150,75 0,150" fill={colors.red} onPress={()=>onSelect?.('red')}/><Polygon points={starPoints(51,75,12)} fill={colors.white} onPress={()=>onSelect?.('star')}/></Svg>;});
