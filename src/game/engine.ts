import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  buildNewYearEnvironment,
  createAllTextures,
  createHandRig,
  EnvironmentRefs,
  HandRig,
  populateDishMeshes,
  SceneTextures,
} from './models';
import {
  advanceFinaleCharge,
  applyBasteAction,
  applyFanAction,
  applyFlipAction,
  BBQ_DISHES,
  calculateCookVisualColor,
  calculateDishStars,
  calculateFireworkScore,
  COMBO_WINDOW_SEC,
  createInitialBbqState,
  FIREWORK_SPECS,
  INITIAL_COUNTDOWN_SECONDS,
  loadStorageData,
  MAX_COMBO,
  saveStorageData,
  SHELL_PALETTES,
  SHELL_PATTERNS,
  stepBbqSimulation,
} from './rules';
import { createGlowSpriteTexture, createSmokeSpriteTexture } from './textures';
import {
  BbqDishId,
  BbqRunState,
  BbqTool,
  FireworkType,
  GameMode,
  GameScreen,
  HudSnapshot,
  PovMode,
  ResultsSnapshot,
  ShellPattern,
  StorageData,
} from './types';

// Reusable scratch math objects (zero allocations in per-frame tick)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _colorTmp = new THREE.Color();
const _pointerNdc = new THREE.Vector2();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

interface ActiveRocket {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  maxFuse: number;
  pattern: ShellPattern;
  palette: number[];
  fromPlayer: boolean;
  isFinale: boolean;
  trailTimer: number;
}

interface ActivePetasan {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  fuse: number;
  bounces: number;
  fromPlayer: boolean;
}

interface ShockRing {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface SparkPool {
  max: number;
  cursor: number;
  pos: Float32Array;
  col: Float32Array;
  vel: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  drag: Float32Array;
  grav: Float32Array;
  twinkle: Uint8Array;
  geo: THREE.BufferGeometry;
  points: THREE.Points;
}

interface SmokePool {
  max: number;
  cursor: number;
  pos: Float32Array;
  vel: Float32Array;
  life: Float32Array;
  maxLife: Float32Array;
  geo: THREE.BufferGeometry;
  points: THREE.Points;
}

interface BurstFlashLight {
  light: THREE.PointLight;
  life: number;
  maxLife: number;
  baseIntensity: number;
}

export class GameEngine {
  private mount: HTMLElement;
  private onSnapshot: (snap: HudSnapshot) => void;
  private audio = new SoundEngine();

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private textures!: SceneTextures;
  private env!: EnvironmentRefs;
  private hands!: HandRig;
  private raycaster = new THREE.Raycaster();

  private sparkPool!: SparkPool;
  private smokePool!: SmokePool;
  private burstLights: BurstFlashLight[] = [];
  private sparklerLight!: THREE.PointLight;
  private handKeyLight!: THREE.PointLight;

  private rockets: ActiveRocket[] = [];
  private petasanList: ActivePetasan[] = [];
  private shockRings: ShockRing[] = [];
  private petasanGeo!: THREE.CylinderGeometry;
  private petasanMat!: THREE.MeshStandardMaterial;
  private ringGeo!: THREE.RingGeometry;

  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsedTime = 0;
  private snapshotAccum = 0;
  private dirtySnapshot = true;

  // Game State
  private storage: StorageData = loadStorageData();
  private screen: GameScreen = 'title';
  private mode: GameMode = 'fireworks';
  private fireworkType: FireworkType = 'skyrocket';
  private pov: PovMode = 'hand';
  private score = 0;
  private combo = 0;
  private comboTimer = 0;
  private finaleCharge = 35;
  private finaleActive = false;
  private finaleTimer = 0;
  private finaleSpawnTimer = 0;
  private countdownSeconds = INITIAL_COUNTDOWN_SECONDS;
  private midnightCelebration = false;
  private shellsLaunched = 0;
  private petasanThrown = 0;
  private actionCooldown = 0;
  private ambientShellTimer = 0.8;
  private results: ResultsSnapshot | null = null;
  private toast: string | null = null;
  private toastTimer = 0;

  // BBQ State
  private bbq: BbqRunState | null = null;
  private bbqItemFlipAnim: number[] = [];
  private bbqSmokeTimer = 0;
  private bbqFinishTimer = 0;

  // Camera & Hand Kinematics
  private camPosTarget = new THREE.Vector3(0, 1.72, 2.2);
  private camLookCurrent = new THREE.Vector3(0, 3.8, -14);
  private camLookTarget = new THREE.Vector3(0, 3.8, -14);
  private handYaw = 0;
  private handPitch = 0;
  private handYawTarget = 0;
  private handPitchTarget = 0;
  private handRecoil = 0;
  private fanSwing = 0;
  private brushSwing = 0;
  private tongsSwing = 0;
  private trauma = 0;
  private sparklerEmitAccum = 0;
  private sparklerActive = false;
  private sparklerTrailTimer = 0;

  // Input state
  private pointerDown = false;
  private pointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerMovedDist = 0;
  private keysHeld = new Set<string>();
  private resizeObserver: ResizeObserver | null = null;

  constructor(mount: HTMLElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.mount = mount;
    this.onSnapshot = onSnapshot;
    this.audio.setMuted(this.storage.muted);

    this.initScene();
    this.bindEvents();
    this.syncBodyState();
    this.emitSnapshot(true);

    // Launch two instant blooming mid-air fireworks so Title Screen dazzles on first paint
    this.detonateSkyShell({
      pos: new THREE.Vector3(-4, 21, -34),
      vel: new THREE.Vector3(),
      fuse: 0,
      maxFuse: 1,
      pattern: 'chrysanthemum',
      palette: SHELL_PALETTES[0],
      fromPlayer: false,
      isFinale: false,
      trailTimer: 0,
    });
    this.detonateSkyShell({
      pos: new THREE.Vector3(14, 25, -40),
      vel: new THREE.Vector3(),
      fuse: 0,
      maxFuse: 1,
      pattern: 'double',
      palette: SHELL_PALETTES[1],
      fromPlayer: false,
      isFinale: false,
      trailTimer: 0,
    });

    this.lastTimestamp = performance.now();
    this.tick();
  }

  private initScene(): void {
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, this.mount.clientWidth || window.innerWidth);
    const height = Math.max(1, this.mount.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.mount.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050914);
    this.scene.fog = new THREE.FogExp2(0x050914, 0.0044);

    // Mandatory studio environment map for metallic highlights, tuned low for dramatic night sky
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.28;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.08, 420);
    this.camera.position.set(-4.5, 2.5, 5.2);
    this.camera.lookAt(0.5, 5.2, -16);

    // Warm/cool night celebration lighting rig (<= 1 shadow caster)
    const hemi = new THREE.HemisphereLight(0x3a5a96, 0x261610, 0.42);
    this.scene.add(hemi);

    const moonKey = new THREE.DirectionalLight(0xaecbff, 0.65);
    moonKey.position.set(-18, 28, -22);
    moonKey.castShadow = !this.isSoftwareGl;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.left = -12;
    moonKey.shadow.camera.right = 12;
    moonKey.shadow.camera.top = 12;
    moonKey.shadow.camera.bottom = -12;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    this.scene.add(moonKey);

    const warmLanternFill = new THREE.DirectionalLight(0xffa94d, 0.52);
    warmLanternFill.position.set(6, 7, 6);
    this.scene.add(warmLanternFill);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createAllTextures(maxAniso);
    this.env = buildNewYearEnvironment(this.scene, this.textures);

    // Dynamic lights for firework bursts (pooled, 3 lights to stay well within budget)
    for (let i = 0; i < 3; i++) {
      const light = new THREE.PointLight(0xffd166, 0, 140, 1.2);
      this.scene.add(light);
      this.burstLights.push({ light, life: 0, maxLife: 1, baseIntensity: 18 });
    }

