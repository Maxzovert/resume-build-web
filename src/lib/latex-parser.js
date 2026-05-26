/**
 * Extracts balanced brace content starting at `pos`.
 * Handles escaped braces and nested groups.
 */
function extractBraceContent(latex, pos) {
  if (pos >= latex.length || latex[pos] !== '{') return null;

  let depth = 0;
  for (let i = pos; i < latex.length; i++) {
    if (latex[i] === '\\' && i + 1 < latex.length) {
      i++;
      continue;
    }
    if (latex[i] === '{') depth++;
    if (latex[i] === '}') {
      depth--;
      if (depth === 0) {
        return {
          content: latex.substring(pos + 1, i),
          start: pos + 1,
          end: i,
        };
      }
    }
  }
  return null;
}

/**
 * Extracts all editable content items from a LaTeX resume.
 * Supports: \resumeItem{}, \item{}, \item text
 */
export function extractEditableContent(latex) {
  const items = [];
  const usedRanges = [];
  let match;

  function overlaps(start, end) {
    return usedRanges.some((r) => start < r.end && end > r.start);
  }

  // 1. \resumeItem{...}
  const resumeItemRe = /\\resumeItem\s*(?=\{)/g;
  while ((match = resumeItemRe.exec(latex)) !== null) {
    const bracePos = match.index + match[0].length;
    const brace = extractBraceContent(latex, bracePos);
    if (brace && !overlaps(brace.start, brace.end)) {
      items.push({
        type: 'resumeItem',
        content: brace.content,
        start: brace.start,
        end: brace.end,
      });
      usedRanges.push({ start: brace.start, end: brace.end });
      resumeItemRe.lastIndex = brace.end + 1;
    }
  }

  // 2. \item{...}  (negative lookahead prevents matching \itemize, \itemsep, etc.)
  const itemBraceRe = /\\item(?![a-zA-Z])\s*(?=\{)/g;
  while ((match = itemBraceRe.exec(latex)) !== null) {
    const bracePos = match.index + match[0].length;
    const brace = extractBraceContent(latex, bracePos);
    if (brace && !overlaps(brace.start, brace.end)) {
      items.push({
        type: 'item',
        content: brace.content,
        start: brace.start,
        end: brace.end,
      });
      usedRanges.push({ start: brace.start, end: brace.end });
      itemBraceRe.lastIndex = brace.end + 1;
    }
  }

  // 3. \item followed by text (no braces)
  const itemTextRe = /\\item(?![a-zA-Z])\s+(?!\{)/g;
  while ((match = itemTextRe.exec(latex)) !== null) {
    const textStart = match.index + match[0].length;
    const rest = latex.substring(textStart);
    const endIdx = rest.search(/\\item\b|\\end\{|\\resume\w|(?:\r?\n){2}/);
    const textEnd = endIdx >= 0 ? textStart + endIdx : textStart + rest.length;
    const content = latex.substring(textStart, textEnd).trimEnd();

    if (content && !overlaps(textStart, textStart + content.length)) {
      items.push({
        type: 'item-text',
        content,
        start: textStart,
        end: textStart + content.length,
      });
      usedRanges.push({ start: textStart, end: textStart + content.length });
    }
  }

  items.sort((a, b) => a.start - b.start);
  items.forEach((item, i) => {
    item.id = i;
  });

  return items;
}

/**
 * Reinserts optimized content back into the original LaTeX string.
 * Processes in reverse position order to keep indices stable.
 */
export function reinsertContent(originalLatex, items, optimizedMap) {
  const toReplace = items
    .filter((item) => optimizedMap[item.id] !== undefined)
    .sort((a, b) => b.start - a.start);

  let result = originalLatex;
  for (const item of toReplace) {
    result =
      result.substring(0, item.start) +
      optimizedMap[item.id] +
      result.substring(item.end);
  }

  return result;
}
