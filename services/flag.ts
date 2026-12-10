export const flagParts = [
 {id:'black',label:'الأسود',title:'اللون الأسود',text:'يرمز اللون الأسود إلى راية الدولة العباسية، وهو جزء من تاريخنا العربي.'},
 {id:'white',label:'الأبيض',title:'اللون الأبيض',text:'يرمز اللون الأبيض إلى راية الدولة الأموية، ويذكّرنا بتاريخ العرب.'},
 {id:'green',label:'الأخضر',title:'اللون الأخضر',text:'يرمز اللون الأخضر إلى راية الدولة الفاطمية، وهو لون في علمنا الجميل.'},
 {id:'red',label:'المثلث الأحمر',title:'المثلث الأحمر',text:'يرمز المثلث الأحمر إلى الثورة العربية الكبرى والأسرة الهاشمية.'},
 {id:'star',label:'النجمة السباعية',title:'النجمة السباعية البيضاء',text:'ترمز النجمة السباعية البيضاء إلى السبع المثاني، وهي آيات سورة الفاتحة السبع، وإلى وحدة الشعوب العربية. كل رأس يذكّرنا بآية من الفاتحة.'},
];
export const flagQuestions=[
 {question:'كم رأسًا للنجمة في علم الأردن؟',answers:['خمسة','سبعة','ثمانية'],correct:1},
 {question:'ما لون المثلث في العلم؟',answers:['أزرق','أصفر','أحمر'],correct:2},
 {question:'ما اللون الذي يظهر أسفل العلم؟',answers:['الأخضر','الأسود','الأبيض'],correct:0},
];
export function starPoints(cx:number,cy:number,r:number) { return Array.from({length:14},(_,i)=>{const a=-Math.PI/2+i*Math.PI/7; const radius=i%2===0?r:r*0.43;return `${cx+Math.cos(a)*radius},${cy+Math.sin(a)*radius}`;}).join(' '); }
