# Store listing and privacy

## Arabic listing

**الاسم:** حروفي

**الوصف القصير:** نتعلّم الحروف العربية ونرسمها ونكتشف علم الأردن، دون إنترنت أو إعلانات.

**الوصف الكامل:**
حروفي، بإشراف المعلمة شيماء النعيم، تطبيق تعليمي للأطفال من ٣ إلى ٨ سنوات. نتعلّم الحروف العربية الثمانية والعشرين، ونبحث عن مكان الحرف في الكلمات، ونستمع إلى أصوات الفتحة والمدود من تسجيلات مضمّنة في التطبيق.

نقود السيارة في سباق الحروف، ونرسم الحروف بإصبعنا، ونكتشف ألوان علم الأردن ونجمتَه السباعية. يجمع الطفل النجوم مع المحاولة والتعلّم، دون عقوبات على الإجابات الخاطئة.

تعمل التسجيلات المضمّنة والأنشطة دون إنترنت. عند توفر الاتصال، ينزّل التطبيق تسجيلات الناشر من GitHub ويحفظها في مساحة التطبيق الخاصة لاستخدامها لاحقًا دون إنترنت. يتلقى المستضيف عنوان IP ومعلومات الطلب وقد يسجلها وفق سياسته. لا إعلانات أو تسجيل دخول أو مشتريات أو أدوات تتبّع. لا تُرسل رسومات الطفل أو تقدمه إلى المستضيف؛ التقدم على الجهاز فقط ويمكن لولي الأمر مسحه. رسومات الطفل مؤقتة ولا تُحفظ في معرض الصور.

## English listing

**Name:** Huroofi — Arabic Letters

**Short description:** Learn Arabic letters, trace their shapes, and explore Jordan’s flag offline.

**Full description:**
Huroofi, by Teacher Shaimaa Al-Naeem, is an educational Arabic-language app for children ages 3–8. Explore 28 Arabic letters with word-position exercises, bundled letter sounds, and long-vowel syllables. Drive a red car along a letter track, trace letters with a finger, and discover the colors and seven-pointed star of Jordan’s flag.

Positive feedback encourages children to try again. Stars and progress stay on the device, with a parent-gated reset option. Drawings are temporary and are never saved to the gallery.

Works offline with bundled recordings and illustrations. When connected, the app preloads publisher-owned audio from GitHub into private local storage for later offline playback. GitHub/CDN receives the connection IP address and ordinary request metadata and may retain access logs under its policy. No ads, accounts, in-app purchases, analytics or tracking SDKs. Progress and drawings are not uploaded.

Do not publish these offline/audio claims until the standalone release has been tested and all silent placeholders have been replaced.

## English privacy policy

Huroofi is an educational application for children ages 3–8. It is not a health app and provides no medical services.

The application does not request names/accounts or upload child progress or drawings. It contains no advertising, analytics, tracking SDKs, login, accounts or purchases. When downloading publisher-owned recordings from GitHub, the hosting service/CDN receives the connection IP address and ordinary request metadata, including requested audio filenames, and may retain access logs under its own privacy policy. The application adds no advertising IDs or child progress to these requests. The publisher must review that hosting arrangement and disclose applicable data practices accurately.

Bundled audio, images and fonts work offline. When connected, a background JavaScript preloader downloads original letter/Madd/success recordings from the publisher's public GitHub repository to private internal storage; it pauses when the Android app is backgrounded. Playback uses valid cached recordings first, then existing bundled recordings, otherwise a silent unavailable result. There is no streaming, notification request, microphone recording or background-media service. It does not require camera, microphone, photos, location, contacts or public storage access.

Activity stars, completed race stations, and audio preferences are stored only in the app’s private local storage. They are not sent to a server. Parents can clear progress in the parent section. Uninstalling the app or clearing app data normally removes progress and downloaded audio. Parent progress reset does not delete the audio cache. Android application backup is disabled.

Drawing strokes exist temporarily in memory and are not written to files, saved to the gallery, or shared. Children cannot access external links. The parent section and in-app privacy policy are protected by a simple arithmetic question.

Last updated: December 26, 2026. The publisher must add their actual support contact when hosting the policy for the store; no contact information has been invented.

## Play Console declaration worksheet

| Topic | Intended declaration (verify against final release) |
|---|---|
|Target audience|Children ages 3–5 and 6–8; no adult audience added|
|Ads|No ads|
|Data safety|No progress/drawings uploaded; review and disclose GitHub/CDN IP/request processing under current Play definitions before choosing collection/sharing answers|
|Accounts|No account creation or sign-in|
|Permissions|INTERNET, ACCESS_NETWORK_STATE, MODIFY_AUDIO_SETTINGS; AndroidX own signature receiver permission may remain; verify the final merged manifest/AAB using scripts/verify-android-permissions.js|
|Health|Not a health app / not applicable|
|Purchases|No in-app purchases or paid transactions|
|IARC|Answer each content question accurately; no violent, sexual, gambling, drug, or strong-language content|
|User interaction|No chat, user-generated sharing, or external child-accessible links|
|Privacy policy|Provide a hosted public policy URL and the parent-gated in-app policy|

Family compliance and Teacher Approved eligibility are reviewed by Google and cannot be guaranteed by this implementation.
