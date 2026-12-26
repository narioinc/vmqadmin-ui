import React from 'react';

interface StatusBadgeProps {
  status: string;
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, pulse = false }) => {
  const normalized = status.toLowerCase().trim();
  const isGreen =
    ['running', 'online', 'connected', 'loaded', 'up', 'ok', 'healthy', '200', '200 ok'].includes(normalized) ||
    normalized.startsWith('200 ');
  const isAmber = ['leaving', 'draining', 'connecting', 'degraded', 'wait_for_connack', 'suspended'].includes(normalized);

  const colorClasses = isGreen
    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
    : isAmber
    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
    : 'bg-rose-500/15 text-rose-300 border-rose-500/30';

  const dotColor = isGreen ? 'bg-emerald-400' : isAmber ? 'bg-amber-400' : 'bg-rose-400';

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 whitespace-nowrap ${colorClasses}`}>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor} ${pulse && isGreen ? 'animate-pulse' : ''}`} />
      {status}
    </span>
  );
};
