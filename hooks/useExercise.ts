import { useState, useCallback, useEffect } from 'react';
import { useProgress } from '@/hooks/useProgress';
import { letters } from '@/services/letters';
import { wordImage } from '@/services/wordImages';
import { playAudio, stopAudio } from '@/services/audio';
export function useExercise(id:number){const letter=letters[Math.max(0,Math.min(27,id-1))];const {award,setLastLetter}=useProgress();const [question,setQuestion]=useState(0);const [score,setScore]=useState(0);const [answer,setAnswer]=useState<number|null>(null);const [done,setDone]=useState(false);
 useEffect(()=>{setLastLetter(letter.id);return ()=>{void stopAudio();};},[letter.id,setLastLetter]);
 const choose=useCallback((position:number)=>{if(answer!==null||done)return;setAnswer(position);if(position===letter.words[question].position){setScore(s=>s+1);void playAudio('cheer_step.mp3');}},[answer,done,letter,question]);
 const next=useCallback(()=>{if(answer===null)return;if(question===2){award('exercises',letter.id,score);setDone(true);if(score>0)void playAudio('cheer_success.mp3');}else{setQuestion(q=>q+1);setAnswer(null);}},[answer,question,award,letter.id,score]);
 const restart=useCallback(()=>{setQuestion(0);setScore(0);setAnswer(null);setDone(false);},[]);
 return {letter,question,score,answer,done,choose,next,restart,image:wordImage(letter.words[question])};
}
