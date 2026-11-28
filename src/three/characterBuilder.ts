import * as THREE from 'three';
import { createContactShadowTexture } from './threeUtils';

export type AthleteGearType =
  | 'cricket_bat'
  | 'cricket_ball'
  | 'badminton_racquet'
  | 'sport_rifle'
  | 'dart'
  | 'basketball'
  | 'soccer_ball'
  | 'gk_gloves'
  | 'gavel'
  | 'none';

export type AthleteHeadwearType = 'helmet' | 'cap' | 'headband' | 'hair' | 'auctioneer';

export interface AthleteRig {
  group: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  equipment: THREE.Group;
  setColors: (primaryHex: string, secondaryHex: string, skinHex?: string, hairHex?: string) => void;
}

export interface AthleteOptions {
  primaryColor: string;
  secondaryColor: string;
  skinTone?: string;
  hairColor?: string;
  gear?: AthleteGearType;
  headwear?: AthleteHeadwearType;
  scale?: number;
  withCricketPads?: boolean;
  footballKit?: boolean;
  isShadowReceiver?: boolean;
}

let sharedShadowTex: THREE.CanvasTexture | null = null;
function getShadowTexture(): THREE.CanvasTexture {
  if (!sharedShadowTex) {
    sharedShadowTex = createContactShadowTexture();
  }
  return sharedShadowTex;
}

