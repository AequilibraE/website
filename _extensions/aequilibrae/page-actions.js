// Docs page furniture: breadcrumbs above the title, section navigation and tabs, the API index filter, page actions
(function () {
  var main = document.querySelector("main.content");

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

  // Section splash pages (page-layout: custom) have no #quarto-sidebar; move their pre-rendered tabs into #quarto-header
  var splashTabs = document.querySelector("nav[data-ae-splash-tabs]");
  var pageHeader = document.getElementById("quarto-header");
  if (splashTabs && pageHeader) {
    pageHeader.appendChild(splashTabs);
    var activeSplash = splashTabs.querySelector(".active");
    if (activeSplash) splashTabs.scrollLeft = Math.max(0, activeSplash.offsetLeft - 16);
  }

  // Section navigation from Quarto's sidebar, which is hidden on desktop (docs.css): the pages of the current section
  // above the table of contents, and, in the Python docs, a tab for each top-level part under the navbar.
  var menu = document.querySelector("#quarto-sidebar .sidebar-menu-container > ul");
  if (menu) {
    var root = new URL(document.querySelector("meta[name='quarto:offset']").content, location).pathname;
    var current = menu.querySelector("a.sidebar-link.active");
    var label = function (li) { return li.querySelector(".menu-text").textContent.trim(); };
    var target = function (li) { return li.querySelector("a.sidebar-link[href]").getAttribute("href"); };
    var items = function (ul) { return Array.prototype.filter.call(ul.children, function (li) { return li.matches("li.sidebar-item"); }); };
    var link = function (li, active) {
      var a = document.createElement("a");
      a.href = target(li);
      a.textContent = label(li);
      if (active) { a.className = "active"; a.setAttribute("aria-current", "page"); }
      return a;
    };
    var list = function (lis) {
      var ul = document.createElement("ul");
      lis.forEach(function (li) {
        var item = document.createElement("li");
        item.appendChild(link(li, current && li.contains(current)));
        ul.appendChild(item);
      });
      return ul;
    };

    var ownLink = function (li) { return li.querySelector(":scope > .sidebar-item-container > a.sidebar-link[href]"); };
    var subList = function (li) { return li.querySelector(":scope > ul.sidebar-section"); };
    var makeTab = function (href, text, active, isExact, hasSub) {
      var a = document.createElement("a");
      a.href = href;
      a.textContent = text;
      if (hasSub) {
        var chev = document.createElement("span");
        chev.className = "ae-tabs__chevron";
        chev.setAttribute("aria-hidden", "true");
        chev.textContent = active ? "\u25BE" : "\u25B8";
        a.appendChild(chev);
      }
      if (active) {
        a.className = "active";
        a.setAttribute("aria-current", isExact ? "page" : "true");
      }
      return a;
    };

    var relPath = location.pathname.slice(root.length);
    var tabbed = relPath.indexOf("python/") === 0;
    var multiRow = relPath.indexOf("technical/") === 0 || relPath.indexOf("qgis/") === 0;
    var header = document.getElementById("quarto-header");

    if (tabbed) {
      // The open tab holds the current page; a page outside the sidebar (an example) goes with the deepest folder match
      var open = items(menu).filter(function (li) { return current && li.contains(current); })[0];
      if (!open) {
        var depth = -1;
        items(menu).forEach(function (li) {
          var dir = new URL(target(li), location).pathname.replace(/[^/]*$/, "");
          if (location.pathname.indexOf(dir) === 0 && dir.length > depth) { open = li; depth = dir.length; }
        });
      }
      var tabs = document.createElement("nav");
      tabs.className = "ae-tabs";
      tabs.setAttribute("aria-label", "Python documentation");
      items(menu).forEach(function (li) { tabs.appendChild(link(li, li === open)); });
      header.appendChild(tabs);
      var opened = tabs.querySelector(".active");
      if (opened) tabs.scrollLeft = opened.offsetLeft - 16;
    } else if (multiRow) {
      var levelUl = menu;
      var parentLi = null;
      var sectionTitle = relPath.indexOf("qgis/") === 0 ? "QGIS documentation" : "Technical documentation";
      for (var level = 1; level <= 3 && levelUl; level++) {
        var lis = items(levelUl);
        if (!lis.length) break;
        var activeLi = lis.filter(function (li) { return current && li.contains(current); })[0];
        if (!activeLi && level === 1) {
          var maxDepth = -1;
          lis.forEach(function (li) {
            var dir = new URL(target(li), location).pathname.replace(/[^/]*$/, "");
            if (location.pathname.indexOf(dir) === 0 && dir.length > maxDepth) { activeLi = li; maxDepth = dir.length; }
          });
        }
        var rowNav = document.createElement("nav");
        rowNav.className = "ae-tabs ae-tabs--level" + level;
        rowNav.setAttribute("aria-label", level === 1 ? sectionTitle : label(parentLi) + " pages");
        var parentOwn = parentLi && ownLink(parentLi);
        if (parentOwn) {
          rowNav.appendChild(makeTab(parentOwn.getAttribute("href"), "Overview", !!(current && parentOwn === current), true, false));
        }
        lis.forEach(function (li) {
          var isActive = li === activeLi;
          var childUl = subList(li);
          var hasChildren = !!(childUl && items(childUl).length);
          var own = ownLink(li);
          var isExact = !!(current && own === current && !hasChildren);
          rowNav.appendChild(makeTab(target(li), label(li), isActive, isExact, level === 2 && hasChildren));
        });
        header.appendChild(rowNav);
        var activeTab = rowNav.querySelector(".active");
        if (activeTab) rowNav.scrollLeft = Math.max(0, activeTab.offsetLeft - 16);
        var nextUl = activeLi && subList(activeLi);
        if (nextUl && items(nextUl).length) {
          parentLi = activeLi;
          levelUl = nextUl;
        } else {
          break;
        }
      }
    }

    // A section's own page lists its pages; any other page lists the pages of the section it belongs to
    var own = current && current.closest("li.sidebar-item-section");
    var section = own && own.querySelector(":scope > .sidebar-item-container").contains(current)
      ? own.querySelector(":scope > ul") : current && current.closest("ul.sidebar-section");
    var margin = document.getElementById("quarto-margin-sidebar");
    var pages = section && items(section);
    if (!multiRow && margin && (section || (current && !tabbed)) && (!pages || pages.some(function (li) { return !li.matches(".sidebar-item-section"); }))) {
      var nav = document.createElement("nav");
      nav.className = "ae-section-nav";
      nav.setAttribute("aria-label", "In this section");
      var title = document.createElement("h2");
      if (section) {
        var holder = section.closest("li.sidebar-item-section");
        title.textContent = label(holder);
        var at = pages.filter(function (li) { return li.contains(current); })[0];
        if (at && !own.querySelector(":scope > .sidebar-item-container").contains(current)) {
          var count = document.createElement("span");
          count.className = "ae-section-nav__count";
          count.textContent = " · " + (pages.indexOf(at) + 1) + " of " + pages.length;
          title.appendChild(count);
        }
      } else {
        title.textContent = document.querySelector(".navbar-nav .nav-link.active").textContent.trim();
      }
      nav.appendChild(title);
      nav.appendChild(list(pages || items(menu)));
      if (section && !tabbed) {
        var all = document.createElement("details");
        all.innerHTML = "<summary>All sections</summary>";
        all.appendChild(list(items(menu)));
        nav.appendChild(all);
      }
      margin.insertBefore(nav, margin.firstChild);
    }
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

  // Page actions: under the table of contents or the section navigation, otherwise they stay at the end of the page
  var actions = document.querySelector(".ae-page-actions");
  var toc = document.querySelector("#quarto-margin-sidebar nav[role=doc-toc]") || document.querySelector(".ae-section-nav");
  if (actions) {
    var report = actions.querySelector(".ae-report");
    report.href += "&body=" + encodeURIComponent("Page: " + location.href.split("#")[0]);
    if (toc) toc.appendChild(actions);
  }
})();
