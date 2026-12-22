# تشغيل التطبيق على موبايلك بـ Expo Go

الجهاز: Windows 11. الموبايل: Android. مش محتاج خبرة، ومفيش حاجة هنا بفلوس.

**الفكرة:** الكود على الكمبيوتر، والكمبيوتر بيبعته للموبايل عن طريق الواي فاي. تطبيق اسمه **Expo Go** على الموبايل بيستقبله ويشغله.

> كل الأوامر هنا في **PowerShell على Windows**، مش في Ubuntu. السبب إن WSL بيبقى ليه شبكة لوحده جوه الجهاز، والموبايل غالبًا مش بيقدر يوصلها. لو عاوز تشغله من Ubuntu، شوف آخر الصفحة.

## 1. سطب Node.js (مرة واحدة)

1. دوس زرار Windows، اكتب `PowerShell`، وافتحه.
2. اكتب:

```powershell
winget install OpenJS.NodeJS.LTS
```

3. لو winget مش موجود، نزل نسخة LTS من موقع nodejs.org وسطبها بالاختيارات العادية.
4. **اقفل PowerShell وافتحه من جديد**، وبعدها اتأكد:

```powershell
node -v
npm -v
```

لازم `node -v` يطلع `v22.13` أو أحدث، أو `v24.3` أو أحدث.

## 2. حط المشروع في مكان سهل

1. فك ضغط الملف: كليك يمين، وبعدها **Extract All**.
2. انقل مجلد `devops-academy` للمسار `C:\devops-academy`.

متحطوش جوه OneDrive أو في مسار فيه عربي. ده بيعمل مشاكل غريبة.

## 3. نزل مكتبات المشروع (مرة واحدة)

في PowerShell:

```powershell
cd C:\devops-academy
npm install
```

هتاخد كام دقيقة حسب النت. تحذيرات `warn` عادية. المهم في الآخر مفيش سطور `npm error`.

## 4. سطب Expo Go على الموبايل

من Google Play ابحث عن **Expo Go** وسطبه.

المشروع على **Expo SDK 58**. نسخة Google Play بتدعم آخر SDK بس. لو فتحت المشروع وقالك إن الإصدار مش متوافق، افتح `expo.dev/go` من متصفح الموبايل، واختار SDK 58 و Android device، وسطب الملف اللي هينزل.

## 5. شغل

1. الموبايل والكمبيوتر على **نفس الواي فاي**.
2. في PowerShell:

```powershell
cd C:\devops-academy
npm start
```

3. أول مرة Windows Defender هيسأل عن Node.js. علم على **Private networks** ودوس **Allow access**.
4. هيظهر QR كبير. افتح **Expo Go** ودوس **Scan QR code** ووجهه عليه.
5. أول فتحة بتاخد وقت أطول شوية. بعدها هتشوف شاشة الترحيب.

سيب نافذة PowerShell مفتوحة وأنت بتستخدم التطبيق. للقفل: `Ctrl+C`.

## 6. اتأكد إن كله شغال

- [ ] شاشة الترحيب بالعربي ومن اليمين للشمال.
- [ ] ابدأ من أول درس، ودوس "قريت الدرس وفهمته".
- [ ] افتح تبويب الفيديو وشغل واحد.
- [ ] حل الاختبار وشوف الدرجة.
- [ ] اقفل Expo Go خالص وافتح المشروع تاني. تقدمك المفروض موجود.
- [ ] من المزيد، الإعدادات: جرب الوضع الغامق، واحفظ نسخة احتياطية.

لو حاجة منهم مش شغالة، ابعت لي صورة الشاشة وأنهي خطوة.

## التحديث لما تيجي نسخة جديدة

1. من التطبيق: **المزيد، الإعدادات، احفظ نسخة احتياطية**. للأمان بس.
2. اقفل السيرفر بـ `Ctrl+C`.
3. فك الضغط الجديد فوق `C:\devops-academy` ووافق على الاستبدال.
4. شغل `npm install` وبعدها `npm start`.

تقدمك محفوظ على الموبايل مش في مجلد المشروع، فمش بيتأثر. بس لو مسحت Expo Go نفسه، التقدم بيروح، وهنا بتحتاج النسخة الاحتياطية.

## مشاكل وحلولها

**`npm.ps1 cannot be loaded because running scripts is disabled`**
Windows مانع السكريبتات. أسهل حل من غير تغيير إعدادات: اكتب `npm.cmd` بدل `npm`، يعني `npm.cmd install` و `npm.cmd start`.

**`node is not recognized`**
اقفل PowerShell وافتحه من جديد. لو لسه، أعد خطوة 1.

**الموبايل بيقف على التحميل أو بيقول مش قادر يوصل**

1. اتأكد إن الاتنين على نفس الشبكة، ومش على شبكة Guest، ومفيش VPN شغال على أي واحد فيهم.
2. في Windows: Settings، وبعدها Network & internet، وبعدها خصائص الواي فاي، واختار **Private network**.
3. لو رفضت سؤال الـ Firewall قبل كده: ابحث عن **Allow an app through Windows Firewall**، وعلم على Node.js في عمود Private.
4. لو لسه، استخدم **Tunnel**، بيعدي من الإنترنت بدل الواي فاي، وأبطأ شوية:

```powershell
npx expo login
npx expo start --tunnel
```

من SDK 58 الـ Tunnel محتاج حساب Expo مجاني، بتعمله بنفسك من موقعهم. لو مش عاوز حساب، جرب `npx expo start --tunnel ngrok` ووافق لما يطلب يسطب أداة ngrok.

**`Project is incompatible with this version of Expo Go`**
ارجع لخطوة 4.

**شاشة حمرا أو شكل قديم**
في نافذة PowerShell دوس `r` لإعادة التحميل. لو لسه، اقفل بـ `Ctrl+C` وشغل `npx expo start --clear`.

**الفيديو مش شغال جوه التطبيق**
محتاج إنترنت. ولو صاحب الفيديو مانع العرض بره YouTube، دوس "افتح في YouTube".

## لو عاوز تشغله من Ubuntu (WSL)

محتاج إعداد زيادة عشان الموبايل يوصل، واختار طريقة واحدة:

- **Mirrored networking:** في Windows اعمل ملف `C:\Users\اسمك\.wslconfig` فيه السطرين دول، وبعدها من PowerShell شغل `wsl --shutdown`:

```ini
[wsl2]
networkingMode=mirrored
```

- **أو Tunnel** زي ما فوق، بس من Ubuntu.

وحط المشروع في `~/devops-academy` جوه Ubuntu مش في `/mnt/c`، وشغل `npm install` من هناك. متستخدمش نفس مجلد `node_modules` من Windows ومن Ubuntu.
