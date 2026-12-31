import { BookHeart, Eye, Flower2, Heart, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { NEW_YEAR_WISH, RIFAT_FINALE_TALKS, TRUE_PARTNER_NAME, TRUE_PLAYER_NAME } from '../game/notesAndWish';
import { PixelPortrait } from './PixelPortrait';

interface FinaleOverlayProps {
  notesCount: number;
  hasSecret: boolean;
  score: number;
  rank: 'S' | 'A' | 'B' | 'C';
  bestScore: number;
  bestRank: 'S' | 'A' | 'B' | 'C';
  onLaunchFirework: () => void;
  onFlowerRain: () => void;
  onOpenNotes: () => void;
  onReplay: () => void;
}

export function FinaleOverlay({
  notesCount,
  hasSecret,
  score,
  rank,
  bestScore,
  bestRank,
  onLaunchFirework,
  onFlowerRain,
  onOpenNotes,
  onReplay,
}: FinaleOverlayProps) {
  const [showCard, setShowCard] = useState(true);
  const [talkIdx, setTalkIdx] = useState(0);
  const [showFullWish, setShowFullWish] = useState(false);

  // Gently advance Rifat's loving spoken lines so Kaifa reads them effortlessly
  useEffect(() => {
    if (showFullWish) return;
    if (talkIdx >= RIFAT_FINALE_TALKS.length - 1) return;
    const t = window.setTimeout(() => setTalkIdx((i) => i + 1), 4200);
    return () => window.clearTimeout(t);
  }, [talkIdx, showFullWish]);

  if (!showCard) {
    return (
      <div className="fixed inset-0 z-25 flex flex-col justify-between items-center px-3 pt-[max(18px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] pointer-events-none">
        {/* Giant glowing shimmering sky banner while watching sprites & flower rain */}
        <div className="text-center px-1 max-w-[96vw]">
          <p className="banner-shimmer font-pixel text-[18px] min-[390px]:text-[22px] sm:text-4xl md:text-[42px] leading-tight tracking-wide">
            {NEW_YEAR_WISH.bannerLine1}
          </p>
          <p className="banner-shimmer-rose mt-1.5 font-pixel text-[12px] min-[390px]:text-[14px] sm:text-2xl tracking-[0.12em]">
            {NEW_YEAR_WISH.bannerLine2}
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onFlowerRain}
            className="pixel-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#ff9ec2] text-[#1a112b] font-pixel text-[11px] cursor-pointer"
          >
            <Flower2 className="w-3.5 h-3.5" />
            <span>Flowers</span>
          </button>
          <button
            type="button"
            onClick={onLaunchFirework}
            className="pixel-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#ffd166] text-[#1a112b] font-pixel text-[11px] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Firework</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCard(true)}
            className="pixel-btn-ghost px-4 py-2.5 bg-[#1a112b]/90 text-[#fff5e4] font-pixel text-[11px] cursor-pointer"
          >
            Read Wish
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-25 flex flex-col items-center justify-center p-2.5 sm:p-5 gap-2.5 sm:gap-4 pointer-events-none">
      {/* HUGE shimmering celebratory sky banner */}
      <div className="text-center pointer-events-none px-1 max-w-[96vw]">
        <h1 className="banner-shimmer font-pixel text-[17px] min-[390px]:text-[21px] sm:text-3xl md:text-[38px] leading-tight tracking-wide">
          {NEW_YEAR_WISH.bannerLine1}
        </h1>
        <p className="banner-shimmer-rose mt-1 font-pixel text-[11.5px] min-[390px]:text-[13px] sm:text-xl tracking-[0.12em]">
          {NEW_YEAR_WISH.bannerLine2}
        </p>
      </div>

      <div className="modal-pop pointer-events-auto w-full max-w-lg max-h-[68dvh] sm:max-h-[75vh] overflow-y-auto bg-[#160e28]/88 backdrop-blur-sm border-2 border-[#ff9ec2]/55 px-3.5 py-3.5 sm:px-7 sm:py-5 pixel-frame text-center flex flex-col items-center gap-2.5 sm:gap-3">
        <div className="flex items-center justify-center gap-3">
          <div className="p-0.5 bg-[#ffd166] shadow-[0_0_14px_rgba(255,209,102,0.4)] shrink-0">
            <PixelPortrait char="kaifa" alt={TRUE_PLAYER_NAME} className="w-12 h-12 sm:w-14 sm:h-14" />
          </div>
          <Heart className="w-5 h-5 fill-[#ff7aa2] text-[#ff7aa2] motion-twinkle shrink-0" />
          <div className="p-0.5 bg-[#ff7aa2] shadow-[0_0_14px_rgba(255,122,162,0.4)] shrink-0">
            <PixelPortrait char="partner" alt={TRUE_PARTNER_NAME} className="w-12 h-12 sm:w-14 sm:h-14" />
          </div>
        </div>

        {!showFullWish ? (
          <div className="w-full bg-[#fff5e4] text-[#2c1d38] px-4 py-4 border-2 border-[#ffd166]/80 space-y-2.5 text-center">
            <p className="font-pixel text-[10px] text-[#a83860]">{TRUE_PARTNER_NAME} SAYS</p>
            <p className="text-[15px] sm:text-base font-bold leading-relaxed text-[#3a264b] min-h-[56px] flex items-center justify-center">
              &ldquo;{RIFAT_FINALE_TALKS[talkIdx]}&rdquo;
            </p>
            <div className="flex items-center justify-center gap-2 pt-1">
              {talkIdx < RIFAT_FINALE_TALKS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setTalkIdx((i) => i + 1)}
                  className="pixel-btn-primary px-4 py-2 bg-[#ffd166] text-[#1a112b] font-pixel text-[10px] cursor-pointer"
                >
                  Next ({talkIdx + 1}/{RIFAT_FINALE_TALKS.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowFullWish(true)}
                  className="pixel-btn-primary px-4 py-2 bg-[#ff9ec2] text-[#1a112b] font-pixel text-[10px] cursor-pointer"
                >
                  Open New Year Wish
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowFullWish(true)}
                className="text-[11px] font-bold text-[#8e3352] underline cursor-pointer px-2"
              >
                Read Letter
              </button>
            </div>
          </div>
        ) : (
          <div className="w-full text-left bg-[#fff5e4] text-[#2c1d38] px-4 py-4 sm:px-5 border-2 border-[#ffd166]/80 space-y-2 text-[13.5px] sm:text-[14.5px] leading-relaxed font-semibold">
            <p className="text-[#a83860] font-bold">{NEW_YEAR_WISH.salutation}</p>
            {NEW_YEAR_WISH.paragraphs.map((para, i) => (
              <p key={i} className="text-[#3a264b]">
                {para}
              </p>
            ))}
            <div className="pt-2 border-t border-[#e3cba4] flex items-center justify-between gap-2 text-[#9e3357] font-bold">
              <span>{NEW_YEAR_WISH.closing}</span>
              <span className="font-pixel text-xs text-[#2c1d38] shrink-0">— {NEW_YEAR_WISH.signature}</span>
            </div>
          </div>
        )}

        {/* Compact Score & Rank Medal Strip */}
        <div className="w-full flex items-center justify-between gap-2 px-3.5 py-2 bg-[#25173c] border-2 border-[#ffd166]/40 text-left">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-8 h-8 bg-[#ffd166] text-[#1a112b] font-pixel text-sm border-2 border-[#1a112b]">
              {rank}
            </span>
            <div>
              <p className="font-pixel text-[9px] text-[#d8b4ff]">SCORE</p>
              <p className="font-pixel text-xs text-[#fff5e4] tabular-nums">{score}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-pixel text-[9px] text-[#ffb3c8]">BEST ({bestRank})</p>
            <p className="font-pixel text-xs text-[#ffd166] tabular-nums">{Math.max(bestScore, score)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={onFlowerRain}
            className="pixel-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#ff9ec2] text-[#1a112b] font-pixel text-[10px] cursor-pointer"
          >
            <Flower2 className="w-3.5 h-3.5" />
            <span>Flowers</span>
          </button>

          <button
            type="button"
            onClick={onLaunchFirework}
            className="pixel-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#ffd166] text-[#1a112b] font-pixel text-[10px] cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Firework</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCard(false)}
            className="pixel-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 bg-[#281a40] text-[#fff5e4] font-pixel text-[10px] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-[#ffd166]" />
            <span>Watch Sky</span>
          </button>

          <button
            type="button"
            onClick={onOpenNotes}
            className="pixel-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 bg-[#281a40] text-[#fff5e4] font-pixel text-[10px] cursor-pointer"
          >
            <BookHeart className="w-3.5 h-3.5 text-[#ff7aa2]" />
            <span>Letters ({notesCount}/12{hasSecret ? '+1' : ''})</span>
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="pixel-btn-ghost inline-flex items-center gap-1.5 px-3 py-2 bg-transparent text-[#ffe8bd] font-pixel text-[10px] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Replay</span>
          </button>
        </div>
      </div>
    </div>
  );
}
