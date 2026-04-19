
# 🎓 Parcoursup Explorer

Web application allowing high school students to search for Parcoursup programs, view detailed statistics, and compare multiple programs to estimate their chances of admission.

**🛠️ Stack:** RiotJS 9 · OpenData API · Leaflet / OpenStreetMap · Charts.css

Here it is : https://dwarves.iut-fbleau.fr/~eliot/parcoursup/

---

## 🏗️ Architecture

```text
.
├── components/
│   ├── app.riot                # Root component, router, comparator badge
│   ├── ui/
│   │   ├── ps-card.riot        # Program summary card
│   │   └── ps-map.riot         # Leaflet map with markers
│   └── views/
│       ├── view-search.riot    # Search view + list + map
│       ├── view-formation.riot # Program detail view
│       └── view-comparator.riot # Comparison view + admission estimator
├── js/
│   ├── api.js                  # OpenData API service + model normalization
│   ├── store.js               # Global store (observable) + localStorage persistence
│   └── main.js                # Entry point: compiles Riot, injects api/store, mounts <app>
├── css/
│   └── main.css               # Reset + global CSS variables
└── index.html                # Single HTML page (SPA)
````

---

## 🧩 Components

### `<app>`

**🎯 Role:** Root component. Handles SPA routing, navigation bar, and footer. Displays a badge with the number of programs in the comparator.

**Props:** none

**Internal state:**

* `view`: active view (`'search' | 'formation' | 'compare'`)
* `formationId`: identifier extracted from the URL
* `compCount`: number of programs in the comparator

**Key functions:**

* `parseRoute()` — parses `window.location.pathname` to determine the current view and `formationId`
* `_onClick` (global handler) — intercepts all clicks on `<a>` via `composedPath()` to navigate without reload (`history.pushState` + `parseRoute`). Ignores external links and `target="_blank"`.

**Communication:** Subscribes to the `store` to update the badge. Listens to `popstate` to handle the browser Back button.

---

### `<view-search>`

**🎯 Role:** Main search view. Displays a search form, result list as a table, and a `<ps-map>` side by side.

**Props:** none (route `/` or `/search`)

**Internal state:**

* `keyword`: search field value
* `results`: array of normalized programs
* `total`: total number of results (for pagination)
* `page`: current page
* `sortField` / `sortDir`: active client-side sorting
* `isLoading`: boolean used to disable the button
* `hasSearched`: used to display the "no results" message

**Key functions:**

* `handleSearch()` — submits the search and resets page to 1
* `loadPage(page)` — loads a page using API offset (`(page-1) * 20`)
* `paginationItems()` — generates pagination buttons with ellipses (`[1, '...', 4, 5, 6, '...', 20]`)
* `sortBy(field)` / `sortedResults()` — local sorting of the 20 current page results (not global sorting)
* `toggleComp(f)` — adds/removes a program from the comparator via the store

**Communication:** Calls `apiService.searchFormations()`. Reads/writes to the `store` for the comparator. Passes results to `<ps-map>`.

---

### `<view-formation>`

**🎯 Role:** Program detail view. Displays main KPIs, admitted student profile (gender, baccalaureate track, honors, geography) via Charts.css, and multi-year history of access rate and honors.

**Props:**

* `formationid` (string): `cod_aff_form` identifier extracted from the URL by the router

**Internal state:**

* `formation`: normalized Program object
* `history`: array of normalized programs (one per year, from 2020 to today)
* `isLoading`: boolean

**Key functions:**

* `bacBars()` — prepares data for the "Baccalaureate Track" chart; calculates the "Others" % by difference (`100 - gen - tech - pro`) if absent from the API
* `mentionSize(h, key)` — normalizes an honors value by the real total of declared honors for year `h` (for stacked chart)
* `hasHistoryTxAcces()` / `hasHistoryMentions()` — guards preventing display of an empty chart when all values are `null`
* `moyenneBac` — calculated in `normalizeFormation` using honors with estimated threshold grades (P=11, AB=13, B=15, TB=17, TBF=19)

**Communication:** Calls `apiService.getFormationDetails()` then `apiService.getFormationHistory()`. Interacts with the `store` for the "Add to comparator" button.

---

### `<view-comparator>`

**🎯 Role:** Side-by-side comparison view for up to 4 programs. Includes an admission chance estimator based on baccalaureate track and student average grade. User profile is persisted in `localStorage`.

**Props:** none (route `/compare`)

**Internal state:**

* `formations`: comparator program list (synced with store)
* `serie`: `'general' | 'techno' | 'pro'`
* `moyenne`: number between 0 and 20
* `sortField`: `'txAcces' | 'capacite' | 'alpha'`

**Key functions:**

* `groupedFormations()` — organizes programs into groups by category (`fili`) then specialty, sorted using a predefined pedagogical order (`CAT_ORDER`: CPGE, BUT, BTS, Licence Pro…). Unknown categories are placed last.
* `_sortedFormations(formations)` — sorts inside a group. For `txAcces`, ascending order (least selective programs first); `null` values are placed last.
* `getChances(f)` — delegates to `apiService.estimateChances()` using current profile; recalculated whenever grade or track changes without network request.
* `loadProfil()` / `saveProfil()` — persistence of user profile in `localStorage` (key `ps-explorer-profil`), separate from comparator.

**Communication:** Reads and listens to the `store`. Calls `apiService.estimateChances()` for each displayed program.

---

### `<ps-card>`

**🎯 Role:** Program summary card. Displays category, institution, city, access rate, capacity. Contains a "Compare" / "Remove" button interacting with the store.

**Props:**

* `formation` (Object): normalized Program object

**Internal state:**

* `inComparator`: boolean (reactive via `store.subscribe`)

**Communication:** Reads/writes to the `store` for the comparator. Generates a link to `/formation/:id`.

---

### `<ps-map>`

**🎯 Role:** Interactive Leaflet map displaying markers for each program. Automatically adjusts zoom to include all points. Each marker has a popup with a link to the detail page.

**Props:**

* `formations` (Array): array of normalized programs

**Internal state:** `map` (Leaflet instance), `markers` (current marker array), `mapId` (randomly generated unique DOM identifier to support multiple simultaneous instances)

**Key functions:**

* `updateMarkers()` — removes all existing markers then recreates those of current programs. Handles two coordinate formats: `{ lat, lon }` and GeoJSON `{ coordinates: [lon, lat] }`. Calls `fitBounds` with 40px padding and max zoom of 13.

**Communication:** None — purely visual component. Updates automatically via `onUpdated` when parent re-renders.

---

## 🌐 API Service (`js/api.js`)

Encapsulates calls to the Parcoursup OpenData API v2.1 (Opendatasoft).

| Method                                       | Description                                                                                                                                                                              |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `searchFormations(keyword, limit, offset)`   | Keyword search with pagination. Builds a `WHERE … like '%word%'` filter on 5 fields (program name, specialty, category, institution, city), joined by `AND` if multiple words.           |
| `getFormationDetails(formationId)`           | Retrieves one program by its `cod_aff_form` (limit 1).                                                                                                                                   |
| `getFormationHistory(formation)`             | Launches **6 parallel queries** on datasets 2020–2024 + current year, removes duplicates by year, sorts chronologically.                                                                 |
| `estimateChances(formation, serie, moyenne)` | Applies a coefficient to `txAcces` according to average grade (×0.3 to ×1.5) to estimate chances. Returns `{ pct, label, color }`.                                                       |
| `normalizeFormation(raw)`                    | Maps raw API fields to the Program model. Handles field name variations across years (ex: `taux_acces_ens` vs `taux_adm_psup`). Calculates `moyenneBac` and `selectivite` from raw data. |

### 📦 Normalized Program Model

```js
{
  id, etablissementId,
  filiere, etablissement, ville, departement, region, academie,
  lienParcoursup, coordonnees, annee,
  capacite, nbVoeux,
  admission: { nbAdmis, nbPropositions, rangDernierAppele, txAcces, pctFilles },
  phaseComplementaire: { nbAdmis, nbVoeux },
  profilBacGeneral: { nb, nbAdmis, pct },
  profilBacTechno:  { nb, nbAdmis, pct },
  profilBacPro:     { nb, nbAdmis, pct },
  mentions: { sansMention, assezBien, bien, tresBien, tresBienFelicitations },
  selectivite,   // 'selective' | 'very selective' | 'non-selective'
  _raw           // original raw record
}
```

---

## 🗄️ Store (`js/store.js`)

Global singleton store, custom Observable pattern (no external dependency). A `Set` of callbacks is notified on each mutation.

```js
store.comparator              // Array<Program> — read
store.addToComparator(f)      // → boolean (false if already present or > 4)
store.removeFromComparator(id)
store.clearComparator()
store.isInComparator(id)      // → boolean
store.subscribe(fn)           // → unsubscribe function
```

**🔄 Inter-component communication:** All components displaying comparator state (nav badge, "Compare" buttons, comparator view) subscribe via `store.subscribe()` and unsubscribe in `onUnmounted()`.

**💾 Persistence:** Comparator is saved in `localStorage` under `ps-explorer-comparator`. User profile (track + average) is persisted separately under `ps-explorer-profil` by `<view-comparator>`.

---

## 🛣️ Routes

| URL              | View                                  |
| ---------------- | ------------------------------------- |
| `/` or `/search` | `<view-search>`                       |
| `/formation/:id` | `<view-formation formation-id=":id">` |
| `/compare`       | `<view-comparator>`                   |

Apache URL rewriting (`.htaccess`) must redirect all routes to `index.html`:

```apache
RewriteEngine On
RewriteBase /~eliot/parcoursup/
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^ index.html [L]
```
