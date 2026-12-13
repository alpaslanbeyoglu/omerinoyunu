import * as THREE from 'three';
import {
  Checkpoint3D,
  Hazard3D,
  LevelTheme3D,
  Platform3D,
  Ramp3D,
  SpringPad3D,
} from '../types/game';

export interface ProceduralTextureSet {
  concreteDeck: THREE.CanvasTexture;
  facade: THREE.CanvasTexture;
  cautionStripe: THREE.CanvasTexture;
  finishBanner: THREE.CanvasTexture;
  skyBackdrop: THREE.CanvasTexture;
  asphaltRoad: THREE.CanvasTexture;
}

export function createProceduralTextures(
  theme: LevelTheme3D,
  maxAnisotropy: number
): ProceduralTextureSet {
  // 1. Concrete rooftop deck texture
  const deckCanvas = document.createElement('canvas');
  deckCanvas.width = 256;
  deckCanvas.height = 256;
  const dCtx = deckCanvas.getContext('2d')!;
  dCtx.fillStyle = theme.rooftopColor;
  dCtx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    dCtx.fillStyle = i % 2 === 0 ? 'rgba(15,23,42,0.06)' : 'rgba(255,255,255,0.08)';
    dCtx.fillRect(x, y, 2, 2);
  }
  dCtx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  dCtx.lineWidth = 2;
  dCtx.strokeRect(1, 1, 254, 254);
  dCtx.beginPath();
  dCtx.moveTo(128, 0);
  dCtx.lineTo(128, 256);
  dCtx.moveTo(0, 128);
  dCtx.lineTo(256, 128);
  dCtx.stroke();

  const concreteDeck = new THREE.CanvasTexture(deckCanvas);
  concreteDeck.colorSpace = THREE.SRGBColorSpace;
  concreteDeck.wrapS = THREE.RepeatWrapping;
  concreteDeck.wrapT = THREE.RepeatWrapping;
  concreteDeck.anisotropy = maxAnisotropy;

  // 2. Building architectural window facade
  const facCanvas = document.createElement('canvas');
  facCanvas.width = 256;
  facCanvas.height = 256;
  const fCtx = facCanvas.getContext('2d')!;
  fCtx.fillStyle = theme.buildingColor;
  fCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = (row * 7 + col * 3) % 5 !== 0;
      fCtx.fillStyle = lit ? theme.windowGlow : 'rgba(2, 6, 23, 0.55)';
      fCtx.globalAlpha = lit ? 0.28 : 0.85;
      fCtx.fillRect(10 + col * 62, 12 + row * 62, 42, 40);
    }
  }
  fCtx.globalAlpha = 1;

  const facade = new THREE.CanvasTexture(facCanvas);
  facade.colorSpace = THREE.SRGBColorSpace;
  facade.wrapS = THREE.RepeatWrapping;
  facade.wrapT = THREE.RepeatWrapping;
  facade.anisotropy = maxAnisotropy;

  // 3. Caution hazard stripe texture
  const cautCanvas = document.createElement('canvas');
  cautCanvas.width = 128;
  cautCanvas.height = 128;
  const cCtx = cautCanvas.getContext('2d')!;
  cCtx.fillStyle = '#F59E0B';
  cCtx.fillRect(0, 0, 128, 128);
  cCtx.fillStyle = '#1E293B';
  for (let i = -128; i < 256; i += 32) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i + 16, 0);
    cCtx.lineTo(i - 48, 128);
    cCtx.lineTo(i - 64, 128);
    cCtx.closePath();
    cCtx.fill();
  }
  const cautionStripe = new THREE.CanvasTexture(cautCanvas);
  cautionStripe.colorSpace = THREE.SRGBColorSpace;
  cautionStripe.wrapS = THREE.RepeatWrapping;
  cautionStripe.wrapT = THREE.RepeatWrapping;
  cautionStripe.anisotropy = maxAnisotropy;

  // 4. Finish gate banner texture ("BİTİŞ")
  const finCanvas = document.createElement('canvas');
  finCanvas.width = 512;
  finCanvas.height = 128;
  const bCtx = finCanvas.getContext('2d')!;
  bCtx.fillStyle = '#EA580C';
  bCtx.fillRect(0, 0, 512, 128);
  bCtx.fillStyle = '#1E293B';
  bCtx.fillRect(0, 0, 512, 12);
  bCtx.fillRect(0, 116, 512, 12);
  bCtx.fillStyle = '#FFFFFF';
  bCtx.font = '800 66px Outfit, sans-serif';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillText('BİTİŞ', 256, 66);

  const finishBanner = new THREE.CanvasTexture(finCanvas);
  finishBanner.colorSpace = THREE.SRGBColorSpace;
  finishBanner.anisotropy = maxAnisotropy;

  // 5. Sky dome vertical gradient
  const skyCanvas = document.createElement('canvas');
  skyCanvas.width = 32;
  skyCanvas.height = 256;
  const sCtx = skyCanvas.getContext('2d')!;
  const grad = sCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(0.52, theme.skyHorizon);
  grad.addColorStop(1, theme.fogColor);
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 32, 256);

  const skyBackdrop = new THREE.CanvasTexture(skyCanvas);
  skyBackdrop.colorSpace = THREE.SRGBColorSpace;

  // 6. Urban Asphalt Street & Lane Grid Texture
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#1E2430';
  rCtx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 3000; i++) {
    const rx = (i * 97) % 512;
    const ry = (i * 193) % 512;
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
    rCtx.fillRect(rx, ry, 2, 2);
  }
  // Sidewalk curb borders
  rCtx.fillStyle = '#334155';
  rCtx.fillRect(0, 0, 44, 512);
  rCtx.fillRect(468, 0, 44, 512);
  // Lane divider dashes
  rCtx.fillStyle = 'rgba(248, 250, 252, 0.55)';
  for (let y = 16; y < 512; y += 64) {
    rCtx.fillRect(252, y, 8, 34);
  }
  // Orange bike/parkour edge lines
  rCtx.fillStyle = 'rgba(249, 115, 22, 0.5)';
  rCtx.fillRect(54, 0, 4, 512);
  rCtx.fillRect(454, 0, 4, 512);

  const asphaltRoad = new THREE.CanvasTexture(roadCanvas);
  asphaltRoad.colorSpace = THREE.SRGBColorSpace;
  asphaltRoad.wrapS = THREE.RepeatWrapping;
  asphaltRoad.wrapT = THREE.RepeatWrapping;
  asphaltRoad.repeat.set(16, 22);
  asphaltRoad.anisotropy = maxAnisotropy;

  return {
    concreteDeck,
    facade,
    cautionStripe,
    finishBanner,
    skyBackdrop,
    asphaltRoad,
  };
}