    // First-person hand rig attached to camera
    this.hands = createHandRig(this.textures);
    this.camera.add(this.hands.root);
    this.scene.add(this.camera);

    // Dynamic warm sparkler light & subtle hand fill
    this.sparklerLight = new THREE.PointLight(0xffcc66, 0, 6.5, 1.8);
    this.hands.sparklerTip.add(this.sparklerLight);
    this.handKeyLight = new THREE.PointLight(0xffe1b5, 0.8, 3.2, 1.6);
    this.handKeyLight.position.set(0, 0.35, -0.3);
    this.camera.add(this.handKeyLight);

    // Pooled particle systems
    const glowSprite = createGlowSpriteTexture();
    const smokeSprite = createSmokeSpriteTexture();
    this.sparkPool = this.createSparkPool(this.isSoftwareGl ? 1400 : 2800, glowSprite);
    this.smokePool = this.createSmokePool(this.isSoftwareGl ? 160 : 280, smokeSprite);

    // Shared petasan & shock ring geometries
    this.petasanGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.16, 10);
    this.petasanMat = new THREE.MeshStandardMaterial({ color: 0xe62e2d, roughness: 0.65, metalness: 0.1 });
    this.ringGeo = new THREE.RingGeometry(0.12, 0.24, 24);
    this.ringGeo.rotateX(-Math.PI / 2);

    this.raycaster.layers.set(1);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Load default dish mesh so grill looks alive even on Title Screen
    populateDishMeshes(this.env.grill, 'sate', this.textures);
    this.syncHandProps();
  }

  private createSparkPool(max: number, sprite: THREE.CanvasTexture): SparkPool {
    const pos = new Float32Array(max * 3);
    const col = new Float32Array(max * 3);
    const vel = new Float32Array(max * 3);
    const life = new Float32Array(max);
    const maxLife = new Float32Array(max);
    const drag = new Float32Array(max);
    const grav = new Float32Array(max);
    const twinkle = new Uint8Array(max);

    for (let i = 0; i < max; i++) {
      pos[i * 3 + 1] = -999;
      life[i] = 0;
      maxLife[i] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.85,
      map: sprite,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);

    return { max, cursor: 0, pos, col, vel, life, maxLife, drag, grav, twinkle, geo, points };
  }

  private createSmokePool(max: number, sprite: THREE.CanvasTexture): SmokePool {
    const pos = new Float32Array(max * 3);
    const vel = new Float32Array(max * 3);
    const life = new Float32Array(max);
    const maxLife = new Float32Array(max);

    for (let i = 0; i < max; i++) {
      pos[i * 3 + 1] = -999;
      life[i] = 0;
      maxLife[i] = 1;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

    const mat = new THREE.PointsMaterial({
      size: 1.65,
      map: sprite,
      color: 0xd9dee8,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      sizeAttenuation: true,
    });

    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    this.scene.add(points);

    return { max, cursor: 0, pos, vel, life, maxLife, geo, points };
  }

  private spawnSpark(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    hexColor: number,
    duration: number,
    grav = 9.2,
    drag = 0.985,
    twinkle = false,
  ): void {
    const p = this.sparkPool;
    const i = p.cursor;
    p.cursor = (i + 1) % p.max;
    const i3 = i * 3;
    p.pos[i3] = x;
    p.pos[i3 + 1] = y;
    p.pos[i3 + 2] = z;
    p.vel[i3] = vx;
    p.vel[i3 + 1] = vy;
    p.vel[i3 + 2] = vz;
    _colorTmp.setHex(hexColor);
    p.col[i3] = _colorTmp.r;
    p.col[i3 + 1] = _colorTmp.g;
    p.col[i3 + 2] = _colorTmp.b;
    p.life[i] = duration;
    p.maxLife[i] = duration;
    p.grav[i] = grav;
    p.drag[i] = drag;
    p.twinkle[i] = twinkle ? 1 : 0;
  }

  private spawnSmoke(x: number, y: number, z: number, vx: number, vy: number, vz: number, duration: number): void {
    const p = this.smokePool;
    const i = p.cursor;
    p.cursor = (i + 1) % p.max;
    const i3 = i * 3;
    p.pos[i3] = x;
    p.pos[i3 + 1] = y;
    p.pos[i3 + 2] = z;
    p.vel[i3] = vx;
    p.vel[i3 + 1] = vy;
    p.vel[i3 + 2] = vz;
    p.life[i] = duration;
    p.maxLife[i] = duration;
  }

  private triggerBurstLight(x: number, y: number, z: number, colorHex: number, intensity = 16): void {
    const slot = this.burstLights.reduce((best, curr) => (curr.life < best.life ? curr : best));
    slot.light.position.set(x, y, z);
    slot.light.color.setHex(colorHex);
    slot.light.intensity = intensity;
    slot.baseIntensity = intensity;
    slot.life = 0.85;
    slot.maxLife = 0.85;
  }

  private spawnShockRing(x: number, z: number, colorHex = 0xff9f43): void {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.ringGeo, mat);
    mesh.position.set(x, 0.04, z);
    this.scene.add(mesh);
    this.shockRings.push({ mesh, life: 0.45, maxLife: 0.45 });
  }

  private bindEvents(): void {
    const canvas = this.renderer.domElement;

    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleBlur);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.mount);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.mount.clientWidth || window.innerWidth);
    const h = Math.max(1, this.mount.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private handleBlur = (): void => {
    this.keysHeld.clear();
    this.pointerDown = false;
    this.pointerId = null;
    this.sparklerActive = false;
    this.audio.silenceLoops();
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.screen !== 'playing') return;

    this.pointerDown = true;
    this.pointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerMovedDist = 0;

    if (this.mode === 'fireworks') {
      if (this.fireworkType === 'sparkler') {
        this.sparklerActive = true;
        this.sparklerTrailTimer = 0.25;
      } else if (this.fireworkType === 'petasan') {
        this.throwPetasanAtScreen(e.clientX, e.clientY);
      } else {
        this.launchSkyRocketAtScreen(e.clientX, e.clientY);
      }
    } else if (this.mode === 'bbq' && this.bbq && this.bbq.phase !== 'menu' && this.bbq.phase !== 'serve') {
      this.handleBbqPointerAction(e.clientX, e.clientY, true);
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.screen !== 'playing') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;

    if (this.mode === 'fireworks') {
      if (this.pointerDown && this.fireworkType === 'sparkler') {
        // Wave sparkler hand directly with responsive touch/drag
        this.handYawTarget = THREE.MathUtils.clamp(nx * 0.72, -0.78, 0.78);
        this.handPitchTarget = THREE.MathUtils.clamp(ny * 0.45, -0.35, 0.55);
        this.sparklerActive = true;
        this.sparklerTrailTimer = 0.28;
        this.pointerMovedDist += Math.hypot(dx, dy);
        if (this.pointerMovedDist > 36) {
          this.pointerMovedDist = 0;
          this.awardFireworkPoints('sparkler');
        }
      } else if (this.pointerDown && e.pointerId === this.pointerId) {
        this.handYawTarget = THREE.MathUtils.clamp(this.handYawTarget - dx * 0.0028, -0.72, 0.72);
        this.handPitchTarget = THREE.MathUtils.clamp(this.handPitchTarget - dy * 0.0024, -0.25, 0.58);
      } else {
        // Subtle parallax gaze tracking on desktop hover
        this.handYawTarget = THREE.MathUtils.clamp(nx * 0.36, -0.5, 0.5);
        this.handPitchTarget = THREE.MathUtils.clamp(ny * 0.22, -0.18, 0.38);
      }
    } else if (this.mode === 'bbq' && this.bbq && this.pointerDown) {
      this.pointerMovedDist += Math.hypot(dx, dy);
      if (this.bbq.tool === 'kuas' && this.pointerMovedDist > 26) {
        this.pointerMovedDist = 0;
        this.handleBbqPointerAction(e.clientX, e.clientY, false);
      } else if (this.bbq.tool === 'kipas' && this.pointerMovedDist > 42) {
        this.pointerMovedDist = 0;
        this.performBbqFan();
      }
    }
  };

  private handlePointerUp = (): void => {
    this.pointerDown = false;
    this.pointerId = null;
    if (this.fireworkType !== 'sparkler') {
      this.sparklerActive = false;
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.audio.unlock();

    if (this.screen === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
      this.startGame('fireworks');
      return;
    }

    if (e.code === 'KeyM' && !e.repeat) {
      this.toggleMute();
      return;
    }

    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
      if (this.screen === 'playing') this.setPaused(true);
      else if (this.screen === 'paused') this.setPaused(false);
      return;
    }

    if (this.screen !== 'playing') return;

    this.keysHeld.add(e.code);

    if (e.repeat) return;

    if (e.code === 'KeyV') {
      this.cyclePov();
    } else if (e.code === 'KeyR') {
      this.restartCurrent();
    } else if (e.code === 'KeyF' && this.mode === 'fireworks') {
      this.triggerGrandFinale();
    } else if (this.mode === 'fireworks') {
      if (e.code === 'Digit1') this.setFireworkType('sparkler');
      else if (e.code === 'Digit2') this.setFireworkType('petasan');
      else if (e.code === 'Digit3') this.setFireworkType('skyrocket');
      else if (e.code === 'Space') this.triggerPrimaryAction();
    } else if (this.mode === 'bbq' && this.bbq && this.bbq.phase !== 'menu' && this.bbq.phase !== 'serve') {
      if (e.code === 'Digit1') this.setBbqTool('kipas');
      else if (e.code === 'Digit2') this.setBbqTool('kuas');
      else if (e.code === 'Digit3') this.setBbqTool('capit');
      else if (e.code === 'Space') this.triggerPrimaryAction();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  // --- Public UI Controls ---

  public startGame(mode: GameMode = 'fireworks'): void {
    this.audio.unlock();
    this.audio.playUiTap();
    this.keysHeld.clear();
    this.pointerDown = false;
    this.results = null;
    this.mode = mode;
    this.screen = 'playing';
    this.pov = 'hand';

    if (mode === 'fireworks') {
      this.score = 0;
      this.combo = 0;
      this.comboTimer = 0;
      this.finaleCharge = 35;
      this.finaleActive = false;
      this.countdownSeconds = INITIAL_COUNTDOWN_SECONDS;
      this.midnightCelebration = false;
      this.shellsLaunched = 0;
      this.petasanThrown = 0;
      this.bbq = null;
      this.syncHandProps();
    } else {
      this.bbq = createInitialBbqState('sate');
      this.bbq.phase = 'menu';
      populateDishMeshes(this.env.grill, 'sate', this.textures);
      this.bbqItemFlipAnim = new Array(BBQ_DISHES.sate.itemCount).fill(0);
      this.syncHandProps();
    }

    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public switchMode(mode: GameMode): void {
    if (this.mode === mode && this.screen === 'playing') return;
    this.startGame(mode);
  }

  public startBbqDish(dishId: BbqDishId): void {
    this.audio.unlock();
    this.audio.playUiTap();
    this.mode = 'bbq';
    this.screen = 'playing';
    this.pov = 'hand';
    this.results = null;
    this.bbq = createInitialBbqState(dishId);
    this.bbqFinishTimer = 0;
    populateDishMeshes(this.env.grill, dishId, this.textures);
    this.bbqItemFlipAnim = new Array(BBQ_DISHES[dishId].itemCount).fill(0);
    this.syncHandProps();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public backToBbqMenu(): void {
    this.audio.playUiTap();
    this.mode = 'bbq';
    this.screen = 'playing';
    this.results = null;
    if (this.bbq) {
      this.bbq = { ...this.bbq, phase: 'menu' };
    } else {
      this.bbq = createInitialBbqState('sate');
      this.bbq.phase = 'menu';
    }
    this.audio.silenceLoops();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public setFireworkType(type: FireworkType): void {
    this.audio.unlock();
    this.audio.playUiTap();
    this.fireworkType = type;
    this.sparklerActive = type === 'sparkler';
    this.sparklerTrailTimer = type === 'sparkler' ? 1.5 : 0;
    this.syncHandProps();
    this.dirtySnapshot = true;
    this.emitSnapshot(true);
  }

  public setPov(pov: PovMode): void {
    this.audio.unlock();
    this.audio.playUiTap();
    this.pov = pov;
    this.dirtySnapshot = true;
    this.emitSnapshot(true);
  }

  public cyclePov(): void {
    const order: PovMode[] = ['hand', 'courtyard', 'sky'];
    const idx = order.indexOf(this.pov);
    this.setPov(order[(idx + 1) % order.length]);
  }

  public setBbqTool(tool: BbqTool): void {
    if (!this.bbq) return;
    this.audio.unlock();
    this.audio.playUiTap();
    this.bbq = { ...this.bbq, tool };
    this.syncHandProps();
    this.emitSnapshot(true);
  }

  public toggleMute(): void {
    this.audio.unlock();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    this.storage.muted = next;
    saveStorageData(this.storage);
    this.emitSnapshot(true);
  }

  public setPaused(paused: boolean): void {
    if (this.screen === 'title' || this.screen === 'gameover') return;
    this.screen = paused ? 'paused' : 'playing';
    if (paused) {
      this.audio.silenceLoops();
      this.keysHeld.clear();
      this.pointerDown = false;
    }
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public goToTitle(): void {
    this.audio.silenceLoops();
    this.screen = 'title';
    this.results = null;
    this.finaleActive = false;
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  public restartCurrent(): void {
    if (this.mode === 'bbq' && this.bbq && this.bbq.phase !== 'menu') {
      this.startBbqDish(this.bbq.dishId);
    } else {
      this.startGame(this.mode);
    }
  }

  public triggerPrimaryAction(): void {
    this.audio.unlock();
    if (this.screen !== 'playing') return;

    if (this.mode === 'fireworks') {
      if (this.fireworkType === 'sparkler') {
        this.sparklerActive = true;
        this.sparklerTrailTimer = 0.8;
        this.handYawTarget = Math.sin(this.elapsedTime * 5) * 0.45;
        this.handPitchTarget = Math.cos(this.elapsedTime * 4) * 0.25 + 0.12;
        this.awardFireworkPoints('sparkler');
      } else if (this.fireworkType === 'petasan') {
        this.throwPetasanAtPoint(
          new THREE.Vector3((Math.random() - 0.5) * 3.8, 0, -2.5 - Math.random() * 2.5),
        );
      } else {
        this.launchSkyRocketToward(
          new THREE.Vector3((Math.random() - 0.5) * 14, 18 + Math.random() * 10, -26 - Math.random() * 14),
          true,
          false,
        );
      }
    } else if (this.bbq && this.bbq.phase !== 'menu' && this.bbq.phase !== 'serve') {
      if (this.bbq.tool === 'kipas') {
        this.performBbqFan();
      } else if (this.bbq.tool === 'kuas') {
        this.performBbqBaste(null);
      } else {
        // Flip the most ready item on the grill!
        const spec = BBQ_DISHES[this.bbq.dishId];
        let bestIdx = -1;
        let bestCook = -1;
        this.bbq.items.forEach((item) => {
          if (item.done) return;
          const cook = item.flipped ? item.sideB : item.sideA;
          if (cook >= spec.perfectWindow[0] - 8 && cook > bestCook) {
            bestCook = cook;
            bestIdx = item.index;
          }
        });
        if (bestIdx === -1) {
          const fallback = this.bbq.items.find((i) => !i.done);
          bestIdx = fallback ? fallback.index : 0;
        }
        this.performBbqFlip(bestIdx);
      }
    }
  }

  public triggerGrandFinale(): void {
    this.audio.unlock();
    if (this.mode !== 'fireworks' || this.screen !== 'playing') return;
    if (this.finaleActive) return;

    this.finaleActive = true;
    this.finaleTimer = 7.5;
    this.finaleSpawnTimer = 0.05;
    this.finaleCharge = 0;
    this.showToast('Grand Finale Dimulai!');
    this.audio.playVictoryFanfare();
    this.emitSnapshot(true);
  }

  private showToast(msg: string, duration = 2.4): void {
    this.toast = msg;
    this.toastTimer = duration;
    this.dirtySnapshot = true;
  }

  private syncBodyState(): void {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = this.screen;
    }
  }

  private syncHandProps(): void {
    if (!this.hands) return;
    const isFw = this.mode === 'fireworks';
    this.hands.sparklerProp.visible = isFw && this.fireworkType === 'sparkler';
    this.hands.petasanProp.visible = isFw && this.fireworkType === 'petasan';
    this.hands.rocketProp.visible = isFw && this.fireworkType === 'skyrocket';

    const tool = this.bbq?.tool ?? 'kipas';
    this.hands.fanProp.visible = !isFw && tool === 'kipas';
    this.hands.brushProp.visible = !isFw && tool === 'kuas';
    this.hands.tongsProp.visible = !isFw && tool === 'capit';

    // Hide left lighter during BBQ cooking
    this.hands.leftHand.visible = isFw;
  }

  // --- Fireworks Mechanics ---

  private awardFireworkPoints(type: FireworkType, isFinale = false): void {
    this.combo = Math.min(MAX_COMBO, this.combo + 1);
    this.comboTimer = COMBO_WINDOW_SEC;
    const pts = calculateFireworkScore(type, this.combo, isFinale);
    this.score += pts;
    if (!this.finaleActive) {
      this.finaleCharge = advanceFinaleCharge(this.finaleCharge, FIREWORK_SPECS[type].finaleCharge);
    }
    if (this.score > this.storage.fireworksBest) {
      this.storage.fireworksBest = this.score;
      saveStorageData(this.storage);
    }
    this.dirtySnapshot = true;
  }

  private throwPetasanAtScreen(clientX: number, clientY: number): void {
    if (this.actionCooldown > 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.set(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    );
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hit = new THREE.Vector3();
    const ok = this.raycaster.ray.intersectPlane(_groundPlane, hit);
    if (ok) {
      hit.x = THREE.MathUtils.clamp(hit.x, -5.8, 5.8);
      hit.z = THREE.MathUtils.clamp(hit.z, -6.6, -0.5);
    } else {
      hit.set((Math.random() - 0.5) * 4, 0, -3.5);
    }
    this.throwPetasanAtPoint(hit);
  }

  private throwPetasanAtPoint(target: THREE.Vector3): void {
    if (this.actionCooldown > 0) return;
    this.actionCooldown = FIREWORK_SPECS.petasan.cooldown;
    this.petasanThrown += 1;
    this.handRecoil = 0.24;
    this.audio.playFuseHiss(0.65);

    const g = new THREE.Group();
    const stick = new THREE.Mesh(this.petasanGeo, this.petasanMat);
    stick.rotation.z = Math.PI / 2;
    g.add(stick);
    this.scene.add(g);

    const origin = _vec3A.set(0.32, -0.2, -0.6).applyMatrix4(this.camera.matrixWorld).clone();
    const flightTime = 0.42;
    const vel = new THREE.Vector3(
      (target.x - origin.x) / flightTime,
      (target.y - origin.y + 0.5 * 11 * flightTime * flightTime) / flightTime,
      (target.z - origin.z) / flightTime,
    );

    this.petasanList.push({
      mesh: g,
      pos: origin,
      vel,
      rotVel: new THREE.Vector3(8, 5, 11),
      fuse: 0.68,
      bounces: 0,
      fromPlayer: true,
    });
    this.dirtySnapshot = true;
  }

  private launchSkyRocketAtScreen(clientX: number, clientY: number): void {
    if (this.actionCooldown > 0) return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.set(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    );
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const target = this.raycaster.ray.origin.clone().addScaledVector(this.raycaster.ray.direction, 32);
    target.x = THREE.MathUtils.clamp(target.x, -18, 18);
    target.y = THREE.MathUtils.clamp(target.y, 12, 30);
    target.z = THREE.MathUtils.clamp(target.z, -42, -18);
    this.launchSkyRocketToward(target, true, false);
  }

  private launchSkyRocketToward(target: THREE.Vector3, fromPlayer: boolean, isFinale: boolean): void {
    if (fromPlayer && !isFinale) {
      if (this.actionCooldown > 0) return;
      this.actionCooldown = FIREWORK_SPECS.skyrocket.cooldown;
      this.shellsLaunched += 1;
      this.handRecoil = 0.3;
    }

    // Alternate between mortar rack tubes and hand-held tube launch
    let origin: THREE.Vector3;
    if (fromPlayer && this.pov === 'hand' && !isFinale) {
      origin = new THREE.Vector3();
      this.hands.rocketTip.getWorldPosition(origin);
    } else {
      const tubeIdx = Math.floor(Math.random() * this.env.mortarTubes.length);
      origin = new THREE.Vector3(
        this.env.rackPosition.x + (tubeIdx - 2) * 0.36,
        1.05,
        this.env.rackPosition.z,
      );
    }

    const fuse = 0.88 + Math.random() * 0.25;
    const g = 9.5;
    const vel = new THREE.Vector3(
      (target.x - origin.x) / fuse,
      (target.y - origin.y + 0.5 * g * fuse * fuse) / fuse,
      (target.z - origin.z) / fuse,
    );

    const pattern = SHELL_PATTERNS[Math.floor(Math.random() * SHELL_PATTERNS.length)];
    const palette = SHELL_PALETTES[Math.floor(Math.random() * SHELL_PALETTES.length)];

    this.rockets.push({
      pos: origin,
      vel,
      fuse,
      maxFuse: fuse,
      pattern,
      palette,
      fromPlayer,
      isFinale,
      trailTimer: 0,
    });

    // Launch flash & smoke puff
    this.triggerBurstLight(origin.x, origin.y + 0.2, origin.z, 0xffb85c, 9);
    for (let i = 0; i < 6; i++) {
      this.spawnSmoke(
        origin.x + (Math.random() - 0.5) * 0.3,
        origin.y + Math.random() * 0.25,
        origin.z + (Math.random() - 0.5) * 0.3,
        (Math.random() - 0.5) * 0.6,
        1.2 + Math.random() * 1.4,
        (Math.random() - 0.5) * 0.6,
        1.2,
      );
    }

    if (fromPlayer || isFinale) {
      this.audio.playRocketLaunch();
      this.trauma = Math.min(1, this.trauma + 0.16);
    }
    this.dirtySnapshot = true;
  }

  private launchAmbientShell(xOffset?: number, delayScale = 1): void {
    const x = xOffset ?? (Math.random() - 0.5) * 28;
    const target = new THREE.Vector3(x, 15 + Math.random() * 12, -32 - Math.random() * 18);
    const origin = new THREE.Vector3(x * 0.35, -1, -30 - Math.random() * 14);
    const fuse = (0.9 + Math.random() * 0.4) * delayScale;
    const g = 9.5;
    this.rockets.push({
      pos: origin,
      vel: new THREE.Vector3(
        (target.x - origin.x) / fuse,
        (target.y - origin.y + 0.5 * g * fuse * fuse) / fuse,
        (target.z - origin.z) / fuse,
      ),
      fuse,
      maxFuse: fuse,
      pattern: SHELL_PATTERNS[Math.floor(Math.random() * SHELL_PATTERNS.length)],
      palette: SHELL_PALETTES[Math.floor(Math.random() * SHELL_PALETTES.length)],
      fromPlayer: false,
      isFinale: false,
      trailTimer: 0,
    });
  }

  private detonateSkyShell(rocket: ActiveRocket): void {
    const { x, y, z } = rocket.pos;
    const count = this.isSoftwareGl ? 90 : rocket.pattern === 'willow' ? 190 : 155;
    const [c0, c1, c2] = rocket.palette;

    for (let i = 0; i < count; i++) {
      let dirX = 0;
      let dirY = 0;
      let dirZ = 0;
      let speed = 8 + Math.random() * 6;
      let color = i % 3 === 0 ? c0 : i % 3 === 1 ? c1 : c2;
      let grav = 5.4;
      let drag = 0.968;
      let duration = 1.6 + Math.random() * 1.1;

      if (rocket.pattern === 'ring') {
        const angle = (i / count) * Math.PI * 2;
        dirX = Math.cos(angle);
        dirY = Math.sin(angle) * 0.72;
        dirZ = (Math.random() - 0.5) * 0.14;
        speed = 11.5 + (Math.random() - 0.5) * 1.2;
      } else if (rocket.pattern === 'heart') {
        const t = (i / count) * Math.PI * 2;
        dirX = (16 * Math.pow(Math.sin(t), 3)) / 15;
        dirY =
          (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 15;
        dirZ = (Math.random() - 0.5) * 0.16;
        speed = 10.2 + (Math.random() - 0.5) * 1.1;
        color = i % 4 === 0 ? 0xffe5ec : 0xff4d6d;
      } else if (rocket.pattern === 'willow') {
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        dirX = Math.sin(phi) * Math.cos(theta);
        dirY = Math.cos(phi);
        dirZ = Math.sin(phi) * Math.sin(theta);
        speed = 6.5 + Math.random() * 5.2;
        grav = 7.4;
        drag = 0.978;
        duration = 2.4 + Math.random() * 1.2;
        color = i % 5 === 0 ? 0xffffff : 0xffc857;
      } else if (rocket.pattern === 'double') {
        const inner = i < count * 0.45;
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        dirX = Math.sin(phi) * Math.cos(theta);
        dirY = Math.cos(phi);
        dirZ = Math.sin(phi) * Math.sin(theta);
        speed = inner ? 5.8 + Math.random() * 1.8 : 12.2 + Math.random() * 2.5;
        color = inner ? c2 : c0;
      } else {
        // Peony / Chrysanthemum sphere burst
        const u = Math.random();
        const v = Math.random();
        const theta = u * Math.PI * 2;
        const phi = Math.acos(2 * v - 1);
        dirX = Math.sin(phi) * Math.cos(theta);
        dirY = Math.cos(phi);
        dirZ = Math.sin(phi) * Math.sin(theta);
        speed = (rocket.pattern === 'chrysanthemum' ? 11.5 : 9.2) + Math.random() * 4.5;
      }

      this.spawnSpark(
        x,
        y,
        z,
        dirX * speed,
        dirY * speed,
        dirZ * speed,
        color,
        duration,
        grav,
        drag,
        rocket.pattern === 'chrysanthemum' || Math.random() > 0.55,
      );
    }

    // Lingering smoke cloud at burst center
    for (let s = 0; s < 7; s++) {
      this.spawnSmoke(
        x + (Math.random() - 0.5) * 2.5,
        y + (Math.random() - 0.5) * 2.2,
        z + (Math.random() - 0.5) * 2.5,
        (Math.random() - 0.5) * 1.2,
        0.7 + Math.random() * 1.0,
        (Math.random() - 0.5) * 1.2,
        2.8 + Math.random() * 1.2,
      );
    }

    this.triggerBurstLight(x, y, z, c0, rocket.fromPlayer ? 28 : 18);

    if (rocket.fromPlayer || rocket.isFinale) {
      this.audio.playSkyExplosion(rocket.isFinale ? 1.1 : 1, true);
      this.trauma = Math.min(1, this.trauma + (rocket.isFinale ? 0.34 : 0.28));
      this.awardFireworkPoints('skyrocket', rocket.isFinale);
    } else if (this.screen === 'title') {
      // Quiet distant ambient boom only if unlocked
      this.audio.playSkyExplosion(0.45, false);
    }
  }

  private detonatePetasan(p: ActivePetasan): void {
    const { x, y, z } = p.pos;
    this.scene.remove(p.mesh);

    const sparkCount = this.isSoftwareGl ? 42 : 76;
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 6.8;
      const color = i % 3 === 0 ? 0xfff3b0 : i % 3 === 1 ? 0xff7b29 : 0xef233c;
      this.spawnSpark(
        x,
        y + 0.08,
        z,
        Math.cos(a) * spd,
        2.2 + Math.random() * 6.5,
        Math.sin(a) * spd,
        color,
        0.45 + Math.random() * 0.45,
        12,
        0.95,
        true,
      );
    }
    for (let s = 0; s < 5; s++) {
      this.spawnSmoke(
        x + (Math.random() - 0.5) * 0.5,
        0.18 + Math.random() * 0.2,
        z + (Math.random() - 0.5) * 0.5,
        (Math.random() - 0.5) * 0.8,
        1.1 + Math.random() * 1.2,
        (Math.random() - 0.5) * 0.8,
        1.6,
      );
    }

    this.spawnShockRing(x, z, 0xff9f43);
    this.triggerBurstLight(x, y + 0.5, z, 0xff8c38, 16);
    this.audio.playPetasanBang(1);
    this.trauma = Math.min(1, this.trauma + 0.42);
    if (p.fromPlayer) {
      this.awardFireworkPoints('petasan');
    }
  }

  // --- BBQ Cooking Mechanics ---

  private handleBbqPointerAction(clientX: number, clientY: number, isTap: boolean): void {
    if (!this.bbq) return;
    if (this.bbq.tool === 'kipas') {
      this.performBbqFan();
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.set(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    );
    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.env.grill.itemHitboxes, false);
    const hitIdx = hits.length > 0 ? (hits[0].object.userData.bbqIndex as number) : null;

    if (this.bbq.tool === 'kuas') {
      this.performBbqBaste(hitIdx);
    } else if (this.bbq.tool === 'capit' && isTap) {
      if (hitIdx !== null) {
        this.performBbqFlip(hitIdx);
      } else {
        // Friendly touch tolerance: flip closest ready item if tapping near grill
        const nextReady = this.bbq.items.find((i) => !i.done);
        if (nextReady) this.performBbqFlip(nextReady.index);
      }
    }
  }

  private performBbqFan(): void {
    if (!this.bbq) return;
    this.bbq = applyFanAction(this.bbq, 1);
    this.fanSwing = 1.0;
    this.audio.playFanWhoosh();
    this.syncHandProps();

    // Burst glowing embers up from charcoal bed
    const gPos = this.env.grill.group.position;
    for (let i = 0; i < 14; i++) {
      this.spawnSpark(
        gPos.x + (Math.random() - 0.5) * 1.1,
        1.02,
        gPos.z + (Math.random() - 0.5) * 0.55,
        (Math.random() - 0.5) * 1.2,
        1.8 + Math.random() * 2.4,
        (Math.random() - 0.5) * 1.2,
        i % 2 === 0 ? 0xffa94d : 0xff5500,
        0.55 + Math.random() * 0.45,
        -0.8,
        0.96,
      );
    }
    this.emitSnapshot(true);
  }

  private performBbqBaste(itemIndex: number | null): void {
    if (!this.bbq) return;
    this.bbq = applyBasteAction(this.bbq, itemIndex, 34);
    this.brushSwing = 1.0;
    this.audio.playBrushSweep();
    this.syncHandProps();

    // Glossy oil/sauce splash sparks on food
    const targetGroup =
      itemIndex !== null
        ? this.env.grill.itemGroups[itemIndex]
        : this.env.grill.foodAnchor;
    if (targetGroup) {
      targetGroup.getWorldPosition(_vec3A);
      for (let i = 0; i < 8; i++) {
        this.spawnSpark(
          _vec3A.x + (Math.random() - 0.5) * 0.4,
          _vec3A.y + 0.08,
          _vec3A.z + (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 0.9,
          1.2 + Math.random() * 1.1,
          (Math.random() - 0.5) * 0.9,
          0xffb703,
          0.38,
          7.5,
          0.95,
        );
      }
    }
    this.emitSnapshot(true);
  }

  private performBbqFlip(itemIndex: number): void {
    if (!this.bbq) return;
    const prev = this.bbq.items[itemIndex];
    if (!prev || prev.done) return;

    this.bbq = applyFlipAction(this.bbq, itemIndex);
    this.tongsSwing = 1.0;
    this.bbqItemFlipAnim[itemIndex] = 1.0;

    const grade = this.bbq.items[itemIndex].grade ?? 'mantap';
    this.audio.playFlipSizzle(grade);

    const targetGroup = this.env.grill.itemGroups[itemIndex];
    if (targetGroup) {
      targetGroup.getWorldPosition(_vec3A);
      const col = grade === 'sempurna' ? 0xffd166 : grade === 'gosong' ? 0xef4444 : 0xff9f43;
      for (let i = 0; i < 16; i++) {
        this.spawnSpark(
          _vec3A.x + (Math.random() - 0.5) * 0.28,
          _vec3A.y + 0.08,
          _vec3A.z + (Math.random() - 0.5) * 0.28,
          (Math.random() - 0.5) * 1.8,
          1.6 + Math.random() * 2.2,
          (Math.random() - 0.5) * 1.8,
          col,
          0.5 + Math.random() * 0.3,
          5.5,
          0.95,
        );
      }
    }

    if (this.bbq.phase === 'serve') {
      this.bbqFinishTimer = 0.65;
      // Celebratory fireworks over the bay for finishing the dish!
      this.launchAmbientShell(-5, 0.7);
      this.launchAmbientShell(6, 0.9);
      this.audio.playVictoryFanfare();
    }

    this.emitSnapshot(true);
  }

  private finishBbqDish(): void {
    if (!this.bbq) return;
    const spec = BBQ_DISHES[this.bbq.dishId];
    const stars = calculateDishStars(this.bbq);
    const prevBest = this.storage.bbqBest[this.bbq.dishId] ?? 0;
    const isNewBest = this.bbq.score > prevBest;
    if (isNewBest) {
      this.storage.bbqBest[this.bbq.dishId] = this.bbq.score;
    }
    if (stars > (this.storage.dishStars[this.bbq.dishId] ?? 0)) {
      this.storage.dishStars[this.bbq.dishId] = stars;
    }
    saveStorageData(this.storage);

    this.results = {
      mode: 'bbq',
      dishId: this.bbq.dishId,
      title: stars === 3 ? 'Chef Bintang Tiga!' : stars === 2 ? 'Sajian Mantap!' : 'Perlu Latihan Lagi',
      subtitle: `${spec.label} siap dinikmati di malam tahun baru.`,
      score: this.bbq.score,
      best: Math.max(prevBest, this.bbq.score),
      stars,
      isNewBest,
      stats: [
        { label: 'Skor', value: String(Math.round(this.bbq.score)) },
        { label: 'Sempurna', value: `${this.bbq.perfectCount}/${this.bbq.items.length * 2}` },
        { label: 'Gosong', value: String(this.bbq.burnedCount) },
      ],
    };
    this.screen = 'gameover';
    this.audio.silenceLoops();
    this.syncBodyState();
    this.emitSnapshot(true);
  }

  // --- Main Simulation Loop ---

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
    this.lastTimestamp = now;

    if (this.screen !== 'paused') {
      this.updateSimulation(dt);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateSimulation(dt: number): void {
    this.elapsedTime += dt;
    this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.45);
    this.handRecoil = Math.max(0, this.handRecoil - dt * 2.4);
    this.fanSwing = Math.max(0, this.fanSwing - dt * 3.8);
    this.brushSwing = Math.max(0, this.brushSwing - dt * 3.2);
    this.tongsSwing = Math.max(0, this.tongsSwing - dt * 3.5);

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.toast = null;
        this.dirtySnapshot = true;
      }
    }

    // Keyboard camera/hand look steering
    const lookSpeed = 1.65;
    if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) {
      this.handYawTarget = THREE.MathUtils.clamp(this.handYawTarget - lookSpeed * dt, -0.78, 0.78);
    }
    if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) {
      this.handYawTarget = THREE.MathUtils.clamp(this.handYawTarget + lookSpeed * dt, -0.78, 0.78);
    }
    if (this.keysHeld.has('ArrowUp') || this.keysHeld.has('KeyW')) {
      this.handPitchTarget = THREE.MathUtils.clamp(this.handPitchTarget + lookSpeed * dt * 0.7, -0.25, 0.62);
    }
    if (this.keysHeld.has('ArrowDown') || this.keysHeld.has('KeyS')) {
      this.handPitchTarget = THREE.MathUtils.clamp(this.handPitchTarget - lookSpeed * dt * 0.7, -0.25, 0.62);
    }

    // Combo decay
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
        this.dirtySnapshot = true;
      }
    }

    // Fireworks countdown & ambient festival sky
    if (this.screen === 'title') {
      this.ambientShellTimer -= dt;
      if (this.ambientShellTimer <= 0) {
        this.launchAmbientShell();
        this.ambientShellTimer = 1.5 + Math.random() * 1.4;
      }
    } else if (this.screen === 'playing' && this.mode === 'fireworks') {
      if (!this.midnightCelebration) {
        this.countdownSeconds -= dt;
        if (this.countdownSeconds <= 0) {
          this.countdownSeconds = 0;
          this.midnightCelebration = true;
          this.showToast('Selamat Tahun Baru!', 4);
          this.triggerGrandFinale();
        }
      }
      if (this.finaleActive) {
        this.finaleTimer -= dt;
        this.finaleSpawnTimer -= dt;
        if (this.finaleSpawnTimer <= 0) {
          this.finaleSpawnTimer = 0.28 + Math.random() * 0.22;
          const tx = (Math.random() - 0.5) * 26;
          this.launchSkyRocketToward(
            new THREE.Vector3(tx, 16 + Math.random() * 12, -28 - Math.random() * 16),
            true,
            true,
          );
        }
        if (this.finaleTimer <= 0) {
          this.finaleActive = false;
          this.dirtySnapshot = true;
        }
      } else {
        this.ambientShellTimer -= dt;
        if (this.ambientShellTimer <= 0) {
          this.launchAmbientShell();
          this.ambientShellTimer = 3.2 + Math.random() * 2.2;
        }
      }
    }

    // Sparkler handheld emission & realistic crackle audio
    const sparklerOn =
      this.screen === 'playing' &&
      this.mode === 'fireworks' &&
      this.fireworkType === 'sparkler' &&
      (this.sparklerActive || this.sparklerTrailTimer > 0);
    if (sparklerOn) {
      this.sparklerTrailTimer = Math.max(0, this.sparklerTrailTimer - dt);
      this.audio.setSparklerLevel(this.pointerDown ? 1.0 : 0.52);
      this.sparklerLight.intensity = 2.6 + Math.sin(this.elapsedTime * 48) * 0.9;
      this.hands.sparklerTip.getWorldPosition(_vec3A);
      this.sparklerEmitAccum += dt * (this.isSoftwareGl ? 65 : 140);
      while (this.sparklerEmitAccum >= 1) {
        this.sparklerEmitAccum -= 1;
        this.spawnSpark(
          _vec3A.x,
          _vec3A.y,
          _vec3A.z,
          (Math.random() - 0.5) * 2.8,
          (Math.random() - 0.25) * 2.8,
          (Math.random() - 0.5) * 2.8,
          Math.random() > 0.35 ? 0xffe082 : 0xffffff,
          0.22 + Math.random() * 0.24,
          6.5,
          0.95,
          true,
        );
      }
    } else {
      this.audio.setSparklerLevel(0);
      this.sparklerLight.intensity = THREE.MathUtils.damp(this.sparklerLight.intensity, 0, 12, dt);
    }

    // Update BBQ simulation & visuals
    if (this.mode === 'bbq' && this.bbq && this.bbq.phase !== 'menu' && this.screen === 'playing') {
      if (this.bbq.phase !== 'serve') {
        this.bbq = stepBbqSimulation(this.bbq, dt);
        this.audio.setSizzleLevel(this.bbq.phase === 'fan' ? 0.2 : 0.82, this.bbq.heat);
      } else {
        this.audio.setSizzleLevel(0.15, 50);
        this.bbqFinishTimer -= dt;
        if (this.bbqFinishTimer <= 0) {
          this.finishBbqDish();
        }
      }

      // Sync glowing charcoal intensity with heat
      const heatRatio = this.bbq.heat / 100;
      this.env.grill.charcoalMat.emissiveIntensity = 0.25 + heatRatio * 1.45 + Math.sin(this.elapsedTime * 8) * 0.08;
      this.env.grill.emberLight.intensity = 1.2 + heatRatio * 4.2 + Math.sin(this.elapsedTime * 11) * 0.35;

      // Sync food color, flip animations & rising BBQ smoke
      this.bbq.items.forEach((item, idx) => {
        const mat = this.env.grill.itemMaterials[idx];
        const grp = this.env.grill.itemGroups[idx];
        if (mat) {
          const cook = item.flipped ? item.sideB : item.sideA;
          const baste = item.flipped ? item.basteB : item.basteA;
          const col = calculateCookVisualColor(cook, baste);
          mat.color.setRGB(col.r, col.g, col.b);
          mat.roughness = THREE.MathUtils.lerp(0.68, 0.26, baste / 100);
        }
        if (grp) {
          if (this.bbqItemFlipAnim[idx] > 0) {
            this.bbqItemFlipAnim[idx] = Math.max(0, this.bbqItemFlipAnim[idx] - dt * 2.8);
          }
          const anim = this.bbqItemFlipAnim[idx];
          const baseRotZ = item.flipped ? Math.PI : 0;
          grp.rotation.z = baseRotZ - anim * Math.PI;
          grp.position.y = (this.bbq?.dishId === 'jagung' ? 0.075 : 0.048) + Math.sin(anim * Math.PI) * 0.26;
        }
      });

      this.bbqSmokeTimer -= dt;
      if (this.bbqSmokeTimer <= 0) {
        this.bbqSmokeTimer = this.bbq.heat > 60 ? 0.14 : 0.28;
        const gPos = this.env.grill.group.position;
        this.spawnSmoke(
          gPos.x + (Math.random() - 0.5) * 1.1,
          1.12,
          gPos.z + (Math.random() - 0.5) * 0.45,
          (Math.random() - 0.5) * 0.22,
          0.9 + Math.random() * 0.5,
          (Math.random() - 0.5) * 0.22,
          1.9,
        );
      }
    } else {
      this.audio.setSizzleLevel(0, 40);
      this.env.grill.charcoalMat.emissiveIntensity = 0.65 + Math.sin(this.elapsedTime * 3) * 0.12;
      this.env.grill.emberLight.intensity = 2.4;
    }

    // Update active sky rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.vel.y -= 9.5 * dt;
      r.pos.addScaledVector(r.vel, dt);
      r.fuse -= dt;

      r.trailTimer -= dt;
      if (r.trailTimer <= 0) {
        r.trailTimer = 0.016;
        this.spawnSpark(
          r.pos.x,
          r.pos.y,
          r.pos.z,
          (Math.random() - 0.5) * 0.8,
          -1.2 - Math.random() * 0.8,
          (Math.random() - 0.5) * 0.8,
          0xffd166,
          0.42,
          3.2,
          0.96,
        );
      }

      if (r.fuse <= 0) {
        this.detonateSkyShell(r);
        this.rockets.splice(i, 1);
      }
    }

    // Update active thrown petasan
    for (let i = this.petasanList.length - 1; i >= 0; i--) {
      const p = this.petasanList[i];
      p.vel.y -= 11 * dt;
      p.pos.addScaledVector(p.vel, dt);
      if (p.pos.y < 0.06) {
        p.pos.y = 0.06;
        p.vel.y = Math.abs(p.vel.y) * 0.35;
        p.vel.x *= 0.62;
        p.vel.z *= 0.62;
        p.bounces += 1;
      }
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
      p.mesh.rotation.z += p.rotVel.z * dt;
      p.fuse -= dt;

      // Burning fuse sparks
      if (Math.random() < 0.65) {
        this.spawnSpark(
          p.pos.x,
          p.pos.y + 0.06,
          p.pos.z,
          (Math.random() - 0.5) * 1.4,
          1.2 + Math.random() * 1.2,
          (Math.random() - 0.5) * 1.4,
          0xffe066,
          0.16,
          5.5,
          0.94,
        );
      }

      if (p.fuse <= 0) {
        this.detonatePetasan(p);
        this.petasanList.splice(i, 1);
      }
    }

    // Update shockwave rings
    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.life -= dt;
      if (sr.life <= 0) {
        this.scene.remove(sr.mesh);
        (sr.mesh.material as THREE.Material).dispose();
        this.shockRings.splice(i, 1);
      } else {
        const progress = 1 - sr.life / sr.maxLife;
        const s = 1 + progress * 11;
        sr.mesh.scale.set(s, s, s);
        (sr.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - progress) * 0.8;
      }
    }

    // Update pooled spark particles
    this.updateSparks(dt);
    this.updateSmoke(dt);

    // Update burst flash lights
    let totalFlash = 0;
    this.burstLights.forEach((bl) => {
      if (bl.life > 0) {
        bl.life = Math.max(0, bl.life - dt);
        const k = bl.life / bl.maxLife;
        bl.light.intensity = bl.baseIntensity * k * k;
        totalFlash += k;
      } else {
        bl.light.intensity = 0;
      }
    });
    // Subtle shimmering reflection on bay water
    const waterMat = this.env.waterMesh.material as THREE.MeshStandardMaterial;
    waterMat.emissive.setHex(0x132a52);
    waterMat.emissiveIntensity = 0.2 + totalFlash * 0.45 + Math.sin(this.elapsedTime * 1.8) * 0.04;

    // Gentle sway on lanterns & flickering lighter flame
    this.env.lanternLights.forEach((l, i) => {
      l.rotation.z = Math.sin(this.elapsedTime * 1.4 + i) * 0.08;
    });
    if (this.hands.lighterFlame.visible) {
      const fl = 0.85 + Math.sin(this.elapsedTime * 28) * 0.2;
      this.hands.lighterFlame.scale.set(1, fl, 1);
    }

    // Update smooth POV camera & hand rigs
    this.updateCameraAndHands(dt);

    // Throttled HUD snapshot emit (<= 10Hz)
    this.snapshotAccum += dt;
    if (this.dirtySnapshot || this.snapshotAccum >= 0.1) {
      this.snapshotAccum = 0;
      this.dirtySnapshot = false;
      this.emitSnapshot(false);
    }
  }

  private updateSparks(dt: number): void {
    const p = this.sparkPool;
    for (let i = 0; i < p.max; i++) {
      if (p.life[i] <= 0) continue;
      p.life[i] -= dt;
      const i3 = i * 3;
      if (p.life[i] <= 0) {
        p.pos[i3 + 1] = -999;
        continue;
      }
      const d = Math.pow(p.drag[i], dt * 60);
      p.vel[i3] *= d;
      p.vel[i3 + 1] = p.vel[i3 + 1] * d - p.grav[i] * dt;
      p.vel[i3 + 2] *= d;

      p.pos[i3] += p.vel[i3] * dt;
      p.pos[i3 + 1] += p.vel[i3 + 1] * dt;
      p.pos[i3 + 2] += p.vel[i3 + 2] * dt;

      if (p.twinkle[i] && p.life[i] < p.maxLife[i] * 0.45) {
        const flicker = Math.sin(this.elapsedTime * 42 + i * 3.1) > 0 ? 1.15 : 0.25;
        p.col[i3] = Math.min(1, p.col[i3] * 0.995 + flicker * 0.04);
      }
    }
    (p.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (p.geo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateSmoke(dt: number): void {
    const p = this.smokePool;
    for (let i = 0; i < p.max; i++) {
      if (p.life[i] <= 0) continue;
      p.life[i] -= dt;
      const i3 = i * 3;
      if (p.life[i] <= 0) {
        p.pos[i3 + 1] = -999;
        continue;
      }
      p.pos[i3] += p.vel[i3] * dt;
      p.pos[i3 + 1] += p.vel[i3 + 1] * dt;
      p.pos[i3 + 2] += p.vel[i3 + 2] * dt;
      p.vel[i3] *= 0.985;
      p.vel[i3 + 2] *= 0.985;
    }
    (p.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private updateCameraAndHands(dt: number): void {
    this.handYaw = THREE.MathUtils.damp(this.handYaw, this.handYawTarget, 9, dt);
    this.handPitch = THREE.MathUtils.damp(this.handPitch, this.handPitchTarget, 9, dt);

    if (this.screen === 'title') {
      // Atmospheric New Year live camera pan framing skyline fireworks & warm grill
      const t = this.elapsedTime * 0.16;
      this.camPosTarget.set(-3.2 + Math.sin(t) * 1.4, 2.35 + Math.cos(t * 0.7) * 0.18, 4.9);
      this.camLookTarget.set(1.2, 6.0, -20);
      this.hands.root.visible = false;
    } else if (this.mode === 'fireworks') {
      if (this.pov === 'hand') {
        this.camPosTarget.set(-0.2, 1.62, 1.45);
        this.camLookTarget.set(
          -0.2 + Math.sin(this.handYaw) * 18,
          6.8 + this.handPitch * 14,
          -20,
        );
        this.hands.root.visible = true;
      } else if (this.pov === 'courtyard') {
        this.camPosTarget.set(0.8, 3.1, 6.4);
        this.camLookTarget.set(0, 4.8, -18);
        this.hands.root.visible = false;
      } else {
        // Sky panorama POV
        this.camPosTarget.set(-0.5, 1.3, 3.4);
        this.camLookTarget.set(0, 14.5, -24);
        this.hands.root.visible = false;
      }
    } else {
      // BBQ Dapur Bakar camera rig anchored cleanly to grill station
      const gp = this.env.grill.group.position;
      const gRot = this.env.grill.group.rotation.y;
      const forward = _vec3B.set(Math.sin(gRot), 0, Math.cos(gRot));
      const right = _vec3C.set(Math.cos(gRot), 0, -Math.sin(gRot));

      if (this.bbq?.phase === 'menu') {
        this.camPosTarget
          .copy(gp)
          .addScaledVector(forward, 2.05)
          .addScaledVector(right, -0.35)
          .add(new THREE.Vector3(0, 1.98, 0));
        this.camLookTarget.copy(gp).add(new THREE.Vector3(0.05, 1.05, -0.4));
        this.hands.root.visible = false;
      } else if (this.pov === 'hand') {
        this.camPosTarget
          .copy(gp)
          .addScaledVector(forward, 1.35)
          .add(new THREE.Vector3(0, 1.92, 0));
        this.camLookTarget.copy(gp).add(new THREE.Vector3(0, 1.0, 0));
        this.hands.root.visible = true;
      } else if (this.pov === 'courtyard') {
        this.camPosTarget
          .copy(gp)
          .addScaledVector(forward, 0.92)
          .add(new THREE.Vector3(0, 2.15, 0));
        this.camLookTarget.copy(gp).add(new THREE.Vector3(0, 1.02, 0));
        this.hands.root.visible = false;
      } else {
        this.camPosTarget
          .copy(gp)
          .addScaledVector(right, -1.75)
          .addScaledVector(forward, 1.45)
          .add(new THREE.Vector3(0, 1.95, 0));
        this.camLookTarget.copy(gp).add(new THREE.Vector3(0, 1.15, 0));
        this.hands.root.visible = false;
      }
    }

    // Smooth camera interpolation + decaying trauma shake
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.camPosTarget.x, 5.5, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.camPosTarget.y, 5.5, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.camPosTarget.z, 5.5, dt);

    this.camLookCurrent.x = THREE.MathUtils.damp(this.camLookCurrent.x, this.camLookTarget.x, 6.2, dt);
    this.camLookCurrent.y = THREE.MathUtils.damp(this.camLookCurrent.y, this.camLookTarget.y, 6.2, dt);
    this.camLookCurrent.z = THREE.MathUtils.damp(this.camLookCurrent.z, this.camLookTarget.z, 6.2, dt);
    this.camera.lookAt(this.camLookCurrent);

    if (this.trauma > 0.005) {
      const shake = this.trauma * this.trauma * 0.065;
      this.camera.rotation.x += (Math.random() - 0.5) * shake;
      this.camera.rotation.y += (Math.random() - 0.5) * shake;
    }

    // Articulated right-hand gesture animation
    const bob = Math.sin(this.elapsedTime * 2.4) * 0.012;
    if (this.mode === 'fireworks') {
      this.hands.rightHand.position.set(
        0.35 + this.handYaw * 0.28,
        -0.33 + this.handPitch * 0.16 + bob,
        -0.5 + this.handRecoil * 0.16,
      );
      this.hands.rightHand.rotation.set(
        0.14 + this.handPitch * 0.28 + this.handRecoil * 0.32,
        -0.2 - this.handYaw * 0.32,
        0.06,
      );
      this.hands.leftHand.position.set(-0.38, -0.35 + bob * 0.8, -0.54);
    } else {
      // BBQ hand motion: fan wave, brush sweep, tongs grip
      this.hands.rightHand.position.set(
        0.28 + Math.sin(this.brushSwing * Math.PI * 2) * 0.18,
        -0.26 + bob + Math.sin(this.tongsSwing * Math.PI) * 0.06,
        -0.44 - this.tongsSwing * 0.12,
      );
      this.hands.rightHand.rotation.set(
        -0.18 - Math.sin(this.fanSwing * Math.PI * 2) * 0.35,
        -0.12 + Math.sin(this.fanSwing * Math.PI * 2) * 0.28,
        Math.sin(this.brushSwing * Math.PI * 2) * 0.2,
      );
    }
  }

  private emitSnapshot(force: boolean): void {
    if (!force && this.disposed) return;
    this.onSnapshot({
      screen: this.screen,
      mode: this.mode,
      fireworkType: this.fireworkType,
      pov: this.pov,
      score: Math.round(this.score),
      bestScore: Math.round(this.storage.fireworksBest),
      combo: this.combo,
      comboTimer: this.combo > 0 ? Math.max(0, this.comboTimer / COMBO_WINDOW_SEC) : 0,
      finaleCharge: Math.round(this.finaleCharge),
      finaleActive: this.finaleActive,
      countdownSeconds: this.countdownSeconds,
      midnightCelebration: this.midnightCelebration,
      muted: this.audio.isMuted(),
      shellsLaunched: this.shellsLaunched,
      petasanThrown: this.petasanThrown,
      sparklerActive: this.sparklerActive,
      bbq: this.bbq ? { ...this.bbq, items: this.bbq.items.map((i) => ({ ...i })) } : null,
      dishStars: { ...this.storage.dishStars },
      toast: this.toast,
      results: this.results,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleBlur);
    this.resizeObserver?.disconnect();

    this.audio.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.mount) {
      this.mount.removeChild(canvas);
    }
  }
}
