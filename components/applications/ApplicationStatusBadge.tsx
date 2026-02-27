'use client';

interface ApplicationStatusBadgeProps {
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  className?: string;
}

export default function ApplicationStatusBadge({ status, className = '' }: ApplicationStatusBadgeProps) {
  const statusConfig = {
    pending: {
      label: 'Pending',
      color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      icon: '⏳'
    },
    accepted: {
      label: 'Accepted',
      color: 'bg-green-100 text-green-800 border-green-200',
      icon: '✓'
    },
    rejected: {
      label: 'Rejected',
      color: 'bg-red-100 text-red-800 border-red-200',
      icon: '✗'
    },
    withdrawn: {
      label: 'Withdrawn',
      color: 'bg-gray-100 text-gray-800 border-gray-200',
      icon: '↩'
    }
  };

  const config = statusConfig[status];

  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${config.color} ${className}`}>
      <span>{config.icon}</span>
      <span>{config.label}</span>
    </span>
  );
}