export function buildPlatformGroup(
  plat: Platform3D,
  theme: LevelTheme3D,
  textures: ProceduralTextureSet,
  groundY: number = -12
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(plat.x, plat.topY, plat.z);

  if (plat.kind === 'duct') {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: '#64748B',
      roughness: 0.42,
      metalness: 0.65,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      map: textures.cautionStripe,
      roughness: 0.5,
      metalness: 0.2,
    });
    const louverMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.75,
      metalness: 0.4,
    });

    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(plat.w, plat.h, plat.d), bodyMat);
    mainBox.position.y = -plat.h / 2;
    mainBox.castShadow = true;
    mainBox.receiveShadow = true;
    group.add(mainBox);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(plat.w + 0.06, 0.18, plat.d + 0.06), trimMat);
    trim.position.y = -plat.h + 0.09;
    group.add(trim);

    const louver = new THREE.Mesh(
      new THREE.BoxGeometry(plat.w * 0.72, plat.h * 0.45, plat.d + 0.08),
      louverMat
    );
    louver.position.y = -plat.h * 0.42;
    group.add(louver);

    const legGeo = new THREE.BoxGeometry(0.22, 1.3, 0.22);
    const legL = new THREE.Mesh(legGeo, louverMat);
    legL.position.set(-plat.w / 2 + 0.14, -plat.h - 0.62, 0);
    const legR = new THREE.Mesh(legGeo, louverMat);
    legR.position.set(plat.w / 2 - 0.14, -plat.h - 0.62, 0);
    group.add(legL, legR);

    return group;
  }

  if (plat.kind === 'wall') {
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#1E293B',
      roughness: 0.65,
      metalness: 0.25,
    });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: theme.accentColor,
      emissive: theme.accentColor,
      emissiveIntensity: 0.35,
      roughness: 0.35,
      metalness: 0.4,
    });

    const main = new THREE.Mesh(new THREE.BoxGeometry(plat.w, plat.h, plat.d), wallMat);
    main.position.y = -plat.h / 2;
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    const guide = new THREE.Mesh(
      new THREE.BoxGeometry(plat.w + 0.08, 0.26, plat.d - 0.6),
      stripeMat
    );
    guide.position.y = -plat.h * 0.45;
    group.add(guide);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(plat.w + 0.14, 0.2, plat.d + 0.14),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.4, metalness: 0.5 })
    );
    cap.position.y = -0.1;
    group.add(cap);

    return group;
  }

  if (plat.kind === 'bridge') {
    const isCrumb = Boolean(plat.crumbling);
    const isMoving = Boolean(plat.moveX || plat.moveY || plat.moveZ);

    const deckMat = new THREE.MeshStandardMaterial({
      color: isCrumb ? '#D97706' : isMoving ? '#0284C7' : theme.bridgeColor,
      roughness: 0.55,
      metalness: 0.35,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#0F172A',
      roughness: 0.45,
      metalness: 0.65,
    });

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(plat.w, 0.25, plat.d), deckMat);
    topPlate.position.y = -0.125;
    topPlate.castShadow = true;
    topPlate.receiveShadow = true;
    group.add(topPlate);

    const truss = new THREE.Mesh(
      new THREE.BoxGeometry(plat.w - 0.25, Math.max(0.2, plat.h - 0.25), plat.d - 0.25),
      frameMat
    );
    truss.position.y = -0.25 - (plat.h - 0.25) / 2;
    truss.castShadow = true;
    group.add(truss);

    const railMat = new THREE.MeshStandardMaterial({
      color: isCrumb ? '#FDE68A' : isMoving ? '#38BDF8' : theme.accentColor,
      emissive: isCrumb ? '#B45309' : isMoving ? '#0369A1' : theme.accentColor,
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.4,
    });
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, plat.d), railMat);
    railL.position.set(-plat.w / 2 + 0.08, 0.04, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, plat.d), railMat);
    railR.position.set(plat.w / 2 - 0.08, 0.04, 0);
    group.add(railL, railR);

    return group;
  }

  // Standard Rooftop Building: always seats flush on groundY (-12)
  const fullHeight = Math.max(plat.h, plat.topY - groundY);
  const deckTex = textures.concreteDeck.clone();
  deckTex.needsUpdate = true;
  deckTex.repeat.set(Math.max(1, plat.w / 4), Math.max(1, plat.d / 4));

  const facTex = textures.facade.clone();
  facTex.needsUpdate = true;
  facTex.repeat.set(Math.max(1, plat.w / 5), Math.max(1, fullHeight / 6));

  const bodyMat = new THREE.MeshStandardMaterial({
    map: facTex,
    roughness: 0.72,
    metalness: 0.22,
  });
  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.85,
    metalness: 0.05,
  });
  const edgeMat = new THREE.MeshStandardMaterial({
    color: theme.accentColor,
    roughness: 0.45,
    metalness: 0.25,
  });

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(plat.w - 0.3, fullHeight - 0.4, plat.d - 0.3),
    bodyMat
  );
  body.position.y = -0.4 - (fullHeight - 0.4) / 2;
  body.receiveShadow = true;
  group.add(body);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(plat.w, 0.4, plat.d), deckMat);
  slab.position.y = -0.2;
  slab.receiveShadow = true;
  slab.castShadow = true;
  group.add(slab);

  const frontLip = new THREE.Mesh(new THREE.BoxGeometry(plat.w + 0.04, 0.18, 0.28), edgeMat);
  frontLip.position.set(0, -0.09, -plat.d / 2 + 0.12);
  const backLip = new THREE.Mesh(new THREE.BoxGeometry(plat.w + 0.04, 0.18, 0.28), edgeMat);
  backLip.position.set(0, -0.09, plat.d / 2 - 0.12);
  group.add(frontLip, backLip);

  return group;
}

