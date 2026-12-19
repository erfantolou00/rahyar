# نقشهٔ وابستگی مهندسی

این نقشه از کد و migrationهای موجود استخراج شده است، نه از پایگاه و ترافیک زنده. قبل از تغییر Next.js راهنمای مرتبط در `node_modules/next/dist/docs/` خوانده شود.

## مسیر داده و UI

| ورودی | مسیر وابستگی و خروجی |
| --- | --- |
| خانه | `app/(dashboard)/page.tsx` ← `queries.loadBook`، دارایی، قیمت، تخصیص، تراکنش، هشدار و `portfolio_snapshots` ← `buildPortfolio` و `basketFromAssets` ← `overview/live` و `overview/view`؛ نوشتن background برای snapshot و هشدار تخصیص |
| سبد و جزئیات | `basket/page.tsx` → `basket-board` و dialogها → `basket/actions.ts`؛ حساب، ایجاد، فروش، انتقال، اصلاح میانگین؛ نمودار و بنیادی از API بارگذاری می‌شوند |
| تراکنش | `transactions/actions.ts` و اکشن‌های سبد → RPC `post_transaction` → حساب‌ها، موقعیت‌ها، تراکنش‌ها و همگام‌سازی دارایی؛ `adjust_average` مسیر جداگانه دارد |
| تخصیص | `allocations/actions.ts` → `replace_allocation`؛ `buildPortfolio` و `allocation-alerts` → هشدار |
| گزارش | `reports/actions.ts` → `publish-weekly`/`publish-fis` → `reports`؛ `fis-observe`، `fis`، صورت کدال/رهاورد و برگهٔ دستی؛ نمایش report view و API فهرست |
| قیمت و تاریخچه | cron یا درخواست همگام‌سازی → `prices/refresh`, feeds و منابع → `prices`, `price_days`, `latest_prices` → سبد، نمودار، snapshot و گزارش؛ `holding` chart/growth API |
| اعلان | هشدار و فرکانس → `notify/dispatch` → web-push و بله؛ `settings`, `alert_frequencies`, `push_subscriptions` |
| گفتگو | `chat-thread` → `/api/chat` و history → `lib/ai`، حقایق دفتر/گزارش، GapGPT و `chat_logs`؛ تفسیر گزارش API مجزاست |
| آفلاین | `pwa-register`, `public/sw.js`, `offline.html`, `lib/pwa/offline-prices.ts` و manifest؛ نباید با حذف صفحهٔ قیمت شکسته شود |

## API و زمان‌بند

APIهای کاربر: `basket`, `basket/fundamentals`, `portfolio`, `codal/[symbol]`, `holdings/[id]/chart`, `holdings/[id]/growth`, `prices/sync`, `reports/list`, `reports/interpret`, `chat`, `chat/history`, `push/subscribe`؛ `health` عمومی است. روش‌های دقیق در فایل routeها هستند. این فهرست ادعای نبود مصرف بیرونی نیست.

پنج مسیر cron در `vercel.json`: قیمت در بازه‌های متعدد روز بازار و عصر، کدال روزانه، گزارش هفتگی جمعه، ماکرو دوشنبه و بستن دفتر روزانه. زمان‌ها UTC هستند. احراز راز در `lib/cron/auth.ts` و routeها بررسی شود. هم‌زمانی cron و نوشتن deferred صفحهٔ خانه هنگام بررسی idempotency مهم است.

cron گزارش هفتگی همچنین `resetPriceHistory` را فراخوانی می‌کند؛ تابع SQL و شرایط اجرا باید پیش از هر تغییر گزارش یا تاریخچه بررسی شوند. این وابستگی به‌تنهایی به معنی بی‌خطر بودن حذف تاریخچه نیست.

منابع خارجی شامل TSETMC، رهاورد، TGJU، Nobitex، Binance، CoinGecko، Gold API، کدال، FRED، GapGPT و Bale و سرویس web push هستند. قرارداد شکل داده، محدودیت زمان، fallback مجاز، نرخ ارز و تازگی روی نتیجه اثر دارند؛ منبع بنیادی انتخاب‌شده نباید بی‌صدا عوض شود.

## پایگاه و امنیت

