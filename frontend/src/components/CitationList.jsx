import { useState } from 'react';
import { ChevronDown, ChevronUp, FileText } from 'lucide-react';

export default function CitationList({ sources = [] }) {
  const [expanded, setExpanded] = useState(false);

  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 border-t border-[#E5E7EB] pt-3">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="flex items-center gap-2 text-xs font-semibold text-[#002C5F] hover:text-[#007FA3] transition-colors"
      >
        <FileText className="h-3.5 w-3.5" />
        <span>
          Source Citations ({sources.length} {sources.length === 1 ? 'brochure excerpt' : 'brochure excerpts'})
        </span>
        {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>

      {expanded && (
        <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
          {sources.map((src, idx) => (
            <div
              key={`${src.fileName}-${src.pageNumber}-${idx}`}
              className="rounded-md border border-[#E5E7EB] bg-[#F5F6F7] p-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2 font-semibold text-[#172A3A]">
                <span className="truncate">{src.fileName}</span>
                <span className="shrink-0 rounded bg-white px-1.5 py-0.5 text-[11px] font-medium text-[#002C5F] border border-[#E5E7EB]">
                  Page {src.pageNumber}
                </span>
              </div>
              <div className="mt-1 text-[11px] font-medium text-[#007FA3]">
                Model: {src.vehicleModel || 'Hyundai'}
              </div>
              {src.excerpt && (
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#6B7280] line-clamp-3">
                  {src.excerpt}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
