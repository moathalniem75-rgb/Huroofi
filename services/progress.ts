import AsyncStorage from '@react-native-async-storage/async-storage';
export interface Progress { exercises: Record<string, number>; drawing: Record<string, number>; race: number[]; flag: number; muted: boolean; lastLetter: number }
export const initialProgress: Progress = { exercises:{}, drawing:{}, race:[], flag:0, muted:false, lastLetter:2 };
const key = 'huroofi.progress.v1';
export async function loadProgress(): Promise<Progress> {
 const raw = await AsyncStorage.getItem(key);
 if (!raw) return { ...initialProgress };
 const value = JSON.parse(raw);
 return { exercises: cleanStars(value.exercises), drawing: cleanStars(value.drawing), race: Array.isArray(value.race) ? [...new Set<number>(value.race.filter((n: number) => Number.isInteger(n) && n > 0 && n <= 28))] : [], flag: clamp(value.flag), muted: value.muted === true, lastLetter: value.lastLetter >= 1 && value.lastLetter <= 28 ? value.lastLetter : 2 };
}
function clamp(n: unknown) { return typeof n === 'number' && Number.isFinite(n) ? Math.max(0,Math.min(3,Math.floor(n))) : 0; }
function cleanStars(v: unknown): Record<string,number> { if (!v || typeof v !== 'object') return {}; return Object.fromEntries(Object.entries(v).filter(([id]) => +id >= 1 && +id <= 28).map(([id,n]) => [id,clamp(n)])); }
let queue: Promise<void> = Promise.resolve();
export function saveProgress(progress: Progress) { queue = queue.catch(() => {}).then(() => AsyncStorage.setItem(key, JSON.stringify(progress))); return queue; }
export function totalStars(p: Progress) { return Object.values(p.exercises).reduce((a,b)=>a+b,0) + Object.values(p.drawing).reduce((a,b)=>a+b,0) + p.race.length + p.flag; }
