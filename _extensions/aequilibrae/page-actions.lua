-- "Edit this page" and "Report an issue" links for the repo a page really comes from.
-- Metadata ae-source {repo, branch, root}: root is the folder of the source repo that maps to the project root.
-- page-actions.js moves the links into the margin; without it they stay at the bottom of the page.
local function text(value) return value and pandoc.utils.stringify(value) or "" end

local function escape(s)
  return (s:gsub("[^0-9A-Za-z%-_.~]", function(c) return string.format("%%%02X", c:byte()) end))
end

local function html_escape(s)
  return (s:gsub("[&<>\"]", { ["&"] = "&amp;", ["<"] = "&lt;", [">"] = "&gt;", ['"'] = "&quot;" }))
end

function Pandoc(doc)
  local tabs = doc.meta["ae-section-tabs"]
  local src = doc.meta["ae-source"]
  local splash = text(doc.meta["page-layout"]) == "custom"
  if not tabs and (splash or not src) then return end

  local root = (quarto.project.directory or ""):gsub("\\", "/")
  local path = quarto.doc.input_file:gsub("\\", "/"):sub(#root + 2)
  if tabs then
    local _, depth = path:gsub("/", "")
    local prefix = string.rep("../", depth)
    local current = path:gsub("%.qmd$", ".html"):gsub("%.ipynb$", ".html")
    local active_index = #tabs
    for i, tab in ipairs(tabs) do
      if text(tab.href) == current then active_index = i; break end
    end
    quarto.doc.include_text("in-header", '<meta name="ae-section-nav" content="' .. html_escape(text(tabs[1].href)) .. '">')
    local parts = { '<nav class="ae-tabs" data-ae-section-tabs aria-label="Section navigation">' }
    for i, tab in ipairs(tabs) do
      local href = text(tab.href)
      local active = ""
      if i == active_index then
        active = href == current and ' class="active" aria-current="page"' or ' class="active" aria-current="true"'
      end
      parts[#parts + 1] = '<a href="' .. prefix .. html_escape(href) .. '"' .. active .. '>' .. html_escape(text(tab.text)) .. '</a>'
    end
    parts[#parts + 1] = '</nav>'
    table.insert(doc.blocks, 1, pandoc.RawBlock("html", table.concat(parts, "")))
  end

  quarto.doc.add_html_dependency({
    name = "ae-page-actions",
    version = "1.0.0",
    scripts = { { path = "page-actions.js", afterBody = true } },
  })
  if splash or not src then return doc end
  -- An example notebook is generated from the plot_<name>.py script next to it
  local script = quarto.doc.input_file:gsub("([^/\\]+)%.ipynb$", "plot_%1.py")
  local f = io.open(script)
  if f then f:close(); path = path:gsub("([^/]+)%.ipynb$", "plot_%1.py") end
  local source_paths = doc.meta["ae-source-paths"]
  if source_paths and source_paths[path] then path = text(source_paths[path]) end
  local repo = "https://github.com/" .. text(src.repo)
  local dir = text(src.root)
  if dir ~= "" then path = dir .. "/" .. path end

  local edit = repo .. "/edit/" .. text(src.branch) .. "/" .. path
  local issue = repo .. "/issues/new?title=" .. escape("Docs: " .. text(doc.meta.title))
  local links = pandoc.BulletList({
    { pandoc.Plain(pandoc.Link("Edit this page", edit, "", { class = "toc-action" })) },
    { pandoc.Plain(pandoc.Link("Report an issue", issue, "", { class = "toc-action ae-report" })) },
  })
  table.insert(doc.blocks, pandoc.Div(links, pandoc.Attr("", { "ae-page-actions" })))

  return doc
end