export function buildRampGroup(
  ramp: Ramp3D,
  theme: LevelTheme3D,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(ramp.x, ramp.bottomY, ramp.z);

  const rise = Math.max(0.5, ramp.topY - ramp.bottomY);
  const run = ramp.dir === 'north' || ramp.dir === 'south' ? ramp.d : ramp.w;
  const spanWidth = ramp.dir === 'north' || ramp.dir === 'south' ? ramp.w : ramp.d;

  // Wedge side profile in XY extruded along Z then oriented
  const shape = new THREE.Shape();
  shape.moveTo(-run / 2, 0);
  shape.lineTo(run / 2, 0);
  shape.lineTo(run / 2, rise);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: spanWidth,
    bevelEnabled: false,
  });
  geo.translate(0, 0, -spanWidth / 2);

  const rampMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.65,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    map: textures.cautionStripe,
    roughness: 0.45,
    metalness: 0.2,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: theme.accentColor,
    emissive: theme.accentColor,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });

  const wedge = new THREE.Mesh(geo, rampMat);
  wedge.castShadow = true;
  wedge.receiveShadow = true;

  // Slope angle & launch lip
  const slopeAngle = Math.atan2(rise, run);
  const slopeLen = Math.hypot(run, rise);
  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.1, spanWidth * 0.24), glowMat);
  topStrip.position.set(0, rise * 0.5 + 0.03, 0);
  topStrip.rotation.z = slopeAngle;

  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.22, spanWidth + 0.08), stripeMat);
  lip.position.set(run / 2 - 0.2, rise - 0.06, 0);

  const rampInner = new THREE.Group();
  rampInner.add(wedge, topStrip, lip);

  // Local +X is uphill; rotate to match ramp.dir
  if (ramp.dir === 'north') {
    rampInner.rotation.y = Math.PI / 2; // +X -> -Z
  } else if (ramp.dir === 'south') {
    rampInner.rotation.y = -Math.PI / 2; // +X -> +Z
  } else if (ramp.dir === 'west') {
    rampInner.rotation.y = Math.PI; // +X -> -X
  }
  group.add(rampInner);

  return group;
}

