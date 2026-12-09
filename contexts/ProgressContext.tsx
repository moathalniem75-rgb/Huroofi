import { createContext, useEffect, useState, useRef, useCallback, type ReactNode } from 'react';
import { initialProgress, loadProgress, saveProgress, totalStars, type Progress } from '@/services/progress';
import { setAudioMuted, stopAudio } from '@/services/audio';
interface ProgressState { progress: Progress; ready: boolean; storageError: string; stars: number; award: (kind:'exercises'|'drawing', id:number, stars:number)=>void; completeRace:(id:number)=>void; awardFlag:(stars:number)=>void; toggleMute:()=>void; clear:()=>void; setLastLetter:(id:number)=>void }
export const ProgressContext = createContext<ProgressState | undefined>(undefined);
export function ProgressProvider({ children }: { children: ReactNode }) {
 const [progress,setProgress]=useState<Progress>(initialProgress); const [ready,setReady]=useState(false); const [storageError,setStorageError]=useState('');
 const current=useRef(progress); const initialized=useRef(false);
 useEffect(()=>{ let alive=true; loadProgress().then(p=>{if(alive){current.current=p;setProgress(p);setAudioMuted(p.muted);}}).catch(()=>{if(alive)setStorageError('تعذّر قراءة التقدم المحفوظ.');}).finally(()=>{if(alive){initialized.current=true;setReady(true);}}); return ()=>{alive=false;void stopAudio();}; },[]);
 const update=useCallback((fn:(p:Progress)=>Progress)=>{ if(!initialized.current)return; const next=fn(current.current);current.current=next;setProgress(next);setAudioMuted(next.muted); void saveProgress(next).then(()=>setStorageError('')).catch(()=>setStorageError('تعذّر حفظ التقدم. يرجى المحاولة مجددًا.')); },[]);
 const award=useCallback((kind:'exercises'|'drawing',id:number,count:number)=>update(p=>({...p,[kind]:{...p[kind],[id]:Math.max(p[kind][id]||0,Math.min(3,count))},lastLetter:id})),[update]);
 const completeRace=useCallback((id:number)=>update(p=>p.muted||p.race.includes(id)?p:{...p,race:[...p.race,id]}),[update]);
 const awardFlag=useCallback((count:number)=>update(p=>({...p,flag:Math.max(p.flag,count)})),[update]);
 const toggleMute=useCallback(()=>update(p=>({...p,muted:!p.muted})),[update]);
 const clear=useCallback(()=>update(p=>({...initialProgress,exercises:{},drawing:{},race:[],muted:p.muted})),[update]);
 const setLastLetter=useCallback((id:number)=>update(p=>({...p,lastLetter:id})),[update]);
 return <ProgressContext.Provider value={{progress,ready,storageError,stars:totalStars(progress),award,completeRace,awardFlag,toggleMute,clear,setLastLetter}}>{children}</ProgressContext.Provider>;
}
