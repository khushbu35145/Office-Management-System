import React from 'react';

/**
 * Modern, colorful, and clean StatCard component
 * Designed with soft pastel gradient backgrounds, neat headers, balanced padding, and smooth hover elevation.
 */
export const StatCard = ({
  title,
  value,
  icon: Icon,
  color = 'emerald',
  subtitle,
  onClick,
  badge,
  className = '',
}) => {
  const colorStyles = {
    navy: {
      cardBg: 'bg-gradient-to-br from-blue-50/90 via-sky-50/40 to-white',
      cardBorder: 'border-blue-200',
      borderHover: 'hover:border-blue-400 hover:shadow-md hover:shadow-blue-500/10',
      iconBox: 'bg-blue-600 text-white shadow-2xs',
      titleColor: 'text-blue-900',
      topAccent: 'bg-blue-600',
    },
    emerald: {
      cardBg: 'bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-white',
      cardBorder: 'border-emerald-200',
      borderHover: 'hover:border-emerald-400 hover:shadow-md hover:shadow-emerald-500/10',
      iconBox: 'bg-[#15803d] text-white shadow-2xs',
      titleColor: 'text-emerald-900',
      topAccent: 'bg-[#15803d]',
    },
    teal: {
      cardBg: 'bg-gradient-to-br from-teal-50/90 via-emerald-50/40 to-white',
      cardBorder: 'border-teal-200',
      borderHover: 'hover:border-teal-400 hover:shadow-md hover:shadow-teal-500/10',
      iconBox: 'bg-teal-600 text-white shadow-2xs',
      titleColor: 'text-teal-900',
      topAccent: 'bg-teal-600',
    },
    purple: {
      cardBg: 'bg-gradient-to-br from-purple-50/90 via-fuchsia-50/40 to-white',
      cardBorder: 'border-purple-200',
      borderHover: 'hover:border-purple-400 hover:shadow-md hover:shadow-purple-500/10',
      iconBox: 'bg-purple-600 text-white shadow-2xs',
      titleColor: 'text-purple-900',
      topAccent: 'bg-purple-600',
    },
    sky: {
      cardBg: 'bg-gradient-to-br from-sky-50/90 via-blue-50/40 to-white',
      cardBorder: 'border-sky-200',
      borderHover: 'hover:border-sky-400 hover:shadow-md hover:shadow-sky-500/10',
      iconBox: 'bg-sky-600 text-white shadow-2xs',
      titleColor: 'text-sky-900',
      topAccent: 'bg-sky-600',
    },
    amber: {
      cardBg: 'bg-gradient-to-br from-amber-50/90 via-yellow-50/40 to-white',
      cardBorder: 'border-amber-200',
      borderHover: 'hover:border-amber-400 hover:shadow-md hover:shadow-amber-500/10',
      iconBox: 'bg-amber-500 text-white shadow-2xs',
      titleColor: 'text-amber-900',
      topAccent: 'bg-amber-500',
    },
    indigo: {
      cardBg: 'bg-gradient-to-br from-indigo-50/90 via-purple-50/40 to-white',
      cardBorder: 'border-indigo-200',
      borderHover: 'hover:border-indigo-400 hover:shadow-md hover:shadow-indigo-500/10',
      iconBox: 'bg-indigo-600 text-white shadow-2xs',
      titleColor: 'text-indigo-900',
      topAccent: 'bg-indigo-600',
    },
    rose: {
      cardBg: 'bg-gradient-to-br from-rose-50/90 via-red-50/40 to-white',
      cardBorder: 'border-rose-200',
      borderHover: 'hover:border-rose-400 hover:shadow-md hover:shadow-rose-500/10',
      iconBox: 'bg-rose-600 text-white shadow-2xs',
      titleColor: 'text-rose-900',
      topAccent: 'bg-rose-600',
    },
  };

  const style = colorStyles[color] || colorStyles.emerald;
  const isClickable = !!onClick;

  return (
    <div
      onClick={onClick}
      className={`relative overflow-hidden rounded-xl border p-4.5 transition-all duration-200 shadow-2xs ${
        style.cardBg
      } ${style.cardBorder} ${style.borderHover} ${
        isClickable
          ? 'cursor-pointer transform hover:-translate-y-0.5 hover:shadow-md'
          : ''
      } ${className}`}
      style={{ padding: '16px 18px' }}
    >
      {/* Top accent line */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${style.topAccent}`} />

      {/* Row 1: Title and Icon */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <span className={`text-[11px] font-black uppercase tracking-wider truncate ${style.titleColor}`}>
          {title}
        </span>
        {Icon && (
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${style.iconBox}`}
          >
            <Icon className="w-4 h-4 stroke-[2.2]" />
          </div>
        )}
      </div>

      {/* Row 2: Value and Badge */}
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <h4 className="text-2xl font-black text-slate-900 tracking-tight">
          {value ?? 0}
        </h4>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      {/* Row 3: Subtitle */}
      {subtitle && (
        <p className="mt-1 text-[11px] text-slate-500 truncate font-medium">
          {subtitle}
        </p>
      )}
    </div>
  );
};