export interface CarModelRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  frontPivots: THREE.Group[];
}

export function buildSportsCarGroup(accentColor: string): CarModelRig {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.22,
    metalness: 0.65,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.45,
    metalness: 0.45,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#020617',
    roughness: 0.12,
    metalness: 0.85,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: '#FEF9C3',
    emissive: '#FEF08A',
    emissiveIntensity: 1.4,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: 1.2,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.85,
    metalness: 0.1,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.25,
    metalness: 0.9,
  });

  // 1. Lower sculpted chassis (car faces -Z)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.56, 4.35), bodyMat);
  chassis.position.set(0, 0.54, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  // 2. Front splitter
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.14, 0.55), carbonMat);
  splitter.position.set(0, 0.28, -2.02);
  root.add(splitter);

  // 3. Tapered cabin & windshield
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 2.05), glassMat);
  cabin.position.set(0, 1.06, 0.15);
  cabin.castShadow = true;
  root.add(cabin);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 1.45), bodyMat);
  roofCap.position.set(0, 1.34, 0.22);
  root.add(roofCap);

  // 4. Racing stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 4.36), carbonMat);
  stripe.position.set(0, 0.83, 0);
  root.add(stripe);

  // 5. Rear wing spoiler
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.09, 0.36), carbonMat);
  wing.position.set(0, 1.08, 2.02);
  const strutGeo = new THREE.BoxGeometry(0.1, 0.28, 0.22);
  const sL = new THREE.Mesh(strutGeo, carbonMat);
  sL.position.set(-0.62, 0.92, 2.0);
  const sR = new THREE.Mesh(strutGeo, carbonMat);
  sR.position.set(0.62, 0.92, 2.0);
  root.add(wing, sL, sR);

  // 6. Headlights & Taillights
  const hlGeo = new THREE.BoxGeometry(0.42, 0.14, 0.08);
  const hlL = new THREE.Mesh(hlGeo, headMat);
  hlL.position.set(-0.68, 0.56, -2.18);
  const hlR = new THREE.Mesh(hlGeo, headMat);
  hlR.position.set(0.68, 0.56, -2.18);
  const tlL = new THREE.Mesh(hlGeo, tailMat);
  tlL.position.set(-0.68, 0.62, 2.18);
  const tlR = new THREE.Mesh(hlGeo, tailMat);
  tlR.position.set(0.68, 0.62, 2.18);
  root.add(hlL, hlR, tlL, tlR);

  // 7. Four wheels + alloy rims
  const wheels: THREE.Mesh[] = [];
  const frontPivots: THREE.Group[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.3, 12);
  rimGeo.rotateZ(Math.PI / 2);

  const positions: [number, number, boolean][] = [
    [-1.02, -1.35, true],
    [1.02, -1.35, true],
    [-1.02, 1.35, false],
    [1.02, 1.35, false],
  ];

  for (const [wx, wz, isFront] of positions) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, 0.38, wz);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    tire.castShadow = true;

    pivot.add(tire);
    root.add(pivot);
    wheels.push(tire);
    if (isFront) frontPivots.push(pivot);
  }

  return { root, wheels, frontPivots };
}

