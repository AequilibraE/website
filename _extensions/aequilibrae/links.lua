local site = "https://www.aequilibrae.com/latest/"
local landing_pages = { [site .. "python/index.html"] = "python/index.html", [site .. "qgis/index.html"] = "qgis/index.html" }
local concepts = site .. "concepts/"
local examples = site .. "python/examples/"

function Link(link)
  -- Cross-product links use public URLs in the standalone docs.
  local target = landing_pages[link.target]
  if link.target:sub(1, #concepts) == concepts or link.target:sub(1, #examples) == examples then
    target = link.target:sub(#site + 1)
  end
  if not target then return end
  local root = quarto.project.directory:gsub("\\", "/")
  local path = quarto.doc.input_file:gsub("\\", "/"):sub(#root + 2)
  local _, depth = path:gsub("/", "")
  link.target = string.rep("../", depth) .. target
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
