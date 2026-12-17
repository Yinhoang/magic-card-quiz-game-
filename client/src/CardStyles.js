import { Calculator, Atom, FlaskConical, Sparkles } from 'lucide-react';

export const SUBJECT_STYLES = {
  'Toán học': {
    bg: 'from-blue-950 via-blue-900 to-indigo-800',
    border: 'border-blue-400',
    badge: 'bg-blue-500/20 text-blue-300 border border-blue-400/30',
    glow: 'shadow-blue-500/30',
    Icon: Calculator,
  },
  'Vật lý': {
    bg: 'from-amber-950 via-orange-900 to-amber-800',
    border: 'border-amber-400',
    badge: 'bg-amber-500/20 text-amber-300 border border-amber-400/30',
    glow: 'shadow-amber-500/30',
    Icon: Atom,
  },
  'Hóa học': {
    bg: 'from-emerald-950 via-teal-900 to-emerald-800',
    border: 'border-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30',
    glow: 'shadow-emerald-500/30',
    Icon: FlaskConical,
  },
};

export function getSubjectStyle(subject) {
  return (
    SUBJECT_STYLES[subject] || {
      bg: 'from-slate-800 to-slate-700',
      border: 'border-slate-400',
      badge: 'bg-slate-500/20 text-slate-300 border border-slate-400/30',
      glow: 'shadow-slate-500/20',
      Icon: Sparkles,
    }
  );
}