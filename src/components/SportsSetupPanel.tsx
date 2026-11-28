import React from 'react';
import { Gavel, Shield, Trophy, Dumbbell, Zap, Users } from 'lucide-react';
import type { PlayerProfile, SportId, SportsMatchMode, TeamInfo } from '../types/game';
import { LevelSelector } from './LevelSelector';

interface SportsSetupPanelProps {
  sport: SportId;
  mode: SportsMatchMode;
  onChangeMode: (m: SportsMatchMode) => void;
  level: number;
  highestLevel: number;
  maxLevels: number;
  accentColor: string;
  levelSubtitle: string;
  onChangeLevel: (lvl: number) => void;
  teams: TeamInfo[];
  selectedTeamId: string;
  onSelectTeam: (teamId: string) => void;
  availablePlayers: PlayerProfile[];
  selectedPlayerId: string;
  onSelectPlayer: (playerId: string) => void;
  rivalTeam?: TeamInfo;
  onOpenAuction?: () => void;
  auctionPurseCr?: number;
  auctionSquadCount?: number;
  cricketSoloOvers?: 'auto' | 1 | 2 | 3 | 5;
  onChangeCricketSoloOvers?: (ov: 'auto' | 1 | 2 | 3 | 5) => void;
  cricketSoloToss?: boolean;
  onChangeCricketSoloToss?: (enabled: boolean) => void;
  multiplayerLobbyContent?: React.ReactNode;
}

