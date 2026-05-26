'use client';

import { useMemo, useState } from 'react';
import { diffWords } from 'diff';
import { CheckCircle2, PenLine, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

function DiffItem({ original, optimized, type, index }) {
  const hasChanged = original !== optimized;

  const changes = useMemo(() => {
    if (!hasChanged) return [];
    return diffWords(original, optimized);
  }, [original, optimized, hasChanged]);

  return (
    <div className={cn('p-4 transition-colors', hasChanged ? 'bg-white' : 'bg-slate-50/50')}>
      <div className="flex items-center gap-2 mb-2.5">
        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
          #{index + 1}
        </span>
        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 border border-slate-200">
          {type}
        </span>
        {hasChanged ? (
          <span className="text-xs font-medium text-amber-600 flex items-center gap-1">
            <PenLine className="w-3 h-3" />
            Modified
          </span>
        ) : (
          <span className="text-xs text-slate-400 flex items-center gap-1">
            <Minus className="w-3 h-3" />
            No change
          </span>
        )}
      </div>

      {hasChanged ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="text-sm rounded-lg p-3 bg-red-50 border border-red-100">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-red-400 mb-1.5">
              Original
            </p>
            <p className="text-slate-700 leading-relaxed">
              {changes.map((part, i) =>
                part.added ? null : (
                  <span
                    key={i}
                    className={part.removed ? 'bg-red-200/70 text-red-800 rounded px-0.5' : ''}
                  >
                    {part.value}
                  </span>
                )
              )}
            </p>
          </div>

          <div className="text-sm rounded-lg p-3 bg-emerald-50 border border-emerald-100">
            <p className="text-[10px] uppercase tracking-wider font-semibold text-emerald-400 mb-1.5">
              Optimized
            </p>
            <p className="text-slate-700 leading-relaxed">
              {changes.map((part, i) =>
                part.removed ? null : (
                  <span
                    key={i}
                    className={
                      part.added ? 'bg-emerald-200/70 text-emerald-800 rounded px-0.5' : ''
                    }
                  >
                    {part.value}
                  </span>
                )
              )}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500 leading-relaxed pl-1">{original}</p>
      )}
    </div>
  );
}

export default function DiffViewer({ items, optimizedMap }) {
  const [filter, setFilter] = useState('all');

  const stats = useMemo(() => {
    let changed = 0;
    let unchanged = 0;
    items.forEach((item) => {
      const opt = optimizedMap[item.id];
      if (opt !== undefined && opt !== item.content) changed++;
      else unchanged++;
    });
    return { changed, unchanged, total: items.length };
  }, [items, optimizedMap]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const opt = optimizedMap[item.id];
      const hasChanged = opt !== undefined && opt !== item.content;
      if (filter === 'changed') return hasChanged;
      if (filter === 'unchanged') return !hasChanged;
      return true;
    });
  }, [items, optimizedMap, filter]);

  const filters = [
    { key: 'all', label: `All (${stats.total})` },
    { key: 'changed', label: `Changed (${stats.changed})` },
    { key: 'unchanged', label: `Unchanged (${stats.unchanged})` },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          <h3 className="font-semibold text-slate-900">Optimization Results</h3>
        </div>
        <div className="flex items-center gap-1.5">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                'px-3 py-1 rounded-md text-xs font-medium transition-colors',
                filter === f.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-100 max-h-[700px] overflow-y-auto scrollbar-thin">
        {filteredItems.map((item) => (
          <DiffItem
            key={item.id}
            original={item.content}
            optimized={optimizedMap[item.id] ?? item.content}
            type={item.type}
            index={item.id}
          />
        ))}
        {filteredItems.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-400">
            No items match the selected filter
          </div>
        )}
      </div>
    </div>
  );
}
