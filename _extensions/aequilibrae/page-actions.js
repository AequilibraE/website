// Section tabs, API index filter, and page actions
(function () {
  var tabs = document.querySelector("nav[data-ae-section-tabs]");
  var active = tabs && tabs.querySelector(".active");
  if (active) tabs.scrollLeft = Math.max(0, active.offsetLeft - 16);

  // API reference index: a filter over the names and summaries of each module
  var index = document.querySelector("main.content .doc-index");
  if (index) {
    var filter = document.createElement("input");
    filter.type = "search";
    filter.className = "ae-api-filter";
    filter.placeholder = "Filter classes and functions";
    filter.setAttribute("aria-label", "Filter classes and functions");
    index.insertBefore(filter, index.querySelector(":scope > section"));
    filter.addEventListener("input", function () {
      var q = filter.value.trim().toLowerCase();
      index.querySelectorAll(":scope > section").forEach(function (s) {
        var module = s.querySelector("h2").textContent.toLowerCase().indexOf(q) !== -1;
        var shown = 0;
        s.querySelectorAll("tr").forEach(function (tr) {
          tr.hidden = !(module || tr.textContent.toLowerCase().indexOf(q) !== -1);
          if (!tr.hidden) shown++;
        });
        s.hidden = !shown;
      });
    });
  }

  // Page actions: under the table of contents, otherwise they stay at the end of the page
  var actions = document.querySelector(".ae-page-actions");
  var toc = document.querySelector("#quarto-margin-sidebar nav[role=doc-toc]");
  if (actions) {
    var report = actions.querySelector(".ae-report");
    report.href += "&body=" + encodeURIComponent("Page: " + location.href.split("#")[0]);
    if (toc) toc.appendChild(actions);
  }
})();
