import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GROUND_Y, MAPS } from '../data/levels';
import {
  buildCheckpointGroup,
  buildDriverCockpitGroup,
  buildExpandedCityEnvironment,
  buildFinishGateGroup,
  buildFirstPersonHands,
  buildHazardGroup,
  buildPlatformGroup,
  buildRampGroup,
  buildSportsCarGroup,
  buildSpringPadGroup,
  CarModelRig,
  createProceduralTextures,
} from '../three/proceduralAssets';
import {
  GameState,
  HudSnapshot,
  MapId,
  Platform3D,
  RunResult,
} from '../types/game';
import { sound } from '../utils/sound';
import { saveRunRecord } from '../utils/storage';

export interface TouchInput3D {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  slide: boolean;
  nitro: boolean;
  toggleCarRequested: boolean;
  warpToCheckpointRequested: boolean;
  lookDeltaX: number;
  lookDeltaY: number;
}

interface ParkourViewport3DProps {
  mapId: MapId;
  gameState: GameState;
  runId: number;
  touchInputRef: React.MutableRefObject<TouchInput3D>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onVictory: (result: RunResult) => void;
  onWebglError?: () => void;
}

interface RuntimePlat3D extends Platform3D {
  mesh: THREE.Group;
  curX: number;
  curY: number;
  curZ: number;
  prevX: number;
  prevY: number;
  prevZ: number;
  crumbleState: 'solid' | 'shaking' | 'gone';
  crumbleTimer: number;
}

interface RuntimeCar {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  vy: number;
  steerAngle: number;
  onGround: boolean;
  onRamp: boolean;
  color: string;
  rig: CarModelRig;
}

interface CollectibleNode {
  id: string;
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  collected: boolean;
}

interface CheckpointNode {
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
  group: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  activated: boolean;
}

const GRAVITY = 26.0;
const RUN_SPEED = 11.8;
const SLIDE_BOOST_SPEED = 15.2;
const GROUND_ACCEL = 48.0;
const AIR_ACCEL = 22.0;
const JUMP_VEL = 11.2;
const DOUBLE_JUMP_VEL = 10.2;
const WALL_KICK_UP = 11.4;
const WALL_KICK_OUT = 10.5;
const PLAYER_RADIUS = 0.42;
const STAND_HEIGHT = 1.8;
const SLIDE_HEIGHT = 0.85;
const EYE_STAND = 1.58;
const EYE_SLIDE = 0.65;

const CAR_RADIUS = 1.45;
const CAR_HEIGHT = 1.45;
const CAR_MAX_SPEED = 36.0;
const CAR_NITRO_SPEED = 52.0;
const CAR_MAX_REV = -15.0;
const CITY_BOUND_X = 40;

// Pre-allocated math helpers (zero GC in loop)
const _euler = new THREE.Euler(0, 0, 0, 'YXZ');
const _forwardVec = new THREE.Vector3();
const _rightVec = new THREE.Vector3();

function boxOverlap3D(
  ax: number,
  ayBottom: number,
  az: number,
  ar: number,
  ah: number,
  bx: number,
  bTopY: number,
  bz: number,
  bw: number,
  bh: number,
  bd: number
): boolean {
  const aMinX = ax - ar;
  const aMaxX = ax + ar;
  const aMinY = ayBottom;
  const aMaxY = ayBottom + ah;
  const aMinZ = az - ar;
  const aMaxZ = az + ar;

  const bMinX = bx - bw * 0.5;
  const bMaxX = bx + bw * 0.5;
  const bMinY = bTopY - bh;
  const bMaxY = bTopY;
  const bMinZ = bz - bd * 0.5;
  const bMaxZ = bz + bd * 0.5;

  return (
    aMinX < bMaxX &&
    aMaxX > bMinX &&
    aMinY < bMaxY &&
    aMaxY > bMinY &&
    aMinZ < bMaxZ &&
    aMaxZ > bMinZ
  );
}

