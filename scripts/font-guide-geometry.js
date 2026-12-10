// Build-time TrueType outline extraction; no network, native modules, or hand-placed points.
// Reads the exact Cairo Bold TTF already bundled by app/_layout.tsx.
const SIZE = 512;
const VIEW = 300;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function readTrueType(buffer) {
 // Node builds can pass Buffer unchanged. Hermes/web pass Uint8Array instead,
 // avoiding a new Node Buffer dependency in the mobile startup bundle.
 if (typeof buffer.readUInt16BE !== 'function') {
  if (!(buffer instanceof Uint8Array)) throw new Error('Expected bundled font bytes');
  const bytes = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  buffer = Object.assign(bytes, {
   readUInt16BE: offset => view.getUint16(offset, false),
   readUInt32BE: offset => view.getUint32(offset, false),
   readInt16BE: offset => view.getInt16(offset, false),
   readInt8: offset => view.getInt8(offset),
   toString: (encoding, start, end) => {
    if (encoding !== 'ascii') throw new Error('Unsupported font table encoding');
    let text = '';
    for (let index = start; index < end; index++) text += String.fromCharCode(bytes[index]);
    return text;
   },
  });
 }
 const tables = {};
 for (let index = 0; index < buffer.readUInt16BE(4); index++) {
  const p = 12 + index * 16;
  tables[buffer.toString('ascii', p, p + 4)] = buffer.readUInt32BE(p + 8);
 }
 for (const name of ['head', 'maxp', 'loca', 'glyf', 'cmap']) {
  if (tables[name] === undefined) throw new Error(`Cairo TTF missing ${name}`);
 }
 const units = buffer.readUInt16BE(tables.head + 18);
 const longLoca = buffer.readInt16BE(tables.head + 50) === 1;
 const count = buffer.readUInt16BE(tables.maxp + 4);
 const offsets = Array.from({ length: count + 1 }, (_, index) => longLoca
  ? buffer.readUInt32BE(tables.loca + index * 4) : buffer.readUInt16BE(tables.loca + index * 2) * 2);
 const cmapBase = tables.cmap;
 const cmaps = [];
 for (let index = 0; index < buffer.readUInt16BE(cmapBase + 2); index++) {
  const p = cmapBase + 4 + index * 8;
  const platform = buffer.readUInt16BE(p), encoding = buffer.readUInt16BE(p + 2);
  if (platform === 0 || (platform === 3 && [1, 10].includes(encoding))) {
   const address = cmapBase + buffer.readUInt32BE(p + 4);
   const format = buffer.readUInt16BE(address);
   if ([4, 12].includes(format)) cmaps.push({ address, format });
  }
 }
 cmaps.sort((a, b) => b.format - a.format);
 function glyphIndex(code) {
  for (const { address: p, format } of cmaps) {
   if (format === 12) {
    let lo = 0, hi = buffer.readUInt32BE(p + 12) - 1;
    while (lo <= hi) {
     const mid = (lo + hi) >>> 1, at = p + 16 + mid * 12;
     const start = buffer.readUInt32BE(at), end = buffer.readUInt32BE(at + 4);
     if (code < start) hi = mid - 1;
     else if (code > end) lo = mid + 1;
     else return buffer.readUInt32BE(at + 8) + code - start;
    }
   } else if (code <= 65535) {
    const n = buffer.readUInt16BE(p + 6) / 2, endAt = p + 14;
    const startAt = endAt + n * 2 + 2, deltaAt = startAt + n * 2, rangeAt = deltaAt + n * 2;
    for (let index = 0; index < n; index++) {
     const end = buffer.readUInt16BE(endAt + index * 2), start = buffer.readUInt16BE(startAt + index * 2);
     if (code < start || code > end) continue;
     const delta = buffer.readInt16BE(deltaAt + index * 2), range = buffer.readUInt16BE(rangeAt + index * 2);
     if (!range) return (code + delta) & 65535;
     const at = rangeAt + index * 2 + range + (code - start) * 2;
     const id = buffer.readUInt16BE(at);
     if (id) return (id + delta) & 65535;
    }
   }
  }
  throw new Error(`Cairo has no glyph for U+${code.toString(16)}`);
 }
 const cache = new Map();
 function contours(id, depth = 0) {
  if (depth > 12) throw new Error('Recursive TrueType composite');
  if (cache.has(id)) return cache.get(id);
  if (offsets[id] === offsets[id + 1]) return [];
  let p = tables.glyf + offsets[id];
  const number = buffer.readInt16BE(p); p += 10;
  let result = [];
  if (number >= 0) {
   const ends = [];
   for (let index = 0; index < number; index++, p += 2) ends.push(buffer.readUInt16BE(p));
   const instructions = buffer.readUInt16BE(p); p += 2 + instructions;
   const total = ends.length ? ends[ends.length - 1] + 1 : 0, flags = [];
   while (flags.length < total) {
    const flag = buffer[p++]; flags.push(flag);
    if (flag & 8) { const repeats = buffer[p++]; for (let index = 0; index < repeats; index++) flags.push(flag); }
   }
   const xs = [], ys = []; let coordinate = 0;
   for (const flag of flags) {
    if (flag & 2) { coordinate += (flag & 16 ? 1 : -1) * buffer[p++]; }
    else if (!(flag & 16)) { coordinate += buffer.readInt16BE(p); p += 2; }
    xs.push(coordinate);
   }
   coordinate = 0;
   for (const flag of flags) {
    if (flag & 4) { coordinate += (flag & 32 ? 1 : -1) * buffer[p++]; }
    else if (!(flag & 32)) { coordinate += buffer.readInt16BE(p); p += 2; }
    ys.push(coordinate);
   }
   let start = 0;
   for (const end of ends) {
    result.push(xs.slice(start, end + 1).map((x, index) => ({ x, y: ys[start + index], on: !!(flags[start + index] & 1) })));
    start = end + 1;
   }
  } else {
   let more = true;
   while (more) {
    const flags = buffer.readUInt16BE(p), child = buffer.readUInt16BE(p + 2); p += 4;
    let a, b;
    if (flags & 1) {
     a = flags & 2 ? buffer.readInt16BE(p) : buffer.readUInt16BE(p);
     b = flags & 2 ? buffer.readInt16BE(p + 2) : buffer.readUInt16BE(p + 2); p += 4;
    } else {
     a = flags & 2 ? buffer.readInt8(p) : buffer[p];
     b = flags & 2 ? buffer.readInt8(p + 1) : buffer[p + 1]; p += 2;
    }
    let xx = 1, yy = 1, xy = 0, yx = 0;
    const fixed = () => { const value = buffer.readInt16BE(p) / 16384; p += 2; return value; };
    if (flags & 8) xx = yy = fixed();
    else if (flags & 64) { xx = fixed(); yy = fixed(); }
    else if (flags & 128) { xx = fixed(); yx = fixed(); xy = fixed(); yy = fixed(); }
    const transformed = contours(child, depth + 1).map(contour => contour.map(point => ({
     x: point.x * xx + point.y * xy, y: point.x * yx + point.y * yy, on: point.on,
    })));
    let dx = a, dy = b;
    if (!(flags & 2)) {
     const parentPoint = result.flat()[a], childPoint = transformed.flat()[b];
     if (!parentPoint || !childPoint) throw new Error('Invalid composite attachment');
     dx = parentPoint.x - childPoint.x; dy = parentPoint.y - childPoint.y;
    } else if (flags & 2048) { dx = a * xx + b * xy; dy = a * yx + b * yy; }
    result.push(...transformed.map(contour => contour.map(point => ({ ...point, x: point.x + dx, y: point.y + dy }))));
    more = !!(flags & 32);
   }
  }
  cache.set(id, result); return result;
 }
 function flatten(contour) {
  if (!contour.length) return [];
  const first = contour[0], last = contour[contour.length - 1];
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, on: true });
  const start = first.on ? first : last.on ? last : mid(first, last);
  const queue = first.on ? contour.slice(1) : last.on ? contour.slice(0, -1) : [...contour];
  queue.push(start);
  let current = start; const output = [{ x: start.x, y: start.y }];
  for (let index = 0; index < queue.length; index++) {
   const point = queue[index];
   if (point.on) { output.push({ x: point.x, y: point.y }); current = point; continue; }
   const next = queue[index + 1] || start;
   const end = next.on ? next : mid(point, next);
   const n = Math.max(2, Math.ceil((dist(current, point) + dist(point, end)) / (units / 600)));
   for (let sample = 1; sample <= n; sample++) {
    const t = sample / n, u = 1 - t;
    output.push({ x: u*u*current.x + 2*u*t*point.x + t*t*end.x,
     y: u*u*current.y + 2*u*t*point.y + t*t*end.y });
   }
   current = end;
   if (next.on) index++;
  }
  return output;
 }
 return { units, glyph: char => contours(glyphIndex(char.codePointAt(0))).map(flatten) };
}
function area(poly) {
 return poly.reduce((sum, point, index) => {
  const next = poly[(index + 1) % poly.length]; return sum + point.x * next.y - next.x * point.y;
 }, 0) / 2;
}
function inside(point, poly) {
 let hit = false;
 for (let index = 0, previous = poly.length - 1; index < poly.length; previous = index++) {
  const a = poly[index], b = poly[previous];
  if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x) hit = !hit;
 }
 return hit;
}
function ink(point, polygons) { return polygons.reduce((hit, poly) => inside(point, poly) ? !hit : hit, false); }
function bounds(polygons) {
 const points = polygons.flat();
 return { minX: Math.min(...points.map(p => p.x)), maxX: Math.max(...points.map(p => p.x)),
  minY: Math.min(...points.map(p => p.y)), maxY: Math.max(...points.map(p => p.y)) };
}
function centroid(poly) {
 let x = 0, y = 0, total = 0;
 for (let index = 0; index < poly.length; index++) {
  const a = poly[index], b = poly[(index + 1) % poly.length], cross = a.x*b.y - b.x*a.y;
  x += (a.x+b.x)*cross; y += (a.y+b.y)*cross; total += cross;
 }
 return { x: x/(3*total), y: y/(3*total) };
}
function resample(path, spacing = 14) {
 const lengths = [0];
 for (let index = 1; index < path.length; index++) lengths.push(lengths[index-1] + dist(path[index-1], path[index]));
 const total = lengths[lengths.length-1], n = Math.max(2, Math.round(total / spacing));
 const out = []; let segment = 1;
 for (let index = 0; index <= n; index++) {
  const target = total * index / n;
  while (segment < lengths.length - 1 && lengths[segment] < target) segment++;
  const a = path[segment-1], b = path[segment];
  const t = (target-lengths[segment-1])/Math.max(.000001, lengths[segment]-lengths[segment-1]);
  out.push({ x: +(a.x+(b.x-a.x)*t).toFixed(3), y: +(a.y+(b.y-a.y)*t).toFixed(3) });
 }
 return out;
}
function raster(polygons) {
 const data = new Uint8Array(SIZE * SIZE);
 const shapes = polygons.map(poly => poly.map(p => ({ x: p.x*SIZE/VIEW, y:p.y*SIZE/VIEW })));
 for (let row = 1; row < SIZE-1; row++) {
  const y = row + .5, intersections = [];
  for (const poly of shapes) for (let index = 0; index < poly.length; index++) {
   const a = poly[index], b = poly[(index+1)%poly.length];
   if ((a.y > y) !== (b.y > y)) intersections.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y));
  }
  intersections.sort((a,b)=>a-b);
  for (let index = 0; index+1 < intersections.length; index+=2) {
   const start = Math.max(1, Math.ceil(intersections[index]-.5)), end = Math.min(SIZE-2, Math.floor(intersections[index+1]-.5));
   for (let col = start; col <= end; col++) data[row*SIZE+col] = 1;
  }
 }
 return data;
}
function skeletonize(data) {
 let changed = true, rounds = 0;
 while (changed && rounds++ < SIZE) {
  changed = false;
  for (let phase = 0; phase < 2; phase++) {
   const remove = [];
   for (let y=1; y<SIZE-1; y++) for (let x=1; x<SIZE-1; x++) {
    const at=y*SIZE+x; if (!data[at]) continue;
    const p=[data[at-SIZE],data[at-SIZE+1],data[at+1],data[at+SIZE+1],data[at+SIZE],data[at+SIZE-1],data[at-1],data[at-SIZE-1]];
    const n=p.reduce((sum,v)=>sum+v,0); if(n<2||n>6)continue;
    let transitions=0; for(let i=0;i<8;i++) if(!p[i]&&p[(i+1)%8]) transitions++;
    if(transitions!==1)continue;
    if(phase===0 ? p[0]*p[2]*p[4]||p[2]*p[4]*p[6] : p[0]*p[2]*p[6]||p[0]*p[4]*p[6])continue;
    remove.push(at);
   }
   if(remove.length)changed=true;
   for(const at of remove)data[at]=0;
  }
 }
 return data;
}
function openCenterline(polygons) {
 const data=skeletonize(raster(polygons)), nodes=[];
 for(let at=0;at<data.length;at++)if(data[at])nodes.push(at);
 const neighbors=at=>{
  const x=at%SIZE,y=Math.floor(at/SIZE), out=[];
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dy)continue;
   const px=x+dx,py=y+dy;
   if(px<1||py<1||px>=SIZE-1||py>=SIZE-1)continue;
   const next=py*SIZE+px;if(!data[next])continue;
   // Avoid artificial triangular branches at diagonal pixel corners.
   if(dx&&dy&&(data[y*SIZE+px]||data[py*SIZE+x]))continue;
   out.push(next);
  }
  return out;
 };
 // Keep the largest connected skeleton component (raster noise is excluded).
 const visited=new Set();let main=[];
 for(const node of nodes){
  if(visited.has(node))continue;
  const queue=[node];visited.add(node);
  for(let i=0;i<queue.length;i++)for(const next of neighbors(queue[i]))if(!visited.has(next)){visited.add(next);queue.push(next);}
  if(queue.length>main.length)main=queue;
 }
 const ends=main.filter(at=>neighbors(at).length===1);
 if(ends.length<2)throw new Error('Cairo open letter has no usable centerline endpoints');
 // Longest geodesic endpoint pair removes tiny serif branches automatically.
 let best=[];
 for(const start of ends){
  const parent=new Map([[start,-1]]),queue=[start];
  for(let i=0;i<queue.length;i++)for(const next of neighbors(queue[i]))if(!parent.has(next)){parent.set(next,queue[i]);queue.push(next);}
  for(const end of ends){
   if(end===start||!parent.has(end))continue;
   const path=[];for(let at=end;at!==-1;at=parent.get(at))path.push(at);
   if(path.length>best.length)best=path;
  }
 }
 let path=best.map(at=>({x:(at%SIZE+.5)*VIEW/SIZE,y:(Math.floor(at/SIZE)+.5)*VIEW/SIZE}));
 if(path[0].y>path[path.length-1].y)path.reverse();
 if(path.length<30)throw new Error('Cairo centerline is too short');
 return resample(path);
}
function closedCenterline(polygons) {
 const outer=[...polygons].sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)))[0];
 const holes=polygons.filter(poly=>poly!==outer&&inside(poly[0],outer)).sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));
 if(!holes.length)throw new Error('Cairo heh has no closed loop contour');
 const center=centroid(holes[0]),path=[];
 // Ray intersections of the real inner/outer contours yield the stroke middle.
 // Angle starts in the upper-right quadrant, travelling left around the loop.
 for(let index=0;index<=720;index++){
  const angle=-Math.PI/4-index*Math.PI*2/720,dx=Math.cos(angle),dy=Math.sin(angle),hits=[];
  for(const poly of polygons)for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length],sx=b.x-a.x,sy=b.y-a.y;
   const denominator=dx*sy-dy*sx;if(Math.abs(denominator)<1e-9)continue;
   const ax=a.x-center.x,ay=a.y-center.y;
   const t=(ax*sy-ay*sx)/denominator,u=(ax*dy-ay*dx)/denominator;
   if(t>0&&u>=0&&u<1)hits.push(t);
  }
  hits.sort((a,b)=>a-b);
  let radius=null;
  for(let j=0;j+1<hits.length;j++){
   const mid=(hits[j]+hits[j+1])/2;
   if(ink({x:center.x+dx*mid,y:center.y+dy*mid},polygons)){radius=mid;break;}
  }
  if(radius===null)throw new Error('Unable to derive Cairo heh loop from its ink');
  path.push({x:center.x+dx*radius,y:center.y+dy*radius});
 }
 path[path.length-1]={...path[0]};
 const out=resample(path);out[out.length-1]={...out[0]};return out;
}
function svgPath(polygons) {
 return polygons.map(poly=>'M'+poly.map(p=>`${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(' L')+' Z').join(' ');
}
function deriveFontGuides(buffer) {
 const font=readTrueType(buffer);
 const source={5:font.glyph('ج'),6:font.glyph('ح'),7:font.glyph('خ'),26:font.glyph('ه')};
 const groupBounds=bounds([source[5],source[6],source[7]].flat());
 const transform=box=>{
  const width=box.maxX-box.minX,height=box.maxY-box.minY,scale=Math.min(220/width,220/height);
  const left=(VIEW-width*scale)/2,top=(VIEW-height*scale)/2;
  return poly=>poly.map(p=>({x:(p.x-box.minX)*scale+left,y:(box.maxY-p.y)*scale+top}));
 };
 const common=transform(groupBounds),normalized={};
 for(const id of [5,6,7])normalized[id]=source[id].map(common);
 normalized[26]=source[26].map(transform(bounds(source[26])));
 const guides={};
 // All three bodies are generated ONCE from ح; dots come from their own glyph.
 const haaBody=normalized[6],body=openCenterline(haaBody);
 for(const id of [5,6,7,26]){
  const polygons=normalized[id];let dots=[],stroke;
  if(id===26)stroke=closedCenterline(polygons);
  else{
   stroke=body.map(p=>({...p}));
   if(id!==6){
    const sorted=[...polygons].sort((a,b)=>Math.abs(area(b))-Math.abs(area(a)));
    const bodyContour=sorted[0];
    const detached=sorted.slice(1).filter(poly=>!inside(poly[0],bodyContour));
    if(detached.length!==1)throw new Error(`Cairo ${id} must have one detached dot`);
    dots=[centroid(detached[0])];
   }
  }
  const bodyPolys=id===26?polygons:haaBody;
  for(const point of stroke)if(!ink(point,bodyPolys))throw new Error(`Letter ${id}: guide point is outside actual Cairo ink`);
  for(const point of dots)if(!ink(point,polygons))throw new Error(`Letter ${id}: dot is outside actual Cairo ink`);
  const steps=[stroke,...dots.map(point=>[point])];
  guides[id]={strokes:[stroke],dots,steps,targets:steps.flat(),fontPath:svgPath(polygons),fontDerived:true,
   closedLoop:id===26,spacing:14,fontFamily:'CairoBold'};
 }
 return guides;
}
module.exports={readTrueType,deriveFontGuides,resample,inside,ink};
