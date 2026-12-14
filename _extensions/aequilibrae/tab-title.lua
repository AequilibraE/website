-- Use the full product name once in each documentation tab title.
-- API pages can supply their title through the first heading and landing pages through pagetitle.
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
  prefix = pandoc.utils.stringify(prefix)
  title = pandoc.utils.stringify(title)
  if title ~= prefix and title:sub(1, #prefix + 1) ~= prefix .. " " then
    title = prefix .. " - " .. title
  end
  doc.meta.pagetitle = title
  return doc
end
