# DevOps Master Academy

تطبيق موبايل وويب لتعلم IT و DevOps من الصفر، باللهجة المصرية والمصطلحات بالإنجليزي. مبني بـ React Native و Expo SDK 58 و TypeScript، وبيشتغل من غير إنترنت ما عدا الفيديوهات.

**الموقع:** <https://abdallarabee94.github.io/devops-master-academy/>

**أول مرة؟** افتح [docs/01-run-on-phone.md](docs/01-run-on-phone.md) وامشي خطوة خطوة.

| عاوز | افتح |
|---|---|
| تشغل التطبيق على موبايلك بـ Expo Go | [docs/01-run-on-phone.md](docs/01-run-on-phone.md) |
| تشغله على اللاب توب أو تنشره كموقع | [docs/06-web.md](docs/06-web.md) |
| تعمل ملف APK | [docs/02-apk.md](docs/02-apk.md) |
| تضيف درس أو سؤال أو فيديو | [docs/03-add-content.md](docs/03-add-content.md) |
| تعرف إيه خلص وإيه فاضل | [docs/04-progress.md](docs/04-progress.md) |
| تعرف إيه مجاني وإيه بفلوس | [docs/05-costs.md](docs/05-costs.md) |

## المجلدات

- `content/` الدروس والأسئلة والفيديوهات، ملفات YAML سهلة التعديل.
- `src/app/` الشاشات. كل ملف شاشة.
- `src/domain/` القواعد: حساب التقدم، والترتيب المقترح، والاختبارات، وتحديد المستوى.
- `src/db/` قاعدة البيانات SQLite على الموبايل.
- `src/ui/` الأشكال المشتركة والألوان.
- `scripts/build-content.ts` بيراجع المحتوى ويحوله لملف التطبيق بيقراه.
- `android-shell/` غلاف الـ APK. مفتاح التوقيع مش هنا ومينفعش يترفع.
- `tests/` الاختبارات الأوتوماتيك.

## أوامر المشروع

شغلها من **PowerShell** جوه مجلد المشروع:

```powershell
npm install        # مرة واحدة، أو بعد أي تحديث للمكتبات
npm start          # يشغل السيرفر ويطلع QR
npm run web        # يفتحه في المتصفح
npm run build:web  # يعمل ملفات الموقع في web-build
npm run content    # بعد أي تعديل في content
npm run check      # يراجع المحتوى والكود ويشغل الاختبارات
```

لو PowerShell قالك `running scripts is disabled`، شوف الحل في [دليل التشغيل](docs/01-run-on-phone.md#مشاكل-وحلولها).
