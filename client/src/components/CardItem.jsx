import { Zap } from 'lucide-react';
import { getSubjectStyle } from '../CardStyles';

export default function CardItem({
  card,
  disabled = false,
  selected = false,
  badgeText = null,
  onClick,
}) {
  const { bg, border, Icon } = getSubjectStyle(card.subject);

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`relative w-32 h-44 rounded-xl border-2 bg-gradient-to-b ${bg} ${border} p-3 flex flex-col justify-between text-left text-white shadow-lg transition-all duration-200
        ${disabled ? 'opacity-40 grayscale cursor-not-allowed' : 'hover:-translate-y-2 hover:shadow-2xl cursor-pointer'}
        ${selected ? 'ring-4 ring-amber-400 -translate-y-3' : ''}
      `}
    >
      {/* Góc trên: Mức Mana */}
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-0.5 bg-slate-950/70 px-2 py-0.5 rounded-full text-xs font-extrabold text-sky-300 border border-sky-400/50">
          <Zap className="w-3 h-3 fill-sky-400 text-sky-400" />
          {card.mana}
        </span>
        {badgeText && (
          <span className="text-[10px] font-bold bg-red-500 text-white px-1.5 py-0.5 rounded">
            {badgeText}
          </span>
        )}
      </div>

      {/* Giữa: Icon lĩnh vực */}
      <div className="flex items-center justify-center my-auto">
        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center border border-white/20">
          <Icon className="w-7 h-7 text-white" />
        </div>
      </div>

      {/* Dưới: Tên môn + gợi ý sát thương */}
      <div>
        <div className="font-bold text-sm leading-tight truncate">{card.subject}</div>
        <div className="text-[11px] text-white/75 mt-0.5">Sát thương: {card.mana} HP</div>
      </div>
    </button>
  );
}