// Frugal Friday in the browser: hash routes for the list and for one deal,
// live search and filters that re-render the list without any network call.
//   #/            the deal list, with search + filters
//   #/deal/<id>   one deal, with a cross-store comparison when it exists
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import { applyFilters, dealPage, dealRows, listPage, notFoundPage, sortBestFirst } from "./views.js";

const app = document.getElementById("app");

const filters = {
  query: "",
  category: "All",
  store: "All",
  minDiscount: 0,
  verdict: "All",
};

function visibleDeals() {
  return sortBestFirst(applyFilters(deals, filters));
}

function renderList() {
  const shown = visibleDeals();
  document.title = "Frugal Friday — Real Black Friday deals, checked today";
  app.innerHTML = listPage(filters, shown);
  const searchBox = app.querySelector("#search-box");
  const resultCount = app.querySelector("#result-count");

  const refreshRows = () => {
    const fresh = visibleDeals();
    const host = app.querySelector(".grid") ?? app.querySelector(".empty");
    const replacement = document.createElement("div");
    replacement.innerHTML = dealRows(fresh);
    host.replaceWith(replacement.firstElementChild);
    resultCount.textContent = `Showing ${fresh.length} of ${deals.length} deals · sorted best verdict first, then biggest discount`;
  };

  searchBox.addEventListener("input", () => {
    filters.query = searchBox.value;
    refreshRows();
  });
  app.querySelector("#filter-category").addEventListener("change", (event) => {
    filters.category = event.target.value;
    refreshRows();
  });
  app.querySelector("#filter-store").addEventListener("change", (event) => {
    filters.store = event.target.value;
    refreshRows();
  });
  app.querySelector("#filter-discount").addEventListener("change", (event) => {
    filters.minDiscount = Number(event.target.value);
    refreshRows();
  });
  app.querySelector("#filter-verdict").addEventListener("change", (event) => {
    filters.verdict = event.target.value;
    refreshRows();
  });
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?#]+)/);
  if (match) {
    const found = deals.find((deal) => deal.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Frugal Friday`;
    app.innerHTML = found ? dealPage(found) : notFoundPage();
  } else {
    renderList();
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
