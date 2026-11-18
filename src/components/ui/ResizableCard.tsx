import React, { useState } from 'react';

interface ResizableCardProps {
  title: string;
  icon?: string;
  badge?: React.ReactNode;
  children: React.ReactNode;
  defaultExpanded?: boolean;
  className?: string;
}

export const ResizableCard: React.FC<ResizableCardProps> = ({
  title,
  icon,
  badge,
  children,
  defaultExpanded = true,
  className = '',
}) => {
  const [isExpanded, setIsExpanded] = useState<boolean>(defaultExpanded);

  return (
    <div
      className={`bg-slate-900/90 border border-slate-800 rounded-xl shadow-lg transition-all ${className}`}
    >
      {/* Card Header with Collapse/Expand button */}
      <div
        onClick={() => setIsExpanded(!isExpanded)}
        className="p-4 flex items-center justify-between cursor-pointer select-none hover:bg-slate-800/40 transition-colors rounded-t-xl"
      >
        <div className="flex items-center gap-2">
          {icon && <span className="text-xl">{icon}</span>}
          <h3 className="font-bold text-slate-100 text-sm">{title}</h3>
          {badge}
        </div>

        <div className="flex items-center gap-2 text-slate-400">
          <button
            type="button"
            className="w-6 h-6 rounded-md hover:bg-slate-800 flex items-center justify-center text-xs text-slate-300 transition-colors"
            title={isExpanded ? 'کوچک کردن کارت' : 'بزرگ کردن کارت'}
          >
            {isExpanded ? '▲' : '▼'}
          </button>
        </div>
      </div>

      {/* Card Body */}
      {isExpanded && (
        <div className="p-5 pt-0 border-t border-slate-800/60">
          {children}
        </div>
      )}
    </div>
  );
};