export const ParkourViewport3D: React.FC<ParkourViewport3DProps> = ({
  mapId,
  gameState,
  runId,
  touchInputRef,
  onHudUpdate,
  onVictory,
  onWebglError,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameStateRef = useRef<GameState>(gameState);
  const onHudUpdateRef = useRef(onHudUpdate);
  const onVictoryRef = useRef(onVictory);
  const onWebglErrorRef = useRef(onWebglError);

  useEffect(() => {
    gameStateRef.current = gameState;
    if (gameState !== 'PLAYING' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  }, [gameState]);

  useEffect(() => {
    onHudUpdateRef.current = onHudUpdate;
  }, [onHudUpdate]);

  useEffect(() => {
    onVictoryRef.current = onVictory;
  }, [onVictory]);

  useEffect(() => {
    onWebglErrorRef.current = onWebglError;
  }, [onWebglError]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const level = MAPS[mapId];
    const theme = level.theme;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebglErrorRef.current?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const textures = createProceduralTextures(theme, maxAnisotropy);

    scene.background = textures.skyBackdrop;
    scene.fog = new THREE.FogExp2(theme.fogColor, theme.fogDensity);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      76,
      window.innerWidth / window.innerHeight,
      0.1,
      480
    );
    scene.add(camera);

    const hands = buildFirstPersonHands();
    camera.add(hands.root);

    const cockpit = buildDriverCockpitGroup();
    cockpit.root.visible = false;
    camera.add(cockpit.root);

    const hemiLight = new THREE.HemisphereLight(theme.hemiSky, theme.hemiGround, 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(theme.sunColor, theme.sunIntensity);
    sunLight.position.set(35, 65, 25);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 5;
      sunLight.shadow.camera.far = 190;
      const d = 60;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
    }
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(theme.skyHorizon, 0.55);
    rimLight.position.set(-25, 20, -40);
    scene.add(rimLight);

    // Expanded drivable urban street + boulevard + skyline
    const courseSpan = Math.abs(level.finishPos[2] - level.startPos[2]);
    const cityEnv = buildExpandedCityEnvironment(theme, textures, courseSpan, GROUND_Y);
    scene.add(cityEnv);

    // Course platforms (all rooftops grounded to GROUND_Y = -12)
    const runtimePlatforms: RuntimePlat3D[] = level.platforms.map((p) => {
      const mesh = buildPlatformGroup(p, theme, textures, GROUND_Y);
      scene.add(mesh);
      return {
        ...p,
        mesh,
        curX: p.x,
        curY: p.topY,
        curZ: p.z,
        prevX: p.x,
        prevY: p.topY,
        prevZ: p.z,
        crumbleState: 'solid',
        crumbleTimer: 0,
      };
    });

    // Stunt ramps connecting street to rooftops
    level.ramps.forEach((ramp) => {
      const grp = buildRampGroup(ramp, theme, textures);
      scene.add(grp);
    });

    // Drivable sports cars
    const runtimeCars: RuntimeCar[] = level.cars.map((c) => {
      const rig = buildSportsCarGroup(c.color);
      rig.root.position.set(c.x, c.y, c.z);
      rig.root.rotation.y = c.yaw;
      scene.add(rig.root);
      return {
        id: c.id,
        x: c.x,
        y: c.y,
        z: c.z,
        yaw: c.yaw,
        speed: 0,
        vy: 0,
        steerAngle: 0,
        onGround: true,
        onRamp: false,
        color: c.color,
        rig,
      };
    });

    const springMeshes = level.springs.map((sp) => {
      const grp = buildSpringPadGroup(sp, textures);
      scene.add(grp);
      return { data: sp, grp };
    });

    level.hazards.forEach((hz) => {
      const grp = buildHazardGroup(hz);
      scene.add(grp);
    });

    const checkpoints: CheckpointNode[] = level.checkpoints.map((cp) => {
      const { group, beaconMat } = buildCheckpointGroup(cp);
      scene.add(group);
      return { ...cp, group, beaconMat, activated: false };
    });

    const colGeo = new THREE.OctahedronGeometry(0.45, 0);
    const colMat = new THREE.MeshStandardMaterial({
      color: '#FBBF24',
      emissive: '#F59E0B',
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.85,
    });
    const collectibles: CollectibleNode[] = level.collectibles.map((c) => {
      const mesh = new THREE.Mesh(colGeo, colMat);
      mesh.position.set(c.x, c.y, c.z);
      scene.add(mesh);
      return { ...c, mesh, collected: false };
    });

    const finishGate = buildFinishGateGroup(level.finishPos, textures);
    scene.add(finishGate);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const player = {
      x: level.startPos[0],
      y: level.startPos[1],
      z: level.startPos[2],
      vx: 0,
      vy: 0,
      vz: 0,
      height: STAND_HEIGHT,
      eyeHeight: EYE_STAND,
      yaw: 0,
      pitch: -0.04,
      roll: 0,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      canDoubleJump: true,
      sliding: false,
      slideTimer: 0,
      wallNormalX: 0,
      wallNormalZ: 0,
      wallLockTimer: 0,
      bobPhase: 0,
      landingDip: 0,
    };

    let activeCar: RuntimeCar | null = null;
    let nitro = 100;
    let nitroSoundCooldown = 0;
    let driverLookYawOffset = 0;
    let carPitchSmooth = 0;
    let carRollSmooth = 0;

    let respawnX = level.startPos[0];
    let respawnY = level.startPos[1];
    let respawnZ = level.startPos[2];
    let elapsedTime = 0;
    let worldClock = 0;
    let attempts = 1;
    let score = 0;
    let victoryTriggered = false;
    let hudEmitTimer = 0;
    let pointerLocked = false;
    let isDraggingLook = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let prevTouchJump = false;

    const keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      jump: false,
      slide: false, // ShiftLeft, ShiftRight, KeyC ONLY (never ControlLeft)
      turnLeft: false,
      turnRight: false,
    };
    let jumpJustPressed = false;
    let toggleCarQueued = false;
    let warpCheckpointQueued = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        if (gameStateRef.current === 'PLAYING') e.preventDefault();
      }
      if (e.repeat) return;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.forward = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.backward = true;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = true;
      if (e.code === 'KeyQ') keys.turnLeft = true;
      if (e.code === 'KeyE') keys.turnRight = true;
      // NOTE: ControlLeft intentionally NOT bound per user preference
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
        keys.slide = true;
      }
      if (e.code === 'Space') {
        keys.jump = true;
        jumpJustPressed = true;
      }
      if (e.code === 'KeyF') {
        toggleCarQueued = true;
      }
      if (e.code === 'KeyT') {
        warpCheckpointQueued = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW' || e.code === 'ArrowUp') keys.forward = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') keys.backward = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') keys.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') keys.right = false;
      if (e.code === 'KeyQ') keys.turnLeft = false;
      if (e.code === 'KeyE') keys.turnRight = false;
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyC') {
        keys.slide = false;
      }
      if (e.code === 'Space') {
        keys.jump = false;
      }
    };

    const onBlur = () => {
      keys.forward = false;
      keys.backward = false;
      keys.left = false;
      keys.right = false;
      keys.jump = false;
      keys.slide = false;
      keys.turnLeft = false;
      keys.turnRight = false;
      isDraggingLook = false;
    };

    const onPointerLockChange = () => {
      pointerLocked = document.pointerLockElement === renderer.domElement;
    };

    const onMouseDown = (e: MouseEvent) => {
      if (gameStateRef.current !== 'PLAYING') return;
      isDraggingLook = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
      if (!pointerLocked && renderer.domElement.requestPointerLock) {
        try {
          const maybePromise = renderer.domElement.requestPointerLock() as unknown as
            | Promise<void>
            | undefined;
          if (maybePromise && typeof maybePromise.catch === 'function') {
            maybePromise.catch(() => {});
          }
        } catch {
          // drag fallback works seamlessly
        }
      }
    };

    const onMouseUp = () => {
      isDraggingLook = false;
    };

    const applyLookDelta = (dx: number, dy: number, scale: number) => {
      if (activeCar) {
        driverLookYawOffset = THREE.MathUtils.clamp(
          driverLookYawOffset - dx * scale,
          -1.45,
          1.45
        );
      } else {
        player.yaw -= dx * scale;
      }
      player.pitch = THREE.MathUtils.clamp(player.pitch - dy * scale, -1.42, 1.42);
    };

    const onMouseMove = (e: MouseEvent) => {
      if (gameStateRef.current !== 'PLAYING') return;
      const sensitivity = 0.0024;
      if (pointerLocked) {
        applyLookDelta(e.movementX, e.movementY, sensitivity);
      } else if (isDraggingLook) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        applyLookDelta(dx, dy, sensitivity * 1.4);
      }
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      onWebglErrorRef.current?.();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const getRampSurfaceY = (x: number, z: number, currentY: number): number | null => {
      let bestY: number | null = null;
      for (const r of level.ramps) {
        if (
          x >= r.x - r.w * 0.5 - 0.35 &&
          x <= r.x + r.w * 0.5 + 0.35 &&
          z >= r.z - r.d * 0.5 - 0.35 &&
          z <= r.z + r.d * 0.5 + 0.35
        ) {
          let t = 0;
          if (r.dir === 'north') {
            t = (r.z + r.d * 0.5 - z) / r.d;
          } else if (r.dir === 'south') {
            t = (z - (r.z - r.d * 0.5)) / r.d;
          } else if (r.dir === 'east') {
            t = (x - (r.x - r.w * 0.5)) / r.w;
          } else {
            t = (r.x + r.w * 0.5 - x) / r.w;
          }
          t = THREE.MathUtils.clamp(t, 0, 1);
          const surfY = r.bottomY + t * (r.topY - r.bottomY);
          if (currentY >= surfY - 1.4 && (bestY === null || surfY > bestY)) {
            bestY = surfY;
          }
        }
      }
      return bestY;
    };

    const canStandAt = (px: number, py: number, pz: number): boolean => {
      for (const plat of runtimePlatforms) {
        if (plat.crumbleState === 'gone') continue;
        if (
          boxOverlap3D(
            px,
            py,
            pz,
            PLAYER_RADIUS,
            STAND_HEIGHT,
            plat.curX,
            plat.curY,
            plat.curZ,
            plat.w,
            plat.h,
            plat.d
          )
        ) {
          return false;
        }
      }
      return true;
    };

    const exitCurrentCar = () => {
      if (!activeCar) return;
      const car = activeCar;
      car.rig.root.visible = true;
      cockpit.root.visible = false;
      hands.root.visible = true;

      // Try left door first, then right door, then roof of car
      const leftX = car.x - Math.cos(car.yaw) * 2.3;
      const leftZ = car.z + Math.sin(car.yaw) * 2.3;
      const rightX = car.x + Math.cos(car.yaw) * 2.3;
      const rightZ = car.z - Math.sin(car.yaw) * 2.3;

      if (canStandAt(leftX, car.y + 0.1, leftZ)) {
        player.x = leftX;
        player.y = car.y + 0.1;
        player.z = leftZ;
      } else if (canStandAt(rightX, car.y + 0.1, rightZ)) {
        player.x = rightX;
        player.y = car.y + 0.1;
        player.z = rightZ;
      } else {
        player.x = car.x;
        player.y = car.y + 1.65;
        player.z = car.z;
      }

      player.vx = -Math.sin(car.yaw) * (car.speed * 0.25);
      player.vy = 0;
      player.vz = -Math.cos(car.yaw) * (car.speed * 0.25);
      player.yaw = car.yaw + driverLookYawOffset;
      player.pitch = -0.04;
      player.roll = 0;
      player.sliding = false;
      player.height = STAND_HEIGHT;
      player.eyeHeight = EYE_STAND;
      driverLookYawOffset = 0;
      activeCar = null;
      sound.playCarExit();
    };

    const findNearestCar = (): RuntimeCar | null => {
      let best: RuntimeCar | null = null;
      let bestDistSq = 28; // ~5.3m radius
      for (const car of runtimeCars) {
        const dx = player.x - car.x;
        const dy = player.y - car.y;
        const dz = player.z - car.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq && Math.abs(dy) < 3.8) {
          bestDistSq = dSq;
          best = car;
        }
      }
      return best;
    };

    const respawnPlayer = (countAttempt: boolean = true) => {
      if (activeCar) {
        activeCar.rig.root.visible = true;
        cockpit.root.visible = false;
        hands.root.visible = true;
        activeCar = null;
      }
      if (countAttempt) {
        sound.playFail();
        attempts += 1;
      } else {
        sound.playCheckpoint();
      }
      player.x = respawnX;
      player.y = respawnY + 0.08;
      player.z = respawnZ;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.height = STAND_HEIGHT;
      player.eyeHeight = EYE_STAND;
      player.sliding = false;
      player.onGround = false;
      player.canDoubleJump = true;
      player.wallNormalX = 0;
      player.wallNormalZ = 0;
      player.yaw = 0;
      player.pitch = -0.04;
      player.roll = 0;
      driverLookYawOffset = 0;

      for (const plat of runtimePlatforms) {
        if (plat.crumbling) {
          plat.crumbleState = 'solid';
          plat.crumbleTimer = 0;
          plat.mesh.visible = true;
          plat.mesh.position.set(plat.x, plat.topY, plat.z);
        }
      }
    };

    const updatePhysics = (dt: number) => {
      elapsedTime += dt;
      worldClock += dt;
      if (nitroSoundCooldown > 0) nitroSoundCooldown = Math.max(0, nitroSoundCooldown - dt);

      const touch = touchInputRef.current;
      if (touch.jumpPressed && !prevTouchJump) {
        jumpJustPressed = true;
      }
      prevTouchJump = touch.jumpHeld;

      if (touch.toggleCarRequested) {
        toggleCarQueued = true;
        touch.toggleCarRequested = false;
      }
      if (touch.warpToCheckpointRequested) {
        warpCheckpointQueued = true;
        touch.warpToCheckpointRequested = false;
      }

      if (touch.lookDeltaX !== 0 || touch.lookDeltaY !== 0) {
        applyLookDelta(touch.lookDeltaX, touch.lookDeltaY, 0.0045);
        touch.lookDeltaX = 0;
        touch.lookDeltaY = 0;
      }

      if (keys.turnLeft) {
        if (activeCar) driverLookYawOffset = THREE.MathUtils.clamp(driverLookYawOffset + 2.1 * dt, -1.45, 1.45);
        else player.yaw += 2.1 * dt;
      }
      if (keys.turnRight) {
        if (activeCar) driverLookYawOffset = THREE.MathUtils.clamp(driverLookYawOffset - 2.1 * dt, -1.45, 1.45);
        else player.yaw -= 2.1 * dt;
      }

      // Handle Warp to Rooftop Checkpoint (T)
      if (warpCheckpointQueued) {
        warpCheckpointQueued = false;
        respawnPlayer(false);
      }

      // Handle Enter / Exit Car (F)
      if (toggleCarQueued) {
        toggleCarQueued = false;
        if (activeCar) {
          exitCurrentCar();
        } else {
          const target = findNearestCar();
          if (target) {
            activeCar = target;
            target.rig.root.visible = false;
            cockpit.root.visible = true;
            hands.root.visible = false;
            (cockpit.hoodMesh.material as THREE.MeshStandardMaterial).color.set(target.color);
            driverLookYawOffset = 0;
            player.pitch = -0.02;
            player.sliding = false;
            player.height = STAND_HEIGHT;
            sound.playCarEnter();
          }
        }
      }

      // Update moving and crumbling platforms
      let standingPlat: RuntimePlat3D | null = null;
      for (const plat of runtimePlatforms) {
        plat.prevX = plat.curX;
        plat.prevY = plat.curY;
        plat.prevZ = plat.curZ;

        if (plat.moveX) {
          const f = (1 - Math.cos(worldClock * (plat.speed ?? 1.5))) * 0.5;
          plat.curX = plat.x + plat.moveX * f;
        }
        if (plat.moveY) {
          const f = (1 - Math.cos(worldClock * (plat.speed ?? 1.5))) * 0.5;
          plat.curY = plat.topY + plat.moveY * f;
        }
        if (plat.moveZ) {
          const f = (1 - Math.cos(worldClock * (plat.speed ?? 1.5))) * 0.5;
          plat.curZ = plat.z + plat.moveZ * f;
        }

        if (plat.crumbling) {
          if (plat.crumbleState === 'shaking') {
            plat.crumbleTimer -= dt;
            plat.mesh.position.set(
              plat.curX + (Math.random() - 0.5) * 0.14,
              plat.curY + (Math.random() - 0.5) * 0.08,
              plat.curZ + (Math.random() - 0.5) * 0.14
            );
            if (plat.crumbleTimer <= 0) {
              plat.crumbleState = 'gone';
              plat.crumbleTimer = 2.4;
              plat.mesh.visible = false;
            }
          } else if (plat.crumbleState === 'gone') {
            plat.crumbleTimer -= dt;
            if (plat.crumbleTimer <= 0) {
              plat.crumbleState = 'solid';
              plat.mesh.visible = true;
              plat.mesh.position.set(plat.curX, plat.curY, plat.curZ);
            }
          } else {
            plat.mesh.position.set(plat.curX, plat.curY, plat.curZ);
          }
        } else {
          plat.mesh.position.set(plat.curX, plat.curY, plat.curZ);
        }
      }

      // Passive gravity settle for parked cars
      for (const car of runtimeCars) {
        if (car !== activeCar) {
          if (car.y > GROUND_Y) {
            car.vy -= GRAVITY * dt;
            car.y += car.vy * dt;
            if (car.y <= GROUND_Y) {
              car.y = GROUND_Y;
              car.vy = 0;
              car.onGround = true;
            }
          }
          car.speed = THREE.MathUtils.damp(car.speed, 0, 4.5, dt);
          car.rig.root.position.set(car.x, car.y, car.z);
          car.rig.root.rotation.y = car.yaw;
        }
      }

      let currentHorizSpeed = 0;

      if (activeCar) {
        // === FIRST-PERSON DRIVING PHYSICS ===
        const car = activeCar;
        const throttle = (keys.forward || touch.forward ? 1 : 0) - (keys.backward || touch.backward ? 1 : 0);
        const steerInput = (keys.left || touch.left ? 1 : 0) - (keys.right || touch.right ? 1 : 0);
        const handbrake = keys.jump || touch.jumpHeld;
        const boostHeld = keys.slide || touch.nitro;
        const isBoosting = boostHeld && throttle > 0 && nitro > 2;

        if (isBoosting) {
          if (nitroSoundCooldown <= 0) {
            sound.playCarBoost();
            nitroSoundCooldown = 0.65;
          }
          nitro = Math.max(0, nitro - 30 * dt);
        } else {
          nitro = Math.min(100, nitro + 14 * dt);
        }

        const topSpeed = isBoosting ? CAR_NITRO_SPEED : CAR_MAX_SPEED;
        const accelPower = isBoosting ? 38.0 : 24.0;

        if (handbrake) {
          car.speed = THREE.MathUtils.damp(car.speed, 0, 7.5, dt);
        } else if (throttle > 0) {
          car.speed = Math.min(topSpeed, car.speed + accelPower * dt);
        } else if (throttle < 0) {
          const brakeRate = car.speed > 0 ? 34.0 : 18.0;
          car.speed = Math.max(CAR_MAX_REV, car.speed - brakeRate * dt);
        } else {
          car.speed = THREE.MathUtils.damp(car.speed, 0, 1.9, dt);
        }

        const targetSteer = steerInput * 0.48;
        car.steerAngle = THREE.MathUtils.damp(car.steerAngle, targetSteer, 11, dt);

        if (Math.abs(car.speed) > 0.6) {
          const speedFactor = Math.min(1, Math.abs(car.speed) / 14);
          const dirSign = car.speed >= 0 ? 1 : -1;
          car.yaw += car.steerAngle * 3.1 * speedFactor * dirSign * dt;
        }

        const carFwdX = -Math.sin(car.yaw);
        const carFwdZ = -Math.cos(car.yaw);
        const vx = carFwdX * car.speed;
        const vz = carFwdZ * car.speed;

        // Horizontal X move & collision
        car.x += vx * dt;
        car.x = THREE.MathUtils.clamp(car.x, -CITY_BOUND_X, CITY_BOUND_X);
        for (const plat of runtimePlatforms) {
          if (plat.crumbleState === 'gone') continue;
          if (
            boxOverlap3D(
              car.x,
              car.y + 0.28,
              car.z,
              CAR_RADIUS,
              CAR_HEIGHT,
              plat.curX,
              plat.curY,
              plat.curZ,
              plat.w,
              plat.h,
              plat.d
            )
          ) {
            if (vx > 0) car.x = plat.curX - plat.w * 0.5 - CAR_RADIUS - 0.02;
            else if (vx < 0) car.x = plat.curX + plat.w * 0.5 + CAR_RADIUS + 0.02;
            if (Math.abs(car.speed) > 9) sound.playCarBump();
            car.speed *= -0.35;
          }
        }

        // Horizontal Z move & collision
        car.z += vz * dt;
        car.z = THREE.MathUtils.clamp(car.z, -(courseSpan + 95), 55);
        for (const plat of runtimePlatforms) {
          if (plat.crumbleState === 'gone') continue;
          if (
            boxOverlap3D(
              car.x,
              car.y + 0.28,
              car.z,
              CAR_RADIUS,
              CAR_HEIGHT,
              plat.curX,
              plat.curY,
              plat.curZ,
              plat.w,
              plat.h,
              plat.d
            )
          ) {
            if (vz > 0) car.z = plat.curZ - plat.d * 0.5 - CAR_RADIUS - 0.02;
            else if (vz < 0) car.z = plat.curZ + plat.d * 0.5 + CAR_RADIUS + 0.02;
            if (Math.abs(car.speed) > 9) sound.playCarBump();
            car.speed *= -0.35;
          }
        }

        // Vertical Y gravity, street floor, platform roofs, and stunt ramps
        const wasOnRamp = car.onRamp;
        const wasOnGround = car.onGround;
        car.vy -= GRAVITY * dt;
        car.y += car.vy * dt;
        car.onGround = false;
        car.onRamp = false;

        // Platform tops / sky-highways
        for (const plat of runtimePlatforms) {
          if (plat.crumbleState === 'gone') continue;
          if (
            Math.abs(car.x - plat.curX) < plat.w * 0.5 + CAR_RADIUS * 0.65 &&
            Math.abs(car.z - plat.curZ) < plat.d * 0.5 + CAR_RADIUS * 0.65 &&
            car.y <= plat.curY + 0.12 &&
            car.y >= plat.curY - 1.15 &&
            car.vy <= 0
          ) {
            car.y = plat.curY;
            car.vy = 0;
            car.onGround = true;
          }
        }

        // Stunt ramps
        const rampY = getRampSurfaceY(car.x, car.z, car.y);
        if (rampY !== null && car.y <= rampY + 0.25 && car.vy <= 8) {
          car.y = rampY;
          car.vy = 0;
          car.onGround = true;
          car.onRamp = true;
        }

        // Boulevard asphalt floor
        if (car.y <= GROUND_Y) {
          car.y = GROUND_Y;
          if (!wasOnGround && car.vy < -10) {
            sound.playCarBump();
          }
          car.vy = 0;
          car.onGround = true;
        }

        // Launch kick when flying off a ramp lip at speed
        if (wasOnRamp && !car.onGround && car.speed > 12) {
          car.vy = Math.max(car.vy, car.speed * 0.28);
        }

        // Sync car rig & wheel animations (kept synced for exit)
        car.rig.root.position.set(car.x, car.y, car.z);
        car.rig.root.rotation.y = car.yaw;
        for (const w of car.rig.wheels) w.rotation.x -= car.speed * dt * 1.9;
        for (const fp of car.rig.frontPivots) fp.rotation.y = car.steerAngle;

        // Sync player coords to car so checkpoints, collectibles, progress & finish work seamlessly
        player.x = car.x;
        player.y = car.y;
        player.z = car.z;
        player.vx = vx;
        player.vz = vz;
        currentHorizSpeed = Math.abs(car.speed);

        // Gently recenter driver head look when driving fast unless actively looking
        if (!isDraggingLook && Math.abs(car.speed) > 10) {
          driverLookYawOffset = THREE.MathUtils.damp(driverLookYawOffset, 0, 1.4, dt);
        }

        // Cockpit camera positioning & steering wheel rotation
        cockpit.wheelPivot.rotation.z = car.steerAngle * 2.1;

        const targetCarPitch = car.onRamp
          ? 0.14
          : !car.onGround
          ? THREE.MathUtils.clamp(car.vy * 0.012, -0.18, 0.22)
          : 0;
        const targetCarRoll = -car.steerAngle * Math.min(1, Math.abs(car.speed) / 28) * 0.12;
        carPitchSmooth = THREE.MathUtils.damp(carPitchSmooth, targetCarPitch, 8, dt);
        carRollSmooth = THREE.MathUtils.damp(carRollSmooth, targetCarRoll, 9, dt);

        const targetFov = 78 + (isBoosting ? 12 : Math.min(10, (currentHorizSpeed / CAR_MAX_SPEED) * 9));
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
          camera.updateProjectionMatrix();
        }

        const shake = isBoosting ? (Math.random() - 0.5) * 0.025 : 0;
        camera.position.set(car.x + shake, car.y + 1.18 + shake, car.z);
        _euler.set(
          player.pitch + carPitchSmooth,
          car.yaw + driverLookYawOffset,
          carRollSmooth,
          'YXZ'
        );
        camera.quaternion.setFromEuler(_euler);
      } else {
        // === FIRST-PERSON PARKOUR PHYSICS ===
        hands.root.visible = true;
        cockpit.root.visible = false;

        if (player.onGround) {
          for (const plat of runtimePlatforms) {
            if (plat.crumbleState === 'gone') continue;
            if (
              Math.abs(player.y - plat.prevY) < 0.08 &&
              player.x + PLAYER_RADIUS > plat.prevX - plat.w * 0.5 &&
              player.x - PLAYER_RADIUS < plat.prevX + plat.w * 0.5 &&
              player.z + PLAYER_RADIUS > plat.prevZ - plat.d * 0.5 &&
              player.z - PLAYER_RADIUS < plat.prevZ + plat.d * 0.5
            ) {
              standingPlat = plat;
              break;
            }
          }
        }
        if (standingPlat) {
          player.x += standingPlat.curX - standingPlat.prevX;
          player.y += standingPlat.curY - standingPlat.prevY;
          player.z += standingPlat.curZ - standingPlat.prevZ;
        }

        if (jumpJustPressed) player.jumpBufferTimer = 0.14;
        else player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - dt);

        if (player.onGround) player.coyoteTimer = 0.13;
        else player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);

        if (player.wallLockTimer > 0) player.wallLockTimer = Math.max(0, player.wallLockTimer - dt);

        const slideHeld = keys.slide || touch.slide;
        if (player.onGround && slideHeld) {
          if (!player.sliding) {
            player.sliding = true;
            player.slideTimer = 0.55;
            player.height = SLIDE_HEIGHT;
            sound.playSlide();
            const horizMag = Math.hypot(player.vx, player.vz);
            if (horizMag > 2.5) {
              const scale = Math.max(horizMag, SLIDE_BOOST_SPEED) / horizMag;
              player.vx *= scale;
              player.vz *= scale;
            }
          } else {
            player.slideTimer = Math.max(0, player.slideTimer - dt);
          }
        } else if (player.sliding) {
          if (!slideHeld && canStandAt(player.x, player.y, player.z)) {
            player.sliding = false;
            player.height = STAND_HEIGHT;
          }
        }

        _forwardVec.set(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).normalize();
        _rightVec.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw)).normalize();

        const moveFwd =
          (keys.forward || touch.forward ? 1 : 0) - (keys.backward || touch.backward ? 1 : 0);
        const moveStrafe =
          (keys.right || touch.right ? 1 : 0) - (keys.left || touch.left ? 1 : 0);

        let wishX = _forwardVec.x * moveFwd + _rightVec.x * moveStrafe;
        let wishZ = _forwardVec.z * moveFwd + _rightVec.z * moveStrafe;
        const wishLen = Math.hypot(wishX, wishZ);
        if (wishLen > 0.001) {
          wishX /= wishLen;
          wishZ /= wishLen;
        }

        const maxSpd = player.sliding ? SLIDE_BOOST_SPEED * 0.92 : RUN_SPEED;
        const accel = player.onGround ? GROUND_ACCEL : AIR_ACCEL;

        if (player.wallLockTimer <= 0) {
          if (wishLen > 0.001) {
            const targetVx = wishX * maxSpd;
            const targetVz = wishZ * maxSpd;
            player.vx = THREE.MathUtils.damp(player.vx, targetVx, accel * 0.28, dt);
            player.vz = THREE.MathUtils.damp(player.vz, targetVz, accel * 0.28, dt);
          } else {
            const dampRate = player.onGround ? (player.sliding ? 3.5 : 14.0) : 2.2;
            player.vx = THREE.MathUtils.damp(player.vx, 0, dampRate, dt);
            player.vz = THREE.MathUtils.damp(player.vz, 0, dampRate, dt);
          }
        }

        if (!player.onGround && slideHeld && player.vy > -2) {
          player.vy = Math.min(player.vy, -14);
        }

        const isWallRunning =
          !player.onGround && (player.wallNormalX !== 0 || player.wallNormalZ !== 0);
        if (player.jumpBufferTimer > 0) {
          if (player.coyoteTimer > 0) {
            if (player.sliding && canStandAt(player.x, player.y, player.z)) {
              player.sliding = false;
              player.height = STAND_HEIGHT;
            }
            player.vy = JUMP_VEL;
            player.onGround = false;
            player.coyoteTimer = 0;
            player.jumpBufferTimer = 0;
            player.canDoubleJump = true;
            sound.playJump();
          } else if (isWallRunning) {
            player.vy = WALL_KICK_UP;
            player.vx += player.wallNormalX * WALL_KICK_OUT + _forwardVec.x * 4.5;
            player.vz += player.wallNormalZ * WALL_KICK_OUT + _forwardVec.z * 4.5;
            player.wallNormalX = 0;
            player.wallNormalZ = 0;
            player.wallLockTimer = 0.16;
            player.jumpBufferTimer = 0;
            player.canDoubleJump = true;
            sound.playWallKick();
          } else if (player.canDoubleJump) {
            if (player.sliding && canStandAt(player.x, player.y, player.z)) {
              player.sliding = false;
              player.height = STAND_HEIGHT;
            }
            player.vy = DOUBLE_JUMP_VEL;
            player.canDoubleJump = false;
            player.jumpBufferTimer = 0;
            sound.playDoubleJump();
          }
        }

        player.vy -= GRAVITY * dt;
        if (isWallRunning && player.vy < -2.6) {
          player.vy = -2.6;
        }
        if (player.vy < -36) player.vy = -36;

        player.wallNormalX = 0;
        player.wallNormalZ = 0;

        // Move X
        player.x += player.vx * dt;
        player.x = THREE.MathUtils.clamp(player.x, -CITY_BOUND_X, CITY_BOUND_X);
        for (const plat of runtimePlatforms) {
          if (plat.crumbleState === 'gone') continue;
          if (
            boxOverlap3D(
              player.x,
              player.y,
              player.z,
              PLAYER_RADIUS,
              player.height,
              plat.curX,
              plat.curY,
              plat.curZ,
              plat.w,
              plat.h,
              plat.d
            )
          ) {
            if (player.vx > 0) {
              player.x = plat.curX - plat.w * 0.5 - PLAYER_RADIUS - 0.001;
              if (!player.onGround && plat.kind !== 'duct') player.wallNormalX = -1;
            } else if (player.vx < 0) {
              player.x = plat.curX + plat.w * 0.5 + PLAYER_RADIUS + 0.001;
              if (!player.onGround && plat.kind !== 'duct') player.wallNormalX = 1;
            }
            player.vx = 0;
          }
        }

        // Move Z
        player.z += player.vz * dt;
        player.z = THREE.MathUtils.clamp(player.z, -(courseSpan + 95), 55);
        for (const plat of runtimePlatforms) {
          if (plat.crumbleState === 'gone') continue;
          if (
            boxOverlap3D(
              player.x,
              player.y,
              player.z,
              PLAYER_RADIUS,
              player.height,
              plat.curX,
              plat.curY,
              plat.curZ,
              plat.w,
              plat.h,
              plat.d
            )
          ) {
            if (player.vz > 0) {
              player.z = plat.curZ - plat.d * 0.5 - PLAYER_RADIUS - 0.001;
              if (!player.onGround && plat.kind !== 'duct') player.wallNormalZ = -1;
            } else if (player.vz < 0) {
              player.z = plat.curZ + plat.d * 0.5 + PLAYER_RADIUS + 0.001;
              if (!player.onGround && plat.kind !== 'duct') player.wallNormalZ = 1;
            }
            player.vz = 0;
          }
        }

        // Proximity wall detection
        if (!player.onGround && player.wallNormalX === 0 && player.wallNormalZ === 0) {
          for (const plat of runtimePlatforms) {
            if (plat.crumbleState === 'gone' || plat.kind === 'duct') continue;
            const withinY =
              player.y + player.height > plat.curY - plat.h + 0.2 && player.y < plat.curY - 0.2;
            const withinZ = Math.abs(player.z - plat.curZ) < plat.d * 0.5 + PLAYER_RADIUS;
            if (withinY && withinZ) {
              const distLeftFace = Math.abs(
                player.x + PLAYER_RADIUS - (plat.curX - plat.w * 0.5)
              );
              const distRightFace = Math.abs(
                player.x - PLAYER_RADIUS - (plat.curX + plat.w * 0.5)
              );
              if (distLeftFace < 0.16) {
                player.wallNormalX = -1;
                break;
              }
              if (distRightFace < 0.16) {
                player.wallNormalX = 1;
                break;
              }
            }
          }
        }

        // Move Y
        const wasGrounded = player.onGround;
        player.onGround = false;
        player.y += player.vy * dt;

        for (const plat of runtimePlatforms) {
          if (plat.crumbleState === 'gone') continue;
          if (
            boxOverlap3D(
              player.x,
              player.y,
              player.z,
              PLAYER_RADIUS,
              player.height,
              plat.curX,
              plat.curY,
              plat.curZ,
              plat.w,
              plat.h,
              plat.d
            )
          ) {
            if (player.vy <= 0) {
              player.y = plat.curY;
              if (!wasGrounded && player.vy < -8) {
                player.landingDip = Math.min(0.28, Math.abs(player.vy) * 0.015);
              }
              player.vy = 0;
              player.onGround = true;
              player.canDoubleJump = true;
              player.wallNormalX = 0;
              player.wallNormalZ = 0;
              if (plat.crumbling && plat.crumbleState === 'solid') {
                plat.crumbleState = 'shaking';
                plat.crumbleTimer = plat.crumbleDelay ?? 0.65;
              }
            } else {
              player.y = plat.curY - plat.h - player.height - 0.001;
              player.vy = 0;
            }
          }
        }

        // Stunt ramp walking/running slope
        const rampY = getRampSurfaceY(player.x, player.z, player.y);
        if (rampY !== null && player.y <= rampY + 0.12 && player.vy <= 0) {
          player.y = rampY;
          player.vy = 0;
          player.onGround = true;
          player.canDoubleJump = true;
          player.wallNormalX = 0;
          player.wallNormalZ = 0;
        }

        // Boulevard ground floor (GROUND_Y = -12) — lands safely on street!
        if (player.y <= GROUND_Y && player.vy <= 0) {
          player.y = GROUND_Y;
          if (!wasGrounded && player.vy < -8) {
            player.landingDip = Math.min(0.28, Math.abs(player.vy) * 0.015);
          }
          player.vy = 0;
          player.onGround = true;
          player.canDoubleJump = true;
          player.wallNormalX = 0;
          player.wallNormalZ = 0;
        }

        // Spring pads
        for (const sp of springMeshes) {
          const s = sp.data;
          if (
            boxOverlap3D(
              player.x,
              player.y,
              player.z,
              PLAYER_RADIUS,
              player.height,
              s.x,
              s.y + 0.5,
              s.z,
              s.w,
              0.6,
              s.d
            )
          ) {
            player.vy = s.power ?? 19.5;
            player.onGround = false;
            player.canDoubleJump = true;
            player.coyoteTimer = 0;
            sound.playSpring();
          }
        }

        currentHorizSpeed = Math.hypot(player.vx, player.vz);
        const targetEye = player.sliding ? EYE_SLIDE : EYE_STAND;
        player.eyeHeight = THREE.MathUtils.damp(player.eyeHeight, targetEye, 14, dt);
        player.landingDip = THREE.MathUtils.damp(player.landingDip, 0, 12, dt);

        if (player.onGround && !player.sliding && currentHorizSpeed > 1.2) {
          player.bobPhase += currentHorizSpeed * dt * 1.15;
        }
        const bobY =
          player.onGround && !player.sliding
            ? Math.sin(player.bobPhase) * 0.055 * Math.min(1, currentHorizSpeed / RUN_SPEED)
            : 0;
        const bobX =
          player.onGround && !player.sliding
            ? Math.cos(player.bobPhase * 0.5) * 0.03 * Math.min(1, currentHorizSpeed / RUN_SPEED)
            : 0;

        let targetRoll = 0;
        if (!player.onGround && (player.wallNormalX !== 0 || player.wallNormalZ !== 0)) {
          const wallDotRight =
            player.wallNormalX * _rightVec.x + player.wallNormalZ * _rightVec.z;
          targetRoll = -wallDotRight * 0.18;
        } else if (player.sliding) {
          targetRoll = -0.05;
        }
        player.roll = THREE.MathUtils.damp(player.roll, targetRoll, 11, dt);

        const targetFov = 76 + Math.min(9, (currentHorizSpeed / SLIDE_BOOST_SPEED) * 8);
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 7, dt);
          camera.updateProjectionMatrix();
        }

        camera.position.set(
          player.x + _rightVec.x * bobX,
          player.y + player.eyeHeight + bobY - player.landingDip,
          player.z + _rightVec.z * bobX
        );
        _euler.set(player.pitch, player.yaw, player.roll, 'YXZ');
        camera.quaternion.setFromEuler(_euler);

        const sprintSwing =
          player.onGround && !player.sliding
            ? Math.sin(player.bobPhase) * 0.11 * Math.min(1, currentHorizSpeed / RUN_SPEED)
            : 0;
        const slideDrop = player.sliding ? -0.14 : 0;
        const airReach = !player.onGround ? 0.08 : 0;
        hands.leftArm.position.set(
          -0.34,
          -0.31 + slideDrop - sprintSwing * 0.45 + airReach,
          -0.48 - sprintSwing * 0.65
        );
        hands.rightArm.position.set(
          0.34,
          -0.31 + slideDrop + sprintSwing * 0.45 + airReach,
          -0.48 + sprintSwing * 0.65
        );
        hands.leftArm.rotation.x = player.sliding ? -0.35 : sprintSwing * 1.1;
        hands.rightArm.rotation.x = player.sliding ? -0.35 : -sprintSwing * 1.1;
      }

      // Checkpoints (works both on foot and in car)
      for (const cp of checkpoints) {
        if (!cp.activated) {
          const distSq = (player.x - cp.x) ** 2 + (player.z - cp.z) ** 2;
          if (distSq < 9.0 && Math.abs(player.y - cp.y) < 4.0) {
            cp.activated = true;
            cp.beaconMat.color.set('#10B981');
            cp.beaconMat.emissive.set('#10B981');
            cp.beaconMat.emissiveIntensity = 0.85;
            respawnX = cp.x;
            respawnY = cp.y;
            respawnZ = cp.z;
            score += 150;
            sound.playCheckpoint();
          }
        }
      }

      // Collectibles
      const collectRadiusSq = activeCar ? 5.2 : 2.1;
      for (const col of collectibles) {
        if (col.collected) continue;
        const dx = player.x - col.x;
        const dy = player.y + 0.9 - col.y;
        const dz = player.z - col.z;
        if (dx * dx + dy * dy + dz * dz < collectRadiusSq) {
          col.collected = true;
          col.mesh.visible = false;
          score += 100;
          sound.playCollect();
        }
      }

      // Hazards (on foot)
      if (!activeCar) {
        for (const hz of level.hazards) {
          if (
            boxOverlap3D(
              player.x,
              player.y,
              player.z,
              PLAYER_RADIUS * 0.8,
              player.height,
              hz.x,
              hz.y + hz.h,
              hz.z,
              hz.w,
              hz.h,
              hz.d
            )
          ) {
            respawnPlayer(true);
            break;
          }
        }
      }

      // Out-of-bounds fallback safety
      if (player.y < level.fallLimit) {
        respawnPlayer(true);
      }

      // Finish gate check
      if (!victoryTriggered) {
        const fx = level.finishPos[0];
        const fy = level.finishPos[1];
        const fz = level.finishPos[2];
        const reachW = activeCar ? 4.2 : 2.8;
        const reachD = activeCar ? 3.2 : 2.0;
        if (
          Math.abs(player.x - fx) < reachW &&
          Math.abs(player.z - fz) < reachD &&
          player.y >= fy - 1.8 &&
          player.y <= fy + 5.0
        ) {
          victoryTriggered = true;
          sound.playWin();
          if (document.pointerLockElement) {
            document.exitPointerLock?.();
          }
          const collectedCount = collectibles.filter((c) => c.collected).length;
          const timeBonus = Math.max(0, Math.round((level.parTime * 1.5 - elapsedTime) * 35));
          const attemptPenalty = Math.max(0, (attempts - 1) * 50);
          const finalScore = Math.max(200, score + 500 + timeBonus - attemptPenalty);
          const collectRatio =
            collectibles.length > 0 ? collectedCount / collectibles.length : 1;

          let stars = 1;
          if (elapsedTime <= level.parTime * 1.25 || collectRatio >= 0.5) stars = 2;
          if (elapsedTime <= level.parTime && collectRatio >= 0.7) stars = 3;

          const saved = saveRunRecord(level.id, elapsedTime, finalScore, stars);
          onVictoryRef.current({
            mapId: level.id,
            difficulty: level.difficulty,
            elapsedTime,
            score: finalScore,
            collectedCount,
            totalCollectibles: collectibles.length,
            attempts,
            stars,
            isNewBestTime: saved.isNewBestTime,
            isNewBestScore: saved.isNewBestScore,
          });
        }
      }

      if (!isSoftwareGl) {
        sunLight.position.set(player.x + 28, player.y + 52, player.z + 20);
        sunLight.target.position.set(player.x, player.y, player.z - 18);
      }

      jumpJustPressed = false;

      // Emit HUD snapshot (~20fps)
      hudEmitTimer += dt;
      if (hudEmitTimer >= 0.05) {
        hudEmitTimer = 0;
        const totalDist = Math.abs(level.finishPos[2] - level.startPos[2]);
        const covered = Math.max(0, level.startPos[2] - player.z);
        const prog = Math.max(0, Math.min(100, (covered / Math.max(1, totalDist)) * 100));
        const nearCar = !activeCar && findNearestCar() !== null;
        const speedKmh = activeCar
          ? Math.round(currentHorizSpeed * 3.6)
          : Math.round(currentHorizSpeed * 3.1);

        onHudUpdateRef.current({
          elapsedTime,
          progress: prog,
          score,
          collectedCount: collectibles.filter((c) => c.collected).length,
          totalCollectibles: collectibles.length,
          checkpointsReached: checkpoints.filter((c) => c.activated).length,
          totalCheckpoints: checkpoints.length,
          attempts,
          speedKmh,
          isWallRunning:
            !activeCar &&
            !player.onGround &&
            (player.wallNormalX !== 0 || player.wallNormalZ !== 0),
          isSliding: !activeCar && player.sliding,
          pointerLocked,
          inCar: activeCar !== null,
          nearCar,
          nitroPct: Math.round(nitro),
          onStreetLevel: player.y <= GROUND_Y + 0.75,
        });
      }
    };

    const animateEnvironment = (dt: number) => {
      for (const col of collectibles) {
        if (!col.collected) {
          col.mesh.rotation.y += dt * 2.2;
          col.mesh.position.y = col.y + Math.sin(worldClock * 3 + col.z) * 0.16;
        }
      }
      for (const cp of checkpoints) {
        const orb = cp.group.getObjectByName('beaconOrb');
        if (orb) {
          orb.rotation.y += dt * (cp.activated ? 3.2 : 1.2);
        }
      }
    };

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (gameStateRef.current === 'PLAYING') {
        updatePhysics(dt);
        animateEnvironment(dt);
      } else if (gameStateRef.current === 'TITLE_MENU') {
        hands.root.visible = false;
        cockpit.root.visible = false;
        worldClock += dt;
        animateEnvironment(dt);
        const span = Math.abs(level.finishPos[2] - level.startPos[2]);
        const zFly = -12 - ((worldClock * 9) % Math.max(60, span - 30));
        camera.position.set(
          Math.sin(worldClock * 0.35) * 11,
          level.difficulty === 'serbest' ? 4 + Math.sin(worldClock * 0.5) * 2.5 : 12 + Math.sin(worldClock * 0.5) * 2.5,
          zFly
        );
        camera.lookAt(0, level.difficulty === 'serbest' ? -5 : 3.5, zFly - 28);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      Object.values(textures).forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, [mapId, runId, touchInputRef]);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 h-full w-full"
      aria-label="3D Birinci Şahıs Çatı Parkuru ve Sürüş Alanı"
    />
  );
};
