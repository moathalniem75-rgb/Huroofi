export interface Word { text: string; position: number; icon: string; imageSlot: string }
export interface Letter { id: number; letter: string; name: string; words: Word[] }
// Three concrete, illustratable words per letter. Keep the position activity.
const rows = [
 ['أ','الألف','أَرْنَبٌ','فَأْرٌ','عَصَا','rabbit','mouse','magic-staff'],
 ['ب','الباء','بَطَّةٌ','حَبْلٌ','كِتَابٌ','duck','lasso','book-open-variant'],
 ['ت','التاء','تُفَّاحٌ','مِفْتَاحٌ','بِنْتٌ','food-apple','key-variant','human-child'],
 ['ث','الثاء','ثَعْلَبٌ','مِثْقَابٌ','مِحْرَاثٌ','dog','tools','tractor-variant'],
 ['ج','الجيم','جَمَلٌ','نَجْمَةٌ','تَاجٌ','horse','star','crown'],
 ['ح','الحاء','حُوتٌ','سَحَابٌ','مِلْحٌ','fish','cloud','shaker-outline'],
 ['خ','الخاء','خَرُوفٌ','نَخْلَةٌ','بِطِّيخٌ','sheep','palm-tree','fruit-watermelon'],
 ['د','الدال','دُبٌّ','هَدِيَّةٌ','أَسَدٌ','teddy-bear','gift','cat'],
 ['ذ','الذال','ذُرَةٌ','أُذُنٌ','قُنْفُذٌ','corn','ear-hearing','porcupine'],
 ['ر','الراء','رُمَّانٌ','كُرَةٌ','قَمَرٌ','fruit-cherries','soccer','weather-night'],
 ['ز','الزاي','زَهْرَةٌ','جَزَرٌ','خُبْزٌ','flower','carrot','bread-slice'],
 ['س','السين','سَمَكَةٌ','مِسْطَرَةٌ','جَرَسٌ','fish','ruler','bell'],
 ['ش','الشين','شَمْسٌ','فَرَاشَةٌ','رِيشٌ','white-balance-sunny','butterfly','feather'],
 ['ص','الصاد','صَقْرٌ','بَصَلٌ','قَفَصٌ','bird','food-variant','bird'],
 ['ض','الضاد','ضِفْدَعٌ','خُضَارٌ','بَيْضٌ','frog','carrot','egg'],
 ['ط','الطاء','طَائِرٌ','قِطَارٌ','بِسَاطٌ','bird','train','rug'],
 ['ظ','الظاء','ظَرْفٌ','مِظَلَّةٌ','مِحْفَظَةٌ','email','umbrella','wallet-outline'],
 ['ع','العين','عِنَبٌ','مِلْعَقَةٌ','ضَبُعٌ','fruit-grapes','silverware-spoon','dog'],
 ['غ','الغين','غَزَالٌ','بَبَّغَاءٌ','صَمْغٌ','deer','bird','bottle-tonic'],
 ['ف','الفاء','فِيلٌ','سَفِينَةٌ','خَرُوفٌ','elephant','sail-boat','sheep'],
 ['ق','القاف','قَلَمٌ','بَقَرَةٌ','بَرْقٌ','pencil','cow','lightning-bolt'],
 ['ك','الكاف','كَلْبٌ','عَنْكَبُوتٌ','سَمَكٌ','dog','spider','fish'],
 ['ل','اللام','لَيْمُونٌ','سُلَحْفَاةٌ','جَبَلٌ','fruit-citrus','tortoise','image-filter-hdr'],
 ['م','الميم','مَوْزٌ','نَمْلَةٌ','قَلَمٌ','fruit-banana','bug','pencil'],
 ['ن','النون','نَحْلَةٌ','عِنَبٌ','حِصَانٌ','bee','fruit-grapes','horse'],
 ['ه','الهاء','هِلَالٌ','زَهْرَةٌ','وَجْهٌ','moon-waning-crescent','flower','emoticon-happy'],
 ['و','الواو','وَرْدَةٌ','مَوْزٌ','دَلْوٌ','flower','fruit-banana','pail'],
 ['ي','الياء','يَدٌ','سَيَّارَةٌ','كُرْسِيٌّ','hand-back-right','car','chair-school'],
];
export const letters: Letter[] = rows.map((row, index) => ({
 id: index + 1, letter: row[0], name: row[1],
 words: [0, 1, 2].map(question => ({
  text: row[question + 2],
  // No familiar concrete noun ends in ظ; wallet contains ظ in the middle.
  // Show and grade its actual position rather than labelling it as final.
  position: index === 16 && question === 2 ? 1 : question,
  icon: row[question + 5],
  imageSlot: `word_${String(index + 1).padStart(2, '0')}_${question + 1}.svg`,
 })),
}));
export function arabicNumber(n: number): string { return String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]); }
export function maddText(letter: Letter, ending: number): string {
 if (letter.id === 1) return ['آ','أُو','إِي'][ending];
 return letter.letter + ['َا','ُو','ِي'][ending];
}
export const sections = [
 { route:'missing-letter', title:'اختر الحرف الناقص', detail:'٢٨ حرفًا · ٥٦ كلمة مصوّرة', hint:'اختر أول حرف، وأكمل الكلمة!', icon:'magnify', tone:'primary' },
 { route:'sounds', title:'أصوات الحروف', detail:'٢٨ حرفًا · اسمع وردّد', hint:'المس الحرف، واكتشف صوت الفتحة', icon:'ear-hearing', tone:'mint' },
 { route:'race', title:'سباق الحروف', detail:'اسمع الحرف، وانطلق!', hint:'٢٨ محطة تنتظر سيارتك', icon:'car', tone:'blue' },
 { route:'madd', title:'حروف المدّ', detail:'الألف والواو والياء', hint:'نمدّ الصوت ونستمع', icon:'format-letter-spacing', tone:'yellow' },
 { route:'flag', title:'علم الأردن', detail:'ألوان لها حكايات', hint:'اكتشف، ثم اختبر معلوماتك', icon:'flag', tone:'pink' },
 { route:'drawing', title:'لعبة رسم الحروف', detail:'٢٨ حرفًا · إصبعك هو القلم', hint:'ارسم، واسمع التشجيع، ثم أكمل!', icon:'pencil', tone:'mint' },
] as const;