export function createAthleteCharacter(opts: AthleteOptions): AthleteRig {
  const group = new THREE.Group();
  const scale = opts.scale ?? 1;

  const jerseyMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.primaryColor),
    roughness: 0.72,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.secondaryColor),
    roughness: 0.55,
    metalness: 0.12,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.skinTone ?? '#d49b72'),
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(opts.hairColor ?? '#1c1917'),
    roughness: 0.85,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
    metalness: 0.08,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.78,
    metalness: 0.05,
  });

  // 1. Contact shadow grounded at y = 0.015
  const shadowPlane = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 24),
    new THREE.MeshBasicMaterial({
      map: getShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.015;
  group.add(shadowPlane);

  // 2. Articulated Legs (pivot at hip y = 0.82)
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 0.82, 0);

    const upperLeg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.105, 0.36, 6, 12),
      opts.headwear === 'auctioneer' ? darkMat : jerseyMat
    );
    upperLeg.position.y = -0.25;
    upperLeg.castShadow = true;
    legPivot.add(upperLeg);

    const lowerLeg = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.085, 0.34, 6, 12),
      opts.withCricketPads
        ? shoeMat
        : opts.headwear === 'auctioneer'
          ? darkMat
          : opts.footballKit
            ? trimMat
            : skinMat
    );
    lowerLeg.position.y = -0.58;
    lowerLeg.castShadow = true;
    legPivot.add(lowerLeg);

    if (opts.withCricketPads) {
      const padFront = new THREE.Mesh(
        new THREE.BoxGeometry(0.21, 0.44, 0.09),
        shoeMat
      );
      padFront.position.set(0, -0.55, 0.07);
      padFront.castShadow = true;
      legPivot.add(padFront);
    }

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.1, 0.3),
      opts.footballKit ? darkMat : shoeMat
    );
    shoe.position.set(0, -0.77, 0.06);
    shoe.castShadow = true;
    legPivot.add(shoe);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);
  group.add(leftLeg, rightLeg);

  // 3. Torso Group (pivot at waist y = 0.84)
  const torso = new THREE.Group();
  torso.position.set(0, 0.84, 0);
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.62, 16), jerseyMat);
  chest.position.y = 0.32;
  chest.castShadow = true;
  torso.add(chest);

  // Secondary kit stripe / collar trim
  const chestStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.248, 0.232, 0.13, 16), trimMat);
  chestStripe.position.y = 0.44;
  torso.add(chestStripe);

  if (opts.headwear === 'auctioneer') {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.04), trimMat);
    tie.position.set(0, 0.38, 0.22);
    torso.add(tie);
  }

  // 4. Head + Face + Headwear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.68, 0);
  torso.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.12, 12), skinMat);
  neck.position.y = 0.02;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 18, 16), skinMat);
  head.position.y = 0.2;
  head.castShadow = true;
  headGroup.add(head);

  // Subtle dark eyes for expressive forward read
  const eyeGeo = new THREE.SphereGeometry(0.022, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, darkMat);
  eyeL.position.set(-0.065, 0.22, 0.165);
  const eyeR = new THREE.Mesh(eyeGeo, darkMat);
  eyeR.position.set(0.065, 0.22, 0.165);
  headGroup.add(eyeL, eyeR);

  const headwear = opts.headwear ?? 'cap';
  if (headwear === 'helmet') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.215, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      jerseyMat
    );
    dome.position.y = 0.22;
    dome.castShadow = true;
    headGroup.add(dome);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.16), trimMat);
    brim.position.set(0, 0.26, 0.17);
    headGroup.add(brim);
    const grille = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.012, 6, 16, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
    );
    grille.position.set(0, 0.13, 0.16);
    grille.rotation.x = Math.PI * 0.85;
    headGroup.add(grille);
  } else if (headwear === 'cap') {
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      jerseyMat
    );
    capDome.position.y = 0.22;
    headGroup.add(capDome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.18), trimMat);
    visor.position.set(0, 0.26, 0.16);
    headGroup.add(visor);
  } else if (headwear === 'headband') {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.202, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      hairMat
    );
    hair.position.y = 0.21;
    headGroup.add(hair);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.204, 0.055, 16), trimMat);
    band.position.y = 0.26;
    headGroup.add(band);
  } else {
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.202, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat
    );
    hair.position.y = 0.22;
    headGroup.add(hair);
  }

  // 5. Left & Right Articulated Arms (pivot at shoulders y = 0.56)
  const makeArm = (xOffset: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xOffset, 0.56, 0);

    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 6, 10), jerseyMat);
    sleeve.position.y = -0.1;
    sleeve.castShadow = true;
    armPivot.add(sleeve);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.28, 6, 10), skinMat);
    forearm.position.y = -0.32;
    forearm.castShadow = true;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(opts.gear === 'gk_gloves' ? 0.09 : 0.065, 10, 10),
      opts.gear === 'gk_gloves' ? trimMat : skinMat
    );
    hand.position.y = -0.48;
    armPivot.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-0.31);
  const rightArm = makeArm(0.31);
  torso.add(leftArm, rightArm);

  // 6. Composite Sport Equipment attached to Right Hand
  const equipment = new THREE.Group();
  equipment.position.set(0, -0.49, 0.05);
  rightArm.add(equipment);

  const gear = opts.gear ?? 'none';
  if (gear === 'cricket_bat') {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    handle.position.y = -0.1;
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.58, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.55 })
    );
    blade.position.y = -0.5;
    blade.castShadow = true;
    const sticker = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.22, 0.05),
      trimMat
    );
    sticker.position.y = -0.44;
    equipment.add(handle, blade, sticker);
  } else if (gear === 'cricket_ball') {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.1 })
    );
    ball.castShadow = true;
    equipment.add(ball);
  } else if (gear === 'badminton_racquet') {
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.016, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.25 })
    );
    shaft.position.y = -0.22;
    const hoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.13, 0.014, 8, 22),
      trimMat
    );
    hoop.position.y = -0.53;
    hoop.scale.set(0.82, 1.18, 1);
    const strings = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 16),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
      })
    );
    strings.position.y = -0.53;
    strings.scale.set(0.82, 1.18, 1);
    equipment.add(shaft, hoop, strings);
  } else if (gear === 'sport_rifle') {
    const stock = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.12, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 })
    );
    stock.position.set(0, 0.04, 0.18);
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.022, 0.65, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.22 })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.07, 0.55);
    const scope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.022, 0.2, 10),
      darkMat
    );
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.11, 0.32);
    equipment.add(stock, barrel, scope);
  } else if (gear === 'dart') {
    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.014, 0.012, 0.14, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 })
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = 0.08;
    const tip = new THREE.Mesh(
      new THREE.ConeGeometry(0.008, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })
    );
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.18;
    const flight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), trimMat);
    flight.position.z = -0.02;
    equipment.add(barrel, tip, flight);
  } else if (gear === 'basketball') {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.58, metalness: 0.04 })
    );
    ball.position.set(0, -0.05, 0.12);
    ball.castShadow = true;
    equipment.add(ball);
  } else if (gear === 'soccer_ball') {
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.05 })
    );
    ball.position.set(0.06, -0.04, 0.14);
    ball.castShadow = true;
    const pent = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.164, 0),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, wireframe: true })
    );
    pent.position.copy(ball.position);
    equipment.add(ball, pent);
  } else if (gear === 'gk_gloves') {
    const cuff = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.075, 0.12, 10),
      trimMat
    );
    cuff.position.y = 0.04;
    equipment.add(cuff);
  } else if (gear === 'gavel') {
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.02, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 })
    );
    handle.rotation.x = Math.PI / 2;
    handle.position.z = 0.16;
    const headMallet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.16, 12),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.42 })
    );
    headMallet.rotation.z = Math.PI / 2;
    headMallet.position.z = 0.32;
    const brassBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.051, 0.051, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 })
    );
    brassBand.rotation.z = Math.PI / 2;
    brassBand.position.z = 0.32;
    equipment.add(handle, headMallet, brassBand);
  }

  group.scale.setScalar(scale);

  return {
    group,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    equipment,
    setColors: (primaryHex: string, secondaryHex: string, skinHex?: string, hairHex?: string) => {
      jerseyMat.color.set(primaryHex);
      trimMat.color.set(secondaryHex);
      if (skinHex) skinMat.color.set(skinHex);
      if (hairHex) hairMat.color.set(hairHex);
    },
  };
}
