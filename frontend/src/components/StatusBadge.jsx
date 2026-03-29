import React from 'react';

const STATUS_CLASSES = {
  Applied: 'badge-applied',
  Allocated: 'badge-allocated',
  Confirmed: 'badge-confirmed',
  Rejected: 'badge-rejected',
  Pending: 'badge-pending',
  Paid: 'badge-paid',
  Submitted: 'badge-submitted',
  Verified: 'badge-verified',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASSES[status] || 'badge-applied';
  return <span className={cls}>{status}</span>;
}
