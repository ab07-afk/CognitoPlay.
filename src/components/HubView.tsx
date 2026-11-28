import React, { useState } from 'react';
import { Volume2, VolumeX, ArrowRight, RotateCcw } from 'lucide-react';
import { GAME_CATALOG, HUB_HERO_IMAGE } from '../data/gameCatalog';
import type { GameDefinition, GameId, PlayerStatsStore } from '../types/game';
import { CognitoPlayLogo } from './CognitoPlayLogo';
import { GameCardVisual } from './GameArtwork';

type HubTab = 'all' | 'arcade' | 'educational' | 'records';

interface HubViewProps {
  stats: PlayerStatsStore;
  onSelectGame: (gameId: GameId) => void;
  onToggleMute: () => void;
  onResetStats: () => void;
}

export const HubView: React.FC<HubViewProps> = ({
  stats,
  onSelectGame,
  onToggleMute,
  onResetStats,
}) => {
  const [activeTab, setActiveTab] = useState<HubTab>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  const arcadeGames = GAME_CATALOG.filter((g) => g.category === 'arcade');
  const educationalGames = GAME_CATALOG.filter((g) => g.category === 'educational');

  const totalPlayed = Object.values(stats.records).reduce(
    (sum, rec) => sum + rec.gamesPlayed,
    0
  );
  const totalWins = Object.values(stats.records).reduce((sum, rec) => sum + rec.wins, 0);

  const handleQuickPlay = () => {
    const featured: GameId[] = ['football', 'cricket', 'darts', 'wordle', 'badminton', 'spellbee', 'shooting'];
    const pick = featured[totalPlayed % featured.length];
    onSelectGame(pick);
  };

  const renderGameCard = (game: GameDefinition) => {
    const rec = stats.records[game.id];
    return (
      <article
        key={game.id}
        className="group bg-white border border-[#E4E2DC] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
      >
        <GameCardVisual
          gameId={game.id}
          imagePath={game.imagePath}
          title={game.title}
          className="aspect-[4/3] w-full"
        />

        <div className="p-5 flex-1 flex flex-col">
          <div className="text-xs font-medium text-[#5F5E5B] mb-1.5 truncate">
            {game.genreMeta}
          </div>

          <h3 className="font-display text-xl font-bold text-[#17171A] tracking-tight mb-1.5">
            {game.title}
          </h3>

          <p className="text-sm text-[#5F5E5B] leading-relaxed mb-4 flex-1">
            {game.shortDesc}
          </p>

          <div className="pt-3 border-t border-[#E4E2DC] flex items-center justify-between gap-3">
            <div className="text-xs font-mono-tabular text-[#5F5E5B] truncate">
              <strong className="text-[#17171A]">
                Lv {rec ? rec.highestLevel : 1}
                {game.maxLevels !== null ? `/${game.maxLevels}` : ' · ∞'}
              </strong>
              {rec && rec.bestScore > 0 ? ` · Best ${rec.bestScore}` : ''}
            </div>

            <button
              type="button"
              onClick={() => onSelectGame(game.id)}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] sm:min-h-0 px-4 py-2 text-xs font-semibold text-white bg-[#17171A] hover:bg-[#E54826] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
            >
              <span>Play {game.title}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#17171A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#F7F6F2]/95 border-b border-[#E4E2DC]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand mark & wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('all');
            }}
            className="inline-flex items-center gap-2.5 font-display text-xl font-extrabold tracking-tight text-[#17171A] whitespace-nowrap shrink-0"
          >
            <CognitoPlayLogo className="w-8 h-8 shrink-0" />
            <span>
              Cognito<span className="text-[#4C1D95]">Play</span>
            </span>
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav aria-label="Game categories" className="hidden md:flex items-center gap-7">
            {(
              [
                { id: 'all', label: 'All Games' },
                { id: 'arcade', label: 'Sports & Arcade' },
                { id: 'educational', label: 'Educational' },
                { id: 'records', label: 'Records' },
              ] as { id: HubTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`text-sm font-medium py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === tab.id
                    ? 'text-[#17171A] border-[#E54826]'
                    : 'text-[#5F5E5B] border-transparent hover:text-[#17171A]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleQuickPlay}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#E54826] hover:bg-[#C93B1B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Quick Play
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Mobile Category Tabs */}
        <div className="flex md:hidden items-center gap-1 p-1 bg-[#ECEAE3] rounded-xl mb-6 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'arcade', label: 'Sports' },
              { id: 'educational', label: 'Educational' },
              { id: 'records', label: 'Records' },
            ] as { id: HubTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-h-[44px] px-3 py-2 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${
                activeTab === tab.id
                  ? 'bg-white text-[#17171A] shadow-sm'
                  : 'text-[#5F5E5B]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Hero Showcase Split */}
        {activeTab === 'all' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-12">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="flex items-center gap-3 mb-4">
                <CognitoPlayLogo className="w-12 h-12 shrink-0" showWordmark />
                <p className="text-sm font-semibold text-[#4C1D95]">
                  Games Meet Learning · 10 Playable Titles
                </p>
              </div>
              <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight text-[#17171A] leading-[1.06] mb-4 text-balance">
                3D sports arenas and sharp mind games in one vault.
              </h1>
              <p className="text-base text-[#5F5E5B] leading-relaxed max-w-xl mb-7">
                Play 3D football in Strike Zone AMA, draft real IPL squads in Cricket Blitz, step to the oche in Dart Target 3D, compete in Target Range, Shuttle Smash, and Hoops Arc, or train with infinite educational games.
              </p>

              <div className="flex flex-wrap items-center gap-3 mb-7">
                <button
                  type="button"
                  onClick={() => onSelectGame('football')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  Play Strike Zone AMA
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGame('cricket')}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#17171A] hover:bg-[#E54826] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  Play Cricket Blitz
                </button>
                <button
                  type="button"
                  onClick={() => onSelectGame('wordle')}
                  className="px-5 py-2.5 text-sm font-semibold text-[#17171A] bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  Play Wordle Quest
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={stats.muted ? 'Sound Off' : 'Sound On'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-[#5F5E5B] bg-white border border-[#E4E2DC] hover:text-[#17171A] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                >
                  {stats.muted ? (
                    <>
                      <VolumeX className="w-4 h-4" />
                      <span>Audio Muted</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      <span>Audio Ready</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-5 border-t border-[#E4E2DC] text-xs text-[#5F5E5B]">
                <div>
                  <span className="font-mono-tabular font-bold text-base text-[#17171A] mr-1.5">
                    {arcadeGames.length}
                  </span>
                  3D Sports Titles
                </div>
                <div>
                  <span className="font-mono-tabular font-bold text-base text-[#17171A] mr-1.5">
                    4
                  </span>
                  Educational Puzzles
                </div>
                <div>
                  <span className="font-mono-tabular font-bold text-base text-[#17171A] mr-1.5">
                    {totalPlayed}
                  </span>
                  Rounds Played
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[280px] rounded-2xl overflow-hidden border border-[#E4E2DC] bg-white">
                <img
                  src={HUB_HERO_IMAGE}
                  alt="Tabletop collection of cricket ball, shuttlecock, memory tiles, and wooden letter blocks"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>
        )}

        {/* Sports & Arcade Section */}
        {(activeTab === 'all' || activeTab === 'arcade') && (
          <section className="mb-14">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17171A]">
                  Sports & Arcade
                </h2>
                <p className="text-sm text-[#5F5E5B] mt-1">
                  200 progressive stages per title with real-time timing, physics, and reflex challenges.
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-[#5F5E5B]">
                {arcadeGames.length} games
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {arcadeGames.map(renderGameCard)}
            </div>
          </section>
        )}

        {/* Educational Brain Games Section */}
        {(activeTab === 'all' || activeTab === 'educational') && (
          <section className="mb-10">
            <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#17171A]">
                  Educational & Brain Games
                </h2>
                <p className="text-sm text-[#5F5E5B] mt-1">
                  Infinite scaling levels across memory recall, mental math, spelling, and 5-letter word puzzles.
                </p>
              </div>
              <span className="text-xs font-mono-tabular text-[#5F5E5B]">
                {educationalGames.length} games
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {educationalGames.map(renderGameCard)}
            </div>
          </section>
        )}

        {/* Records / Leaderboard View */}
        {activeTab === 'records' && (
          <section className="bg-white border border-[#E4E2DC] rounded-2xl p-6 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#17171A]">
                  Personal Scoreboard
                </h2>
                <p className="text-sm text-[#5F5E5B] mt-1">
                  {totalPlayed} total rounds completed · {totalWins} victories saved locally.
                </p>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5F5E5B] hover:text-[#DC2626] bg-[#F7F6F2] rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Records</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetStats();
                      setConfirmReset(false);
                    }}
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#DC2626] rounded-lg cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 text-xs font-medium text-[#5F5E5B] bg-[#F7F6F2] rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E4E2DC] text-xs font-semibold text-[#5F5E5B]">
                    <th className="py-3 pr-4">Game</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Level</th>
                    <th className="py-3 px-4 text-right">Best Score</th>
                    <th className="py-3 px-4 text-right">Played</th>
                    <th className="py-3 px-4 text-right">Wins</th>
                    <th className="py-3 pl-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E2DC] text-sm">
                  {GAME_CATALOG.map((g) => {
                    const rec = stats.records[g.id];
                    return (
                      <tr key={g.id} className="hover:bg-[#F7F6F2]/60">
                        <td className="py-3.5 pr-4 font-semibold text-[#17171A]">{g.title}</td>
                        <td className="py-3.5 px-4 text-[#5F5E5B]">{g.categoryLabel}</td>
                        <td className="py-3.5 px-4 text-right font-mono-tabular font-semibold text-[#17171A]">
                          Lv {rec.highestLevel}
                          {g.maxLevels !== null ? `/${g.maxLevels}` : ' · ∞'}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-tabular font-bold text-[#17171A]">
                          {rec.bestScore}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-tabular text-[#5F5E5B]">
                          {rec.gamesPlayed}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono-tabular text-[#5F5E5B]">
                          {rec.wins}
                        </td>
                        <td className="py-3.5 pl-4 text-right">
                          <button
                            type="button"
                            onClick={() => onSelectGame(g.id)}
                            className="px-3 py-1.5 text-xs font-semibold text-[#17171A] bg-[#F7F6F2] hover:bg-[#17171A] hover:text-white rounded-lg transition-colors cursor-pointer"
                          >
                            Play
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-[#E4E2DC] py-6 px-5 sm:px-8 text-xs text-[#5F5E5B]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <span>CognitoPlay · Games Meet Learning</span>
          <span>Scores saved locally in your browser</span>
        </div>
      </footer>
    </div>
  );
};
