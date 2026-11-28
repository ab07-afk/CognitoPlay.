import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Play,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { MultiplayerClientHandle } from '../logic/multiplayerClient';
import { sanitizeDisplayName, sanitizeRoomCode } from '../logic/multiplayerLogic';
import type { MultiplayerSettings, SportId } from '../types/game';

interface MultiplayerLobbyPanelProps {
  sport: SportId;
  accentColor: string;
  mp: MultiplayerClientHandle;
  settings: MultiplayerSettings;
  onChangeSettings: (next: MultiplayerSettings) => void;
  selectedTeamId: string;
  selectedPlayerId: string;
  selectedPlayerName: string;
  initialRoomCode?: string;
}

export const MultiplayerLobbyPanel: React.FC<MultiplayerLobbyPanelProps> = ({
  sport,
  accentColor,
  mp,
  settings,
  onChangeSettings,
  selectedTeamId,
  selectedPlayerId,
  selectedPlayerName,
  initialRoomCode = '',
}) => {
  const [subTab, setSubTab] = useState<'host' | 'join'>(initialRoomCode ? 'join' : 'host');
  const [displayName, setDisplayName] = useState<string>(() =>
    selectedPlayerName ? selectedPlayerName.split(' ')[0] : 'Player'
  );
  const [joinCodeInput, setJoinCodeInput] = useState<string>(() =>
    sanitizeRoomCode(initialRoomCode)
  );
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (initialRoomCode) {
      setSubTab('join');
      setJoinCodeInput(sanitizeRoomCode(initialRoomCode));
    }
  }, [initialRoomCode]);

  const identity = {
    name: sanitizeDisplayName(displayName, 'Player'),
    teamId: selectedTeamId,
    playerId: selectedPlayerId,
    playerName: selectedPlayerName,
  };

  const room = mp.room;
  const activeInRoom = room !== null && room.sport === sport;

  const handleApproveAndCreate = () => {
    mp.createRoom(sport, settings, identity);
  };

  const handleJoin = () => {
    const clean = sanitizeRoomCode(joinCodeInput);
    if (clean.length < 4) return;
    mp.joinRoom(clean, identity);
  };

  const copyText = async (text: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback ignored cleanly inside restricted iframes
    }
    if (kind === 'code') {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } else {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  const inviteUrl =
    activeInRoom && typeof window !== 'undefined'
      ? `${window.location.origin}/?game=${sport}&room=${room.code}`
      : '';

  const renderSettingsControls = (locked: boolean) => {
    const chipCls = (active: boolean) =>
      `px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors touch-manipulation ${
        locked ? 'opacity-75 cursor-default' : 'cursor-pointer'
      } ${
        active
          ? 'bg-[#17171A] text-white border-[#17171A]'
          : 'bg-white text-[#17171A] border-[#E4E2DC] hover:bg-[#ECEAE3]'
      }`;

    if (sport === 'cricket') {
      return (
        <div className="space-y-2.5">
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Match Overs</div>
            <div className="flex flex-wrap gap-1.5">
              {([1, 2, 3, 5] as const).map((ov) => (
                <button
                  key={ov}
                  type="button"
                  disabled={locked}
                  data-mp-overs={ov}
                  onClick={() => onChangeSettings({ ...settings, cricketOvers: ov })}
                  className={chipCls(settings.cricketOvers === ov)}
                >
                  {ov} {ov === 1 ? 'Over' : 'Overs'} ({ov * 6} balls)
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Wickets Limit</div>
              <div className="flex flex-wrap gap-1.5">
                {([2, 3, 5, 10] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    disabled={locked}
                    onClick={() => onChangeSettings({ ...settings, cricketWickets: w })}
                    className={chipCls(settings.cricketWickets === w)}
                  >
                    {w} Wkts
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Bowling Pace</div>
              <div className="flex flex-wrap gap-1.5">
                {(['casual', 'pro', 'blitz'] as const).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    disabled={locked}
                    onClick={() => onChangeSettings({ ...settings, cricketSpeed: spd })}
                    className={chipCls(settings.cricketSpeed === spd)}
                  >
                    {spd[0].toUpperCase() + spd.slice(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">
              Coin Toss & Bat / Bowl Choice
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={locked}
                data-mp-toss="on"
                onClick={() => onChangeSettings({ ...settings, cricketTossEnabled: true })}
                className={chipCls(settings.cricketTossEnabled)}
              >
                Coin Toss (Bat / Bowl Choice)
              </button>
              <button
                type="button"
                disabled={locked}
                data-mp-toss="off"
                onClick={() => onChangeSettings({ ...settings, cricketTossEnabled: false })}
                className={chipCls(!settings.cricketTossEnabled)}
              >
                Skip Toss (Host Bats 1st)
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (sport === 'shooting') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Round Timer</div>
            <div className="flex flex-wrap gap-1.5">
              {([30, 45, 60] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, shootingSeconds: sec })}
                  className={chipCls(settings.shootingSeconds === sec)}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Target Speed</div>
            <div className="flex flex-wrap gap-1.5">
              {(['standard', 'fast', 'pro'] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, shootingDifficulty: diff })}
                  className={chipCls(settings.shootingDifficulty === diff)}
                >
                  {diff[0].toUpperCase() + diff.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (sport === 'darts') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Darts Per Player</div>
            <div className="flex flex-wrap gap-1.5">
              {([6, 9, 12] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, dartsCount: cnt })}
                  className={chipCls(settings.dartsCount === cnt)}
                >
                  {cnt} Darts
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Hand Sway</div>
            <div className="flex flex-wrap gap-1.5">
              {(['low', 'medium', 'pro'] as const).map((sw) => (
                <button
                  key={sw}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, dartsSway: sw })}
                  className={chipCls(settings.dartsSway === sw)}
                >
                  {sw[0].toUpperCase() + sw.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (sport === 'badminton') {
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Match Target</div>
            <div className="flex flex-wrap gap-1.5">
              {([5, 7, 11] as const).map((pts) => (
                <button
                  key={pts}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, badmintonWinPoints: pts })}
                  className={chipCls(settings.badmintonWinPoints === pts)}
                >
                  First to {pts}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Shuttle Speed</div>
            <div className="flex flex-wrap gap-1.5">
              {(['standard', 'fast', 'pro'] as const).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, badmintonSpeed: spd })}
                  className={chipCls(settings.badmintonSpeed === spd)}
                >
                  {spd[0].toUpperCase() + spd.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (sport === 'football') {
      return (
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Match Duration</div>
              <div className="flex flex-wrap gap-1.5">
                {([60, 90, 120] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={locked}
                    onClick={() => onChangeSettings({ ...settings, footballSeconds: sec })}
                    className={chipCls(settings.footballSeconds === sec)}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">
                AI Keepers &amp; Defenders
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(['standard', 'pro'] as const).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    disabled={locked}
                    onClick={() => onChangeSettings({ ...settings, footballAiLevel: lvl })}
                    className={chipCls(settings.footballAiLevel === lvl)}
                  >
                    {lvl === 'pro' ? 'Pro Reflex' : 'Standard'}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Stadium Weather</div>
            <div className="flex flex-wrap gap-1.5">
              {(['clear', 'night', 'rain', 'snow'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  disabled={locked}
                  onClick={() => onChangeSettings({ ...settings, footballWeather: w })}
                  className={chipCls(settings.footballWeather === w)}
                >
                  {w[0].toUpperCase() + w.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    // hoops
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Shot Clock</div>
          <div className="flex flex-wrap gap-1.5">
            {([45, 60, 90] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={locked}
                onClick={() => onChangeSettings({ ...settings, hoopsSeconds: sec })}
                className={chipCls(settings.hoopsSeconds === sec)}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold text-[#5F5E5B] mb-1">Rim Mode</div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={locked}
              onClick={() => onChangeSettings({ ...settings, hoopsMovingRim: false })}
              className={chipCls(!settings.hoopsMovingRim)}
            >
              Stationary Hoop
            </button>
            <button
              type="button"
              disabled={locked}
              onClick={() => onChangeSettings({ ...settings, hoopsMovingRim: true })}
              className={chipCls(settings.hoopsMovingRim)}
            >
              Moving Rim
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 space-y-3">
      {/* Header + Host/Join Toggle */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#17171A]">
          <Users className="w-4 h-4 text-[#4C1D95]" />
          <span>Live 2-Player Online Lobby</span>
          {mp.connected ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#15803D] bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
              <Wifi className="w-3 h-3" /> Online
            </span>
          ) : mp.connecting ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
              <Loader2 className="w-3 h-3 animate-spin" /> Connecting
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#5F5E5B] bg-white border border-[#E4E2DC] px-1.5 py-0.5 rounded">
              <WifiOff className="w-3 h-3" /> Ready
            </span>
          )}
        </div>

        {!activeInRoom && (
          <div className="inline-flex bg-white border border-[#E4E2DC] rounded-lg p-0.5">
            <button
              type="button"
              data-mp-tab="host"
              onClick={() => {
                mp.clearError();
                setSubTab('host');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                subTab === 'host' ? 'bg-[#17171A] text-white' : 'text-[#5F5E5B]'
              }`}
            >
              Create Room
            </button>
            <button
              type="button"
              data-mp-tab="join"
              onClick={() => {
                mp.clearError();
                setSubTab('join');
              }}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                subTab === 'join' ? 'bg-[#17171A] text-white' : 'text-[#5F5E5B]'
              }`}
            >
              Join with Code
            </button>
          </div>
        )}
      </div>

      {/* Player Name */}
      {!activeInRoom && (
        <label className="block">
          <span className="text-[11px] font-semibold text-[#5F5E5B] block mb-1">
            Your Display Name
          </span>
          <input
            type="text"
            maxLength={20}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Enter your name"
            className="w-full px-3 py-2 rounded-lg bg-white border border-[#E4E2DC] text-xs font-semibold text-[#17171A] focus:outline-none focus:border-[#4C1D95]"
          />
        </label>
      )}

      {mp.error && (
        <div
          role="alert"
          className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs font-semibold"
        >
          {mp.error}
        </div>
      )}

      {/* HOST CREATE FLOW (Approve settings -> Generate Code) */}
      {!activeInRoom && subTab === 'host' && (
        <div className="space-y-3 pt-1 border-t border-[#E4E2DC]">
          <div className="text-[11px] font-bold uppercase tracking-wider text-[#4C1D95]">
            Step 1 · Review & Approve Multiplayer Settings
          </div>
          {renderSettingsControls(false)}
          <button
            type="button"
            data-approve-multiplayer="true"
            onClick={handleApproveAndCreate}
            style={{ backgroundColor: accentColor }}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.99] cursor-pointer touch-manipulation"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Approve Settings &amp; Generate Room Code</span>
          </button>
        </div>
      )}

      {/* JOIN WITH CODE FLOW */}
      {!activeInRoom && subTab === 'join' && (
        <div className="space-y-2.5 pt-1 border-t border-[#E4E2DC]">
          <label className="block">
            <span className="text-[11px] font-semibold text-[#5F5E5B] block mb-1">
              Enter 6-Character In-Game Code
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                data-room-input="true"
                maxLength={6}
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(sanitizeRoomCode(e.target.value))}
                placeholder="e.g. K7M9Q2"
                className="flex-1 px-3 py-2.5 rounded-lg bg-white border border-[#E4E2DC] font-mono-tabular text-sm font-extrabold tracking-widest uppercase text-[#17171A] focus:outline-none focus:border-[#4C1D95]"
              />
              <button
                type="button"
                data-join-room="true"
                disabled={joinCodeInput.length < 4}
                onClick={handleJoin}
                style={{ backgroundColor: accentColor }}
                className="min-h-[44px] px-5 py-2 rounded-xl text-white text-xs font-bold disabled:opacity-45 cursor-pointer touch-manipulation"
              >
                Join Room
              </button>
            </div>
          </label>
        </div>
      )}

      {/* ACTIVE ROOM LOBBY (Code Generated + Roster + Start Live Match) */}
      {activeInRoom && room && (
        <div className="space-y-3 pt-1 border-t border-[#E4E2DC]">
          {/* Generated Shareable Room Code Card */}
          <div className="bg-white border-2 border-dashed border-[#4C1D95]/40 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2.5">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#5F5E5B]">
                Approved In-Game Room Code
              </div>
              <div
                data-room-code-display="true"
                className="font-mono-tabular text-2xl font-extrabold tracking-[0.22em] text-[#17171A]"
              >
                {room.code}
              </div>
            </div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => copyText(room.code, 'code')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#F7F6F2] border border-[#E4E2DC] hover:bg-[#ECEAE3] text-xs font-bold text-[#17171A] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#15803D]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => copyText(inviteUrl, 'link')}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#4C1D95] text-white hover:opacity-90 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Copy Invite Link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Connected Players (2/2) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="bg-white border border-[#E4E2DC] rounded-lg p-2.5 flex items-center justify-between">
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase text-[#5F5E5B]">
                  Player 1 (Host){mp.role === 'host' ? ' · You' : ''}
                </div>
                <div className="text-xs font-extrabold text-[#17171A] truncate">
                  {room.host.name}
                </div>
                <div className="text-[11px] text-[#5F5E5B] truncate">{room.host.playerName}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#15803D] text-[10px] font-bold">
                {room.host.connected ? 'Ready' : 'Offline'}
              </span>
            </div>

            <div className="bg-white border border-[#E4E2DC] rounded-lg p-2.5 flex items-center justify-between">
              {room.guest ? (
                <>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase text-[#5F5E5B]">
                      Player 2 (Guest){mp.role === 'guest' ? ' · You' : ''}
                    </div>
                    <div className="text-xs font-extrabold text-[#17171A] truncate">
                      {room.guest.name}
                    </div>
                    <div className="text-[11px] text-[#5F5E5B] truncate">
                      {room.guest.playerName}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-[#15803D] text-[10px] font-bold">
                    {room.guest.connected ? 'Joined' : 'Offline'}
                  </span>
                </>
              ) : (
                <div className="flex items-center gap-2 text-xs text-[#5F5E5B]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4C1D95]" />
                  <span>Waiting for friend to enter code…</span>
                </div>
              )}
            </div>
          </div>

          {/* Compact Summary of Approved Room Rules */}
          <div className="bg-white border border-[#E4E2DC] rounded-lg px-3 py-2 flex items-center justify-between flex-wrap gap-1.5 text-[11px]">
            <span className="font-bold uppercase tracking-wider text-[#5F5E5B] text-[10px]">
              Approved Rules
            </span>
            <div className="flex items-center flex-wrap gap-1.5 font-semibold text-[#17171A]">
              {sport === 'cricket' && (
                <>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.cricketOvers} {room.settings.cricketOvers === 1 ? 'Over' : 'Overs'}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.cricketWickets} Wkts
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.cricketSpeed.toUpperCase()}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.cricketTossEnabled ? 'Coin Toss ON' : 'Direct Bat'}
                  </span>
                </>
              )}
              {sport === 'shooting' && (
                <>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.shootingSeconds}s Clock
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.shootingDifficulty.toUpperCase()}
                  </span>
                </>
              )}
              {sport === 'darts' && (
                <>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.dartsCount} Darts
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    Sway: {room.settings.dartsSway.toUpperCase()}
                  </span>
                </>
              )}
              {sport === 'badminton' && (
                <>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    First to {room.settings.badmintonWinPoints}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.badmintonSpeed.toUpperCase()}
                  </span>
                </>
              )}
              {sport === 'hoops' && (
                <>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.hoopsSeconds}s
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.hoopsMovingRim ? 'Moving Rim' : 'Stationary Rim'}
                  </span>
                </>
              )}
              {sport === 'football' && (
                <>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.footballSeconds}s Match
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.footballWeather.toUpperCase()}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#F7F6F2] border border-[#E4E2DC]">
                    {room.settings.footballAiLevel === 'pro' ? 'PRO AI' : 'STD AI'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Host Start CTA or Guest Waiting Banner */}
          <div className="flex items-center gap-2">
            {mp.role === 'host' ? (
              <button
                type="button"
                data-start-multiplayer="true"
                disabled={!room.guest || !room.guest.connected}
                onClick={mp.startMatch}
                style={{ backgroundColor: accentColor }}
                className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer touch-manipulation"
              >
                <Play className="w-4 h-4" />
                <span>
                  {room.guest && room.guest.connected
                    ? 'Start Live 2P Match'
                    : 'Waiting for Player 2 to Join...'}
                </span>
              </button>
            ) : (
              <div className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-white border border-[#E4E2DC] text-xs font-bold text-[#17171A] inline-flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#4C1D95]" />
                <span>Joined {room.host.name}&apos;s Room · Waiting for Host to Start</span>
              </div>
            )}

            <button
              type="button"
              onClick={mp.leaveRoom}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] text-xs font-bold text-[#5F5E5B] cursor-pointer"
            >
              Leave
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
