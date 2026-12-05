-- Tab titles of the docs sections: "aeq - Page title". scripts/assemble.py sets ae-title-prefix on each section, with an
-- empty title-prefix so that Quarto does not append the site title. A page without a title (the API reference) takes its
-- first heading rather than Quarto's default, the file name; the splash pages have only a pagetitle.
function Pandoc(doc)
  local prefix = doc.meta["ae-title-prefix"]
  if not prefix then return end
  local title = doc.meta.title
  if not title then
    for _, block in ipairs(doc.blocks) do
      if block.t == "Header" then title = block.content; break end
    end
  end
  title = title or doc.meta.pagetitle
  if not title then return end
  doc.meta.pagetitle = pandoc.utils.stringify(prefix) .. " - " .. pandoc.utils.stringify(title)
  return doc
end
