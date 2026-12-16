import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

export default function CountdownBar({ endTime, totalSeconds = 30 }) {
  const [leftMs, setLeftMs] = useState(0);

  useEffect(() => {
    if (!endTime) return;
    const update = () => setLeftMs(Math.max(0, endTime - Date.now()));
    update();
    const id = setInterval(update, 100);
    return () => clearInterval(id);
  }, [endTime]);

  if (!endTime) return null;

  const seconds = Math.ceil(leftMs / 1000);
  const percent = Math.min(100, (leftMs / (totalSeconds * 1000)) * 100);
  const isUrgent = seconds <= 5;

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="flex items-center justify-between text-xs font-bold mb-1">
        <span className="flex items-center gap-1 text-slate-300">
          <Clock className="w-3.5 h-3.5" /> Thời gian còn lại
        </span>
        <span className={isUrgent ? 'text-red-400 animate-pulse text-sm' : 'text-amber-300'}>
          {seconds}s
        </span>
      </div>
      <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden border border-slate-700">
        <div
          className={`h-full transition-all duration-100 ${
            isUrgent ? 'bg-red-500' : 'bg-amber-400'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}