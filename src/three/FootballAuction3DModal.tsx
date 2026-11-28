import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Coins,
  FastForward,
  Gavel,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { FOOTBALL_TEAMS } from '../data/sportsTeams';
import {
  autoCompleteFootballAuction,
  buyFootballTransferPlayer,
  claimFootballDailyChallenge,
  computeFootballPlayerRating,
  computeSquadOverall,
  findFootballPlayerById,
  getAllFootballPlayers,
  getNextFootballBidM,
  getTransferCostCoins,
  passFootballAuctionLot,
  placeFootballUserBid,
  stepFootballAuctionAi,
  type FootballAuctionState,
  type FootballCareerSave,
  trainFootballPlayer,
} from '../logic/footballLogic';
import { sound } from '../logic/sound';
import { createAthleteCharacter, type AthleteRig } from './characterBuilder';
import { addStudioLighting, createDrawLoop, createStudioContext } from './threeUtils';

export type FootballHubTab = 'auction' | 'transfers' | 'squad' | 'challenges';

interface FootballAuction3DModalProps {
  initialTab?: FootballHubTab;
  auction: FootballAuctionState;
  career: FootballCareerSave;
  onUpdateAuction: (next: FootballAuctionState) => void;
  onUpdateCareer: (next: FootballCareerSave) => void;
  onClose: () => void;
}

