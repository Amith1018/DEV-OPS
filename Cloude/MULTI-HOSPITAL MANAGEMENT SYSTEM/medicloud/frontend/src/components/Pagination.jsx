import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const Pagination = ({ pagination, onPageChange }) => {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total } = pagination;
  return (
    <div className="mc-pagination">
      <span>
        Page {page} of {pages} ({total} total)
      </span>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="mc-btn mc-btn-sm mc-btn-outline"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft size={15} /> Prev
        </button>
        <button
          type="button"
          className="mc-btn mc-btn-sm mc-btn-outline"
          disabled={page >= pages}
          onClick={() => onPageChange(page + 1)}
        >
          Next <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};
