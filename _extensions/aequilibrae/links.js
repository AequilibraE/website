// Links to other sites open in a new tab, navbar and footer included; a link that sets its own target keeps it.
// "www." does not make another site, so aequilibrae.com and www.aequilibrae.com behave the same.
(function () {
  var host = function (name) { return name.replace(/^www\./, ""); };
  document.querySelectorAll("a[href]").forEach(function (a) {
    if (/^https?:$/.test(a.protocol) && host(a.hostname) !== host(location.hostname) && !a.hasAttribute("target")) {
      a.target = "_blank";
      a.rel = (a.rel + " noopener").trim();
    }
  });
})();
