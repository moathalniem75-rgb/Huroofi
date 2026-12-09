# Bundled audio replacement table

All files live in `assets/audio/`. Run `node scripts/prepare-assets.js` (also runs when Expo loads app.config.js) to create all 142 valid silent MP3 placeholders without overwriting existing recordings. The script expands this grouped table into one row per file. Replace each file with a real MP3 recording, keeping its exact name. No TTS is used.

| Number | Arabic letter | Fatha sound | Letter name | Alif madd | Waw madd | Yaa madd |
|---|---|---|---|---|---|---|
|01|أ|letter_01.mp3|name_01.mp3|madd_01_a.mp3|madd_01_u.mp3|madd_01_i.mp3|
|02|ب|letter_02.mp3|name_02.mp3|madd_02_a.mp3|madd_02_u.mp3|madd_02_i.mp3|
|03|ت|letter_03.mp3|name_03.mp3|madd_03_a.mp3|madd_03_u.mp3|madd_03_i.mp3|
|04|ث|letter_04.mp3|name_04.mp3|madd_04_a.mp3|madd_04_u.mp3|madd_04_i.mp3|
|05|ج|letter_05.mp3|name_05.mp3|madd_05_a.mp3|madd_05_u.mp3|madd_05_i.mp3|
|06|ح|letter_06.mp3|name_06.mp3|madd_06_a.mp3|madd_06_u.mp3|madd_06_i.mp3|
|07|خ|letter_07.mp3|name_07.mp3|madd_07_a.mp3|madd_07_u.mp3|madd_07_i.mp3|
|08|د|letter_08.mp3|name_08.mp3|madd_08_a.mp3|madd_08_u.mp3|madd_08_i.mp3|
|09|ذ|letter_09.mp3|name_09.mp3|madd_09_a.mp3|madd_09_u.mp3|madd_09_i.mp3|
|10|ر|letter_10.mp3|name_10.mp3|madd_10_a.mp3|madd_10_u.mp3|madd_10_i.mp3|
|11|ز|letter_11.mp3|name_11.mp3|madd_11_a.mp3|madd_11_u.mp3|madd_11_i.mp3|
|12|س|letter_12.mp3|name_12.mp3|madd_12_a.mp3|madd_12_u.mp3|madd_12_i.mp3|
|13|ش|letter_13.mp3|name_13.mp3|madd_13_a.mp3|madd_13_u.mp3|madd_13_i.mp3|
|14|ص|letter_14.mp3|name_14.mp3|madd_14_a.mp3|madd_14_u.mp3|madd_14_i.mp3|
|15|ض|letter_15.mp3|name_15.mp3|madd_15_a.mp3|madd_15_u.mp3|madd_15_i.mp3|
|16|ط|letter_16.mp3|name_16.mp3|madd_16_a.mp3|madd_16_u.mp3|madd_16_i.mp3|
|17|ظ|letter_17.mp3|name_17.mp3|madd_17_a.mp3|madd_17_u.mp3|madd_17_i.mp3|
|18|ع|letter_18.mp3|name_18.mp3|madd_18_a.mp3|madd_18_u.mp3|madd_18_i.mp3|
|19|غ|letter_19.mp3|name_19.mp3|madd_19_a.mp3|madd_19_u.mp3|madd_19_i.mp3|
|20|ف|letter_20.mp3|name_20.mp3|madd_20_a.mp3|madd_20_u.mp3|madd_20_i.mp3|
|21|ق|letter_21.mp3|name_21.mp3|madd_21_a.mp3|madd_21_u.mp3|madd_21_i.mp3|
|22|ك|letter_22.mp3|name_22.mp3|madd_22_a.mp3|madd_22_u.mp3|madd_22_i.mp3|
|23|ل|letter_23.mp3|name_23.mp3|madd_23_a.mp3|madd_23_u.mp3|madd_23_i.mp3|
|24|م|letter_24.mp3|name_24.mp3|madd_24_a.mp3|madd_24_u.mp3|madd_24_i.mp3|
|25|ن|letter_25.mp3|name_25.mp3|madd_25_a.mp3|madd_25_u.mp3|madd_25_i.mp3|
|26|ه|letter_26.mp3|name_26.mp3|madd_26_a.mp3|madd_26_u.mp3|madd_26_i.mp3|
|27|و|letter_27.mp3|name_27.mp3|madd_27_a.mp3|madd_27_u.mp3|madd_27_i.mp3|
|28|ي|letter_28.mp3|name_28.mp3|madd_28_a.mp3|madd_28_u.mp3|madd_28_i.mp3|

| File | Location | Description |
|---|---|---|
|cheer_success.mp3|assets/audio/cheer_success.mp3|Short positive completion cheer|
|cheer_step.mp3|assets/audio/cheer_step.mp3|Short positive stroke/answer encouragement|

Recordings should be short, clear Arabic, with consistent loudness. For Alif madd use آ / أُو / إِي; other letters use consonant + long ا / و / ي. Have a teacher review all syllables and pronunciation before publishing. Silence is intentional for development only. The in-app temporary-recording notices must be removed only after replacement and offline playback testing.
