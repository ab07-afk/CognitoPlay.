import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Gavel, CheckCircle2, FastForward, ArrowLeft, Users } from 'lucide-react';
import { IPL_TEAMS } from '../data/sportsTeams';
import {
  autoCompleteAuction,
  canTeamBid,
  getCurrentAuctionPlayer,
  getNextBidAmount,
  passCurrentLot,
  placeUserBid,
  simulateAiAuctionStep,
} from '../logic/auctionLogic';
import { sound } from '../logic/sound';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  addStudioLighting,
  createDrawLoop,
  createStudioContext,
} from '../three/threeUtils';
import type { CricketAuctionState } from '../types/game';

interface CricketAuction3DModalProps {
  auction: CricketAuctionState;
  onUpdateAuction: (next: CricketAuctionState) => void;
  onClose: () => void;
}

export const CricketAuction3DModal: React.FC<CricketAuction3DModalProps> = ({
  auction,
  onUpdateAuction,
  onClose,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const currentPlayer = getCurrentAuctionPlayer(auction);
  const userTeam = IPL_TEAMS.find((t) => t.id === auction.userTeamId) ?? IPL_TEAMS[0];
  const userSquad = auction.squads[userTeam.id] ?? [];
  const userPurse = auction.pursesCr[userTeam.id] ?? 0;

  const leadingTeam = auction.highestBidderTeamId
    ? IPL_TEAMS.find((t) => t.id === auction.highestBidderTeamId) ?? null
    : null;

  // Refs synced to 3D scene loop
  const gavelStrikeRef = useRef(0);
  const playerVisualRef = useRef({
    primaryColor: leadingTeam?.primaryColor ?? userTeam.primaryColor,
    secondaryColor: leadingTeam?.secondaryColor ?? userTeam.secondaryColor,
    skinTone: currentPlayer?.skinTone ?? '#d49b72',
    hairColor: currentPlayer?.hairColor ?? '#1c1917',
    isBowler: currentPlayer?.role === 'Bowler',
    hammerStage: auction.hammerStage,
  });

  const displayTeam =
    leadingTeam ??
    (currentPlayer ? IPL_TEAMS.find((t) => t.id === currentPlayer.teamId) : null) ??
    userTeam;

  playerVisualRef.current = {
    primaryColor: displayTeam.primaryColor,
    secondaryColor: displayTeam.secondaryColor,
    skinTone: currentPlayer?.skinTone ?? '#d49b72',
    hairColor: currentPlayer?.hairColor ?? '#1c1917',
    isBowler: currentPlayer?.role === 'Bowler',
    hammerStage: auction.hammerStage,
  };

  // Trigger gavel strike animation whenever hammer stage advances or status announces SOLD
  const prevBannerRef = useRef(auction.statusBanner);
  useEffect(() => {
    if (prevBannerRef.current !== auction.statusBanner) {
      prevBannerRef.current = auction.statusBanner;
      gavelStrikeRef.current = 1.0;
    }
  }, [auction.statusBanner]);

  // Automatic AI auction heartbeat every 1.4s while lot is active
  const [autoAi, setAutoAi] = useState(true);
  const auctionRef = useRef(auction);
  auctionRef.current = auction;

  useEffect(() => {
    if (!autoAi || auction.completed) return;
    const timer = window.setInterval(() => {
      const next = simulateAiAuctionStep(auctionRef.current);
      if (next.statusBanner.startsWith('SOLD')) {
        sound.playWin();
      } else if (next.hammerStage > auctionRef.current.hammerStage) {
        sound.playTick();
      }
      onUpdateAuction(next);
    }, 1450);
    return () => window.clearInterval(timer);
  }, [autoAi, auction.completed, onUpdateAuction]);

  // Mount Three.js 3D Auction Hall (Stage, 3D Auctioneer with Gavel, 3D Player on Spotlight Turntable)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x0f172a,
      fogNear: 12,
      fogFar: 38,
      fov: 42,
      testId: 'auction-3d-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl } = studio;
    camera.position.set(0, 2.35, 6.2);
    camera.lookAt(0, 1.15, 0);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [3, 6, 5],
      keyColor: 0xffe4b5,
      keyIntensity: 2.5,
      skyColor: 0x60a5fa,
      groundColor: 0x1e293b,
      hemiIntensity: 1.1,
      shadowBounds: 7,
    });

    // Spotlight on player turntable
    const playerSpot = new THREE.SpotLight(0xfef08a, 18, 16, Math.PI / 5, 0.4);
    playerSpot.position.set(1.6, 5.2, 2.8);
    playerSpot.target.position.set(1.35, 1.0, 0);
    scene.add(playerSpot, playerSpot.target);

    // Hall floor
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.15 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Raised wooden auction stage
    const stageMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.52 });
    const stage = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.36, 3.6), stageMat);
    stage.position.set(0, 0.18, 0);
    stage.receiveShadow = true;
    scene.add(stage);

    // Brass stage trim
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(7.26, 0.06, 3.66),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.25 })
    );
    trim.position.set(0, 0.34, 0);
    scene.add(trim);

    // Backdrop screen wall
    const backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(14, 4.2, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.65 })
    );
    backdrop.position.set(0, 2.1, -1.65);
    scene.add(backdrop);

    const backdropRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.06, 12, 36),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xca8a04,
        emissiveIntensity: 0.35,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    backdropRing.position.set(1.35, 1.7, -1.52);
    scene.add(backdropRing);

    // Auctioneer Wooden Podium on Left (x = -1.45)
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(-1.45, 0.36, 0.35);
    const podiumBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.05, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.48 })
    );
    podiumBody.position.y = 0.525;
    podiumBody.castShadow = true;
    const podiumTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.08, 0.08, 0.82),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.4 })
    );
    podiumTop.position.y = 1.06;
    const soundBlock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.12, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.7, roughness: 0.25 })
    );
    soundBlock.position.set(0.24, 1.12, 0.16);
    podiumGroup.add(podiumBody, podiumTop, soundBlock);
    scene.add(podiumGroup);

    // 3D Auctioneer Character behind podium
    const auctioneer: AthleteRig = createAthleteCharacter({
      primaryColor: '#1e293b',
      secondaryColor: '#dc2626',
      skinTone: '#d49b72',
      hairColor: '#3f3f46',
      gear: 'gavel',
      headwear: 'auctioneer',
      scale: 0.96,
    });
    auctioneer.group.position.set(-1.45, 0.36, -0.25);
    scene.add(auctioneer.group);

    // Player Spotlight Turntable on Right (x = 1.35)
    const turntable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.02, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.28 })
    );
    turntable.position.set(1.35, 0.43, 0.15);
    turntable.receiveShadow = true;
    scene.add(turntable);

    const turntableGlow = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.025, 10, 32),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.5,
      })
    );
    turntableGlow.rotation.x = Math.PI / 2;
    turntableGlow.position.set(1.35, 0.5, 0.15);
    scene.add(turntableGlow);

    // 3D Player Character on Turntable
    const playerModel: AthleteRig = createAthleteCharacter({
      primaryColor: playerVisualRef.current.primaryColor,
      secondaryColor: playerVisualRef.current.secondaryColor,
      skinTone: playerVisualRef.current.skinTone,
      hairColor: playerVisualRef.current.hairColor,
      gear: 'cricket_bat',
      headwear: 'cap',
      scale: 1.04,
      withCricketPads: true,
    });
    playerModel.group.position.set(1.35, 0.5, 0.15);
    scene.add(playerModel.group);

    let lastAppliedSkin = '';
    let lastAppliedTeam = '';

    const handleResize = () => studio.resize();
    window.addEventListener('resize', handleResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      const pv = playerVisualRef.current;
      const teamKey = `${pv.primaryColor}|${pv.secondaryColor}`;
      const skinKey = `${pv.skinTone}|${pv.hairColor}`;
      if (teamKey !== lastAppliedTeam || skinKey !== lastAppliedSkin) {
        lastAppliedTeam = teamKey;
        lastAppliedSkin = skinKey;
        playerModel.setColors(pv.primaryColor, pv.secondaryColor, pv.skinTone, pv.hairColor);
        (turntableGlow.material as THREE.MeshStandardMaterial).color.set(pv.primaryColor);
      }

      // Rotate player slowly on turntable
      playerModel.group.rotation.y = Math.sin(elapsed * 0.7) * 0.45 - 0.15;
      playerModel.rightArm.rotation.x = -0.38 + Math.sin(elapsed * 2.1) * 0.08;
      playerModel.leftArm.rotation.x = -0.15;

      // Animate Auctioneer gavel strike & enthusiastic gesture
      if (gavelStrikeRef.current > 0) {
        gavelStrikeRef.current = Math.max(0, gavelStrikeRef.current - dt * 2.8);
      }
      const strikeWave = Math.sin(gavelStrikeRef.current * Math.PI * 2);
      auctioneer.rightArm.rotation.x = -1.35 + strikeWave * 0.65;
      auctioneer.leftArm.rotation.x = -0.35 - Math.sin(elapsed * 2.4) * 0.12;
      auctioneer.headGroup.rotation.y = Math.sin(elapsed * 1.3) * 0.18;
      backdropRing.rotation.z = elapsed * 0.25;
    });
    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', handleResize);
      studio.dispose();
    };
  }, []);

  const nextBidHalf = getNextBidAmount(auction, 0.5);
  const nextBidFull = getNextBidAmount(auction, 1.0);
  const canBidHalf =
    !auction.completed &&
    auction.highestBidderTeamId !== auction.userTeamId &&
    canTeamBid(auction, auction.userTeamId, nextBidHalf);
  const canBidFull =
    !auction.completed &&
    auction.highestBidderTeamId !== auction.userTeamId &&
    canTeamBid(auction, auction.userTeamId, nextBidFull);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="3D IPL Player Auction Room"
      className="fixed inset-0 z-50 bg-[#0F172A]/85 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl bg-white border border-[#E4E2DC] rounded-2xl overflow-hidden shadow-xl flex flex-col max-h-[94dvh]">
        {/* Header Bar */}
        <div className="px-4 py-3 bg-[#17171A] text-white flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Gavel className="w-5 h-5 text-[#FACC15]" />
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold leading-tight">
                IPL 3D Mega Auction Room
              </h2>
              <p className="text-[11px] text-slate-300">
                Franchise: <strong style={{ color: userTeam.accentColor }}>{userTeam.name}</strong> ·
                Purse <strong className="font-mono-tabular">₹{userPurse.toFixed(2)} Cr</strong> ·
                Squad {userSquad.length}/{auction.maxSquadSize}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoAi((v) => !v)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              AI Pacing: {autoAi ? 'Auto' : 'Manual'}
            </button>
            <button
              type="button"
              data-close-auction="true"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E54826] hover:bg-[#C93B1B] text-white text-xs font-semibold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Done & Play</span>
            </button>
          </div>
        </div>

        {/* 3D Auction Stage Viewport */}
        <div className="relative w-full aspect-[16/8] sm:aspect-[16/7] bg-[#0F172A] overflow-hidden shrink-0">
          <div ref={mountRef} className="w-full h-full" />

          {/* Clean Top-Left Auctioneer Call Banner (solid fill, no backdrop-blur) */}
          <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="px-3 py-1.5 rounded-lg bg-[#17171A]/90 border border-slate-700 text-white text-xs font-semibold">
              {auction.statusBanner}
            </div>
            {currentPlayer && (
              <div className="px-3 py-1.5 rounded-lg bg-[#17171A]/90 border border-slate-700 text-[#FACC15] text-xs font-mono-tabular font-bold">
                LOT {auction.lotIndex + 1}/{auction.pool.length} ·{' '}
                {auction.hammerStage === 0
                  ? 'BIDDING OPEN'
                  : auction.hammerStage === 1
                    ? 'GOING ONCE'
                    : 'GOING TWICE!'}
              </div>
            )}
          </div>
        </div>

        {/* Controls + Live Squad Grid */}
        <div className="p-4 grid grid-cols-1 md:grid-cols-12 gap-4 overflow-y-auto">
          {/* Left: Current Player & Bid Buttons */}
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
                    <div className="text-xs text-[#5F5E5B] mt-0.5">
                      Rating <strong className="text-[#17171A]">{currentPlayer.rating}</strong> ·
                      Base ₹{currentPlayer.basePriceCr.toFixed(2)} Cr
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#5F5E5B] font-medium">Current Bid</div>
                    <div className="font-mono-tabular text-2xl font-extrabold text-[#E54826]">
                      ₹{auction.currentBidCr.toFixed(2)} Cr
                    </div>
                    <div className="text-[11px] font-bold text-[#17171A]">
                      {leadingTeam ? `Lead: ${leadingTeam.shortName}` : 'No Bids Yet'}
                    </div>
                  </div>
                </div>

                {/* Bid Action Row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    data-auction-bid="0.5"
                    disabled={!canBidHalf}
                    onClick={() => {
                      sound.playHit();
                      onUpdateAuction(placeUserBid(auction, 0.5));
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-40 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed touch-manipulation"
                  >
                    {auction.highestBidderTeamId
                      ? `Bid ₹${nextBidHalf.toFixed(2)}Cr`
                      : `Open ₹${nextBidHalf.toFixed(2)}Cr`}
                  </button>

                  <button
                    type="button"
                    data-auction-bid="1.0"
                    disabled={!canBidFull}
                    onClick={() => {
                      sound.playHit();
                      onUpdateAuction(placeUserBid(auction, 1.0));
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-40 text-white text-xs font-bold cursor-pointer disabled:cursor-not-allowed touch-manipulation"
                  >
                    Jump ₹{nextBidFull.toFixed(2)}Cr
                  </button>

                  <button
                    type="button"
                    data-auction-step="true"
                    onClick={() => {
                      const next = simulateAiAuctionStep(auction);
                      if (next.statusBanner.startsWith('SOLD')) sound.playWin();
                      else sound.playTick();
                      onUpdateAuction(next);
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] text-[#17171A] text-xs font-bold cursor-pointer touch-manipulation"
                  >
                    Hammer / AI
                  </button>

                  <button
                    type="button"
                    data-auction-pass="true"
                    onClick={() => {
                      sound.playClick();
                      onUpdateAuction(passCurrentLot(auction));
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-[#ECEAE3] hover:bg-[#DDD9CE] text-[#17171A] text-xs font-bold cursor-pointer touch-manipulation"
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
                      {userTeam.name} Squad Complete!
                    </div>
                    <p className="text-xs text-[#5F5E5B]">
                      Your {userSquad.length} IPL stars are ready to take the 3D stadium pitch.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#15803D] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Enter Match
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                data-auction-autofill="true"
                onClick={() => {
                  sound.playWin();
                  onUpdateAuction(autoCompleteAuction(auction));
                }}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-lg bg-[#F7F6F2] border border-[#E4E2DC] hover:bg-[#ECEAE3] text-xs font-semibold text-[#17171A] cursor-pointer"
              >
                <FastForward className="w-3.5 h-3.5" />
                <span>Auto-Draft Remaining Squad</span>
              </button>

              <span className="text-[11px] text-[#5F5E5B]">
                Live Feed: {auction.logs[0]?.text ?? 'Auction open'}
              </span>
            </div>
          </div>

          {/* Right: User IPL Drafted Squad */}
          <div className="md:col-span-5 bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 flex flex-col">
            <div className="flex items-center justify-between text-xs font-bold text-[#17171A] mb-2">
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                <span>{userTeam.shortName} Squad</span>
              </span>
              <span className="font-mono-tabular text-[#5F5E5B]">
                {userSquad.length}/{auction.maxSquadSize} Players
              </span>
            </div>
            <div className="space-y-1.5 max-h-[175px] overflow-y-auto pr-1">
              {userSquad.map((p, idx) => (
                <div
                  key={p.id}
                  className="bg-white border border-[#E4E2DC] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-bold text-[#17171A]">
                      {idx === 0 ? '★ ' : ''}
                      {p.name}
                    </span>
                    <span className="text-[11px] text-[#5F5E5B] ml-1.5">{p.role}</span>
                  </div>
                  <span className="font-mono-tabular font-bold text-[#15803D] shrink-0">
                    {p.rating}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
