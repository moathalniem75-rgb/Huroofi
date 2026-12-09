import { useState,useMemo,useRef,useCallback,useEffect } from 'react';
import {getGuide,distance,type Point} from '@/services/drawing';
import {useProgress} from './useProgress';
import {playAudio,stopAudio} from '@/services/audio';
export function useDrawing(id:number){const {award,setLastLetter}=useProgress();const [mode,setMode]=useState(0);const guide=useMemo(()=>getGuide(id),[id]);const [paths,setPaths]=useState<Point[][]>([]);const [covered,setCovered]=useState(0);const [done,setDone]=useState(false);const [message,setMessage]=useState('');const current=useRef<Point[]>([]);const next=useRef(0);const stray=useRef(0);const samples=useRef(0);const previous=useRef<Point|null>(null);const lastCheer=useRef(0);
 const reset=useCallback(()=>{setPaths([]);setCovered(0);setDone(false);setMessage('');current.current=[];next.current=0;stray.current=0;samples.current=0;previous.current=null;lastCheer.current=0;},[]);
 useEffect(()=>{reset();setLastLetter(id);return ()=>{void stopAudio();};},[id,mode,reset,setLastLetter]);
 const consume=useCallback((p:Point)=>{samples.current++;if(!guide.targets.some(t=>distance(t,p)<35))stray.current++;while(next.current<guide.targets.length&&distance(guide.targets[next.current],p)<(mode===0?28:24))next.current++;},[guide,mode]);
 const move=useCallback((p:Point)=>{if(done)return;const a=previous.current;if(a){const count=Math.max(1,Math.ceil(distance(a,p)/6));for(let i=1;i<=count;i++)consume({x:a.x+(p.x-a.x)*i/count,y:a.y+(p.y-a.y)*i/count});}else consume(p);previous.current=p;current.current.push(p);setCovered(next.current);setPaths(old=>old.length?[...old.slice(0,-1),[...current.current]]:[[...current.current]]);if(next.current-lastCheer.current>=10){lastCheer.current=next.current;void playAudio('cheer_step.mp3');}},[done,consume]);
 const begin=useCallback((p:Point)=>{if(done)return;previous.current=null;current.current=[];setPaths(old=>[...old,[]]);move(p);},[done,move]);
 const end=useCallback(()=>{previous.current=null;if(done)return;if(next.current>=guide.targets.length&&samples.current>12&&stray.current/Math.max(1,samples.current)<0.45){setDone(true);setMessage('أحسنت! رسمت الجسم ثم النقاط. جمعت ثلاث نجوم!');award('drawing',id,3);void playAudio('cheer_success.mp3');}else{setMessage(stray.current/Math.max(1,samples.current)>=0.45?'لنحاول مجددًا، ابقَ قريبًا من مسار الحرف.':'أحسنت المحاولة! أكمل المسار ثم نقاط الحرف.');}},[done,guide.targets.length,award,id]);
 return {mode,setMode,guide,paths,covered,done,message,reset,begin,move,end};
}
