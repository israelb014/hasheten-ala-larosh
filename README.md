# השתן עלה לראש

אפליקציית מדבקות לגמילה מחיתולים. אחרי כל פיפי או קקי בשירותים הילד לוחץ בעצמו על כפתור ענק, מקבל חגיגה ומדבקה, ואוסף מדבקות עד לפרס.

- **בדפדפן (אפשר להתקין כאפליקציה):** https://israelb014.github.io/hasheten-ala-larosh/
- **אנדרואיד:** https://github.com/israelb014/hasheten-ala-larosh/releases/latest/download/hasheten-ala-larosh.apk
- **Windows ו-Linux:** בעמוד https://github.com/israelb014/hasheten-ala-larosh/releases/latest

## מה יש בפנים

- מסכי ילד: פתיחה, בית, חגיגה, לוח מדבקות, פרס, תזכורת. 47 מדבקות מקוריות.
- אזור הורים: לחיצה ארוכה של 3 שניות על המנעול. יומן, תצוגה שבועית לפי שעות, הגדרות, גיבוי ושחזור.
- תזכורות "בוא ננסה לשבת", בלי תזכורות בשעות השקט.
- שבת וחג: מהדלקת נרות ועד צאת הכוכבים האפליקציה שקטה לגמרי ומציגה רק מסך "שבת שלום". הזמנים מחושבים במכשיר עצמו לפי רמלה.
- פרטיות: בלי חשבונות, בלי פרסומות, בלי מעקב. כל המידע נשמר במכשיר בלבד. הפנייה היחידה לרשת היא בדיקת גרסה חדשה.

## פיתוח

```
npm install
npm run dev
npm test
npm run build
```

בדיקות מסך (כשהשרת של `npm run dev` רץ):

```
npm run shots
```

בדיקת קצה-לקצה על הגרסה הבנויה:

```
npx vite preview --port 4317
node scripts/e2e.mjs http://localhost:4317/
```

## שחרור גרסה

1. לעדכן את `version` בקובץ `package.json`.
2. ליצור תג באותו מספר ולדחוף אותו:

```
git tag v1.0.1
git push origin main v1.0.1
```

התהליך ב-GitHub Actions מריץ בדיקות, בונה את האתר, ה-APK החתום, קובצי ה-exe וה-AppImage, מעלה את האתר ל-GitHub Pages ומצרף את הקבצים ל-Release.

ההחלטות שהתקבלו בדרך מתועדות בקובץ [DECISIONS.md](DECISIONS.md).
