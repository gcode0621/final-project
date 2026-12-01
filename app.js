// ============================================================
//  Database final project viewer
//  You do not need to edit this file. Your settings go in
//  config.js, and your queries live in Supabase as views.
//
//  What this file does:
//    1. Reads your settings from config.js.
//    2. Asks Supabase for the rows of each view, by name.
//    3. Shows the rows as a table you can sort and search.
// ============================================================

// ---------- The questions for each scenario -----------------
// "view" must match the name of the view you created in Supabase.

const SCENARIOS = {
  airline: {
    name: "FlyHigh Airlines",
    questions: [
      { view: "route_popularity", title: "Route popularity",
        question: "Which three routes have the most bookings?",
        returns: "One row per route: origin city, destination city, number of bookings." },
      { view: "frequent_flyers", title: "Frequent flyers",
        question: "Who are the five most frequent flyers, and what tier is each?",
        returns: "One row per passenger: name, frequent flyer tier, flights flown, total fares paid." },
      { view: "flight_occupancy", title: "Flight occupancy",
        question: "Which flight was the fullest, and which was the emptiest?",
        returns: "One row per flight: flight number, departure date, aircraft model, seats booked, total seats, occupancy %." },
      { view: "revenue_by_class", title: "Revenue by class",
        question: "What share of total revenue comes from Business and First combined?",
        returns: "One row per seat class: bookings, total revenue, average fare." },
      { view: "monthly_bookings", title: "Monthly bookings",
        question: "In which month were the most bookings made?",
        returns: "One row per booking month: bookings made, revenue." },
      { view: "airport_traffic", title: "Airport traffic",
        question: "Which airport is busiest overall, and which airports only receive flights?",
        returns: "One row per airport: city, departing passengers, arriving passengers, total." },
      { view: "tier_behavior", title: "Tier behavior",
        question: "Do higher tiers book more often per person? Which tier cancels most?",
        returns: "One row per tier: passengers, bookings, bookings per passenger, cancellation %, no-show %." },
      { view: "aircraft_performance", title: "Aircraft performance",
        question: "Which aircraft model earns the most per flight?",
        returns: "One row per aircraft model: flights operated, passengers carried, revenue, average revenue per flight." },
    ],
    stretch: { view: "top_route_per_origin", title: "Top route per origin",
      question: "What is the most-booked destination from each origin city?",
      returns: "One row per origin city, found with a window function such as RANK()." },
  },

  ecommerce: {
    name: "OnlineShop",
    questions: [
      { view: "top_products", title: "Top products",
        question: "Which five products sold the most units? Is the top seller by units also the top by revenue?",
        returns: "One row per product: name, category, units sold, revenue." },
      { view: "category_revenue", title: "Category revenue",
        question: "Which category brings in the most revenue, and what share of the total is it?",
        returns: "One row per category: number of products, units sold, revenue, % of total revenue." },
      { view: "top_customers", title: "Top customers",
        question: "Who are the five biggest spenders, and how many orders did the top customer place?",
        returns: "One row per customer: name, city, state, orders placed, total spent, average order value." },
      { view: "monthly_sales", title: "Monthly sales",
        question: "Which month had the highest revenue? Describe the trend across the year.",
        returns: "One row per month: orders, revenue, average order value." },
      { view: "product_ratings", title: "Product ratings",
        question: "Which product is rated highest, and which is rated lowest?",
        returns: "One row per product with at least five reviews: name, category, review count, average rating." },
      { view: "restock_list", title: "Restock list",
        question: "Which product should be reordered first, and why?",
        returns: "One row per product with fewer than 10 in stock: name, stock quantity, units sold." },
      { view: "order_status_summary", title: "Order status summary",
        question: "What percentage of orders were cancelled or returned, and how much revenue did that represent?",
        returns: "One row per order status: orders, % of all orders, total value." },
      { view: "sales_by_state", title: "Sales by state",
        question: "Which three states generate the most revenue? Which has the highest revenue per customer?",
        returns: "One row per state: customers, orders, revenue, revenue per customer." },
    ],
    stretch: { view: "best_in_category", title: "Best in category",
      question: "What is the top-selling product in each category?",
      returns: "One row per category, found with a window function such as RANK()." },
  },
};

// ---------- Small helpers -----------------------------------

const $ = (selector) => document.querySelector(selector);

// Build an HTML element. Text is always set with textContent,
// so values from the database can never run as code.
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  for (const child of children) {
    if (child == null) continue;
    node.append(child);
  }
  return node;
}

// ---------- Read and check the settings ---------------------

