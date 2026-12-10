export interface Point {x:number;y:number}
export interface Guide { strokes: Point[][]; dots: Point[]; steps: Point[][]; targets: Point[] }
function points(values:number[][]):Point[]{return values.map(([x,y])=>({x,y}));}
function sample(stroke:Point[]){const out:Point[]=[];for(let i=0;i<stroke.length-1;i++){const a=stroke[i],b=stroke[i+1];const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/14));for(let j=0;j<n;j++)out.push({x:a.x+(b.x-a.x)*j/n,y:a.y+(b.y-a.y)*j/n});}out.push(stroke[stroke.length-1]);return out;}
const bowl=points([[245,165],[235,188],[211,204],[178,212],[132,213],[90,206],[65,190],[57,168]]);
// Cubic curves provide rounded, evenly spaced guides instead of angular
// zigzags. The first stroke begins on the right; turns follow the letter.
function curve(start: number[], segments: number[][]): Point[] {
 const out = points([start]);
 let a = out[0];
 for (const [bx, by, cx, cy, dx, dy] of segments) {
  const b = { x: bx, y: by }, c = { x: cx, y: cy }, d = { x: dx, y: dy };
  const count = Math.max(1, Math.ceil((distance(a, b) + distance(b, c) + distance(c, d)) / 7));
  for (let index = 1; index <= count; index++) {
   const t = index / count, u = 1 - t;
   out.push({ x: u*u*u*a.x + 3*u*u*t*b.x + 3*u*t*t*c.x + t*t*t*d.x,
    y: u*u*u*a.y + 3*u*u*t*b.y + 3*u*t*t*c.y + t*t*t*d.y });
  }
  a = d;
 }
 return out;
}
const jim = curve([228, 103], [
 [209, 87, 181, 85, 151, 98],
 [169, 110, 198, 116, 217, 122],
 [188, 138, 148, 143, 117, 161],
 [87, 178, 81, 205, 100, 224],
 [125, 247, 181, 249, 215, 222],
]);
const sin = curve([248, 126], [
 [245, 167, 219, 169, 216, 126],
 [213, 166, 187, 168, 184, 126],
 [181, 153, 174, 161, 161, 176],
 [145, 205, 128, 219, 105, 214],
 [75, 211, 58, 192, 59, 169],
]);
// Preserve the unrequested sheen guide unchanged.
const shin=points([[250,132],[239,156],[222,155],[213,135],[199,157],[181,156],[173,135],[164,171],[144,198],[115,213],[85,209],[66,190],[59,165]]);
// Isolated ه: a closed loop, with no incorrect diagonal through its centre.
const haa = curve([214, 145], [
 [210, 118, 191, 105, 170, 112],
 [145, 121, 139, 147, 147, 168],
 [157, 192, 189, 198, 208, 178],
 [218, 168, 218, 155, 214, 145],
]);
const sad=points([[248,148],[243,123],[216,115],[192,127],[175,154],[205,160],[245,151],[173,156],[156,189],[126,208],[95,211],[69,194],[60,164]]);
const ain=points([[211,107],[188,91],[158,97],[149,120],[182,138],[219,133],[173,153],[127,178],[105,208],[118,235],[150,243],[184,240]]);
export function getGuide(id:number):Guide {let strokes:Point[][]=[];let dots:Point[]=[];
 switch(id){
 case 1:strokes=[points([[170,65],[171,220]]),points([[172,32],[160,26],[151,35],[167,44],[147,48]])];break;
 case 2:strokes=[bowl];dots=points([[150,244]]);break;
 case 3:strokes=[bowl];dots=points([[138,128],[166,128]]);break;
 case 4:strokes=[bowl];dots=points([[137,128],[166,128],[151,105]]);break;
 case 5:strokes=[jim];dots=points([[156,190]]);break;
 case 6:strokes=[jim];break;
 case 7:strokes=[jim];dots=points([[184,58]]);break;
 case 8:strokes=[points([[190,115],[213,145],[222,175],[203,188],[152,191],[122,183]])];break;
 case 9:strokes=[points([[190,115],[213,145],[222,175],[203,188],[152,191],[122,183]])];dots=points([[190,80]]);break;
 case 10:strokes=[points([[204,130],[212,165],[204,200],[179,224],[148,237],[115,235]])];break;
 case 11:strokes=[points([[204,130],[212,165],[204,200],[179,224],[148,237],[115,235]])];dots=points([[200,94]]);break;
 case 12:strokes=[sin];break;
 case 13:strokes=[shin];dots=points([[194,95],[222,95],[208,71]]);break;
 case 14:strokes=[sad];break;
 case 15:strokes=[sad];dots=points([[218,81]]);break;
 case 16:strokes=[points([[232,155],[229,125],[205,115],[173,139],[151,173],[210,173],[242,164]]),points([[170,169],[170,66]])];break;
 case 17:strokes=[points([[232,155],[229,125],[205,115],[173,139],[151,173],[210,173],[242,164]]),points([[170,169],[170,66]])];dots=points([[224,82]]);break;
 case 18:strokes=[ain];break;
 case 19:strokes=[ain];dots=points([[181,62]]);break;
 case 20:strokes=[points([[235,146],[222,131],[207,139],[205,156],[224,165],[238,153],[235,182],[218,200],[178,212],[125,212],[81,199],[58,174]])];dots=points([[220,94]]);break;
 case 21:strokes=[points([[226,121],[212,108],[195,121],[198,139],[220,145],[231,130],[233,176],[215,208],[181,225],[130,230],[92,216],[73,189],[70,159]])];dots=points([[196,74],[225,74]]);break;
 case 22:strokes=[points([[227,67],[228,184],[205,203],[160,211],[111,208],[77,191],[65,169]]),points([[170,104],[154,113],[166,125],[143,132]])];break;
 case 23:strokes=[points([[216,64],[219,181],[197,210],[158,223],[116,216],[94,195],[89,169]])];break;
 case 24:strokes=[points([[228,162],[212,140],[190,141],[181,160],[197,178],[218,169],[179,178],[146,191],[144,242]])];break;
 case 25:strokes=[points([[229,134],[238,177],[219,206],[185,221],[139,222],[105,204],[90,177],[91,144]])];dots=points([[165,115]]);break;
 case 26:strokes=[haa];break;
 case 27:strokes=[points([[214,141],[199,124],[178,128],[173,149],[193,164],[213,154],[213,184],[192,216],[160,233],[124,232]])];break;
 case 28:strokes=[points([[218,118],[194,115],[179,131],[183,153],[213,173],[229,191],[215,211],[177,228],[129,229],[92,211],[75,184],[75,155]])];dots=points([[139,261],[168,261]]);break;
 }
 // Body strokes are completed before separate finger taps on each dot.
 const steps = [...strokes.map(sample), ...dots.map(dot => [dot])];
 return {strokes,dots,steps,targets:steps.flat()};
}
export function distance(a:Point,b:Point){return Math.hypot(a.x-b.x,a.y-b.y);}

// Pure recognition helper: consume only the expected stroke's ordered targets.
// Never jump into a new stroke or a letter dot without a finger lift.
export function advanceDrawingTarget(step: Point[], next: number, point: Point, tolerance: number): number {
 let index = Math.min(step.length, Math.max(0, next));
 while (index < step.length && distance(step[index], point) <= tolerance) index++;
 return index;
}
