function formatInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold text-[#172A3A]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} className="rounded bg-[#F5F6F7] px-1 py-0.5 text-xs font-mono text-[#002C5F]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function parseTableBlock(lines, startIndex) {
  const rows = [];
  let i = startIndex;
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    const raw = lines[i].trim();
    if (!/^\|[\s:-]+\|/.test(raw.replace(/[^|\s:-]/g, ''))) {
      // Check if separator row like |---|---|
      const cells = raw
        .slice(1, raw.endsWith('|') ? -1 : undefined)
        .split('|')
        .map((c) => c.trim());
      const isSeparator = cells.every((c) => /^:?-{2,}:?$/.test(c));
      if (!isSeparator) {
        rows.push(cells);
      }
    }
    i += 1;
  }
  return { rows, nextIndex: i };
}

export default function MarkdownRenderer({ content, onFollowUpClick }) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let i = 0;
  let inFollowUps = false;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Markdown table
    if (trimmed.startsWith('|')) {
      const { rows, nextIndex } = parseTableBlock(lines, i);
      if (rows.length > 0) {
        const [header, ...body] = rows;
        elements.push(
          <div key={`table-${i}`} className="my-3 overflow-x-auto rounded-md border border-[#E5E7EB]">
            <table className="min-w-full divide-y divide-[#E5E7EB] text-left text-xs">
              <thead className="bg-[#172A3A] text-white">
                <tr>
                  {header.map((cell, ci) => (
                    <th key={ci} className="px-3 py-2 font-semibold">
                      {formatInline(cell)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] bg-white">
                {body.map((row, ri) => (
                  <tr key={ri} className={ri % 2 === 1 ? 'bg-[#F5F6F7]' : 'bg-white'}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2 text-[#172A3A] align-top">
                        {formatInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      i = nextIndex;
      continue;
    }

    // Headings
    if (trimmed.startsWith('### ')) {
      const headingText = trimmed.slice(4).trim();
      inFollowUps = headingText.toLowerCase().includes('follow-up');
      elements.push(
        <h4 key={`h4-${i}`} className="mt-3 mb-1.5 text-sm font-semibold text-[#002C5F]">
          {formatInline(headingText)}
        </h4>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('## ')) {
      const headingText = trimmed.slice(3).trim();
      inFollowUps = headingText.toLowerCase().includes('follow-up');
      elements.push(
        <h3 key={`h3-${i}`} className="mt-3.5 mb-1.5 text-base font-semibold text-[#172A3A]">
          {formatInline(headingText)}
        </h3>
      );
      i += 1;
      continue;
    }

    // Bullet list or numbered list
    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const items = [];
      const isOrdered = /^\d+\.\s+/.test(trimmed);
      while (
        i < lines.length &&
        (/^[-*]\s+/.test(lines[i].trim()) || /^\d+\.\s+/.test(lines[i].trim()))
      ) {
        const itemText = lines[i].trim().replace(/^([-*]|\d+\.)\s+/, '');
        items.push(itemText);
        i += 1;
      }

      if (inFollowUps && onFollowUpClick) {
        elements.push(
          <div key={`follow-${i}`} className="mt-2 flex flex-wrap gap-2">
            {items.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onFollowUpClick(item)}
                className="rounded-md border border-[#E5E7EB] bg-[#F5F6F7] px-2.5 py-1.5 text-left text-xs font-medium text-[#002C5F] hover:border-[#007FA3] hover:bg-white transition-colors"
              >
                {item}
              </button>
            ))}
          </div>
        );
      } else {
        const ListTag = isOrdered ? 'ol' : 'ul';
        elements.push(
          <ListTag
            key={`list-${i}`}
            className={`my-2 space-y-1 pl-5 text-sm leading-relaxed text-[#172A3A] ${
              isOrdered ? 'list-decimal' : 'list-disc'
            }`}
          >
            {items.map((item, idx) => (
              <li key={idx}>{formatInline(item)}</li>
            ))}
          </ListTag>
        );
      }
      continue;
    }

    // Standard paragraph
    elements.push(
      <p key={`p-${i}`} className="my-1.5 text-sm leading-relaxed text-[#172A3A]">
        {formatInline(trimmed)}
      </p>
    );
    i += 1;
  }

  return <div>{elements}</div>;
}