function readConfig() {
  const cfg = typeof CONFIG === "object" && CONFIG ? CONFIG : {};
  const url = String(cfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
  const key = String(cfg.SUPABASE_PUBLISHABLE_KEY || "").trim();
  const scenario = String(cfg.SCENARIO || "").trim().toLowerCase();
  let name = String(cfg.STUDENT_NAME || "").trim();
  if (name === "YOUR NAME") name = "";

  const problems = [];
  if (typeof CONFIG === "undefined") {
    problems.push("config.js could not be read. Check that it has no missing quotation marks or commas.");
  }
  if (!url || url.includes("PASTE_")) {
    problems.push("SUPABASE_URL is not filled in.");
  } else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)) {
    problems.push("SUPABASE_URL should look like https://abcdefghijkl.supabase.co. Yours is: " + url);
  }
  if (!key || key.includes("PASTE_")) {
    problems.push("SUPABASE_PUBLISHABLE_KEY is not filled in.");
  } else if (key.startsWith("sb_secret_")) {
    problems.push("SUPABASE_PUBLISHABLE_KEY holds a SECRET key. Remove it from config.js now, " +
      "then delete that key in Supabase (Settings > API Keys) and create a new one. Use the publishable key here.");
  }
  if (!SCENARIOS[scenario]) {
    problems.push('SCENARIO must be "airline" or "ecommerce".');
  }
  return { url, key, scenario, name, problems };
}

// ---------- Ask Supabase for the rows of one view -----------

// Turn a failed request into a plain explanation and a fix.
function explainFailure(status, body, view) {
  const code = body && body.code ? String(body.code) : "";
  const message = body && body.message ? String(body.message) : "";

  if (status === 401 || status === 403 && !code || /api key/i.test(message)) {
    return {
      title: "Supabase did not accept the key",
      fix: "Copy the publishable key again from Supabase (Settings > API Keys) and paste it into config.js. Check for missing characters or extra spaces.",
    };
  }
  if (code === "42501" || /permission denied/i.test(message)) {
    return {
      title: "The app does not have permission to read this view",
      fix: "In the SQL Editor, run: GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;  Run it after the view exists. See Step 3 of the guide.",
    };
  }
  if (code === "PGRST205" || code === "42P01" || status === 404) {
    return {
      title: "No view named " + view + " was found",
      fix: "Create the view with exactly this name: " + view + ". If you created it a moment ago, wait a few seconds and load again. If it exists, run the GRANT line from Step 3 again.",
    };
  }
  if (status === 540 || /paused/i.test(message)) {
    return {
      title: "Your Supabase project is paused",
      fix: "Open the Supabase dashboard, select your project and click Resume project. Then load again.",
    };
  }
  return {
    title: "Supabase returned an error",
    fix: "Run SELECT * FROM " + view + "; in the SQL Editor to check the view works there.",
    detail: (code ? code + ": " : "") + (message || "HTTP " + status),
  };
}

async function fetchView(config, view) {
  const headers = { apikey: config.key, Accept: "application/json" };
  // Older "anon" keys (they start with eyJ) are also sent as a bearer token.
  if (config.key.startsWith("eyJ")) headers.Authorization = "Bearer " + config.key;

  let response;
  try {
    response = await fetch(config.url + "/rest/v1/" + encodeURIComponent(view) + "?select=*", { headers });
  } catch (networkError) {
    throw {
      title: "Could not reach Supabase",
      fix: "Check SUPABASE_URL in config.js and your internet connection. If the project has been unused for a week, it may be paused: open the Supabase dashboard and click Resume project.",
    };
  }

  let body = null;
  try { body = await response.json(); } catch (notJson) { /* leave as null */ }

  if (!response.ok) throw explainFailure(response.status, body, view);
  if (!Array.isArray(body)) {
    throw { title: "Supabase sent back something unexpected", fix: "Load again. If it keeps happening, check SUPABASE_URL in config.js." };
  }
  return body;
}

// ---------- Format values for display -----------------------

