// Page HTML for Frugal Friday, built from the deal data. Every value that came
// from the data file is escaped before it reaches the page, and every price is
// formatted the same way so a shopper can compare at a glance.

import { CATEGORIES, STORES, VERDICT_ORDER, deals } from "./data.js";

export const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

export const formatUsd = (amount) =>
  `$${Number(amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const discountPercent = (deal) =>
  deal.was > deal.price ? Math.round((1 - deal.price / deal.was) * 100) : 0;

export const dollarsSaved = (deal) => deal.was - deal.price;

export const formatChecked = (iso) =>
  `${new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  })} UTC`;

// Best verdict first, then the biggest discount, then the lowest sale price.
export function sortBestFirst(list) {
  return [...list].sort((a, b) => {
    const byVerdict = VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict];
    if (byVerdict !== 0) return byVerdict;
    const byDiscount = discountPercent(b) - discountPercent(a);
    if (byDiscount !== 0) return byDiscount;
    return a.price - b.price;
  });
}

export function applyFilters(list, state) {
  const query = state.query.trim().toLowerCase();
  return list.filter((deal) => {
    if (state.category !== "All" && deal.category !== state.category) return false;
    if (state.store !== "All" && deal.store !== state.store) return false;
    if (state.minDiscount > 0 && discountPercent(deal) < state.minDiscount) return false;
    if (state.verdict !== "All" && deal.verdict !== state.verdict) return false;
    if (query && !`${deal.title} ${deal.store} ${deal.category} ${deal.verdict}`.toLowerCase().includes(query)) return false;
    return true;
  });
}

function verdictBadge(deal) {
  const kind = deal.verdict.toLowerCase().replace(" ", "-");
  return `<span class="badge badge-${kind}">${escapeHtml(deal.verdict)}</span>`;
}

export function dealCard(deal) {
  const pct = discountPercent(deal);
  const siblings = deals.filter((d) => d.group === deal.group && d.id !== deal.id);
  const compareNote =
    siblings.length > 0
      ? `<p class="compare-note">Also at ${siblings.map((s) => `${escapeHtml(s.store)} ${formatUsd(s.price)}`).join(" · ")} — compare on the deal page.</p>`
      : "";
  return `<article class="card">
  <div class="card-top"><span class="category">${escapeHtml(deal.category)}</span>${verdictBadge(deal)}</div>
  <h2><a href="#/deal/${encodeURIComponent(deal.id)}">${escapeHtml(deal.title)}</a></h2>
  <p class="store">${escapeHtml(deal.store)}</p>
  <p class="prices"><strong class="sale">${formatUsd(deal.price)}</strong> <s>${formatUsd(deal.was)}</s> <span class="off">${pct}% off · save ${formatUsd(dollarsSaved(deal))}</span></p>
  <p class="evidence">${escapeHtml(deal.evidence)}</p>
  ${compareNote}
  <p class="checked">Checked ${formatChecked(deal.checked)}</p>
  <p class="actions"><a class="button" href="${escapeHtml(deal.url)}" rel="noopener">View at ${escapeHtml(deal.store)} ↗</a>
  <a class="details-link" href="#/deal/${encodeURIComponent(deal.id)}">Details</a></p>
</article>`;
}

export function dealRows(list) {
  if (list.length === 0) {
    return `<p class="empty">No deal matches those filters. Clear the search or lower the discount filter.</p>`;
  }
  return `<div class="grid">${list.map(dealCard).join("")}</div>`;
}

function filterOption(value, current, label) {
  return `<option value="${escapeHtml(value)}"${value === current ? " selected" : ""}>${escapeHtml(label ?? value)}</option>`;
}

export function filterBar(state, shownCount) {
  return `<section class="filters" aria-label="Search and filters">
  <label class="search-label">Search <input id="search-box" type="search" placeholder="Try “AirPods”, “TV”, “vacuum”…" value="${escapeHtml(state.query)}"></label>
  <label>Category <select id="filter-category">${filterOption("All", state.category)}${CATEGORIES.map((c) => filterOption(c, state.category)).join("")}</select></label>
  <label>Store <select id="filter-store">${filterOption("All", state.store)}${STORES.map((s) => filterOption(s, state.store)).join("")}</select></label>
  <label>Min. discount <select id="filter-discount">${[0, 20, 40, 50, 60].map((n) => filterOption(String(n), String(state.minDiscount), n === 0 ? "Any discount" : `${n}% off or more`)).join("")}</select></label>
  <label>Verdict <select id="filter-verdict">${filterOption("All", state.verdict)}${["TRUE DEAL", "STRONG", "ROUTINE", "INFLATED"].map((v) => filterOption(v, state.verdict)).join("")}</select></label>
  <p class="result-count" id="result-count">Showing ${shownCount} of ${deals.length} deals · sorted best verdict first, then biggest discount</p>
