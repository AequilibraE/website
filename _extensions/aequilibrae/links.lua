local site = "https://www.aequilibrae.com/latest/"
local sections = { [site .. "technical/index.html"] = "technical", [site .. "python/index.html"] = "python", [site .. "qgis/index.html"] = "qgis" }

function Link(link)
  -- Cross-product landing links use public URLs in the standalone docs.
  local section = sections[link.target]
  if not section then return end
  local root = quarto.project.directory:gsub("\\", "/")
  local path = quarto.doc.input_file:gsub("\\", "/"):sub(#root + 2)
  local _, depth = path:gsub("/", "")
  link.target = string.rep("../", depth) .. section .. "/index.html"
  return link
end

-- Every page loads links.js, which opens links to other sites in a new tab
function Pandoc(doc)
  quarto.doc.add_html_dependency({
    name = "ae-links",
    version = "1.0.0",
    scripts = { { path = "links.js", afterBody = true } },
  })
end
