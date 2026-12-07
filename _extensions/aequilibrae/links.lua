-- Every page loads links.js, which opens links to other sites in a new tab
function Pandoc(doc)
  quarto.doc.add_html_dependency({
    name = "ae-links",
    version = "1.0.0",
    scripts = { { path = "links.js", afterBody = true } },
  })
end