export function buildDriverCockpitGroup(): {
  root: THREE.Group;
  wheelPivot: THREE.Group;
  hoodMesh: THREE.Mesh;
} {
  const root = new THREE.Group();

  const dashMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.75,
    metalness: 0.2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#EA580C',
    emissiveIntensity: 0.4,
    roughness: 0.4,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    roughness: 0.25,
    metalness: 0.6,
  });

  // Car hood visible ahead
  const hoodMesh = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 1.3), hoodMat);
  hoodMesh.position.set(0, -0.42, -1.32);
  hoodMesh.rotation.x = 0.06;
  root.add(hoodMesh);

  // Center racing stripe on hood
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 1.32), dashMat);
  hoodStripe.position.set(0, -0.415, -1.32);
  hoodStripe.rotation.x = 0.06;
  root.add(hoodStripe);

  // Dashboard cowling
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.42), dashMat);
  dash.position.set(0, -0.34, -0.62);
  root.add(dash);

  // A-pillars framing windshield left & right
  const pillarGeo = new THREE.BoxGeometry(0.06, 0.75, 0.08);
  const pL = new THREE.Mesh(pillarGeo, dashMat);
  pL.position.set(-0.72, 0.04, -0.58);
  pL.rotation.z = -0.22;
  pL.rotation.x = 0.42;
  const pR = new THREE.Mesh(pillarGeo, dashMat);
  pR.position.set(0.72, 0.04, -0.58);
  pR.rotation.z = 0.22;
  pR.rotation.x = 0.42;
  root.add(pL, pR);

  // Steering wheel
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0, -0.22, -0.42);
  wheelPivot.rotation.x = -0.35;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 10, 24), dashMat);
  const topMarker = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.05), trimMat);
  topMarker.position.set(0, 0.16, 0);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.04, 0.03), dashMat);
  wheelPivot.add(rim, topMarker, spoke);
  root.add(wheelPivot);

  return { root, wheelPivot, hoodMesh };
}

export function buildSpringPadGroup(
  sp: SpringPad3D,
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(sp.x, sp.y, sp.z);

  const baseMat = new THREE.MeshStandardMaterial({
    map: textures.cautionStripe,
    roughness: 0.55,
    metalness: 0.35,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: '#F97316',
    emissive: '#EA580C',
    emissiveIntensity: 0.55,
    roughness: 0.3,
    metalness: 0.25,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.35,
    metalness: 0.8,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(sp.w, 0.16, sp.d), baseMat);
  base.position.y = 0.08;
  group.add(base);

  const plate = new THREE.Mesh(new THREE.BoxGeometry(sp.w * 0.82, 0.14, sp.d * 0.82), padMat);
  plate.position.y = 0.26;
  plate.name = 'springPlate';
  group.add(plate);

  const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8);
  const dx = sp.w * 0.36;
  const dz = sp.d * 0.36;
  for (const [px, pz] of [[-dx, -dz], [dx, -dz], [-dx, dz], [dx, dz]]) {
    const post = new THREE.Mesh(postGeo, steelMat);
    post.position.set(px, 0.18, pz);
    group.add(post);
  }

  return group;
}

