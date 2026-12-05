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
  if text(doc.meta["page-layout"]) == "custom" then
    local tabs = doc.meta["ae-splash-tabs"]
    if not tabs then return end
    local label = text(doc.meta["pagetitle"])
    if label == "" then label = "Section" end
    local parts = { '<nav class="ae-tabs ae-tabs--level1" data-ae-splash-tabs="true" aria-label="' .. html_escape(label) .. ' documentation">' }
    for _, tab in ipairs(tabs) do
      local href = html_escape(text(tab.href))
      local title = html_escape(text(tab.text))
      local cls = tab.active == true and ' class="active" aria-current="page"' or ""
      parts[#parts + 1] = '<a href="' .. href .. '"' .. cls .. '>' .. title .. '</a>'
    end
    parts[#parts + 1] = '</nav>'
    table.insert(doc.blocks, pandoc.RawBlock("html", table.concat(parts, "")))
    quarto.doc.add_html_dependency({
      name = "ae-page-actions",
      version = "1.0.0",
      scripts = { { path = "page-actions.js", afterBody = true } },
    })
    return doc
  end

  local src = doc.meta["ae-source"]
  if not src then return end

  local root = (quarto.project.directory or ""):gsub("\\", "/")
  local path = quarto.doc.input_file:gsub("\\", "/"):sub(#root + 2)
  -- An example notebook is generated from the plot_<name>.py script next to it
  local script = quarto.doc.input_file:gsub("([^/\\]+)%.ipynb$", "plot_%1.py")
  local f = io.open(script)
  if f then f:close(); path = path:gsub("([^/]+)%.ipynb$", "plot_%1.py") end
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

  quarto.doc.add_html_dependency({
    name = "ae-page-actions",
    version = "1.0.0",
    scripts = { { path = "page-actions.js", afterBody = true } },
  })
  return doc
end
