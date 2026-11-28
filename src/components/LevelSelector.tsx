import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Infinity as InfinityIcon, Lock } from 'lucide-react';

interface LevelSelectorProps {
  level: number;
  highestLevel: number;
  maxLevels: number | null;
  accentColor: string;
  subtitle?: string;
  onChangeLevel: (lvl: number) => void;
}

const PAGE_SIZE = 20;

export const LevelSelector: React.FC<LevelSelectorProps> = ({
  level,
  highestLevel,
  maxLevels,
  accentColor,
  subtitle,
  onChangeLevel,
}) => {
  const [browseOpen, setBrowseOpen] = useState(false);
  const [page, setPage] = useState(() => Math.floor((level - 1) / PAGE_SIZE));

  useEffect(() => {
    setPage(Math.floor((level - 1) / PAGE_SIZE));
  }, [level]);

  const maxAllowed = maxLevels !== null ? Math.min(maxLevels, highestLevel) : highestLevel;

  if (maxLevels === null) {
    // Infinite Educational Mode Selector
    return (
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#17171A]">
              <span>Level {level}</span>
              <span className="text-[#5F5E5B] inline-flex items-center gap-0.5 font-medium">
                · <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" /> Infinite
              </span>
            </div>
            {subtitle && (
              <p className="text-[11px] text-[#5F5E5B] truncate mt-0.5">{subtitle}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous level"
              disabled={level <= 1}
              onClick={() => onChangeLevel(Math.max(1, level - 1))}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white border border-[#E4E2DC] text-[#17171A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="min-w-[52px] text-center font-mono-tabular text-xs font-bold text-[#17171A]">
              Lv {level}
            </span>
            <button
              type="button"
              aria-label="Next level"
              disabled={level >= maxAllowed}
              onClick={() => onChangeLevel(Math.min(maxAllowed, level + 1))}
              className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white border border-[#E4E2DC] text-[#17171A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed touch-manipulation"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {level < maxAllowed && (
              <button
                type="button"
                onClick={() => onChangeLevel(maxAllowed)}
                style={{ backgroundColor: accentColor }}
                className="h-9 px-2.5 text-xs font-semibold text-white rounded-lg cursor-pointer touch-manipulation whitespace-nowrap"
              >
                Lv {maxAllowed}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // 200-Level Arcade / Sports Selector
  const totalPages = Math.ceil(maxLevels / PAGE_SIZE);
  const startLvl = page * PAGE_SIZE + 1;
  const endLvl = Math.min(maxLevels, startLvl + PAGE_SIZE - 1);

  return (
    <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#17171A]">
            Level {level} <span className="text-[#5F5E5B] font-medium">/ {maxLevels}</span>
          </div>
          {subtitle && (
            <p className="text-[11px] text-[#5F5E5B] truncate mt-0.5">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Previous level"
            disabled={level <= 1}
            onClick={() => onChangeLevel(Math.max(1, level - 1))}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white border border-[#E4E2DC] text-[#17171A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed touch-manipulation"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next unlocked level"
            disabled={level >= maxAllowed}
            onClick={() => onChangeLevel(Math.min(maxAllowed, level + 1))}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg bg-white border border-[#E4E2DC] text-[#17171A] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed touch-manipulation"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setBrowseOpen((o) => !o)}
            className="h-9 px-3 text-xs font-semibold bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] text-[#17171A] rounded-lg cursor-pointer touch-manipulation whitespace-nowrap"
          >
            {browseOpen ? 'Hide 1–200' : 'Levels 1–200'}
          </button>
        </div>
      </div>

      {browseOpen && (
        <div className="pt-2 border-t border-[#E4E2DC] space-y-2">
          {/* 10 Range Tabs: 1-20 .. 181-200 */}
          <div className="grid grid-cols-5 gap-1">
            {Array.from({ length: totalPages }).map((_, pIdx) => {
              const pStart = pIdx * PAGE_SIZE + 1;
              const pEnd = Math.min(maxLevels, pStart + PAGE_SIZE - 1);
              const active = pIdx === page;
              return (
                <button
                  key={pIdx}
                  type="button"
                  onClick={() => setPage(pIdx)}
                  className={`py-1 px-1 text-[10px] font-mono-tabular font-semibold rounded cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#17171A] text-white'
                      : 'bg-white text-[#5F5E5B] border border-[#E4E2DC] hover:text-[#17171A]'
                  }`}
                >
                  {pStart}-{pEnd}
                </button>
              );
            })}
          </div>

          {/* 20-Level Grid for Selected Range */}
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: endLvl - startLvl + 1 }).map((_, idx) => {
              const lvl = startLvl + idx;
              const locked = lvl > highestLevel;
              const selected = lvl === level;
              return (
                <button
                  key={lvl}
                  type="button"
                  disabled={locked}
                  onClick={() => {
                    onChangeLevel(lvl);
                    setBrowseOpen(false);
                  }}
                  style={selected ? { backgroundColor: accentColor } : undefined}
                  className={`h-8 rounded-md text-xs font-mono-tabular font-bold inline-flex items-center justify-center gap-0.5 transition-colors touch-manipulation ${
                    selected
                      ? 'text-white cursor-pointer'
                      : locked
                        ? 'bg-[#ECEAE3] text-[#9CA3AF] border border-[#E4E2DC] cursor-not-allowed'
                        : 'bg-white text-[#17171A] border border-[#E4E2DC] hover:bg-[#ECEAE3] cursor-pointer'
                  }`}
                >
                  {locked && <Lock className="w-2.5 h-2.5 opacity-60" aria-hidden="true" />}
                  <span>{lvl}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