// "avg_fare_usd" -> "Avg fare usd"
function columnLabel(name) {
  const words = String(name).replace(/_/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function isNumeric(value) {
  if (typeof value === "number") return Number.isFinite(value);
  return typeof value === "string" && value.trim() !== "" && /^-?\d+(\.\d+)?$/.test(value.trim());
}

// A column is numeric when every value in it that is not empty is a number.
function findNumericColumns(columns, rows) {
  const numeric = new Set();
  for (const column of columns) {
    const values = rows.map((row) => row[column]).filter((v) => v !== null && v !== undefined && v !== "");
    if (values.length > 0 && values.every(isNumeric)) numeric.add(column);
  }
  return numeric;
}

// Columns such as years, IDs and flight numbers should not get thousands separators.
const PLAIN_NUMBER_NAME = /(^|_)(id|year|zip|code|number|no|sku)($|_)/i;

// How many decimal places a numeric column needs: the most that any of its values has.
function findDecimalPlaces(columns, rows, numericColumns) {
  const places = {};
  for (const column of columns) {
    if (!numericColumns.has(column)) continue;
    let most = 0;
    for (const row of rows) {
      const text = String(row[column] ?? "");
      if (text.includes(".")) most = Math.max(most, text.split(".")[1].length);
    }
    places[column] = Math.min(most, 4);
  }
  return places;
}

function formatValue(value, column, state) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object") return JSON.stringify(value);
  if (state.numericColumns.has(column) && !PLAIN_NUMBER_NAME.test(column)) {
    const places = state.decimalPlaces[column] || 0;
    return Number(value).toLocaleString("en-US", {
      minimumFractionDigits: places,
      maximumFractionDigits: places,
    });
  }
  return String(value);
}

// ---------- Sorting and searching ---------------------------

function compareValues(a, b, numeric) {
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";
  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;   // empty values always go last
  if (bEmpty) return -1;
  if (numeric) return Number(a) - Number(b);
  return String(a).localeCompare(String(b), "en", { numeric: true, sensitivity: "base" });
}

function applySortAndSearch(state) {
  const needle = state.search.trim().toLowerCase();
  let rows = state.rows;
  if (needle) {
    rows = rows.filter((row) =>
      state.columns.some((column) => {
        const value = row[column];
        return value !== null && value !== undefined && String(value).toLowerCase().includes(needle);
      })
    );
  }
  if (state.sortColumn) {
    const numeric = state.numericColumns.has(state.sortColumn);
    const direction = state.sortDirection === "desc" ? -1 : 1;
    rows = [...rows].sort((r1, r2) => {
      const result = compareValues(r1[state.sortColumn], r2[state.sortColumn], numeric);
      // Keep empty values last whichever way the column is sorted.
      const anyEmpty = [r1, r2].some((r) => r[state.sortColumn] === null || r[state.sortColumn] === undefined || r[state.sortColumn] === "");
      return anyEmpty ? result : result * direction;
    });
  }
  return rows;
}

// ---------- Draw the page -----------------------------------

const cache = new Map();   // view name -> { rows, loadedAt }
let config = null;
let scenario = null;
let entries = [];          // the eight questions plus the stretch task
let current = null;        // the entry on screen
let requestId = 0;         // guards against slow replies arriving out of order

function entryFromHash() {
  const hash = location.hash.replace("#", "");
  return entries.find((entry) => entry.slug === hash) || entries[0];
}

function drawQuestionList() {
  const list = $("#question-list");
  list.replaceChildren();
  for (const entry of entries) {
    const link = el("a", { href: "#" + entry.slug, "aria-current": entry === current ? "page" : false },
      el("span", { class: "q-title", text: entry.title }),
      entry.isStretch ? el("span", { class: "q-optional", text: "Optional stretch" }) : null
    );
    list.append(el("li", { class: entry.isStretch ? "is-stretch" : "" }, link));
  }
}

function drawMessage(container, info, extraClass) {
  container.replaceChildren(
    el("div", { class: "message " + (extraClass || "") },
      el("p", { class: "message-title", text: info.title }),
      el("p", { class: "message-fix", text: info.fix }),
      info.detail ? el("p", { class: "message-detail", text: info.detail }) : null
    )
  );
}

function drawTable(container, state) {
  const visibleRows = applySortAndSearch(state);

  const headRow = el("tr");
  for (const column of state.columns) {
    const isSorted = state.sortColumn === column;
    const button = el("button", {
      type: "button",
      class: "sort-button",
      onclick: () => {
        // First click: ascending. Second: descending. Third: back to the view's own order.
        if (!isSorted) { state.sortColumn = column; state.sortDirection = "asc"; }
        else if (state.sortDirection === "asc") { state.sortDirection = "desc"; }
        else { state.sortColumn = null; state.sortDirection = null; }
        drawTable(container, state);
      },
    }, el("span", { text: columnLabel(column) }),
       el("span", { class: "sort-mark", "aria-hidden": "true", text: isSorted ? (state.sortDirection === "asc" ? "▲" : "▼") : "" }));

    headRow.append(el("th", {
      scope: "col",
      class: state.numericColumns.has(column) ? "is-number" : "",
      "aria-sort": isSorted ? (state.sortDirection === "asc" ? "ascending" : "descending") : "none",
    }, button));
  }

  const body = el("tbody");
  for (const row of visibleRows) {
    const tr = el("tr");
    for (const column of state.columns) {
      const text = formatValue(row[column], column, state);
      tr.append(el("td", {
        class: (state.numericColumns.has(column) ? "is-number " : "") + (text === null ? "is-empty" : ""),
        text: text === null ? "—" : text,
      }));
    }
    body.append(tr);
  }

  const count = visibleRows.length === state.rows.length
    ? state.rows.length + (state.rows.length === 1 ? " row" : " rows")
    : "Showing " + visibleRows.length + " of " + state.rows.length + " rows";

  container.replaceChildren(
    el("p", { class: "row-count", role: "status", text: count }),
    visibleRows.length === 0
      ? el("p", { class: "no-match", text: "No rows match your search." })
      : el("div", { class: "table-scroll", tabindex: "0", role: "region", "aria-label": "Results" },
          el("table", {}, el("thead", {}, headRow), body))
  );
}

async function showEntry(entry, { reload = false } = {}) {
  current = entry;
  drawQuestionList();
  document.title = entry.title + " | " + scenario.name;

  const results = el("div", { class: "results" });
  const searchInput = el("input", {
    type: "search", id: "search", placeholder: "Search these rows", autocomplete: "off", disabled: "",
  });
  const reloadButton = el("button", { type: "button", class: "reload", text: "Load latest data",
    onclick: () => showEntry(entry, { reload: true }) });

  $("#main").replaceChildren(
    el("p", { class: "question-kicker", text: entry.isStretch ? "Optional stretch" : "Question " + entry.number + " of " + scenario.questions.length }),
    el("h1", { class: "question", text: entry.question }),
    el("p", { class: "view-line" },
      el("span", { text: "From your view " }),
      el("code", { text: entry.view }),
      el("span", { class: "view-returns", text: ". " + entry.returns })),
    el("div", { class: "toolbar" },
      el("label", { class: "search-label", for: "search", text: "Search" }), searchInput, reloadButton),
    results
  );

  if (reload) cache.delete(entry.view);
  const thisRequest = ++requestId;

  if (!cache.has(entry.view)) {
    results.replaceChildren(el("p", { class: "loading", role: "status", text: "Loading " + entry.view + "…" }));
    try {
      const rows = await fetchView(config, entry.view);
      cache.set(entry.view, { rows, loadedAt: new Date() });
    } catch (failure) {
      if (thisRequest !== requestId) return;
      if (entry.isStretch && /^No view named/.test(failure.title || "")) {
        drawMessage(results, {
          title: "You have not created " + entry.view + " yet",
          fix: "This one is optional. If you attempt it, create a view with exactly this name and it will appear here.",
        }, "is-quiet");
      } else {
        drawMessage(results, failure, "is-error");
      }
      updateSourceLine(null);
      return;
    }
  }
  if (thisRequest !== requestId) return;

  const { rows, loadedAt } = cache.get(entry.view);
  updateSourceLine(loadedAt);

  if (rows.length === 0) {
    drawMessage(results, {
      title: "The view returned no rows",
      fix: "Run SELECT * FROM " + entry.view + "; in the SQL Editor. If rows appear there but not here, a table the view uses is missing its \"Public read\" policy. See Step 3 of the guide.",
    }, "is-quiet");
    return;
  }

  // Column order follows the view. Collect names from every row in case some are missing.
  const columns = [];
  for (const row of rows) for (const name of Object.keys(row)) if (!columns.includes(name)) columns.push(name);

  const state = {
    rows, columns,
    numericColumns: findNumericColumns(columns, rows),
    search: "", sortColumn: null, sortDirection: null,
  };
  state.decimalPlaces = findDecimalPlaces(columns, rows, state.numericColumns);
  searchInput.removeAttribute("disabled");
  searchInput.addEventListener("input", () => { state.search = searchInput.value; drawTable(results, state); });
  drawTable(results, state);
}

function updateSourceLine(loadedAt) {
  const host = config.url.replace(/^https:\/\//, "");
  $("#source-line").textContent = loadedAt
    ? "Data from " + host + ", loaded " + loadedAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })
    : "Project " + host;
}

function showSetupScreen(problems) {
  $("#question-list").replaceChildren();
  document.body.classList.add("needs-setup");
  $("#main").replaceChildren(
    el("h1", { class: "question", text: "Finish your settings in config.js" }),
    el("p", { class: "view-line", text: "The app is deployed, but it cannot connect to your database yet. Fix the items below in config.js, commit the change, and this page will update within a minute." }),
    el("ul", { class: "setup-list" }, ...problems.map((problem) => el("li", { text: problem })))
  );
}

function start() {
  config = readConfig();
  if (config.name) $("#student-name").textContent = config.name;

  if (config.problems.length > 0) {
    showSetupScreen(config.problems);
    return;
  }

  scenario = SCENARIOS[config.scenario];
  document.body.dataset.scenario = config.scenario;
  $("#scenario-name").textContent = scenario.name + " database";
  updateSourceLine(null);

  entries = scenario.questions.map((q, index) => ({ ...q, number: index + 1, slug: "q" + (index + 1) }));
  entries.push({ ...scenario.stretch, isStretch: true, slug: "stretch" });

  window.addEventListener("hashchange", () => showEntry(entryFromHash()));
  showEntry(entryFromHash());
}

start();