export const FootballAuction3DModal: React.FC<FootballAuction3DModalProps> = ({
  initialTab = 'auction',
  auction,
  career,
  onUpdateAuction,
  onUpdateCareer,
  onClose,
}) => {
  const [tab, setTab] = useState<FootballHubTab>(initialTab);
  const [notice, setNotice] = useState<string | null>(null);
  const [autoAi, setAutoAi] = useState(true);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const userTeam = FOOTBALL_TEAMS.find((t) => t.id === career.clubId) ?? FOOTBALL_TEAMS[0];
  const currentPlayer = auction.completed ? null : auction.pool[auction.lotIndex] ?? null;
  const userAuctionSquad = auction.squads[auction.userTeamId] ?? [];
  const userPurseM = auction.pursesM[auction.userTeamId] ?? 0;

  const leadingTeam = auction.highestBidderTeamId
    ? FOOTBALL_TEAMS.find((t) => t.id === auction.highestBidderTeamId) ?? null
    : null;

  // Sync drafted players from auction into ownedPlayerIds & lineupPlayerIds whenever auction completes or updates
  const syncAuctionSquadToCareer = (nextAuction: FootballAuctionState) => {
    const drafted = nextAuction.squads[nextAuction.userTeamId] ?? [];
    const mergedOwned = Array.from(
      new Set([...career.ownedPlayerIds, ...drafted.map((p) => p.id)])
    );
    const nextLineup =
      career.lineupPlayerIds.length >= 5
        ? career.lineupPlayerIds
        : mergedOwned.slice(0, 5);
    onUpdateCareer({
      ...career,
      ownedPlayerIds: mergedOwned,
      lineupPlayerIds: nextLineup,
    });
  };

  // Spotlight model preview info
  const previewPlayer =
    tab === 'auction' && currentPlayer
      ? currentPlayer
      : findFootballPlayerById(career.lineupPlayerIds[0] ?? userTeam.captainId) ??
        userTeam.players[0];

  const displayTeam =
    tab === 'auction'
      ? leadingTeam ??
        (currentPlayer ? FOOTBALL_TEAMS.find((t) => t.id === currentPlayer.teamId) : null) ??
        userTeam
      : FOOTBALL_TEAMS.find((t) => t.id === previewPlayer.teamId) ?? userTeam;

  const gavelStrikeRef = useRef(0);
  const visualRef = useRef({
    primaryColor: displayTeam.primaryColor,
    secondaryColor: displayTeam.secondaryColor,
    skinTone: previewPlayer.skinTone,
    hairColor: previewPlayer.hairColor,
    isGk: previewPlayer.role === 'Goalkeeper',
  });
  visualRef.current = {
    primaryColor: displayTeam.primaryColor,
    secondaryColor: displayTeam.secondaryColor,
    skinTone: previewPlayer.skinTone,
    hairColor: previewPlayer.hairColor,
    isGk: previewPlayer.role === 'Goalkeeper',
  };

  const prevBannerRef = useRef(auction.statusBanner);
  useEffect(() => {
    if (prevBannerRef.current !== auction.statusBanner) {
      prevBannerRef.current = auction.statusBanner;
      gavelStrikeRef.current = 1.0;
    }
  }, [auction.statusBanner]);

  const auctionRef = useRef(auction);
  auctionRef.current = auction;

  useEffect(() => {
    if (!autoAi || auction.completed || tab !== 'auction') return;
    const timer = window.setInterval(() => {
      const next = stepFootballAuctionAi(auctionRef.current);
      if (next.statusBanner.startsWith('SIGNED!')) {
        sound.playWin();
        syncAuctionSquadToCareer(next);
      } else if (next.hammerStage > auctionRef.current.hammerStage) {
        sound.playTick();
      }
      onUpdateAuction(next);
    }, 1500);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoAi, auction.completed, tab]);

  // Three.js 3D Football Auction & Transfer Showcase Stage
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x0b132b,
      fogNear: 12,
      fogFar: 38,
      fov: 42,
      testId: 'football-auction-3d-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl } = studio;
    camera.position.set(0, 2.3, 6.2);
    camera.lookAt(0, 1.15, 0);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [3, 6, 5],
      keyColor: 0xfff3d6,
      keyIntensity: 2.5,
      skyColor: 0x38bdf8,
      groundColor: 0x15803d,
      hemiIntensity: 1.1,
      shadowBounds: 7,
    });

    const spotlight = new THREE.SpotLight(0xfef08a, 18, 16, Math.PI / 5, 0.4);
    spotlight.position.set(1.5, 5.2, 2.8);
    spotlight.target.position.set(1.35, 1.0, 0);
    scene.add(spotlight, spotlight.target);

    // Emerald pitch turf base
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.85 })
    );
    turf.rotation.x = -Math.PI / 2;
    turf.receiveShadow = true;
    scene.add(turf);

    // Stage platform
    const stage = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.36, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.2 })
    );
    stage.position.set(0, 0.18, 0);
    stage.receiveShadow = true;
    scene.add(stage);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(7.26, 0.06, 3.66),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.25 })
    );
    trim.position.set(0, 0.34, 0);
    scene.add(trim);

    // Stadium Crest Backdrop
    const backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(14, 4.2, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 })
    );
    backdrop.position.set(0, 2.1, -1.65);
    scene.add(backdrop);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.1, 0.06, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.4,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    ring.position.set(1.35, 1.7, -1.52);
    scene.add(ring);

    // Left Podium + 3D FIFA Transfer Auctioneer
    const podium = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.05, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 })
    );
    podium.position.set(-1.45, 0.88, 0.35);
    scene.add(podium);

    const auctioneer: AthleteRig = createAthleteCharacter({
      primaryColor: '#0f172a',
      secondaryColor: '#facc15',
      skinTone: '#d49b72',
      hairColor: '#27272a',
      gear: 'gavel',
      headwear: 'auctioneer',
      scale: 0.96,
    });
    auctioneer.group.position.set(-1.45, 0.36, -0.25);
    scene.add(auctioneer.group);

    // Right Turntable + 3D Footballer
    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.02, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.28 })
    );
    turntable.position.set(1.35, 0.43, 0.15);
    scene.add(turntable);

    const turntableGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.028, 10, 32),
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x16a34a,
        emissiveIntensity: 0.55,
      })
    );
    turntableGlow.rotation.x = Math.PI / 2;
    turntableGlow.position.set(1.35, 0.5, 0.15);
    scene.add(turntableGlow);

    const playerModel: AthleteRig = createAthleteCharacter({
      primaryColor: visualRef.current.primaryColor,
      secondaryColor: visualRef.current.secondaryColor,
      skinTone: visualRef.current.skinTone,
      hairColor: visualRef.current.hairColor,
      gear: 'soccer_ball',
      headwear: 'hair',
      footballKit: true,
      scale: 1.04,
    });
    playerModel.group.position.set(1.35, 0.5, 0.15);
    scene.add(playerModel.group);

    let lastTeamKey = '';
    let lastSkinKey = '';

    const onResize = () => studio.resize();
    window.addEventListener('resize', onResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      const pv = visualRef.current;
      const tk = `${pv.primaryColor}|${pv.secondaryColor}`;
      const sk = `${pv.skinTone}|${pv.hairColor}`;
      if (tk !== lastTeamKey || sk !== lastSkinKey) {
        lastTeamKey = tk;
        lastSkinKey = sk;
        playerModel.setColors(pv.primaryColor, pv.secondaryColor, pv.skinTone, pv.hairColor);
        (turntableGlow.material as THREE.MeshStandardMaterial).color.set(pv.primaryColor);
      }

      playerModel.group.rotation.y = Math.sin(elapsed * 0.75) * 0.55 - 0.15;
      playerModel.rightArm.rotation.x = -0.3 + Math.sin(elapsed * 2.0) * 0.12;
      playerModel.leftLeg.rotation.x = Math.sin(elapsed * 2.4) * 0.08;

      if (gavelStrikeRef.current > 0) {
        gavelStrikeRef.current = Math.max(0, gavelStrikeRef.current - dt * 2.8);
      }
      const strike = Math.sin(gavelStrikeRef.current * Math.PI * 2);
      auctioneer.rightArm.rotation.x = -1.3 + strike * 0.65;
      auctioneer.headGroup.rotation.y = Math.sin(elapsed * 1.3) * 0.18;
      ring.rotation.z = elapsed * 0.25;
    });
    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', onResize);
      studio.dispose();
    };
  }, []);

  const ownedPlayers = career.ownedPlayerIds
    .map((id) => findFootballPlayerById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const lineupPlayers = career.lineupPlayerIds
    .map((id) => findFootballPlayerById(id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const squadOvr = computeSquadOverall(lineupPlayers, career);
  const allPlayers = getAllFootballPlayers();

  const toggleLineupPlayer = (playerId: string) => {
    const inLineup = career.lineupPlayerIds.includes(playerId);
    if (inLineup) {
      if (career.lineupPlayerIds.length <= 5) {
        setNotice('Keep 5 starters in your Ultimate Squad lineup — click a bench player to swap in.');
        return;
      }
      onUpdateCareer({
        ...career,
        lineupPlayerIds: career.lineupPlayerIds.filter((id) => id !== playerId),
      });
    } else {
      const nextLineup =
        career.lineupPlayerIds.length >= 5
          ? [...career.lineupPlayerIds.slice(1), playerId]
          : [...career.lineupPlayerIds, playerId];
      sound.playClick();
      onUpdateCareer({ ...career, lineupPlayerIds: nextLineup });
      setNotice('Updated Starting 5 Ultimate Squad!');
    }
  };

  const nextBid2 = getNextFootballBidM(auction, 2);
  const nextBid5 = getNextFootballBidM(auction, 5);
  const canBid2 =
    !auction.completed &&
    auction.highestBidderTeamId !== auction.userTeamId &&
    userAuctionSquad.length < auction.maxSquadSize &&
    userPurseM >= nextBid2;
  const canBid5 =
    !auction.completed &&
    auction.highestBidderTeamId !== auction.userTeamId &&
    userAuctionSquad.length < auction.maxSquadSize &&
    userPurseM >= nextBid5;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Strike Zone AMA Football Club Hub"
      className="fixed inset-0 z-50 bg-[#0F172A]/85 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white border border-[#E4E2DC] rounded-2xl overflow-hidden shadow-xl flex flex-col max-h-[94dvh]">
        {/* Top Club Bar */}
        <div className="px-4 py-3 bg-[#17171A] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[#FACC15]" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                Strike Zone AMA · Club, Auction &amp; Transfers
              </h2>
              <p className="text-[11px] text-slate-300 flex flex-wrap items-center gap-2">
                <span>
                  Club: <strong style={{ color: userTeam.accentColor }}>{userTeam.name}</strong>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 font-mono-tabular text-[#FACC15]">
                  <Coins className="w-3 h-3" /> {career.coins} Coins
                </span>
                <span>·</span>
                <span className="font-mono-tabular">
                  Lv {career.managerLevel} ({career.xp} XP)
                </span>
                <span>·</span>
                <span className="font-mono-tabular text-emerald-400">OVR {squadOvr}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            data-close-football-hub="true"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Pitch</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 bg-[#F7F6F2] border-b border-[#E4E2DC] flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: 'auction', label: '3D Live Auction', icon: Gavel },
              { id: 'transfers', label: 'Transfer Market', icon: ShoppingBag },
              { id: 'squad', label: 'Ultimate Squad & Train', icon: Shield },
              { id: 'challenges', label: 'Daily Challenges', icon: Award },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-fb-hub-tab={item.id}
                onClick={() => {
                  setNotice(null);
                  setTab(item.id);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer border transition-colors ${
                  active
                    ? 'bg-[#17171A] text-white border-[#17171A]'
                    : 'bg-white text-[#17171A] border-[#E4E2DC] hover:bg-[#ECEAE3]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* 3D Spotlight Viewport */}
        <div className="relative w-full aspect-[16/7] sm:aspect-[16/6] bg-[#0B132B] overflow-hidden shrink-0">
          <div ref={mountRef} className="w-full h-full" />
          <div className="absolute top-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-lg bg-[#17171A]/90 border border-slate-700 text-white text-xs font-semibold">
              {tab === 'auction'
                ? auction.statusBanner
                : `${previewPlayer.name} · ${previewPlayer.role} · ${computeFootballPlayerRating(previewPlayer, career)} OVR`}
            </div>
            {tab === 'auction' && currentPlayer && (
              <div className="px-3 py-1.5 rounded-lg bg-[#17171A]/90 border border-slate-700 text-[#FACC15] text-xs font-mono-tabular font-bold">
                LOT {auction.lotIndex + 1}/{auction.pool.length} · Purse €{userPurseM}M
              </div>
            )}
          </div>
        </div>

        {notice && (
          <div className="mx-4 mt-3 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
            {notice}
          </div>
        )}

        {/* Tab Body */}
        <div className="p-4 overflow-y-auto flex-1">
          {tab === 'auction' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div className="md:col-span-7 space-y-3">
                {currentPlayer && !auction.completed ? (
                  <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3.5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-semibold text-[#5F5E5B]">
                          ON THE BLOCK · {currentPlayer.nationality} · {currentPlayer.role}
                        </div>
                        <h3 className="font-display text-xl font-extrabold text-[#17171A]">
                          {currentPlayer.name}
                        </h3>
                        <div className="text-xs text-[#5F5E5B]">
                          OVR <strong className="text-[#17171A]">{currentPlayer.rating}</strong> ·
                          Base €{currentPlayer.basePriceCr}M
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-[#5F5E5B]">Current Bid</div>
                        <div className="font-mono-tabular text-2xl font-extrabold text-[#15803D]">
                          €{auction.currentBidM}M
                        </div>
                        <div className="text-[11px] font-bold text-[#17171A]">
                          {leadingTeam ? `Lead: ${leadingTeam.shortName}` : 'Opening Lot'}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <button
                        type="button"
                        data-fb-auction-bid="2"
                        disabled={!canBid2}
                        onClick={() => {
                          sound.playHit();
                          onUpdateAuction(placeFootballUserBid(auction, 2));
                        }}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        Bid €{nextBid2}M
                      </button>
                      <button
                        type="button"
                        data-fb-auction-bid="5"
                        disabled={!canBid5}
                        onClick={() => {
                          sound.playHit();
                          onUpdateAuction(placeFootballUserBid(auction, 5));
                        }}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                      >
                        Jump €{nextBid5}M
                      </button>
                      <button
                        type="button"
                        data-fb-auction-step="true"
                        onClick={() => {
                          const next = stepFootballAuctionAi(auction);
                          if (next.statusBanner.startsWith('SIGNED!')) {
                            sound.playWin();
                            syncAuctionSquadToCareer(next);
                          } else {
                            sound.playTick();
                          }
                          onUpdateAuction(next);
                        }}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] text-[#17171A] text-xs font-bold cursor-pointer"
                      >
                        Hammer / AI
                      </button>
                      <button
                        type="button"
                        data-fb-auction-pass="true"
                        onClick={() => {
                          sound.playClick();
                          onUpdateAuction(passFootballAuctionLot(auction));
                        }}
                        className="min-h-[42px] px-3 py-2 rounded-xl bg-[#ECEAE3] hover:bg-[#DDD9CE] text-[#17171A] text-xs font-bold cursor-pointer"
                      >
                        Pass Lot
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-[#17171A]">
                          Auction Window Complete!
                        </div>
                        <p className="text-xs text-[#5F5E5B]">
                          {userAuctionSquad.length} footballers drafted to {userTeam.name}.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTab('squad')}
                      className="px-3 py-2 rounded-xl bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                    >
                      Manage Squad
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    data-fb-auction-autofill="true"
                    onClick={() => {
                      const done = autoCompleteFootballAuction(auction);
                      sound.playWin();
                      onUpdateAuction(done);
                      syncAuctionSquadToCareer(done);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F7F6F2] border border-[#E4E2DC] hover:bg-[#ECEAE3] text-xs font-semibold text-[#17171A] cursor-pointer"
                  >
                    <FastForward className="w-3.5 h-3.5" />
                    <span>Auto-Draft Remaining</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoAi((v) => !v)}
                    className="px-3 py-2 rounded-lg bg-[#F7F6F2] border border-[#E4E2DC] text-xs font-semibold text-[#5F5E5B] cursor-pointer"
                  >
                    AI Bidding: {autoAi ? 'Live' : 'Paused'}
                  </button>
                </div>
              </div>

              <div className="md:col-span-5 bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3">
                <div className="flex items-center justify-between text-xs font-bold text-[#17171A] mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    <span>{userTeam.shortName} Drafted Squad</span>
                  </span>
                  <span className="font-mono-tabular">
                    {userAuctionSquad.length}/{auction.maxSquadSize}
                  </span>
                </div>
                <div className="space-y-1.5 max-h-[165px] overflow-y-auto">
                  {userAuctionSquad.map((p) => (
                    <div
                      key={p.id}
                      className="bg-white border border-[#E4E2DC] rounded-lg px-2.5 py-1.5 flex items-center justify-between text-xs"
                    >
                      <span className="truncate font-bold text-[#17171A]">
                        {p.name}{' '}
                        <span className="font-normal text-[#5F5E5B]">· {p.role}</span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#15803D]">{p.rating}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'transfers' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#5F5E5B]">
                <span>Sign global stars directly into your club using match Coins.</span>
                <span className="font-bold text-[#17171A]">Owned: {ownedPlayers.length}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[250px] overflow-y-auto pr-1">
                {allPlayers.map((p) => {
                  const owned = career.ownedPlayerIds.includes(p.id);
                  const cost = getTransferCostCoins(p);
                  const club = FOOTBALL_TEAMS.find((t) => t.id === p.teamId);
                  return (
                    <div
                      key={p.id}
                      className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#17171A] truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-[#5F5E5B]">
                          {club?.shortName} · {p.role} ·{' '}
                          <strong className="text-[#15803D]">{p.rating} OVR</strong>
                        </div>
                      </div>
                      {owned ? (
                        <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-[10px] font-bold shrink-0">
                          In Club
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={career.coins < cost}
                          onClick={() => {
                            const res = buyFootballTransferPlayer(career, p, cost);
                            setNotice(res.message);
                            if (res.ok) {
                              sound.playWin();
                              onUpdateCareer(res.save);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#17171A] hover:bg-[#15803D] disabled:opacity-40 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                        >
                          Sign {cost}c
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'squad' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#5F5E5B]">
                  Active Starting 5 ({lineupPlayers.length}/5) · Squad Rating:{' '}
                  <strong className="text-[#15803D]">{squadOvr} OVR</strong>
                </span>
                <span className="text-[11px] text-[#5F5E5B]">
                  Train players (+1 OVR) for 180 Coins
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[245px] overflow-y-auto pr-1">
                {ownedPlayers.map((p) => {
                  const isStarter = career.lineupPlayerIds.includes(p.id);
                  const ovr = computeFootballPlayerRating(p, career);
                  return (
                    <div
                      key={p.id}
                      className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                        isStarter
                          ? 'bg-emerald-50/70 border-emerald-300'
                          : 'bg-[#F7F6F2] border-[#E4E2DC]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#17171A] truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-[#5F5E5B]">
                          {p.role} ·{' '}
                          <strong className="font-mono-tabular text-[#17171A]">{ovr} OVR</strong>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleLineupPlayer(p.id)}
                          className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                            isStarter
                              ? 'bg-[#15803D] text-white'
                              : 'bg-white border border-[#E4E2DC] text-[#17171A]'
                          }`}
                        >
                          {isStarter ? 'Starter' : 'Sub In'}
                        </button>
                        <button
                          type="button"
                          disabled={career.coins < 180 || ovr >= 99}
                          onClick={() => {
                            const res = trainFootballPlayer(career, p.id, 180);
                            setNotice(res.message);
                            if (res.ok) {
                              sound.playHit();
                              onUpdateCareer(res.save);
                            }
                          }}
                          className="px-2 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Zap className="w-3 h-3" />
                          <span>+1</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'challenges' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#5F5E5B]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#17171A]">
                  <Sparkles className="w-3.5 h-3.5 text-[#F59E0B]" />
                  <span>Daily Challenges ({career.challengesDate})</span>
                </span>
                <span>
                  Career W/D/L: {career.careerWins}/{career.careerDraws}/{career.careerLosses} ·{' '}
                  {career.trophies} Trophies
                </span>
              </div>
              <div className="space-y-2">
                {career.dailyChallenges.map((ch) => {
                  const pct = Math.min(100, Math.round((ch.progress / ch.target) * 100));
                  const ready = !ch.claimed && ch.progress >= ch.target;
                  return (
                    <div
                      key={ch.id}
                      className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-extrabold text-[#17171A]">{ch.title}</div>
                        <div className="flex items-center gap-2 mt-1.5">
                          <div className="flex-1 h-2 bg-white border border-[#E4E2DC] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#15803D] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono-tabular text-[11px] font-bold text-[#5F5E5B]">
                            {ch.progress}/{ch.target}
                          </span>
                        </div>
                        <div className="text-[11px] text-[#5F5E5B] mt-1">
                          Reward: +{ch.rewardCoins} Coins · +{ch.rewardXp} XP
                        </div>
                      </div>
                      {ch.claimed ? (
                        <span className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                          Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={!ready}
                          onClick={() => {
                            sound.playWin();
                            onUpdateCareer(claimFootballDailyChallenge(career, ch.id));
                            setNotice(`Claimed +${ch.rewardCoins} Coins & +${ch.rewardXp} XP!`);
                          }}
                          className="px-3 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                        >
                          {ready ? 'Claim Reward' : 'In Progress'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
