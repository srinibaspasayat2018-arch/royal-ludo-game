import React from 'react';
import { BoardDesignConfig, BoardThemeId, TokenStyleId } from '../types/ludo';
import { BOARD_THEMES } from '../utils/ludoEngine';

interface BoardCustomizerProps {
  design: BoardDesignConfig;
  onChange: (next: BoardDesignConfig) => void;
}

const TOKEN_STYLES: { id: TokenStyleId; label: string; subtitle: string }[] = [
  { id: 'crown', label: 'Royal Crowns', subtitle: 'Embossed gold crest' },
  { id: 'gem', label: 'Faceted Gems', subtitle: 'Cut jewel centerpiece' },
  { id: 'classic', label: 'Parlor Rings', subtitle: 'Concentric inlay' },
];

export const BoardCustomizer: React.FC<BoardCustomizerProps> = ({
  design,
  onChange,
}) => {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-amber-100 mb-2">
          Board Material & Finish
        </h3>
        <div className="grid grid-cols-1 gap-2">
          {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((themeId) => {
            const theme = BOARD_THEMES[themeId];
            const active = design.theme === themeId;
            return (
              <button
                key={themeId}
                type="button"
                onClick={() => onChange({ ...design, theme: themeId })}
                className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors min-h-[52px] ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-50'
                    : 'bg-white/[0.03] border-white/10 text-stone-300 hover:border-amber-500/40'
                }`}
              >
                <span
                  className="w-9 h-9 rounded-lg shrink-0 border-2 shadow-inner"
                  style={{
                    background: `linear-gradient(135deg, ${theme.frameBg} 50%, ${theme.tileBg} 50%)`,
                    borderColor: theme.goldAccent,
                  }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{theme.name}</div>
                  <div className="text-[11px] text-stone-400 truncate">
                    {theme.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-amber-100 mb-2">
          Ornate Piece Design
        </h3>
        <div className="grid grid-cols-3 gap-1.5">
          {TOKEN_STYLES.map((style) => {
            const active = design.tokenStyle === style.id;
            return (
              <button
                key={style.id}
                type="button"
                onClick={() => onChange({ ...design, tokenStyle: style.id })}
                className={`px-2.5 py-2.5 rounded-xl border text-center transition-colors min-h-[48px] ${
                  active
                    ? 'bg-amber-500/15 border-amber-400 text-amber-100'
                    : 'bg-white/[0.03] border-white/10 text-stone-300 hover:border-amber-500/40'
                }`}
              >
                <div className="text-xs font-semibold truncate">{style.label}</div>
                <div className="text-[10px] text-stone-400 truncate mt-0.5">
                  {style.subtitle}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-white/[0.03] border border-white/10">
        <div>
          <div className="text-xs font-semibold text-stone-200">
            Home Entry Arrows
          </div>
          <div className="text-[11px] text-stone-400">
            Show colored directional indicators on home turns
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={design.showPathArrows}
          onClick={() =>
            onChange({ ...design, showPathArrows: !design.showPathArrows })
          }
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[38px] min-w-[60px] ${
            design.showPathArrows
              ? 'bg-amber-500 text-stone-950'
              : 'bg-stone-800 text-stone-300'
          }`}
        >
          {design.showPathArrows ? 'On' : 'Off'}
        </button>
      </div>
    </div>
  );
};
