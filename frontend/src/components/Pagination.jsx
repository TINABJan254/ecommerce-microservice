import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { totalPages } from '../utils/pagination';

const Pagination = ({ pagination, onPageChange }) => {
  const pages = totalPages(pagination);
  const currentPage = pagination?.page || 1;

  if (!pagination || pagination.count <= pagination.pageSize) {
    return null;
  }

  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginTop: '20px', color: 'var(--text-secondary)', fontSize: '13px' }}>
      <span>
        Page {currentPage} of {pages} · {pagination.count} records
      </span>
      <div style={{ display: 'flex', gap: '8px' }}>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          <ChevronLeft size={14} />
          Previous
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= pages}
          style={{ padding: '8px 12px', fontSize: '13px' }}
        >
          Next
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default Pagination;
