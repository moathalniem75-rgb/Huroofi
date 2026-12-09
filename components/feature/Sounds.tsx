import { useState } from 'react';
import { Screen, Card, ArabicText, SectionHeading, Icon } from '@/components/ui/Kit';
import { LetterGrid } from './LetterGrid';
import { colors,fonts } from '@/constants/theme';
import { useProgress } from '@/hooks/useProgress';
import { playAudio,audioName } from '@/services/audio';
interface SoundsProps {}
export function Sounds({}:SoundsProps){const [selected,setSelected]=useState(0);const {progress,setLastLetter}=useProgress();return <Screen title="أصوات الحروف" subtitle="تسجيلات مضمّنة · اسمع وردّد"><Card color={colors.mint}><ArabicText style={{fontFamily:fonts.bold,fontSize:20}}>اسمع الحرف وردّده</ArabicText><ArabicText style={{fontSize:14,color:colors.primary}}>المس بطاقة الحرف واستمع ثم ردّد. الأصوات محفوظة داخل التطبيق وتعمل دون إنترنت.</ArabicText></Card><Card color={colors.yellow}><ArabicText style={{fontSize:12}}>التسجيلات الحالية صامتة ومؤقتة، وتُستبدل بملفاتك قبل النشر.{progress.muted?' الصوت مكتوم من إعدادات ولي الأمر.':''}</ArabicText></Card><SectionHeading title="حروفنا من أ إلى ي"/><LetterGrid sounds selected={selected} onSelect={letter=>{setSelected(letter.id);setLastLetter(letter.id);void playAudio(audioName('letter',letter.id));}}/>{selected?<Card><Icon name="volume-high"/><ArabicText>المس أي حرف لتسمعه مرة أخرى.</ArabicText></Card>:null}</Screen>;}