موجودی تعریف‌شده در migrationها: `assets`, `accounts`, `positions`, `transactions`, `trades` قدیمی، `prices`, `price_days`, view `latest_prices`, `price_feeds`, `allocations`, `alerts`, `settings`, `alert_frequencies`, `push_subscriptions`, `reports`, `chat_logs`, `stock_fundamentals`, `stock_periods`, `stock_monthly`, `stock_scores`, `macro_indicators`, `portfolio_snapshots`, `holding_snapshots`. migrationها همچنین enumها، indexها، policyها و triggerهای مالکیت، دفتر و تاریخچه دارند.

RPCهای مهم `post_transaction`, `adjust_average`, `replace_allocation`, `reset_price_history` و توابع خصوصی وابسته‌اند. مجوز reset محدود به service role است. migration دفتر دادهٔ `trades` را به دفتر منتقل و triggerهای قدیمی را غیرفعال می‌کند؛ وجود جدول قدیمی مجوز حذف آن نیست. تغییر DB نیازمند migration جدید، به‌روزرسانی نوع‌ها، بررسی داده، backup، rollback و آزمون policy است. وضعیت اعمال migrationها در محیط واقعی تأیید نشده است.

`proxy.ts` و `lib/supabase/proxy.ts` جلسه را در دروازه تازه می‌کنند؛ `lib/supabase/auth.ts` ادعاها، ایمیل مجاز و MFA را برای عملیات محافظت‌شده بررسی می‌کند. `service.ts` و `background.ts` مرز مجوز بالاتر دارند. تنظیمات signup در `supabase/config.toml` فقط محلی است.

## هم‌پوشانی و پوشش

`buildPortfolio` و `buildBasket` دو نمای محاسباتی مرتبط دارند؛ خانه هر دو را می‌سازد و snapshot از جمع سبد می‌آید. تفاوت قیمت، cost fallback، تخصیص و P/L باید با fixture مشترک سنجیده شود؛ تکرار ظاهری به معنی قابل ادغام بودن نیست. `assets.quantity` و `positions.quantity` دو نمایش وابسته به هم‌اند، نه دو دارایی قابل جمع. `prices` و `price_days` و `latest_prices` نیز داده‌های تاریخی/خلاصه با نقش متفاوت‌اند.

آزمون‌های موجود شامل ledger، trades، portfolio، snapshots، history، allocation، FIS، parsing، قیمت، اعلان و PWA هستند. پوشش موردنیاز: اجرای SQL واقعی `post_transaction`/`adjust_average` و انتقال/تکرار، RLS و MFA، تطبیق قبل/بعد snapshot و عملکرد با جریان نقدی، منابع ناقص و stale، و گردش مرورگر. وجود آزمون واحد اثبات درستی RPC یا تنظیم production نیست.

## الحاقیهٔ Phase 0 — ۱۹ دسامبر ۲۰۲۶

این الحاقیه نتیجهٔ ممیزی مستقیم working tree است. تغییرات ثبت‌نشده باید حفظ شوند و این سند مجوز اجرای Phase 1 نیست.

- ناوبری پنج‌گانهٔ خانه، دارایی‌ها، تحلیل، هشدارها و تنظیمات در `components/dashboard-nav.tsx` پیاده شده و `/assets` به `/basket` redirect می‌شود؛ این بخش با جهت جدید هم‌راستاست.
- `personal_wealth_items`، `WealthSummaryPanel`، `PersonalWealthItems` و `summarizeWealth` یک مسیر مستقل برای دارایی شخصی، طلب و بدهی ساخته‌اند و `netWorth` را در خانه و سبد نمایش می‌دهند؛ این بخش با یک دامنهٔ واحد تعارض دارد و باید در Phase 1 اصلاح شود.
- `loan` هنوز در enum پایگاه، انواع TypeScript، برچسب‌ها، allocation، portfolio، prices، alerts و weekly وجود دارد. فرم‌ها و برخی خروجی‌ها آن را پنهان می‌کنند، اما داده و کد سازگاری تاریخی حذف نشده است.
- safe to retain: ledger، `post_transaction`، `adjust_average`، انتقال‌ها، snapshot، FIS، کدال/رهاورد، احراز هویت و RLS.
- requires investigation: تعداد و معنای رکوردهای وام، وضعیت migration `20261219010000_personal_wealth_items.sql`، مصرف APIهای portfolio/basket و پوشش `real_estate` در snapshot.
- در Phase 0 reset، حذف migration/enum/رکورد وام، تغییر schema و بازنویسی محاسبات مالی انجام نمی‌شود.
