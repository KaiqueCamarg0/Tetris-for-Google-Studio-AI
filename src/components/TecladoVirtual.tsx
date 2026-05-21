import React from 'react';
import { ArrowLeft, ArrowRight, ArrowDown, RotateCw, ShieldAlert } from 'lucide-react';

interface TecladoVirtualProps {
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRotate: () => void;
  onSoftDrop: () => void;
  onHardDrop: () => void;
  onHold?: () => void;
  disabled?: boolean;
}

export const TecladoVirtual: React.FC<TecladoVirtualProps> = ({
  onMoveLeft,
  onMoveRight,
  onRotate,
  onSoftDrop,
  onHardDrop,
  disabled = false,
}) => {
  return (
    <div className={`mt-5 select-none ${disabled ? 'opacity-40 pointer-events-none' : ''}`}>
      {/* Container holding D-pad on left and Action Buttons on right */}
      <div className="grid grid-cols-2 gap-4 max-w-sm mx-auto bg-slate-950/80 p-3 rounded-2xl border border-slate-800/80 shadow-inner">
        
        {/* Left Side: Directional Pad */}
        <div className="flex flex-col items-center justify-center">
          <span className="text-[10px] uppercase text-slate-500 tracking-wider mb-2 font-display">D-PAD (Movimento)</span>
          <div className="relative w-36 h-28">
            {/* Left Button */}
            <button
              onClick={onMoveLeft}
              disabled={disabled}
              className="absolute left-1 top-10 w-11 h-11 bg-slate-800 hover:bg-slate-700 active:scale-90 border-t border-b border-l border-slate-700/80 rounded-l-xl text-cyan-400 active:text-cyan-300 shadow-md cursor-pointer flex items-center justify-center transition-all"
              title="Mover Esquerda"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            {/* Right Button */}
            <button
              onClick={onMoveRight}
              disabled={disabled}
              className="absolute right-1 top-10 w-11 h-11 bg-slate-800 hover:bg-slate-700 active:scale-90 border-t border-b border-r border-slate-700/80 rounded-r-xl text-cyan-400 active:text-cyan-300 shadow-md cursor-pointer flex items-center justify-center transition-all"
              title="Mover Direita"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            {/* Soft Drop Button */}
            <button
              onMouseDown={onSoftDrop}
              onTouchStart={onSoftDrop}
              disabled={disabled}
              className="absolute left-12 top-14 w-12 h-11 bg-slate-800 hover:bg-slate-700 active:scale-90 border-b border-l border-r border-slate-700/80 rounded-b-xl text-amber-400 active:text-amber-300 shadow-md cursor-pointer flex items-center justify-center transition-all"
              title="Acelerar Queda"
            >
              <ArrowDown className="w-5 h-5 animate-pulse" />
            </button>
          </div>
        </div>

        {/* Right Side: Action Trigger Buttons */}
        <div className="flex flex-col items-center justify-center border-l border-slate-850 pl-3">
          <span className="text-[10px] uppercase text-slate-500 tracking-wider mb-2 font-display">Ações (Girar / Soltar)</span>
          <div className="flex gap-3 justify-center items-center h-28">
            {/* Rotate Button */}
            <button
              onClick={onRotate}
              disabled={disabled}
              className="w-14 h-14 bg-gradient-to-br from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 active:scale-90 border border-pink-400/50 hover:border-pink-300 rounded-full text-white shadow-lg shadow-pink-500/20 active:shadow-none flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
              title="Rotacionar Bloco"
            >
              <RotateCw className="w-6 h-6 animate-spin-slow" />
              <span className="text-[8px] font-bold tracking-tighter uppercase">Girar</span>
            </button>

            {/* Hard Drop Button */}
            <button
              onClick={onHardDrop}
              disabled={disabled}
              className="w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 active:scale-90 border border-purple-400/50 hover:border-purple-300 rounded-full text-white shadow-lg shadow-purple-500/20 active:shadow-none flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer"
              title="Queda Instantânea"
            >
              <span className="text-sm font-black font-display tracking-tight text-yellow-300">⚡</span>
              <span className="text-[8px] font-bold tracking-tighter uppercase">Soltar</span>
            </button>
          </div>
        </div>

      </div>
      
      {/* Keyboard guide helper */}
      <div className="text-center mt-2.5 text-[10px] text-slate-500/80 font-sans tracking-wide">
        Suporta teclado: <span className="text-slate-400 font-mono">← →</span> para mover,{' '}
        <span className="text-slate-400 font-mono">↑ / Z</span> para girar,{' '}
        <span className="text-slate-400 font-mono">↓</span> para descer rápido,{' '}
        <span className="text-slate-400 font-mono">Espaço</span> para queda instantânea.
      </div>
    </div>
  );
};
