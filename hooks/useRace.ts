import { useState,useRef,useEffect,useCallback } from 'react';
import {useProgress} from './useProgress';
import {letters} from '@/services/letters';
import {stopAudio} from '@/services/audio';
import {playDrawingSuccessSound,stopDrawingSuccessSound} from '@/services/drawingSuccessAudio';
import {playActivityLetterSound} from '@/services/activityLetterAudio';
export function useRace(){const {progress,completeRace}=useProgress();const [running,setRunning]=useState(false);const [car,setCar]=useState(0);const [target,setTarget]=useState(1);const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);const [finished,setFinished]=useState(false);const eligible=useRef(false);const timer=useRef<ReturnType<typeof setTimeout>|null>(null);const muted=useRef(progress.muted);muted.current=progress.muted;
 useEffect(()=>{if(progress.muted){eligible.current=false;void stopDrawingSuccessSound();}},[progress.muted]);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);void stopAudio();void stopDrawingSuccessSound();},[]);
 const start=useCallback(()=>{if(timer.current)clearTimeout(timer.current);void stopDrawingSuccessSound();eligible.current=!muted.current;setRunning(true);setFinished(false);setCar(0);setTarget(1);setBusy(false);setMessage('اسمع الاسم ثم اختر محطته');void playActivityLetterSound(1);},[]);
 const choose=useCallback((id:number)=>{if(!running||busy||finished){if(!running)setMessage('اضغط «ابدأ السباق» أولًا');return;}if(id!==target){setMessage('محاولة جميلة! استمع مرة أخرى واختر محطة أخرى.');return;}setBusy(true);setCar(id);setMessage('أحسنت! انطلقت سيارتك إلى المحطة.');if(eligible.current&&!muted.current)completeRace(id);void playActivityLetterSound(id);timer.current=setTimeout(()=>{setBusy(false);if(id===28){setFinished(true);setRunning(false);setMessage('وصلت إلى النهاية! أحسنت المحاولة.');void playDrawingSuccessSound(muted.current);}else{setTarget(id+1);void playActivityLetterSound(id+1);}},650);},[running,busy,finished,target,completeRace]);
 const replay=useCallback(()=>{if(running)void playActivityLetterSound(target);else setMessage('ابدأ السباق لتسمع الحرف.');},[running,target]);
 return {running,car,target,message,busy,finished,start,choose,replay,targetName:letters[target-1].name,muted:progress.muted,eligible:eligible.current};
}
