import { Dna, Calculator, Globe, Landmark, BookOpen, Sparkles } from 'lucide-react';

export const SUBJECT_STYLES = {
  'Sinh học': {
    bg: 'from-emerald-900 to-emerald-700',
    border: 'border-emerald-400',
    badge: 'bg-emerald-500/20 text-emerald-300',
    Icon: Dna,
  },
  'Toán học': {
    bg: 'from-blue-900 to-blue-700',
    border: 'border-blue-400',
    badge: 'bg-blue-500/20 text-blue-300',
    Icon: Calculator,
  },
  'Địa lý': {
    bg: 'from-amber-900 to-amber-700',
    border: 'border-amber-400',
    badge: 'bg-amber-500/20 text-amber-300',
    Icon: Globe,
  },
  'Lịch sử': {
    bg: 'from-rose-900 to-rose-700',
    border: 'border-rose-400',
    badge: 'bg-rose-500/20 text-rose-300',
    Icon: Landmark,
  },
  'Văn học': {
    bg: 'from-purple-900 to-purple-700',
    border: 'border-purple-400',
    badge: 'bg-purple-500/20 text-purple-300',
    Icon: BookOpen,
  },
};

export function getSubjectStyle(subject) {
  return (
    SUBJECT_STYLES[subject] || {
      bg: 'from-slate-800 to-slate-700',
      border: 'border-slate-400',
      badge: 'bg-slate-500/20 text-slate-300',
      Icon: Sparkles,
    }
  );
}