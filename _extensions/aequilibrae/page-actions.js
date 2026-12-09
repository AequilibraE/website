// Docs page furniture: breadcrumbs, sidebar folding, API index filter, and page actions
(function () {
  // Quarto only shows its breadcrumbs in the mobile bar, and for a flat sidebar they hold the page alone.
  // Copy them above the title, led by the section: the navbar link for the current top-level folder.
  var crumbs = document.querySelector(".quarto-page-breadcrumbs");
  var title = document.getElementById("title-block-header");
  if (crumbs && title) {
    var copy = crumbs.cloneNode(true);
    copy.className = "ae-crumbs";
    var list = copy.querySelector("ol");
    var site = new URL(document.querySelector("meta[name='quarto:offset']").content, location).pathname;
    document.querySelectorAll(".navbar-nav a.nav-link").forEach(function (a) {
      var dir = new URL(a.href).pathname.replace(/[^/]*$/, "");
      if (a.origin === location.origin && a.getAttribute("href")[0] !== "#" && dir !== site && location.pathname.indexOf(dir) === 0 && a.textContent.trim() !== list.lastElementChild.textContent.trim()) {
        var li = document.createElement("li");
        li.className = "breadcrumb-item";
        li.innerHTML = '<a href="' + a.getAttribute("href") + '"></a>';
        li.firstChild.textContent = a.textContent.trim();
        list.insertBefore(li, list.firstChild);
      }
    });
    title.parentNode.insertBefore(copy, title);
  }

  var tabs = document.querySelector("nav[data-ae-section-tabs]");
  var active = tabs && tabs.querySelector(".active");
  if (active) tabs.scrollLeft = Math.max(0, active.offsetLeft - 16);

  // Store only explicit folds, not Quarto's defaults or the active page's open ancestors.
  var sidebar = document.getElementById("quarto-sidebar");
  if (tabs && sidebar) {
    var key = "ae-sidebar-folds:" + tabs.firstElementChild.pathname;
    var branches = new Map();
    sidebar.querySelectorAll("ul.sidebar-section").forEach(function (branch) {
      var parts = [];
      for (var item = branch.parentElement; item; item = item.parentElement.closest("li.sidebar-item-section")) {
        var label = item.querySelector(":scope > .sidebar-item-container .menu-text");
        if (!label) break;
        parts.unshift(label.textContent.trim());
      }
      branches.set(branch, JSON.stringify(parts));
    });

    function readFolds() {
      try { return new Map(JSON.parse(sessionStorage.getItem(key) || "[]")); }
      catch (_) { return new Map(); }
    }

    function restoreFolds() {
      var saved = readFolds();
      var current = sidebar.querySelector(".sidebar-link.active");
      branches.forEach(function (id, branch) {
        var open = current && branch.contains(current) ? true : saved.get(id);
        if (typeof open !== "boolean") return;
        branch.classList.toggle("show", open);
        branch.parentElement.querySelectorAll(":scope > .sidebar-item-container [data-bs-target]").forEach(function (toggle) {
          toggle.classList.toggle("collapsed", !open);
          toggle.setAttribute("aria-expanded", String(open));
        });
      });
    }

    function saveFold(event) {
      var id = branches.get(event.target);
      if (!id) return;
      var saved = readFolds();
      saved.set(id, event.type === "show.bs.collapse");
      try { sessionStorage.setItem(key, JSON.stringify(Array.from(saved))); }
      catch (_) { /* Folding still works when storage is unavailable. */ }
    }

    restoreFolds();
    sidebar.addEventListener("show.bs.collapse", saveFold);
    sidebar.addEventListener("hide.bs.collapse", saveFold);
    window.addEventListener("pageshow", function (event) {
      if (event.persisted) restoreFolds();
    });
  }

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
