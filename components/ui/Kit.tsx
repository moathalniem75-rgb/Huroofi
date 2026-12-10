import { memo, type ReactNode } from 'react';
import { Text, View, Pressable, StyleSheet, FlatList, type TextStyle, type StyleProp } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { colors, fonts, radii, space } from '@/constants/theme';
import { JordanFlag } from '@/components/feature/JordanFlag';
import { useProgress } from '@/hooks/useProgress';
interface ArabicTextProps { children: ReactNode; style?: StyleProp<TextStyle>; numberOfLines?: number }
export const ArabicText = memo(function ArabicText({children,style,numberOfLines}:ArabicTextProps) { return <Text numberOfLines={numberOfLines} style={[styles.text,style]}>{children}</Text>; });
export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;
interface IconProps { name: IconName; size?:number; color?:string }
export const Icon = memo(function Icon({name,size=24,color=colors.primary}:IconProps) { return <MaterialCommunityIcons name={name} size={size} color={color} />; });
interface ButtonProps { title:string; onPress:()=>void; secondary?:boolean; icon?:IconName; disabled?:boolean }
export function Button({title,onPress,secondary=false,icon,disabled=false}:ButtonProps) { return <Pressable accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} style={({pressed})=>[styles.button,secondary?styles.secondary:null,pressed?styles.pressed:null,disabled?styles.disabled:null]}>{icon?<Icon name={icon} color={secondary?colors.primary:colors.white} size={20}/>:null}<ArabicText style={[styles.buttonText,secondary?{color:colors.primary}:null]}>{title}</ArabicText></Pressable>; }
interface CardProps { children:ReactNode; color?:string }
export function Card({children,color=colors.surface}:CardProps) { return <View style={[styles.card,{backgroundColor:color}]}>{children}</View>; }
interface StarsProps { count:number; size?:number }
export const Stars = memo(function Stars({count,size=18}:StarsProps){ return <View style={styles.stars}><Icon name={count>=1?'star':'star-outline'} color={colors.gold} size={size}/><Icon name={count>=2?'star':'star-outline'} color={colors.gold} size={size}/><Icon name={count>=3?'star':'star-outline'} color={colors.gold} size={size}/></View>; });
interface ScreenProps { children:ReactNode; title?:string; subtitle?:string; home?:boolean; scroll?:boolean; scrollEnabled?:boolean; navigationLocked?:boolean }
export function Screen({children,title,subtitle,home=false,scroll=true,scrollEnabled=true,navigationLocked=false}:ScreenProps){ const router=useRouter();const {storageError}=useProgress(); const content=<View style={styles.content}>{storageError?<Card color={colors.yellow}><ArabicText>{storageError}</ArabicText></Card>:null}{children}</View>; return <SafeAreaView style={styles.safe} edges={['top','bottom']}><View style={styles.width}><View style={styles.header}>{home?<View style={styles.flag}><JordanFlag small/></View>:<View style={styles.logo}><ArabicText style={styles.logoText}>ح</ArabicText></View>}<View style={styles.headerCopy}><ArabicText style={styles.headerTitle}>{home?'المعلمة شيماء النعيم':title}</ArabicText><ArabicText style={styles.subtitle}>{home?'حروفي · نتعلّم ونكتشف معًا':subtitle}</ArabicText></View>{!home?<Pressable accessibilityRole="button" accessibilityLabel="العودة" accessibilityState={{disabled:navigationLocked}} disabled={navigationLocked} onPress={()=>router.canGoBack()?router.back():router.replace('/')} style={({pressed})=>[styles.back,navigationLocked?styles.disabled:null,pressed?styles.pressed:null]}><Icon name="arrow-right"/></Pressable>:null}</View>{scroll?<FlatList style={styles.scroller} scrollEnabled={scrollEnabled} bounces={scrollEnabled} overScrollMode={scrollEnabled?'auto':'never'} data={[]} renderItem={()=>null} ListHeaderComponent={content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scrollContent}/>:content}</View></SafeAreaView>; }
interface SectionHeadingProps { title:string; hint?:string }
export function SectionHeading({title,hint}:SectionHeadingProps){return <View style={styles.headingRow}><ArabicText style={styles.heading}>{title}</ArabicText>{hint?<ArabicText style={styles.small}>{hint}</ArabicText>:null}</View>;}
interface ProgressBarProps { value:number }
export function ProgressBar({value}:ProgressBarProps){return <View style={styles.progress}><View style={[styles.progressFill,{width:`${Math.min(100,Math.max(0,value*100))}%`}]}/></View>;}
export const kitStyles = styles;
const styles=StyleSheet.create({
 text:{fontFamily:fonts.regular,fontSize:16,lineHeight:27,color:colors.ink,textAlign:'right',writingDirection:'rtl',includeFontPadding:false},
 safe:{flex:1,backgroundColor:colors.cream,direction:'ltr'},width:{flex:1,width:'100%',maxWidth:760,alignSelf:'center'},
 header:{flexDirection:'row',alignItems:'center',paddingHorizontal:space.lg,paddingTop:space.md,paddingBottom:space.xl,gap:space.sm},
 headerCopy:{flex:1,gap:space.xs},headerTitle:{fontFamily:fonts.bold,fontSize:21,lineHeight:34},subtitle:{fontSize:12,lineHeight:22,color:colors.subtle},
 logo:{width:44,height:48,borderRadius:radii.small,backgroundColor:colors.mint,alignItems:'center',justifyContent:'center'},logoText:{fontSize:32,color:colors.primary,fontFamily:fonts.bold,lineHeight:45},
 flag:{width:56,height:30},back:{width:48,height:48,borderRadius:radii.small,borderWidth:1,borderColor:colors.border,backgroundColor:colors.surface,alignItems:'center',justifyContent:'center'},
 scroller:{flex:1},scrollContent:{paddingBottom:space.xl},content:{paddingHorizontal:space.lg,gap:space.lg},
 card:{padding:space.lg,borderRadius:radii.card,gap:space.sm,borderWidth:1,borderColor:colors.border},
 button:{minHeight:52,borderRadius:radii.small,backgroundColor:colors.primary,paddingHorizontal:space.md,paddingVertical:space.sm,flexDirection:'row-reverse',alignItems:'center',justifyContent:'center',gap:space.xs},
 secondary:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border},buttonText:{fontFamily:fonts.bold,fontSize:14,color:colors.white,lineHeight:24},pressed:{opacity:0.72,transform:[{scale:0.98}]},disabled:{opacity:0.45},
 stars:{flexDirection:'row',justifyContent:'center',gap:2},headingRow:{flexDirection:'row-reverse',alignItems:'center',justifyContent:'space-between',gap:space.xs},heading:{fontFamily:fonts.bold,fontSize:20,lineHeight:34},small:{fontSize:12,color:colors.subtle,lineHeight:22},
 progress:{height:7,borderRadius:radii.pill,backgroundColor:colors.surface,overflow:'hidden',flexDirection:'row-reverse'},progressFill:{backgroundColor:colors.primary,borderRadius:radii.pill},
});