</section>`;
}

export function listPage(state, shown) {
  const trueDeals = deals.filter((d) => d.verdict === "TRUE DEAL").length;
  return `<p class="intro"><strong>${deals.length} Black Friday &amp; Cyber Monday deals</strong>, each checked at the store or in a deals source that names the store on <strong>27 Nov 2026</strong>. ${trueDeals} are true deals — and 2 are flagged routine or inflated, because a finder that calls everything a bargain is lying to you.</p>
${filterBar(state, shown.length)}
${dealRows(shown)}
<p class="method">How we judge: TRUE DEAL = a new low or a cut this big is rare. STRONG = a solid cut. ROUTINE = barely a sale. INFLATED = the “deal” price is worse than the street price. Every card shows when its price was checked and where it was read.</p>`;
}

export function compareTable(deal) {
  const siblings = sortBestFirst(deals.filter((d) => d.group === deal.group));
  if (siblings.length < 2) return "";
  const rows = siblings
    .map(
      (d) =>
        `<tr${d.id === deal.id ? ' class="current-row"' : ""}><td>${escapeHtml(d.store)}</td><td>${formatUsd(d.price)}</td><td>${formatUsd(d.was)}</td><td>${discountPercent(d)}% off</td><td>${escapeHtml(d.verdict)}</td></tr>`,
    )
    .join("");
  return `<section class="compare"><h2>Same product, compared across stores</h2>
<table><thead><tr><th>Store</th><th>Sale</th><th>Usual</th><th>Discount</th><th>Verdict</th></tr></thead><tbody>${rows}</tbody></table>
<p>Cheapest right now: <strong>${escapeHtml(siblings[0].store)} at ${formatUsd(siblings[0].price)}</strong>.</p></section>`;
}

export function dealPage(deal) {
  const pct = discountPercent(deal);
  return `<p><a class="back" href="#/">← All ${deals.length} deals</a></p>
<article class="detail">
  <div class="card-top"><span class="category">${escapeHtml(deal.category)}</span>${verdictBadge(deal)}</div>
  <h1>${escapeHtml(deal.title)}</h1>
  <p class="store">${escapeHtml(deal.store)}</p>
  <p class="prices big"><strong class="sale">${formatUsd(deal.price)}</strong> <s>${formatUsd(deal.was)}</s> <span class="off">${pct}% off · you save ${formatUsd(dollarsSaved(deal))}</span></p>
  <h2>Is it really a deal?</h2>
  <p class="evidence big-evidence">${escapeHtml(deal.evidence)}</p>
  <dl class="facts">
    <dt>Store</dt><dd>${escapeHtml(deal.store)}</dd>
    <dt>Category</dt><dd>${escapeHtml(deal.category)}</dd>
    <dt>Sale price</dt><dd>${formatUsd(deal.price)}</dd>
    <dt>Usual price</dt><dd>${formatUsd(deal.was)}</dd>
    <dt>Discount</dt><dd>${pct}% off (save ${formatUsd(dollarsSaved(deal))})</dd>
    <dt>Price checked</dt><dd>${formatChecked(deal.checked)}</dd>
    <dt>Price read in</dt><dd>${escapeHtml(deal.source)}</dd>
  </dl>
  <p><a class="button big-button" href="${escapeHtml(deal.url)}" rel="noopener">View this deal at ${escapeHtml(deal.store)} ↗</a></p>
  <p class="fine-print">Prices can change or sell out. Check the final price at the store before you buy.</p>
</article>
${compareTable(deal)}`;
}

export function notFoundPage() {
  return `<h1>Deal not found</h1><p>There is no deal at this address. <a href="#/">See all ${deals.length} deals</a>.</p>`;
}