export function buildHazardGroup(hz: Hazard3D): THREE.Group {
  const group = new THREE.Group();
  group.position.set(hz.x, hz.y, hz.z);

  const railMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.4,
    metalness: 0.8,
  });
  const dangerMat = new THREE.MeshStandardMaterial({
    color: '#EF4444',
    emissive: '#DC2626',
    emissiveIntensity: hz.kind === 'laser' ? 0.9 : 0.35,
    roughness: 0.3,
    metalness: 0.4,
  });

  const rail = new THREE.Mesh(new THREE.BoxGeometry(hz.w, 0.1, hz.d), railMat);
  rail.position.y = 0.05;
  group.add(rail);

  if (hz.kind === 'laser') {
    const postGeo = new THREE.BoxGeometry(0.24, 0.55, 0.24);
    const postL = new THREE.Mesh(postGeo, railMat);
    postL.position.set(-hz.w / 2 + 0.12, 0.275, 0);
    const postR = new THREE.Mesh(postGeo, railMat);
    postR.position.set(hz.w / 2 - 0.12, 0.275, 0);
    const beam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, hz.w - 0.2, 8), dangerMat);
    beam1.rotation.z = Math.PI / 2;
    beam1.position.y = 0.24;
    const beam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, hz.w - 0.2, 8), dangerMat);
    beam2.rotation.z = Math.PI / 2;
    beam2.position.y = 0.44;
    group.add(postL, postR, beam1, beam2);
  } else {
    const cols = Math.max(4, Math.floor(hz.w / 0.55));
    const coneGeo = new THREE.ConeGeometry(0.16, hz.h, 6);
    for (let i = 0; i < cols; i++) {
      const sx = -hz.w / 2 + 0.3 + (i / Math.max(1, cols - 1)) * (hz.w - 0.6);
      const spike = new THREE.Mesh(coneGeo, dangerMat);
      spike.position.set(sx, 0.1 + hz.h / 2, 0);
      group.add(spike);
    }
  }

  return group;
}

export function buildCheckpointGroup(cp: Checkpoint3D): {
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  group.position.set(cp.x, cp.y, cp.z);

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#E2E8F0',
    roughness: 0.35,
    metalness: 0.75,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#64748B',
    emissive: '#334155',
    emissiveIntensity: 0.3,
    roughness: 0.25,
    metalness: 0.3,
  });

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.12, 16), steelMat);
  pad.position.y = 0.06;
  group.add(pad);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 3.2, 10), steelMat);
  pole.position.set(-1.3, 1.6, 0);
  group.add(pole);

  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.08), beaconMat);
  flag.position.set(-0.65, 2.75, 0);
  group.add(flag);

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), beaconMat);
  orb.position.set(-1.3, 3.45, 0);
  orb.name = 'beaconOrb';
  group.add(orb);

  return { group, beaconMat };
}

export function buildFinishGateGroup(
  pos: [number, number, number],
  textures: ProceduralTextureSet
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(pos[0], pos[1], pos[2]);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: '#F8FAFC',
    roughness: 0.35,
    metalness: 0.6,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#EA580C',
    emissive: '#EA580C',
    emissiveIntensity: 0.45,
    roughness: 0.3,
    metalness: 0.3,
  });
  const bannerMat = new THREE.MeshStandardMaterial({
    map: textures.finishBanner,
    emissive: '#7C2D12',
    emissiveIntensity: 0.25,
    roughness: 0.4,
  });
  const curtainMat = new THREE.MeshBasicMaterial({
    color: '#FB923C',
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const pillarGeo = new THREE.BoxGeometry(0.45, 4.4, 0.45);
  const pL = new THREE.Mesh(pillarGeo, pillarMat);
  pL.position.set(-2.6, 2.2, 0);
  pL.castShadow = true;
  const pR = new THREE.Mesh(pillarGeo, pillarMat);
  pR.position.set(2.6, 2.2, 0);
  pR.castShadow = true;

  const baseGeo = new THREE.BoxGeometry(0.85, 0.3, 0.85);
  const bL = new THREE.Mesh(baseGeo, accentMat);
  bL.position.set(-2.6, 0.15, 0);
  const bR = new THREE.Mesh(baseGeo, accentMat);
  bR.position.set(2.6, 0.15, 0);

  const header = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.15, 0.55), bannerMat);
  header.position.set(0, 4.35, 0);
  header.castShadow = true;

  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 3.8), curtainMat);
  curtain.position.set(0, 1.9, 0);

  group.add(pL, pR, bL, bR, header, curtain);
  return group;
}

