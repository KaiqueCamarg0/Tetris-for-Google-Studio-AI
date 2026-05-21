import React from 'react';
import { PlayerScore } from '../types';
import { Trophy, RefreshCw } from 'lucide-react';

interface LeaderboardProps {
  scores: PlayerScore[];
  onClearScores?: () => void;
  currentScore?: number;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  scores,
  onClearScores,
  currentScore,
}) => {
  return (
    <div className="bg-slate-900 border-2 border-slate-800 rounded-lg p-4 flex flex-col flex-1 h-full min-h-[300px]">
      <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-2">
        <span className="text-xs uppercase tracking-widest text-slate-400 font-bold flex items-center gap-2">
          <Trophy className="w-3.5 h-3.5 text-yellow-400" /> Hall of Fame
        </span>
        {onClearScores && scores.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm('Tem certeza que deseja apagar todos os recordes?')) {
                onClearScores();
              }
            }}
            title="Resetar placar"
            className="p-1 hover:bg-slate-800 text-slate-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        )}
      </div>

      {scores.length === 0 ? (
        <div className="text-center py-8 text-slate-500 font-mono text-xs border border-dashed border-slate-850 rounded">
          Nenhum recorde registrado ainda.
        </div>
      ) : (
        <div className="space-y-3 font-mono text-xs overflow-y-auto max-h-[320px] pr-1">
          {scores.map((item, index) => {
            const rankNum = String(index + 1).padStart(2, '0');
            const isTop3 = index < 3;
            
            // Text color matches geometric balance design
            let textColorCls = 'text-slate-400';
            if (index === 0) textColorCls = 'text-yellow-400 font-bold';
            else if (index === 1) textColorCls = 'text-slate-200';
            else if (index === 2) textColorCls = 'text-slate-300';

            // Check if this might be highlighted (e.g. matching score just registered)
            const isLatestMatch = currentScore !== undefined && item.score === currentScore;

            return (
              <div
                key={`${item.name}-${item.score}-${index}`}
                className={`flex justify-between items-center py-1 px-2 rounded transition-all duration-300 ${
                  isLatestMatch
                    ? 'bg-cyan-950/30 border border-cyan-800 shadow-inner'
                    : 'hover:bg-slate-800/40'
                } ${textColorCls}`}
              >
                <div className="flex gap-3 items-center">
                  <span className="text-slate-500 font-medium">{rankNum}</span>
                  <span className="font-semibold tracking-wider uppercase">
                    {item.name}
                  </span>
                </div>
                <div className="text-right">
                  <span className="font-bold">
                    {item.score.toLocaleString('pt-BR')}
                  </span>
                  <span className="text-[9px] text-slate-500 block">
                    Lvl {item.level} • {item.lines} lin
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* NES multiplier style box beneath */}
      <div className="mt-auto pt-4 border-t border-slate-800/50 flex flex-col items-center bg-slate-950/20 rounded p-2 text-center">
        <p className="text-[9px] text-slate-500 uppercase tracking-tighter">
          Multiplicador de Linha
        </p>
        <p className="text-lg font-bold text-pink-400 font-mono">x{scores.length > 0 ? (scores.length * 0.5).toFixed(1) : "1.0"}</p>
      </div>
    </div>
  );
};

