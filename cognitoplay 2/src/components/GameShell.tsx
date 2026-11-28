import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  HelpCircle,
  KeyRound,
  Lightbulb,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameDefinition, GameShellState, RunSummary } from '../types/game';
import { GameEmblemSvg } from './GameArtwork';

interface GameShellProps {
  game: GameDefinition;
  shellState: GameShellState;
  bestScore: number;
  muted: boolean;
  allowPKeyPause?: boolean;
  onToggleMute: () => void;
  onStart: () => void;
  onPauseToggle: () => void;
  onRestart: () => void;
  onNextLevel?: () => void;
  onBackToHub: () => void;
  summary: RunSummary | null;
  hudContent?: React.ReactNode;
  titleSetupContent?: React.ReactNode;
  hideTitleStart?: boolean;
  answerKeyContent?: React.ReactNode;
  children: React.ReactNode;
}

export const GameShell: React.FC<GameShellProps> = ({
  game,
  shellState,
  bestScore,
  muted,
  allowPKeyPause = true,
  onToggleMute,
  onStart,
  onPauseToggle,
  onRestart,
  onNextLevel,
  onBackToHub,
  summary,
  hudContent,
  titleSetupContent,
  hideTitleStart = false,
  answerKeyContent,
  children,
}) => {
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [answerKeyOpen, setAnswerKeyOpen] = useState(false);

  useEffect(() => {
    document.body.dataset.state = shellState;
    return () => {
      document.body.dataset.state = 'title';
    };
  }, [shellState]);

  // Close How to Play / Answer Key if game switches
  useEffect(() => {
    setHowToPlayOpen(false);
    setAnswerKeyOpen(false);
  }, [game.id]);

  const openHowToPlay = () => {
    if (shellState === 'playing') {
      onPauseToggle();
    }
    setAnswerKeyOpen(false);
    setHowToPlayOpen(true);
  };

  const openAnswerKey = () => {
    if (!answerKeyContent) return;
    if (shellState === 'playing') {
      onPauseToggle();
    }
    setHowToPlayOpen(false);
    setAnswerKeyOpen(true);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (howToPlayOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setHowToPlayOpen(false);
        }
        return;
      }

      if (answerKeyOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          setAnswerKeyOpen(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (shellState === 'title') {
        if (!hideTitleStart && (e.key === 'Enter' || e.key === ' ') && !isInput) {
          e.preventDefault();
          onStart();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (shellState === 'playing' || shellState === 'paused') {
          e.preventDefault();
          onPauseToggle();
        }
        return;
      }

      if (allowPKeyPause && !isInput && (e.key === 'p' || e.key === 'P')) {
        if (shellState === 'playing' || shellState === 'paused') {
          e.preventDefault();
          onPauseToggle();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [howToPlayOpen, answerKeyOpen, shellState, allowPKeyPause, hideTitleStart, onStart, onPauseToggle]);

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F6F2] text-[#17171A] select-none sm:select-auto">
      {/* Compact Responsive Game HUD Header */}
      <header className="bg-white border-b border-[#E4E2DC] shrink-0">
        <div className="h-12 sm:h-14 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onBackToHub();
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-1.5 text-sm font-medium text-[#17171A] bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Hub</span>
            </button>
            <span className="hidden sm:inline text-[#D4D1C8]" aria-hidden="true">
              /
            </span>
            <h1 className="font-display font-bold text-sm sm:text-lg tracking-tight truncate">
              {game.title}
            </h1>
          </div>

          {/* Desktop/Tablet Inline HUD Slot */}
          <div className="hidden md:flex items-center gap-5 min-w-0">{hudContent}</div>

          {/* Utility Controls (44px tap targets on mobile) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {answerKeyContent && (
              <button
                type="button"
                tabIndex={-1}
                data-answerkey-header="true"
                aria-label="Answer key"
                title="Answer Key"
                onClick={(e) => {
                  e.currentTarget.blur();
                  openAnswerKey();
                }}
                className="h-10 sm:h-9 px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
              >
                <KeyRound className="w-4 h-4 text-amber-700" />
                <span className="hidden sm:inline">Answer Key</span>
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-howtoplay-header="true"
              aria-label="How to play"
              title="How to Play"
              onClick={(e) => {
                e.currentTarget.blur();
                openHowToPlay();
              }}
              className="h-10 sm:h-9 px-2.5 sm:px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#E4E2DC] bg-[#F7F6F2] hover:bg-[#ECEAE3] text-[#17171A] text-xs font-semibold transition-colors cursor-pointer touch-manipulation whitespace-nowrap"
            >
              <HelpCircle className="w-4 h-4 text-[#4C1D95]" />
              <span className="hidden sm:inline">How to Play</span>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute' : 'Mute'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-lg border border-[#E4E2DC] bg-white hover:bg-[#F7F6F2] text-[#17171A] transition-colors cursor-pointer touch-manipulation"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {shellState !== 'title' && (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  aria-label={shellState === 'paused' ? 'Resume game' : 'Pause game'}
                  title={shellState === 'paused' ? 'Resume' : 'Pause'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPauseToggle();
                  }}
                  className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-lg border border-[#E4E2DC] bg-white hover:bg-[#F7F6F2] text-[#17171A] transition-colors cursor-pointer touch-manipulation"
                >
                  {shellState === 'paused' ? (
                    <Play className="w-4 h-4" />
                  ) : (
                    <Pause className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="Restart game"
                  title="Restart"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="w-10 h-10 sm:w-9 sm:h-9 inline-flex items-center justify-center rounded-lg border border-[#E4E2DC] bg-white hover:bg-[#F7F6F2] text-[#17171A] transition-colors cursor-pointer touch-manipulation"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile/Small-Tablet Compact Secondary HUD Strip */}
        {hudContent && (
          <div className="md:hidden px-3 py-1.5 border-t border-[#E4E2DC] bg-[#F7F6F2]/70 flex items-center justify-center">
            {hudContent}
          </div>
        )}
      </header>

      {/* Main Playfield Container */}
      <main className="relative flex-1 flex flex-col items-center justify-center p-2.5 sm:p-5 overflow-x-hidden overflow-y-auto">
        <div className="w-full max-w-5xl flex-1 flex flex-col items-center justify-center">
          {children}
        </div>

        {/* Title Screen Overlay */}
        {shellState === 'title' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#F7F6F2]/95 p-2.5 sm:p-4 overflow-y-auto">
            <div className="w-full max-w-2xl max-h-[calc(100dvh-4.25rem)] overflow-y-auto bg-white border border-[#E4E2DC] rounded-2xl p-4 sm:p-6 shadow-sm text-center flex flex-col items-center">
              <div className="mb-2.5 p-2.5 sm:p-3 rounded-2xl bg-[#F7F6F2] border border-[#E4E2DC]">
                <GameEmblemSvg gameId={game.id} className="w-10 h-10 sm:w-12 sm:h-12" />
              </div>

              <p className="text-[11px] sm:text-xs font-medium text-[#5F5E5B] mb-1">
                {game.categoryLabel} · {game.genreMeta}
                {bestScore > 0 ? ` · Best ${bestScore}` : ''}
              </p>

              <h2 className="font-display text-xl sm:text-3xl font-extrabold tracking-tight text-[#17171A] mb-1.5 text-balance">
                {game.title}
              </h2>

              <p className="text-xs sm:text-sm text-[#5F5E5B] max-w-lg mb-3.5 leading-snug">
                {game.shortDesc}
              </p>

              {titleSetupContent && (
                <div className="w-full mb-4 text-left">{titleSetupContent}</div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-2.5 w-full">
                {!hideTitleStart && (
                  <button
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onStart();
                    }}
                    style={{ backgroundColor: game.accentColor }}
                    className="min-h-[46px] px-7 py-2.5 text-sm sm:text-base font-semibold text-white rounded-xl hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
                  >
                    Start {game.title}
                  </button>
                )}
                <button
                  type="button"
                  data-howtoplay="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    openHowToPlay();
                  }}
                  className="min-h-[46px] px-5 py-2.5 text-sm font-semibold text-[#17171A] bg-[#F7F6F2] border border-[#E4E2DC] hover:bg-[#ECEAE3] rounded-xl inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 touch-manipulation"
                >
                  <HelpCircle className="w-4 h-4 text-[#4C1D95]" />
                  <span>How to Play</span>
                </button>
              </div>

              <p className="mt-3 text-[11px] text-[#5F5E5B] font-mono-tabular leading-relaxed">
                {game.controlsHint}
              </p>
            </div>
          </div>
        )}

        {/* Pause Modal Overlay */}
        {shellState === 'paused' && !howToPlayOpen && !answerKeyOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Game paused"
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#17171A]/55 p-4"
          >
            <div className="w-full max-w-sm bg-white border border-[#E4E2DC] rounded-2xl p-6 sm:p-7 shadow-lg text-center">
              <p className="text-xs font-medium text-[#5F5E5B] mb-1">{game.title}</p>
              <h2 className="font-display text-2xl font-bold text-[#17171A] mb-5">
                Game Paused
              </h2>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPauseToggle();
                  }}
                  style={{ backgroundColor: game.accentColor }}
                  className="w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold text-white rounded-xl hover:opacity-90 transition-opacity cursor-pointer touch-manipulation"
                >
                  Resume Game
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    openHowToPlay();
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold text-[#17171A] bg-[#F7F6F2] border border-[#E4E2DC] hover:bg-[#ECEAE3] rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
                >
                  <HelpCircle className="w-4 h-4 text-[#4C1D95]" />
                  <span>How to Play</span>
                </button>
                {answerKeyContent && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      openAnswerKey();
                    }}
                    className="w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold text-amber-950 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
                  >
                    <KeyRound className="w-4 h-4 text-amber-700" />
                    <span>Answer Key</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 text-sm font-semibold text-[#17171A] bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-xl transition-colors cursor-pointer touch-manipulation"
                >
                  Restart Round
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onBackToHub();
                  }}
                  className="w-full min-h-[44px] py-2.5 px-4 text-sm font-medium text-[#5F5E5B] hover:text-[#17171A] rounded-xl transition-colors cursor-pointer touch-manipulation"
                >
                  Exit to Hub
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over / Victory Modal Overlay */}
        {shellState === 'gameover' && summary && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={summary.headline}
            className="absolute inset-0 z-30 flex items-center justify-center bg-[#17171A]/55 p-4"
          >
            <div className="w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto bg-white border border-[#E4E2DC] rounded-2xl p-6 sm:p-8 shadow-lg text-center">
              <p className="text-xs font-semibold tracking-wide text-[#5F5E5B] mb-1">
                {summary.won ? 'ROUND COMPLETE' : 'ROUND ENDED'} · {game.title}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#17171A] mb-2">
                {summary.headline}
              </h2>
              <p className="text-sm text-[#5F5E5B] mb-6">{summary.subline}</p>

              <div className="grid grid-cols-3 gap-2.5 mb-6">
                {summary.stats.slice(0, 3).map((st) => (
                  <div
                    key={st.label}
                    className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl py-3 px-2"
                  >
                    <div className="text-[11px] font-medium text-[#5F5E5B] mb-0.5">
                      {st.label}
                    </div>
                    <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#17171A]">
                      {st.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                {summary.canAdvanceLevel && onNextLevel && (
                  <button
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onNextLevel();
                    }}
                    style={{ backgroundColor: game.accentColor }}
                    className="flex-1 min-h-[46px] py-2.5 px-5 text-sm font-semibold text-white rounded-xl hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap touch-manipulation"
                  >
                    {summary.nextLevelLabel || 'Next Level'}
                  </button>
                )}
                <button
                  type="button"
                  data-start={summary.canAdvanceLevel && onNextLevel ? undefined : 'true'}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onRestart();
                  }}
                  style={
                    summary.canAdvanceLevel && onNextLevel
                      ? undefined
                      : { backgroundColor: game.accentColor }
                  }
                  className={`flex-1 min-h-[46px] py-2.5 px-5 text-sm font-semibold rounded-xl transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
                    summary.canAdvanceLevel && onNextLevel
                      ? 'text-[#17171A] bg-[#F7F6F2] hover:bg-[#ECEAE3]'
                      : 'text-white hover:opacity-90'
                  }`}
                >
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onBackToHub();
                  }}
                  className="flex-1 min-h-[46px] py-2.5 px-5 text-sm font-semibold text-[#17171A] bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-xl transition-colors cursor-pointer whitespace-nowrap touch-manipulation"
                >
                  All Games
                </button>
              </div>
              {answerKeyContent && (
                <button
                  type="button"
                  data-answerkey-summary="true"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    openAnswerKey();
                  }}
                  className="mt-2.5 w-full min-h-[44px] py-2 px-4 text-sm font-semibold text-amber-950 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
                >
                  <KeyRound className="w-4 h-4 text-amber-700" />
                  <span>View Answer Key</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* How to Play Guide Modal (Solid backdrop, zero backdrop-blur over WebGL) */}
        {howToPlayOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`How to Play ${game.title}`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setHowToPlayOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#17171A]/70 p-3 sm:p-4"
          >
            <div className="w-full max-w-lg max-h-[92dvh] bg-white border border-[#E4E2DC] rounded-2xl shadow-xl overflow-hidden text-left flex flex-col">
              {/* Modal Top Bar */}
              <div className="shrink-0 px-5 py-4 border-b border-[#E4E2DC] bg-[#F7F6F2] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-white border border-[#E4E2DC] shrink-0">
                    <GameEmblemSvg gameId={game.id} className="w-8 h-8" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#4C1D95]">
                      How to Play
                    </p>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#17171A] truncate">
                      {game.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  data-howtoplay-close="true"
                  aria-label="Close How to Play"
                  onClick={() => setHowToPlayOpen(false)}
                  className="w-9 h-9 rounded-lg bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] inline-flex items-center justify-center text-[#17171A] cursor-pointer shrink-0 touch-manipulation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 min-h-0 p-5 space-y-4 overflow-y-auto">
                {/* Goal */}
                <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F5E5B] mb-1">
                    Goal
                  </div>
                  <p className="text-xs sm:text-sm text-[#17171A] font-medium leading-relaxed">
                    {game.howToPlay.objective}
                  </p>
                </div>

                {/* Step-by-Step */}
                <div>
                  <div className="text-xs font-bold text-[#17171A] mb-2">
                    Step-by-Step Guide
                  </div>
                  <ol className="space-y-2">
                    {game.howToPlay.steps.map((step, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#17171A]">
                        <span
                          style={{ backgroundColor: game.accentColor }}
                          className="w-5 h-5 rounded-full text-white font-mono-tabular text-[11px] font-bold inline-flex items-center justify-center shrink-0 mt-0.5"
                        >
                          {i + 1}
                        </span>
                        <span className="leading-relaxed text-[#3F3F46]">{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Controls Split: Desktop & Mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17171A] mb-1">
                      <Monitor className="w-3.5 h-3.5 text-[#5F5E5B]" />
                      <span>Computer / Keyboard</span>
                    </div>
                    <p className="text-xs text-[#5F5E5B] leading-relaxed">
                      {game.howToPlay.controlsDesktop}
                    </p>
                  </div>
                  <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17171A] mb-1">
                      <Smartphone className="w-3.5 h-3.5 text-[#5F5E5B]" />
                      <span>Phone / Tablet Touch</span>
                    </div>
                    <p className="text-xs text-[#5F5E5B] leading-relaxed">
                      {game.howToPlay.controlsMobile}
                    </p>
                  </div>
                </div>

                {/* Pro Tip */}
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
                  <Lightbulb className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-950 leading-relaxed">
                    <strong>Pro Tip:</strong> {game.howToPlay.proTip}
                  </p>
                </div>
              </div>

              {/* Footer CTA */}
              <div className="shrink-0 px-5 py-3.5 border-t border-[#E4E2DC] bg-white flex justify-end gap-2">
                <button
                  type="button"
                  data-howtoplay-done="true"
                  onClick={() => setHowToPlayOpen(false)}
                  style={{ backgroundColor: game.accentColor }}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-90 cursor-pointer touch-manipulation"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Answer Key Modal (Educational Games) */}
        {answerKeyOpen && answerKeyContent && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${game.title} Answer Key`}
            onClick={(e) => {
              if (e.target === e.currentTarget) setAnswerKeyOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#17171A]/70 p-3 sm:p-4"
          >
            <div className="w-full max-w-lg max-h-[92dvh] bg-white border border-[#E4E2DC] rounded-2xl shadow-xl overflow-hidden text-left flex flex-col">
              {/* Modal Top Bar */}
              <div className="shrink-0 px-5 py-4 border-b border-[#E4E2DC] bg-amber-50 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="p-2 rounded-xl bg-white border border-amber-200 shrink-0">
                    <KeyRound className="w-6 h-6 text-amber-700" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      Answer Key
                    </p>
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#17171A] truncate">
                      {game.title}
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  data-answerkey-close="true"
                  aria-label="Close Answer Key"
                  onClick={() => setAnswerKeyOpen(false)}
                  className="w-9 h-9 rounded-lg bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] inline-flex items-center justify-center text-[#17171A] cursor-pointer shrink-0 touch-manipulation"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="flex-1 min-h-0 p-5 overflow-y-auto">{answerKeyContent}</div>

              {/* Footer CTA */}
              <div className="shrink-0 px-5 py-3.5 border-t border-[#E4E2DC] bg-white flex justify-end gap-2">
                <button
                  type="button"
                  data-answerkey-done="true"
                  onClick={() => setAnswerKeyOpen(false)}
                  style={{ backgroundColor: game.accentColor }}
                  className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl text-white text-sm font-bold hover:opacity-90 cursor-pointer touch-manipulation"
                >
                  Close Key
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