export function buildFirstPersonHands(): {
  root: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
} {
  const root = new THREE.Group();

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: '#1E293B',
    roughness: 0.75,
    metalness: 0.1,
  });
  const wrapMat = new THREE.MeshStandardMaterial({
    color: '#EA580C',
    roughness: 0.55,
    metalness: 0.15,
  });
  const gloveMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.65,
    metalness: 0.2,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: '#E2A88A',
    roughness: 0.6,
    metalness: 0.05,
  });

  const makeArm = (side: -1 | 1) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.34, -0.31, -0.48);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.34), sleeveMat);
    forearm.position.set(0, 0, 0.08);
    forearm.rotation.x = 0.38;

    const wristWrap = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.092, 0.075), wrapMat);
    wristWrap.position.set(0, 0.04, -0.06);
    wristWrap.rotation.x = 0.38;

    const glove = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.075, 0.12), gloveMat);
    glove.position.set(0, 0.075, -0.14);
    glove.rotation.x = 0.25;

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.05, 0.06), skinMat);
    fingers.position.set(0, 0.085, -0.21);
    fingers.rotation.x = 0.15;

    arm.add(forearm, wristWrap, glove, fingers);
    return arm;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  root.add(leftArm, rightArm);

  return { root, leftArm, rightArm };
}

export function buildExpandedCityEnvironment(
  theme: LevelTheme3D,
  textures: ProceduralTextureSet,
  maxForwardDistance: number,
  groundY: number = -12
): THREE.Group {
  const envGroup = new THREE.Group();

  // 1. Expansive Urban Road & Boulevard Ground Plane (720m x 820m)
  const groundGeo = new THREE.PlaneGeometry(720, 820);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltRoad,
    roughness: 0.88,
    metalness: 0.08,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.position.set(0, groundY, -maxForwardDistance * 0.45);
  groundMesh.receiveShadow = true;
  envGroup.add(groundMesh);

  // 2. Vast Surrounding Skyscraper Skyline (240 buildings seated flush on groundY)
  const bldgCount = 240;
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const bldgMat = new THREE.MeshStandardMaterial({
    color: theme.cityColor,
    roughness: 0.78,
    metalness: 0.25,
  });
  const instancedSkyline = new THREE.InstancedMesh(boxGeo, bldgMat, bldgCount);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const baseColor = new THREE.Color(theme.cityColor);

  for (let i = 0; i < bldgCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const band = Math.floor(i / 2);
    const seed1 = Math.abs(Math.sin(i * 19.31) * 43758.5453) % 1;
    const seed2 = Math.abs(Math.cos(i * 31.73) * 24634.6345) % 1;

    // Leave wide drivable avenues (+/- 38m from center) clear for driving!
    const x = side * (42 + seed1 * 175);
    const z = 80 - (band / (bldgCount / 2)) * (maxForwardDistance + 240) + (seed2 - 0.5) * 24;
    const w = 12 + seed1 * 20;
    const d = 12 + seed2 * 20;
    const h = 24 + ((seed1 + seed2) * 0.5) * 85;

    dummy.position.set(x, groundY + h / 2, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    instancedSkyline.setMatrixAt(i, dummy.matrix);

    const shade = 0.82 + seed1 * 0.34;
    color.copy(baseColor).multiplyScalar(shade);
    instancedSkyline.setColorAt(i, color);
  }
  instancedSkyline.instanceMatrix.needsUpdate = true;
  if (instancedSkyline.instanceColor) instancedSkyline.instanceColor.needsUpdate = true;
  instancedSkyline.computeBoundingSphere();
  envGroup.add(instancedSkyline);

  // 3. Streetlamps lining the wide drivable boulevard
  const lampCount = 56;
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8);
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.45,
    metalness: 0.75,
  });
  const lampPoles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);

  const bulbGeo = new THREE.BoxGeometry(0.9, 0.2, 0.45);
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
  const lampBulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCount);

  for (let i = 0; i < lampCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const lx = side * 22;
    const lz = 25 - row * 18;
    dummy.position.set(lx, groundY + 3.1, lz);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx - side * 0.45, groundY + 6.2, lz);
    dummy.updateMatrix();
    lampBulbs.setMatrixAt(i, dummy.matrix);
  }
  lampPoles.instanceMatrix.needsUpdate = true;
  lampBulbs.instanceMatrix.needsUpdate = true;
  lampPoles.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  envGroup.add(lampPoles, lampBulbs);

  return envGroup;
}