export const SportsSetupPanel: React.FC<SportsSetupPanelProps> = ({
  sport,
  mode,
  onChangeMode,
  level,
  highestLevel,
  maxLevels,
  accentColor,
  levelSubtitle,
  onChangeLevel,
  teams,
  selectedTeamId,
  onSelectTeam,
  availablePlayers,
  selectedPlayerId,
  onSelectPlayer,
  rivalTeam,
  onOpenAuction,
  auctionPurseCr,
  auctionSquadCount,
  cricketSoloOvers = 'auto',
  onChangeCricketSoloOvers,
  cricketSoloToss = true,
  onChangeCricketSoloToss,
  multiplayerLobbyContent,
}) => {
  const activeTeam = teams.find((t) => t.id === selectedTeamId) ?? teams[0];
  const activePlayer =
    availablePlayers.find((p) => p.id === selectedPlayerId) ?? availablePlayers[0];

  return (
    <div className="space-y-3 text-left">
      {/* Match Mode Switcher: Quick Match | Tournament | Practice | Multiplayer */}
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-2">
        <div className="text-[11px] font-semibold text-[#5F5E5B] px-1 mb-1.5">
          Match Mode
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {(
            [
              { id: 'quick', label: 'Quick Match', icon: Zap },
              { id: 'tournament', label: 'Tournament', icon: Trophy },
              { id: 'practice', label: 'Practice', icon: Dumbbell },
              { id: 'multiplayer', label: 'Multiplayer', icon: Users },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-mode={item.id}
                onClick={() => onChangeMode(item.id)}
                style={active ? { backgroundColor: accentColor } : undefined}
                className={`min-h-[38px] px-2 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer touch-manipulation ${
                  active
                    ? 'text-white'
                    : 'bg-white text-[#17171A] border border-[#E4E2DC] hover:bg-[#ECEAE3]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode Details or 200-Level Selector or Multiplayer Lobby */}
      {mode === 'multiplayer' && multiplayerLobbyContent ? (
        multiplayerLobbyContent
      ) : mode === 'quick' ? (
        <div className="space-y-2.5">
          <LevelSelector
            level={level}
            highestLevel={highestLevel}
            maxLevels={maxLevels}
            accentColor={accentColor}
            subtitle={levelSubtitle}
            onChangeLevel={onChangeLevel}
          />
          {sport === 'cricket' && onChangeCricketSoloOvers && onChangeCricketSoloToss && (
            <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-[11px] font-bold text-[#17171A]">
                  Match Overs &amp; Coin Toss
                </span>
                <button
                  type="button"
                  data-solo-toss-toggle="true"
                  onClick={() => onChangeCricketSoloToss(!cricketSoloToss)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                    cricketSoloToss
                      ? 'bg-[#4C1D95] text-white border-[#4C1D95]'
                      : 'bg-white text-[#17171A] border-[#E4E2DC]'
                  }`}
                >
                  {cricketSoloToss ? 'Coin Toss: On (Bat / Bowl)' : 'Coin Toss: Off'}
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['auto', 1, 2, 3, 5] as const).map((ov) => (
                  <button
                    key={ov}
                    type="button"
                    data-solo-overs={ov}
                    onClick={() => onChangeCricketSoloOvers(ov)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer ${
                      cricketSoloOvers === ov
                        ? 'bg-[#17171A] text-white border-[#17171A]'
                        : 'bg-white text-[#17171A] border-[#E4E2DC] hover:bg-[#ECEAE3]'
                    }`}
                  >
                    {ov === 'auto' ? 'Level Default' : `${ov} ${ov === 1 ? 'Over' : 'Overs'}`}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : mode === 'tournament' ? (
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-[#17171A]">
              3-Round Knockout Championship
            </div>
            <p className="text-[11px] text-[#5F5E5B] mt-0.5">
              Quarterfinal → Semifinal → Championship Final vs seeded rivals.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold shrink-0">
            Cup Run
          </span>
        </div>
      ) : (
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-[#17171A]">Open Practice Session</div>
            <p className="text-[11px] text-[#5F5E5B] mt-0.5">
              Unlimited drills with live feedback — no knockouts or time pressure.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-900 text-[11px] font-bold shrink-0">
            Free Drill
          </span>
        </div>
      )}

      {/* Team & Player Roster Selection */}
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17171A]">
            <Shield className="w-3.5 h-3.5 text-[#5F5E5B]" />
            <span>{sport === 'cricket' ? 'Select IPL Team' : 'Select Team'}</span>
            {rivalTeam && (
              <span className="text-[11px] font-medium text-[#5F5E5B]">
                · vs {rivalTeam.shortName}
              </span>
            )}
          </div>

          {sport === 'cricket' && onOpenAuction && (
            <button
              type="button"
              data-open-auction="true"
              onClick={onOpenAuction}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#17171A] hover:bg-[#4C1D95] text-white text-[11px] font-semibold transition-colors cursor-pointer touch-manipulation"
            >
              <Gavel className="w-3.5 h-3.5" />
              <span>
                3D IPL Auction ({auctionSquadCount ?? availablePlayers.length} · ₹
                {(auctionPurseCr ?? 86).toFixed(1)}Cr)
              </span>
            </button>
          )}
        </div>

        {/* Team Chips */}
        <div className="flex flex-wrap gap-1.5">
          {teams.map((t) => {
            const selected = t.id === activeTeam.id;
            return (
              <button
                key={t.id}
                type="button"
                data-team-id={t.id}
                onClick={() => onSelectTeam(t.id)}
                style={
                  selected
                    ? { backgroundColor: t.primaryColor, borderColor: t.primaryColor }
                    : undefined
                }
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer inline-flex items-center gap-1.5 touch-manipulation ${
                  selected
                    ? 'text-white shadow-xs'
                    : 'bg-white text-[#17171A] border-[#E4E2DC] hover:bg-[#ECEAE3]'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: selected ? t.secondaryColor : t.primaryColor,
                  }}
                />
                <span>{t.shortName}</span>
              </button>
            );
          })}
        </div>

        {/* Real Player Roster Picker */}
        <div className="pt-1.5 border-t border-[#E4E2DC]">
          <div className="flex items-center justify-between text-[11px] text-[#5F5E5B] mb-1.5">
            <span>
              <strong className="text-[#17171A]">{activeTeam.name}</strong> · Active Player
            </span>
            {activePlayer && (
              <span className="font-mono-tabular font-semibold text-[#17171A]">
                OVR {activePlayer.rating} · {activePlayer.role}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {availablePlayers.map((pl) => {
              const isSel = activePlayer?.id === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  data-player-id={pl.id}
                  onClick={() => onSelectPlayer(pl.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer touch-manipulation ${
                    isSel
                      ? 'bg-[#17171A] text-white border-[#17171A]'
                      : 'bg-white text-[#17171A] border-[#E4E2DC] hover:bg-[#ECEAE3]'
                  }`}
                >
                  {pl.name}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
