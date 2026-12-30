# Cozy Kitchen ♡

A mobile-first kitchen notebook and fridge organizer, with a little room for nutrition and health. Built with plain HTML, CSS and JavaScript. No accounts, paid services or card details are required.

## Why I Built Cozy Kitchen

Since coming to the US for my studies, I've been missing the friends I met during my undergraduate years. We're now spread across China, Malaysia, the UK, and the US.

I thought it would be fun to see what's in each other's fridges, share what we're cooking, and stay connected through the little things in our everyday lives.

Cozy Kitchen is a small personal project I started for fun, learning, and keeping in touch with friends. ♡

## Project status

The fridge, spending, recipes, nutrition and optional health management work locally in Simplified Chinese and English. Phase four adds optional friends and kitchen sharing using Supabase. The local kitchen remains available without an account.

## Phase four · Friends & Kitchen Sharing

Friends can exchange requests by ID, visit read-only shared fridge snapshots and leave Little Notes. Sharing is off by default. Only selected food names, appearance and placement are sent; medicine, prices, spending, nutrition and health records stay local. Database row-level security and restricted functions enforce access.

The hosted service needs a free Supabase project before friends can register. Follow the step-by-step [Chinese setup guide](第四阶段配置指南.md) to run `supabase/phase4.sql`, configure email authentication and fill in the public project URL and publishable key in `supabase-config.js`. Never commit a secret or service-role key.

The app publishes a one-way snapshot from the explicitly linked browser. A second device must confirm replacement of the shared snapshot. This release does not sync the full local kitchen or private records across devices. Signing out leaves sharing enabled until you turn it off in Settings.

Supabase’s built-in email delivery is restricted and rate-limited. Configure suitable SMTP for real users. Regional connectivity varies, especially in mainland China. Test from each friend’s network. GitHub Pages remains the static host.

The PostgreSQL permission checks in `supabase/permission-tests.mjs` can be run with `@electric-sql/pglite` installed in a development environment. They use simulated auth roles and do not replace testing a configured Supabase project.

## Deploy with GitHub Pages

In the repository’s **Settings → Pages**, select **Deploy from a branch**, then `main` and `/ (root)`. GitHub will show the published URL once deployment finishes. The static site works over HTTPS without Python. The optional USDA lookup requires the local adapter described below and is unavailable on GitHub Pages alone.

To publish later changes, commit and push to the same `main` branch. Pages will redeploy automatically. Browser storage is separate for each site origin, so export both backups in Settings before moving from localhost to the published site, then import them there. Updating the same published site normally keeps its browser data.

## Run locally

