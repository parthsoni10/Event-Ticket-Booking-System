export interface CategoryStyle {
  label: string;
  coverBg: string;
  patternAccent: string;
  badge: string;
  accentBorder: string;
  iconBg: string;
}

const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  CONCERT: {
    label: 'Concert',
    coverBg: 'bg-gradient-to-br from-[#1f1638] via-[#4a1d6e] to-[#be185d]',
    patternAccent: 'rgba(244, 114, 182, 0.25)',
    badge: 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80',
    accentBorder: 'border-l-rose-500',
    iconBg: 'bg-rose-50 text-rose-600',
  },
  CONFERENCE: {
    label: 'Conference',
    coverBg: 'bg-gradient-to-br from-[#0f172a] via-[#1e3a8a] to-[#0284c7]',
    patternAccent: 'rgba(56, 189, 248, 0.25)',
    badge: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80',
    accentBorder: 'border-l-blue-600',
    iconBg: 'bg-blue-50 text-blue-600',
  },
  SPORTS: {
    label: 'Sports',
    coverBg: 'bg-gradient-to-br from-[#062e26] via-[#065f46] to-[#0d9488]',
    patternAccent: 'rgba(52, 211, 153, 0.25)',
    badge: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
    accentBorder: 'border-l-emerald-600',
    iconBg: 'bg-emerald-50 text-emerald-600',
  },
  THEATRE: {
    label: 'Theatre',
    coverBg: 'bg-gradient-to-br from-[#2d1313] via-[#7c2d12] to-[#d97706]',
    patternAccent: 'rgba(251, 191, 36, 0.25)',
    badge: 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80',
    accentBorder: 'border-l-amber-600',
    iconBg: 'bg-amber-50 text-amber-700',
  },
};

const DEFAULT_STYLE: CategoryStyle = {
  label: 'Event',
  coverBg: 'bg-gradient-to-br from-stone-900 via-stone-800 to-primary-800',
  patternAccent: 'rgba(96, 165, 250, 0.2)',
  badge: 'bg-stone-100 text-stone-700 ring-1 ring-stone-200',
  accentBorder: 'border-l-primary-600',
  iconBg: 'bg-primary-50 text-primary-600',
};

export function getCategoryStyle(category?: string): CategoryStyle {
  if (!category) return DEFAULT_STYLE;
  return CATEGORY_STYLES[category.toUpperCase()] || DEFAULT_STYLE;
}
