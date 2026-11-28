import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DARTBOARD_SECTORS } from '../logic/arcadePhysics';

export function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface StudioContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  resize: () => void;
  dispose: () => void;
}

export function createStudioContext(
  container: HTMLElement,
  opts: {
    skyColor?: number;
    fogNear?: number;
    fogFar?: number;
    fov?: number;
    near?: number;
    far?: number;
    testId?: string;
  } = {}
): StudioContext {
  const isSoftwareGl = detectSoftwareWebGL();
  const skyColor = opts.skyColor ?? 0xdbeafe;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(skyColor);
  scene.fog = new THREE.Fog(skyColor, opts.fogNear ?? 28, opts.fogFar ?? 95);

  const width = Math.max(320, container.clientWidth || 800);
  const height = Math.max(220, container.clientHeight || 480);

  const camera = new THREE.PerspectiveCamera(
    opts.fov ?? 48,
    width / height,
    opts.near ?? 0.1,
    opts.far ?? 200
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.touchAction = 'none';
  if (opts.testId) {
    renderer.domElement.setAttribute('data-testid', opts.testId);
  }

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const roomEnv = new RoomEnvironment();
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
  scene.environment = envRT.texture;
  roomEnv.dispose();
  pmremGenerator.dispose();

  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

  const resize = () => {
    const w = Math.max(300, container.clientWidth || 800);
    const h = Math.max(200, container.clientHeight || 480);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const dispose = () => {
    envRT.dispose();
    disposeSceneResources(scene);
    renderer.dispose();
    if (renderer.domElement.parentNode === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return { scene, camera, renderer, isSoftwareGl, maxAnisotropy, resize, dispose };
}

export function addStudioLighting(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  opts: {
    keyPos?: [number, number, number];
    keyColor?: number;
    keyIntensity?: number;
    skyColor?: number;
    groundColor?: number;
    hemiIntensity?: number;
    shadowBounds?: number;
  } = {}
): void {
  const key = new THREE.DirectionalLight(opts.keyColor ?? 0xfff5e4, opts.keyIntensity ?? 2.35);
  const kp = opts.keyPos ?? [12, 20, 14];
  key.position.set(kp[0], kp[1], kp[2]);
  key.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    const b = opts.shadowBounds ?? 18;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -b;
    key.shadow.camera.right = b;
    key.shadow.camera.top = b;
    key.shadow.camera.bottom = -b;
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 60;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
  }
  scene.add(key);

  const hemi = new THREE.HemisphereLight(
    opts.skyColor ?? 0xc7e0ff,
    opts.groundColor ?? 0x3b4d36,
    opts.hemiIntensity ?? 1.05
  );
  scene.add(hemi);

  const rim = new THREE.DirectionalLight(0x93c5fd, 0.85);
  rim.position.set(-14, 10, -16);
  scene.add(rim);
}

export function createDrawLoop(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  isSoftwareGl: boolean,
  onTick: (dt: number, elapsed: number) => void
): { start: () => void; stop: () => void } {
  let frameId = 0;
  let stopped = false;
  let lastTime = performance.now();
  let elapsed = 0;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (stopped) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  };

  const tick = () => {
    if (stopped) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    onTick(dt, elapsed);
    renderer.render(scene, camera);

    if (stopped) return;
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  };

  return {
    start: () => {
      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }
      lastTime = performance.now();
      tick();
    },
    stop: () => {
      stopped = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
    },
  };
}

export function disposeSceneResources(scene: THREE.Scene): void {
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.bumpMap?.dispose();
        std.roughnessMap?.dispose();
        m.dispose();
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Procedural Canvas Textures (Zero-404, SRGBColorSpace + Anisotropy)
// ---------------------------------------------------------------------------
export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 12, 16, 0.55)');
  grad.addColorStop(0.55, 'rgba(10, 12, 16, 0.25)');
  grad.addColorStop(1, 'rgba(10, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTurfTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const bands = 8;
  const bw = 512 / bands;
  for (let i = 0; i < bands; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1c6b36' : '#227c3f';
    ctx.fillRect(i * bw, 0, bw, 512);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 650; i++) {
    ctx.fillRect((i * 73) % 512, (i * 137) % 512, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createFootballPitchTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 640;
  const ctx = c.getContext('2d')!;

  // Mowed vertical pitch stripes
  const stripes = 12;
  const sw = 1024 / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1b7a3d' : '#218c47';
    ctx.fillRect(i * sw, 0, sw + 1, 640);
  }

  // Subtle turf grain
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let i = 0; i < 1400; i++) {
    ctx.fillRect((i * 89) % 1024, (i * 151) % 640, 2, 2);
  }

  // Crisp FIFA pitch markings (scaled inside margin)
  const mx = 44;
  const my = 32;
  const pw = 1024 - mx * 2;
  const ph = 640 - my * 2;

  ctx.strokeStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.lineWidth = 6;
  ctx.strokeRect(mx, my, pw, ph);

  // Halfway line & center circle
  ctx.beginPath();
  ctx.moveTo(512, my);
  ctx.lineTo(512, my + ph);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(512, 320, 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(512, 320, 7, 0, Math.PI * 2);
  ctx.fill();

  // Left & Right penalty boxes + 6-yard goal areas + penalty arcs
  const penW = 148;
  const penH = 310;
  const sixW = 54;
  const sixH = 160;
  ctx.strokeRect(mx, 320 - penH / 2, penW, penH);
  ctx.strokeRect(mx, 320 - sixH / 2, sixW, sixH);
  ctx.strokeRect(mx + pw - penW, 320 - penH / 2, penW, penH);
  ctx.strokeRect(mx + pw - sixW, 320 - sixH / 2, sixW, sixH);

  // Penalty spots
  ctx.beginPath();
  ctx.arc(mx + 105, 320, 6, 0, Math.PI * 2);
  ctx.arc(mx + pw - 105, 320, 6, 0, Math.PI * 2);
  ctx.fill();

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(mx + 105, 320, 74, -0.78, 0.78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx + pw - 105, 320, 74, Math.PI - 0.78, Math.PI + 0.78);
  ctx.stroke();

  // Corner arcs
  const cr = 20;
  ctx.beginPath();
  ctx.arc(mx, my, cr, 0, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx + pw, my, cr, Math.PI / 2, Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx + pw, my + ph, cr, Math.PI, Math.PI * 1.5);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(mx, my + ph, cr, Math.PI * 1.5, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createCricketPitchTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c8a97e';
  ctx.fillRect(0, 0, 256, 1024);

  // Soil wear patches near popping creases
  ctx.fillStyle = 'rgba(146, 112, 74, 0.35)';
  ctx.beginPath();
  ctx.ellipse(128, 130, 62, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(128, 894, 62, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle speckles
  ctx.fillStyle = 'rgba(70, 50, 30, 0.12)';
  for (let i = 0; i < 500; i++) {
    ctx.fillRect((i * 53) % 256, (i * 199) % 1024, 2, 2);
  }

  // Crisp white crease markings
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  // Bowling & popping creases top & bottom
  ctx.beginPath();
  ctx.moveTo(20, 70);
  ctx.lineTo(236, 70);
  ctx.moveTo(10, 128);
  ctx.lineTo(246, 128);
  ctx.moveTo(20, 954);
  ctx.lineTo(236, 954);
  ctx.moveTo(10, 896);
  ctx.lineTo(246, 896);
  // Return creases
  ctx.moveTo(42, 45);
  ctx.lineTo(42, 128);
  ctx.moveTo(214, 45);
  ctx.lineTo(214, 128);
  ctx.moveTo(42, 896);
  ctx.lineTo(42, 979);
  ctx.moveTo(214, 896);
  ctx.lineTo(214, 979);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createHardwoodTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#c98e53';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 32;
  const tones = ['#c88c50', '#d1975c', '#bf8349', '#cc9257'];
  for (let y = 0; y < 512; y += plankH) {
    const row = y / plankH;
    const offset = (row % 2) * 64;
    for (let x = -64; x < 512; x += 128) {
      ctx.fillStyle = tones[(row + Math.abs(Math.floor(x / 128))) % tones.length];
      ctx.fillRect(x + offset, y, 127, plankH - 1);
      ctx.strokeStyle = 'rgba(70, 42, 18, 0.25)';
      ctx.strokeRect(x + offset, y, 127, plankH - 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createBadmintonCourtTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#157f4b';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle mat sheen lines
  ctx.fillStyle = 'rgba(255,255,255,0.03)';
  for (let x = 0; x < 1024; x += 32) {
    ctx.fillRect(x, 0, 14, 512);
  }

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  // Outer court rectangle
  ctx.strokeRect(56, 46, 912, 420);
  // Singles sidelines
  ctx.beginPath();
  ctx.moveTo(56, 86);
  ctx.lineTo(968, 86);
  ctx.moveTo(56, 426);
  ctx.lineTo(968, 426);
  // Service lines
  ctx.moveTo(395, 46);
  ctx.lineTo(395, 466);
  ctx.moveTo(629, 46);
  ctx.lineTo(629, 466);
  // Center divider
  ctx.moveTo(56, 256);
  ctx.lineTo(395, 256);
  ctx.moveTo(629, 256);
  ctx.lineTo(968, 256);
  // Net line
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createDartboardTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  const cx = 512;
  const cy = 512;

  // Outer surround ring (black matte)
  ctx.fillStyle = '#111318';
  ctx.beginPath();
  ctx.arc(cx, cy, 508, 0, Math.PI * 2);
  ctx.fill();

  const boardR = 395; // outer double wire radius
  const slice = (Math.PI * 2) / 20;

  for (let i = 0; i < 20; i++) {
    const startA = -Math.PI / 2 - slice / 2 + i * slice;
    const endA = startA + slice;
    const even = i % 2 === 0;

    // Single bed
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, boardR, startA, endA);
    ctx.closePath();
    ctx.fillStyle = even ? '#14151a' : '#f4ebd9';
    ctx.fill();

    // Triple ring (0.57 .. 0.65)
    ctx.beginPath();
    ctx.arc(cx, cy, boardR * 0.65, startA, endA);
    ctx.arc(cx, cy, boardR * 0.57, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = even ? '#dc2626' : '#16a34a';
    ctx.fill();

    // Double ring (0.91 .. 1.00)
    ctx.beginPath();
    ctx.arc(cx, cy, boardR * 1.0, startA, endA);
    ctx.arc(cx, cy, boardR * 0.91, endA, startA, true);
    ctx.closePath();
    ctx.fillStyle = even ? '#dc2626' : '#16a34a';
    ctx.fill();
  }

  // Outer Bull (25) & Inner Bull (50)
  ctx.beginPath();
  ctx.arc(cx, cy, boardR * 0.125, 0, Math.PI * 2);
  ctx.fillStyle = '#16a34a';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, boardR * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = '#dc2626';
  ctx.fill();

  // Metallic spider wires
  ctx.strokeStyle = '#d4d4d8';
  ctx.lineWidth = 3;
  for (const frac of [0.055, 0.125, 0.57, 0.65, 0.91, 1.0]) {
    ctx.beginPath();
    ctx.arc(cx, cy, boardR * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 20; i++) {
    const a = -Math.PI / 2 - slice / 2 + i * slice;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * boardR * 0.125, cy + Math.sin(a) * boardR * 0.125);
    ctx.lineTo(cx + Math.cos(a) * boardR, cy + Math.sin(a) * boardR);
    ctx.stroke();
  }

  // Crisp sector numbers on number ring
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 20; i++) {
    const a = -Math.PI / 2 + i * slice;
    const nr = boardR + 54;
    ctx.fillText(String(DARTBOARD_SECTORS[i]), cx + Math.cos(a) * nr, cy + Math.sin(a) * nr);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createBullseyeTargetTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const rings = [
    { r: 252, color: '#f8fafc' },
    { r: 205, color: '#e11d48' },
    { r: 152, color: '#f8fafc' },
    { r: 100, color: '#e11d48' },
    { r: 48, color: '#facc15' },
  ];
  for (const ring of rings) {
    ctx.beginPath();
    ctx.arc(256, 256, ring.r, 0, Math.PI * 2);
    ctx.fillStyle = ring.color;
    ctx.fill();
    ctx.strokeStyle = '#17171a';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}