1. Open PowerShell in this folder.
2. Run `python serve.py`.
3. Open [http://localhost:8000](http://localhost:8000) in your browser.
4. Press Ctrl+C in PowerShell to stop the server.

Opening index.html directly also works for basic features, but offline installation requires a secure context (HTTPS or localhost).

## First-stage features

- Four refrigerated and two frozen shelves by default. Adjust shelf counts and swap the two sections.
- Add and rename external cabinets. Drag text stickers freely within shelves or between locations.
- Choose sticker colors, custom colors, size, weight and locally bundled Chinese fonts.
- Record quantities with units or remaining levels. Price and purchase date are optional checkboxes.
- Choose a saved green, purple, pink, cream or dark theme.
- A light blue theme and matching illustrations are also available.
- Record prices in USD, CNY, GBP or MYR. The default display currency is USD.
- Historical reference rates are fetched from [Frankfurter](https://frankfurter.dev/) without an API key and saved locally. Missing rates can be entered manually. Existing prices require currency confirmation.
- Export or import a JSON backup. Import replaces the current data after confirmation.
- Data stays in the current browser. Clearing browser data can erase it.
- Older version-one backups are migrated when loaded or imported.

## Fonts

The bundled fonts are available under the licenses included in `fonts/`. Sources are [LXGW WenKai](https://github.com/lxgw/LxgwWenKai), [Ma Shan Zheng](https://github.com/google/fonts/tree/main/ofl/mashanzheng) and [ZCOOL KuaiLe](https://github.com/google/fonts/tree/main/ofl/zcoolkuaile). Fonts are loaded from the site as needed. The Kai font is comparatively large on first use.

Additional fonts are [Caveat](https://github.com/google/fonts/tree/main/ofl/caveat), [Zhi Mang Xing](https://github.com/google/fonts/tree/main/ofl/zhimangxing) and [ZCOOL XiaoWei](https://github.com/google/fonts/tree/main/ofl/zcoolxiaowei). Their licenses are included in `fonts/`.

The English handwriting options also use [Patrick Hand](https://github.com/google/fonts/tree/main/ofl/patrickhand), [Kalam](https://github.com/google/fonts/tree/main/ofl/kalam) and [Dancing Script](https://github.com/google/fonts/tree/main/ofl/dancingscript). Appearance preferences are stored separately from food and price records.

## Checks

Run `node tests.js` to check the data logic and migration. This does not simulate real touch gestures.

## Phase two

The bottom navigation separates the fridge, spending, recipes, nutrition, health and settings. Fresh foods receive editable suggested dates. Packaged foods and medicines use optional manual dates. Frozen meat and vegetables can show a 21-day reminder, which can be disabled per item. Monthly spending uses saved currency snapshots and excludes undated records from monthly totals.

See [第二阶段测试指南.md](第二阶段测试指南.md) for the step-by-step checks.

## Install on a phone

Once hosted over HTTPS, open the site in your phone browser. On iPhone, use Safari's Share menu and Add to Home Screen. On Android, look for Install app or Add to Home screen in the browser menu. Availability depends on the browser.

Settings also includes an install button when the browser offers an installation prompt. The installed app opens in standalone mode with a custom fridge icon. The service worker caches the app shell for offline visits after the first successful load. Online-only features still need a connection. Home-screen installation does not sync data between devices.

The 192 px, 512 px, maskable and Apple touch icons can be regenerated on Windows with `./make-icons.ps1`.

## Publishing

GitHub Pages can host the static interface. USDA lookup additionally needs a same-origin server-side adapter. GitHub Pages cannot run Python or store a secret for the browser. Local estimates and manual editing work without the adapter.

## Project plan

See [项目说明.md](项目说明.md) for the original phased plan.

## Nutrition and health

The fridge and spending pages remain independent. The recipe page has a spiral notebook appearance and an editable nutrition calculator. Local rules provide approximate ingredient weights and per-100 g values. Unknown ingredients require manual values. No AI service is enabled by default.

The Nutrition page records meals and daily totals, including vegetables and fruit when classified. Select a recipe and enter servings or a percentage of the whole dish. Inventory is deducted only after the confirmation screen. Personal records, goals, weight and exercise logs are stored in a separate local browser key. Export both the regular backup and the personal backup in Settings to preserve everything. Existing legacy meal records remain readable.

Health Management is optional and can be hidden in Settings. Hiding it does not delete or protect records from other people using the same browser. No accounts or server synchronization are included. Adult BMI is a screening reference. Maintenance energy and exercise energy are estimates, and the app does not automatically adjust goals or exercise tasks.

## Optional nutrition integrations

USDA FoodData Central lookup uses the local Python adapter in `serve.py`. Obtain a free key from the [FoodData Central API guide](https://fdc.nal.usda.gov/api-guide/). In PowerShell, set the environment variable and start the server:

```powershell
$env:USDA_API_KEY = "your-key"
python serve.py
```

Open http://localhost:8000 and check USDA service status in Settings. The key is read by the server and is never included in browser code or backups. Restart the server after changing it. Without a key, local estimates and manual editing remain available. Search returns candidates from Foundation, SR Legacy, Survey and Branded foods. Selecting one fetches its full details and calculates from the entered weight. Manual values are retained unless you confirm replacement.

The included server is intended for local use. A public deployment needs a separately hosted, appropriately configured same-origin adapter. Do not place the key in static files. The free USDA service has request limits.

Run `node usda-tests.js` for isolated search, detail, conversion, save, manual-value and reward checks. To test against your running configured server, set `USDA_TEST_URL` to its base URL before running the same command. These tests use in-memory records, not browser history.

The interface language is saved locally in Settings. User-entered text is retained in its original language. Daily rewards can be disabled separately from their optional sound. Rewards require logged breakfast, lunch and dinner and a complete calorie estimate within a reasonable range of a personal target. They do not penalize higher intake.

An optional user-configured AI endpoint can be entered in Settings for the current session. Use HTTPS or a local HTTP endpoint. No request is sent until the user presses the AI button. Only the recipe material strings are sent in a JSON POST body.

```json
{"materials":["苹果半个","盐适量"]}
```

The endpoint must return one item per input in the same order. All numeric values must be nonnegative. Nutrients are per 100 g and grams are the estimated total weight of that ingredient.

```json
{"items":[{"grams":91,"kcal":52,"protein":0.3,"carbs":13.8,"fat":0.2},{"grams":2,"kcal":0,"protein":0,"carbs":0,"fat":0}]}
```

The endpoint must permit requests from the website origin. Use an endpoint you control and consider its privacy and cost terms. The app does not provide or require a paid AI account. Without a configured endpoint, local estimates and manual editing remain available.

Reference methods include [CDC adult BMI categories](https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html), [Mifflin et al. resting energy equation](https://pubmed.ncbi.nlm.nih.gov/2305711/) and the [Compendium of Physical Activities](https://pacompendium.com/conditioning-exercise/). The adult BMI and maintenance estimates are shown only when age is at least 20 and the required inputs are available.

See [营养与健康测试指南.md](营养与健康测试指南.md) for manual checks.

## Local content translations

The app uses a small, offline dictionary and exact common phrases for Chinese and English. It does not run an AI model or send recipe and food text to a translation service. Unknown text remains in its original language until you enter a translation. Edit food names, shelf and cabinet names, or open a recipe's content translation section to edit the other language. Ingredient notes have their own editable translations. Regeneration asks before replacing manual translations.

The default recipe is steamed yellow croaker / pomfret, with separately saved Chinese and English versions. Previously saved chicken recipes remain in the user's records. See [内容翻译说明.md](内容翻译说明.md) for the model assessment and manual checks. Run `node translation-tests.js` to check local translation and migration behavior.
