import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import {
  OVERLOAD_THRESHOLD_WM2,
  interpolateBuildingAtMinute,
  simulateBuilding24h,
} from './bems_sim.js';
import { buildCampusEnvironment, CAMPUS_BUILDINGS_DATA } from './campus.js';

const container = document.getElementById('canvas-container');
const loadingOverlay = document.getElementById('loading-overlay');
const loadingText = document.getElementById('loading-text');

const scene = new THREE.Scene();
const skyColor = new THREE.Color(0x070c17);
scene.background = skyColor;
scene.fog = new THREE.FogExp2(0x070c17, 0.0009);

const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.2, 1400);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(container.clientWidth, container.clientHeight);
labelRenderer.domElement.style.position = 'absolute';
labelRenderer.domElement.style.top = '0';
labelRenderer.domElement.style.left = '0';
labelRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(labelRenderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.495;
controls.autoRotate = false;
controls.autoRotateSpeed = 0.75;

// Sky & Celestial Lighting
const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.9);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfffbeb, 1.5);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.04;
sun.shadow.camera.near = 15;
sun.shadow.camera.far = 360;
const d = 105;
sun.shadow.camera.left = -d;
sun.shadow.camera.right = d;
sun.shadow.camera.top = d;
sun.shadow.camera.bottom = -d;
scene.add(sun);
scene.add(sun.target);

const moonLight = new THREE.DirectionalLight(0x93c5fd, 0.35);
scene.add(moonLight);
scene.add(moonLight.target);

function createGlowTexture(innerHex, midHex) {
  const cvs = document.createElement('canvas');
  cvs.width = 128;
  cvs.height = 128;
  const ctx = cvs.getContext('2d');
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, innerHex);
  grad.addColorStop(0.35, midHex);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cvs);
}

// Sun orb
const sunGroup = new THREE.Group();
const sunOrb = new THREE.Mesh(
  new THREE.SphereGeometry(2.8, 24, 24),
  new THREE.MeshBasicMaterial({ color: 0xfff3c4 })
);
const sunGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(255,244,180,0.95)', 'rgba(251,191,36,0.42)'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
sunGlow.scale.set(22, 22, 1);
sunGroup.add(sunOrb, sunGlow);
scene.add(sunGroup);

// Moon orb
const moonGroup = new THREE.Group();
const moonOrb = new THREE.Mesh(
  new THREE.SphereGeometry(2.1, 20, 20),
  new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
);
const moonGlow = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: createGlowTexture('rgba(226,232,240,0.85)', 'rgba(147,197,253,0.32)'),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
);
moonGlow.scale.set(14, 14, 1);
moonGroup.add(moonOrb, moonGlow);
scene.add(moonGroup);

// Night starfield
const starPositions = [];
for (let i = 0; i < 420; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.random() * Math.PI * 0.46;
  const r = 210;
  starPositions.push(
    r * Math.sin(phi) * Math.cos(theta),
    r * Math.cos(phi) + 5,
    r * Math.sin(phi) * Math.sin(theta)
  );
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({ color: 0xe2e8f0, size: 1.1, transparent: true, opacity: 0.0 });
const starField = new THREE.Points(starGeo, starMat);
scene.add(starField);

// Ground plane + technical grid (phủ toàn bộ khuôn viên CTUT)
const groundMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.95, metalness: 0.05 });
const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(460, 460), groundMat);
groundPlane.rotation.x = -Math.PI / 2;
groundPlane.position.set(-4, -0.05, -40);
groundPlane.receiveShadow = true;
scene.add(groundPlane);

const grid = new THREE.GridHelper(260, 52, 0x334155, 0x1e293b);
grid.position.set(-4, -0.02, -40);
scene.add(grid);

const landscapeGroup = new THREE.Group();
scene.add(landscapeGroup);

// PV Energy Flow Group (Rooftop 77.76 kWp -> West Electrical Riser -> T7..T1 DB)
const pvFlowGroup = new THREE.Group();
scene.add(pvFlowGroup);

const pvFlowState = {
  curve: null,
  beads: null,
  beadCount: 28,
  tOffsets: [],
  dummy: new THREE.Object3D(),
};

function buildPvEnergyFlow(solarCenter, panels) {
  pvFlowGroup.clear();
  if (!panels?.length) return;
  const sc = solarCenter || [21.93, 25.98, -5.46];
  const sortedPanels = [...panels].sort((a, b) => (b.positionGL?.[1] ?? 0) - (a.positionGL?.[1] ?? 0));
  const topPanel = sortedPanels[0].positionGL || [0.5, 23.1, -6.5];
  const botPanel = sortedPanels[sortedPanels.length - 1].positionGL || [0.5, 1.5, -7.19];

  const pts = [
    new THREE.Vector3(sc[0], sc[1] + 0.2, sc[2]),
    new THREE.Vector3(10.0, sc[1] + 0.25, -6.5),
    new THREE.Vector3(topPanel[0] + 0.2, sc[1] - 0.1, topPanel[2]),
    new THREE.Vector3(topPanel[0] + 0.2, topPanel[1], topPanel[2]),
    new THREE.Vector3(botPanel[0] + 0.2, botPanel[1], botPanel[2]),
  ];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15);
  pvFlowState.curve = curve;

  const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(64));
  const lineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.48 });
  pvFlowGroup.add(new THREE.Line(lineGeo, lineMat));

  const beadGeo = new THREE.SphereGeometry(0.24, 10, 10);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, pvFlowState.beadCount);
  pvFlowState.beads = beads;
  pvFlowState.tOffsets = Array.from({ length: pvFlowState.beadCount }, (_, i) => i / pvFlowState.beadCount);
  pvFlowGroup.add(beads);
}

function getSystemMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

const state = {
  metadata: null,
  sim: null,
  buildingRoot: null,
  storeyNodes: [],
  storeyBaseY: new Map(),
  archMeshes: [],
  archOrigMats: new Map(),
  archEdges: [],
  lightFixtureMats: [], // { mat, storeyGlobalId }
  spaceMeshes: [],
  spaceByGid: new Map(),
  spaceCenters: new Map(),
  selectedEdgeHelper: null,
  selectedGid: null,
  isolatedStoreyGid: null,
  xrayMode: false,
  heatmapMode: true,
  landscapeVisible: true,
  pvFlowVisible: true,
  labelsVisible: true,
  scenario: 'opt',
  totalMinutes: getSystemMinutes(),
  realtimeMode: true,
  playing: false,
  playTimer: null,
  injectOverload: false,
  currentSnap: null,
  layerVisible: {
    architecture: true,
    cable_carriers: true,
    mep_devices: true,
    solar: true,
    spaces: true,
  },
  storeyVisible: new Map(),
  explodeFactor: 0,
  center: new THREE.Vector3(27, 12, -5),
  campusCenter: new THREE.Vector3(-4, 6, -38),
  radius: 33,
  campusCtrl: null,
  selectedBuildingId: null,
  camAnim: null,
  pvLabelObj: null,
  panelLabelObjs: [],
  alertLabelObjs: [],
};

const xrayArchMat = new THREE.MeshStandardMaterial({
  color: 0x64748b,
  transparent: true,
  opacity: 0.14,
  roughness: 0.85,
  depthWrite: false,
  side: THREE.DoubleSide,
});

const archEdgeMat = new THREE.LineBasicMaterial({
  color: 0x64748b,
  transparent: true,
  opacity: 0.22,
});

const selectedEdgeMat = new THREE.LineBasicMaterial({
  color: 0xfacc15,
  linewidth: 2,
});

controls.addEventListener('start', () => {
  state.camAnim = null;
});

function animateCameraTo(targetPos, targetLook) {
  state.camAnim = {
    startPos: camera.position.clone(),
    startLook: controls.target.clone(),
    endPos: targetPos,
    endLook: targetLook,
    t: 0,
  };
}

function setCameraView(mode) {
  const c = state.center;
  const cc = state.campusCenter;
  const r = state.radius;
  if (mode === 'campus') {
    animateCameraTo(new THREE.Vector3(-18, 62, 68), new THREE.Vector3(-3, 5, -36));
  } else if (mode === 'top') {
    animateCameraTo(new THREE.Vector3(-3, 165, -38), new THREE.Vector3(-3, 2, -38.5));
  } else if (mode === 'front') {
    animateCameraTo(new THREE.Vector3(-4, 22, 76), new THREE.Vector3(-2, 8, -12));
  } else if (mode === 'mep') {
    animateCameraTo(new THREE.Vector3(c.x - r * 0.85, c.y + r * 0.45, c.z + r * 1.05), c.clone());
  } else {
    animateCameraTo(new THREE.Vector3(c.x + r * 1.1, c.y + r * 0.65, c.z + r * 1.25), c.clone());
  }
}

function formatHHMM(totalMin) {
  const m = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(m / 60)).padStart(2, '0');
  const mm = String(m % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

function makeLabel(text, clsName) {
  const div = document.createElement('div');
  div.className = `lbl-3d ${clsName}`;
  div.textContent = text;
  return new CSS2DObject(div);
}

function buildStatic3DLabels() {
  if (state.pvLabelObj) state.pvLabelObj.parent?.remove(state.pvLabelObj);
  for (const obj of state.panelLabelObjs) obj.parent?.remove(obj);
  state.panelLabelObjs = [];

  const sc = state.metadata.solar?.centerGL || [21.93, 25.98, -5.46];
  const pvLbl = makeLabel(`Dàn PV ${state.metadata.solar?.totalCapacityKWp || 77.76} kWp`, 'lbl-pv');
  pvLbl.position.set(sc[0], sc[1] + 1.4, sc[2] - 3.2);
  scene.add(pvLbl);
  state.pvLabelObj = pvLbl;

  for (const p of state.metadata.panels || []) {
    const pos = p.positionGL || [0.5, 1.5, -7.39];
    const lbl = makeLabel(`${p.name} · ${p.totalConnectedPowerKW.toFixed(1)} kW`, 'lbl-db');
    lbl.position.set(pos[0] - 0.8, pos[1] + 0.55, pos[2]);
    lbl.userData = { storeyGlobalId: p.storeyGlobalId };
    scene.add(lbl);
    state.panelLabelObjs.push(lbl);
  }
}

function syncAlert3DLabels(alerts) {
  for (const obj of state.alertLabelObjs) obj.parent?.remove(obj);
  state.alertLabelObjs = [];
  if (!state.labelsVisible || !alerts?.length) return;

  for (const a of alerts) {
    const center = state.spaceCenters.get(a.globalId);
    const mesh = state.spaceByGid.get(a.globalId);
    if (!center || !mesh) continue;
    const lbl = makeLabel(`⚠ ${a.name}: ${a.wm2} W/m²`, 'lbl-alert');
    lbl.position.set(center.x, center.y + 1.7, center.z);
    mesh.parent.add(lbl);
    state.alertLabelObjs.push(lbl);
  }
}

function update3DLabelVisibility() {
  const show = state.labelsVisible;
  if (state.pvLabelObj) {
    state.pvLabelObj.visible = show && state.layerVisible.solar;
    if (state.currentSnap) {
      const pvVal = state.currentSnap.pvKW;
      state.pvLabelObj.element.textContent =
        pvVal > 0.1
          ? `☀ PV mái: ${pvVal.toFixed(1)} / ${state.metadata.solar?.totalCapacityKWp || 77.76} kWp`
          : `Dàn PV ${state.metadata.solar?.totalCapacityKWp || 77.76} kWp (Nghỉ đêm)`;
    }
  }
  for (const lbl of state.panelLabelObjs) {
    const stGid = lbl.userData.storeyGlobalId;
    const stOk = state.isolatedStoreyGid
      ? stGid === state.isolatedStoreyGid
      : state.storeyVisible.get(stGid) !== false;
    // Show DB panel labels cleanly when isolating a storey, exploding floors, or in X-Ray mode
    lbl.visible = show && stOk && state.layerVisible.mep_devices && (Boolean(state.isolatedStoreyGid) || state.explodeFactor > 0.6 || state.xrayMode);
  }
  for (const lbl of state.alertLabelObjs) {
    lbl.visible = show;
  }
  state.campusCtrl?.setLabelsVisible(show && state.landscapeVisible);
}

function updateCelestialAndSky(totalMin) {
  const h = (((totalMin % 1440) + 1440) % 1440) / 60;
  const c = state.campusCenter;
  const orbitR = 175;

  const sunAngle = ((h - 6.0) / 12.0) * Math.PI;
  const sunX = c.x + Math.cos(sunAngle) * orbitR;
  const sunY = c.y + Math.sin(sunAngle) * orbitR * 0.92;
  const sunZ = c.z + Math.sin(sunAngle) * 26 + 18;
  sunGroup.position.set(sunX, sunY, sunZ);
  sun.position.set(sunX, Math.max(sunY, 2), sunZ);
  sun.target.position.copy(c);

  const sunElevSin = Math.sin(sunAngle);
  sunGroup.visible = sunElevSin > -0.14;

  const moonAngle = sunAngle + Math.PI;
  const moonX = c.x + Math.cos(moonAngle) * orbitR;
  const moonY = c.y + Math.sin(moonAngle) * orbitR * 0.85;
  const moonZ = c.z - Math.sin(moonAngle) * 22 - 12;
  moonGroup.position.set(moonX, moonY, moonZ);
  moonLight.position.set(moonX, Math.max(moonY, 8), moonZ);
  moonLight.target.position.copy(c);

  const moonElevSin = Math.sin(moonAngle);
  moonGroup.visible = moonElevSin > -0.08;

  const nightSky = new THREE.Color(0x060b16);
  const twilightSky = new THREE.Color(0x3b2d54);
  const goldenSky = new THREE.Color(0x7c4d3a);
  const daySky = new THREE.Color(0x386fa4);
  const noonSky = new THREE.Color(0x5299d3);

  let phaseLabel = '🌙 Ban đêm · Ánh trăng';
  let phaseColor = '#93c5fd';
  let phaseBg = 'rgba(59, 130, 246, 0.16)';

  if (sunElevSin <= -0.14) {
    skyColor.copy(nightSky);
    sun.intensity = 0.0;
    sun.castShadow = false;
    moonLight.intensity = moonElevSin > 0 ? 0.25 + 0.3 * moonElevSin : 0.08;
    hemiLight.color.setHex(0x3b4d70);
    hemiLight.groundColor.setHex(0x090d16);
    hemiLight.intensity = 0.55;
    starMat.opacity = 0.85;
    groundMat.color.setHex(0x090f1d);
  } else if (sunElevSin < 0.22) {
    const t = (sunElevSin + 0.14) / 0.36;
    if (t < 0.5) {
      skyColor.lerpColors(nightSky, twilightSky, t * 2);
    } else {
      skyColor.lerpColors(goldenSky, daySky, (t - 0.5) * 2);
    }
    sun.color.setHex(0xfdba74);
    sun.intensity = Math.max(0.15, t * 1.15);
    sun.castShadow = t > 0.35;
    moonLight.intensity = Math.max(0, (1 - t) * 0.25);
    hemiLight.color.setHex(0xfde68a).lerp(new THREE.Color(0x93c5fd), t);
    hemiLight.groundColor.setHex(0x1e293b);
    hemiLight.intensity = 0.65 + t * 0.35;
    starMat.opacity = Math.max(0, (1 - t * 1.4) * 0.7);
    groundMat.color.setHex(0x121b2e);
    phaseLabel = h < 12 ? '🌅 Bình minh' : '🌇 Hoàng hôn';
    phaseColor = '#fdba74';
    phaseBg = 'rgba(249, 115, 22, 0.18)';
  } else {
    const dayT = Math.min(1, (sunElevSin - 0.22) / 0.78);
    skyColor.lerpColors(daySky, noonSky, dayT);
    sun.color.setHex(0xfffbeb);
    sun.intensity = 1.2 + dayT * 0.45;
    sun.castShadow = true;
    moonLight.intensity = 0.0;
    hemiLight.color.setHex(0xe0f2fe);
    hemiLight.groundColor.setHex(0x334155);
    hemiLight.intensity = 1.0 + dayT * 0.25;
    starMat.opacity = 0.0;
    groundMat.color.setHex(0x1b263b);
    phaseLabel = h >= 10.5 && h <= 14.5 ? '☀ Trưa nắng · Đỉnh PV' : '☀ Ban ngày · Nắng PV';
    phaseColor = '#fde047';
    phaseBg = 'rgba(234, 179, 8, 0.15)';
  }

  scene.background = skyColor;
  scene.fog.color.copy(skyColor);
  starField.position.copy(c);
  starField.visible = starMat.opacity > 0.02;

  const phaseEl = document.getElementById('sky-phase');
  phaseEl.textContent = phaseLabel;
  phaseEl.style.color = phaseColor;
  phaseEl.style.background = phaseBg;

  // Update night fixture glow proportional to active lighting load
  const isNightOrDusk = sunElevSin < 0.12;
  const hIdx = Math.floor(h) % 24;
  const hr = state.sim?.hours[hIdx];
  const lightLevel = hr
    ? (state.scenario === 'base' ? hr.baseLightingKW : hr.optLightingKW) / 25.48
    : 0.2;
  for (const entry of state.lightFixtureMats) {
    entry.mat.emissive.setHex(isNightOrDusk ? 0xfde047 : 0x000000);
    entry.mat.emissiveIntensity = isNightOrDusk ? 0.35 + lightLevel * 1.45 : 0.0;
  }
  state.campusCtrl?.setNightGlow(isNightOrDusk);
}

function densityToColor(wm2, isOverload) {
  if (isOverload) return new THREE.Color(0xef4444);
  const ratio = Math.max(0, Math.min(1, wm2 / OVERLOAD_THRESHOLD_WM2));
  const c = new THREE.Color();
  if (ratio < 0.5) {
    c.lerpColors(new THREE.Color(0x10b981), new THREE.Color(0xeab308), ratio * 2);
  } else {
    c.lerpColors(new THREE.Color(0xeab308), new THREE.Color(0xf97316), (ratio - 0.5) * 2);
  }
  return c;
}

function applyXrayMode() {
  for (const m of state.archMeshes) {
    m.material = state.xrayMode ? xrayArchMat : state.archOrigMats.get(m);
    m.castShadow = !state.xrayMode;
    m.receiveShadow = !state.xrayMode;
  }
  for (const edge of state.archEdges) {
    edge.visible = state.xrayMode && state.layerVisible.architecture;
  }
  update3DLabelVisibility();
}

function applyVisibilityAndExplode() {
  state.storeyNodes.forEach((stNode, idx) => {
    const gid = stNode.userData.globalId;
    const isVisible = state.isolatedStoreyGid
      ? gid === state.isolatedStoreyGid
      : state.storeyVisible.get(gid) !== false;
    stNode.visible = isVisible;
    const baseY = state.storeyBaseY.get(gid) ?? 0;
    stNode.position.y = baseY + idx * state.explodeFactor;

    stNode.traverse((child) => {
      if (child === stNode) return;
      const layer = child.userData?.layer;
      if (layer && layer in state.layerVisible) {
        child.visible = state.layerVisible[layer];
      }
    });
  });
  for (const edge of state.archEdges) {
    edge.visible = state.xrayMode && state.layerVisible.architecture;
  }
  landscapeGroup.visible = state.landscapeVisible;
  update3DLabelVisibility();
}

function updateRoomVisuals() {
  if (!state.sim) return;
  const h0 = Math.floor(((state.totalMinutes % 1440) + 1440) % 1440 / 60);
  const h1 = (h0 + 1) % 24;
  const frac = (state.totalMinutes % 60) / 60;
  const isBase = state.scenario === 'base';

  for (const mesh of state.spaceMeshes) {
    const gid = mesh.userData.globalId;
    const mat = mesh.material;
    const isSel = gid === state.selectedGid;
    const arr = state.sim.roomStates.get(gid);
    const s0 = arr?.[h0];
    const s1 = arr?.[h1];

    if (state.heatmapMode && s0 && s1) {
      const wm2 = isBase
        ? s0.baseWm2 + (s1.baseWm2 - s0.baseWm2) * frac
        : s0.optWm2 + (s1.optWm2 - s0.optWm2) * frac;
      const overload = isBase ? s0.overloadBase : s0.overloadOpt;
      mat.color.copy(densityToColor(wm2, overload));
      mat.emissive.setHex(overload ? 0xdc2626 : isSel ? 0x78350f : 0x000000);
      mat.emissiveIntensity = overload ? 0.9 : isSel ? 0.8 : 0.0;
      mat.opacity = isSel ? 0.68 : overload ? 0.62 : 0.34;
      mesh.userData.isOverloaded = overload;
    } else {
      mat.color.setHex(isSel ? 0xf59e0b : 0x289ee8);
      mat.emissive.setHex(isSel ? 0x78350f : 0x000000);
      mat.emissiveIntensity = isSel ? 0.8 : 0.0;
      mat.opacity = isSel ? 0.62 : 0.18;
      mesh.userData.isOverloaded = false;
    }
  }
}

function updateBemsUI() {
  if (!state.sim) return;
  const hhmm = formatHHMM(state.totalMinutes);
  document.getElementById('minute-slider').value = String(Math.round(state.totalMinutes));
  document.getElementById('time-picker').value = hhmm;

  const snap = interpolateBuildingAtMinute(state.sim, state.totalMinutes, state.scenario);
  state.currentSnap = snap;
  document.getElementById('kpi-load').textContent = `${snap.loadKW.toFixed(1)} kW`;
  document.getElementById('kpi-pv').textContent = `${snap.pvKW.toFixed(1)} kW`;
  document.getElementById('kpi-grid').textContent =
    snap.gridKW >= 0 ? `${snap.gridKW.toFixed(1)} kW` : `Dư ${Math.abs(snap.gridKW).toFixed(1)} kW`;
  document.getElementById('kpi-kwh').textContent =
    `${state.sim.summary.optKWh.toFixed(0)} / ${state.sim.summary.baseKWh.toFixed(0)} (-${state.sim.summary.savingsPct}%)`;

  const alertPill = document.getElementById('alert-pill');
  if (snap.alerts.length > 0) {
    alertPill.textContent = `${snap.alerts.length} phòng quá tải`;
    alertPill.classList.remove('hidden');
  } else {
    alertPill.classList.add('hidden');
  }

  const alertSet = new Set(snap.alerts.map((a) => a.globalId));
  document.querySelectorAll('#room-list .room-btn').forEach((btn) => {
    btn.classList.toggle('alert', alertSet.has(btn.dataset.gid));
  });

  pvFlowGroup.visible = state.pvFlowVisible && snap.pvKW > 0.2 && state.explodeFactor === 0 && !state.isolatedStoreyGid;

  updateCelestialAndSky(state.totalMinutes);
  renderChartSVG(snap);
  updateRoomVisuals();
  syncAlert3DLabels(snap.alerts);
  update3DLabelVisibility();
  if (state.selectedGid) refreshInspector(state.selectedGid);
}

function renderChartSVG(snap) {
  const svg = document.getElementById('load-chart');
  const hrs = state.sim.hours;
  const W = 520;
  const H = 128;
  const padL = 32;
  const padR = 10;
  const padT = 10;
  const padB = 20;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxY = Math.max(85, ...hrs.map((x) => Math.max(x.baseLoadKW, x.pvKW))) * 1.08;
  const xAt = (hFloat) => padL + (hFloat / 23) * plotW;
  const yAt = (v) => padT + plotH - (v / maxY) * plotH;

  const poly = (getter) => hrs.map((d, i) => `${xAt(i).toFixed(1)},${yAt(getter(d)).toFixed(1)}`).join(' ');
  const curX = xAt(Math.min(23, snap.hourFloat)).toFixed(1);

  const gridLines = [0, 25, 50, 75].map((val) => {
    const y = yAt(val).toFixed(1);
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#1e293b" stroke-width="1"/>
            <text x="${padL - 4}" y="${+y + 3}" text-anchor="end" fill="#64748b" font-size="9">${val}</text>`;
  }).join('');

  const xTicks = [0, 6, 12, 18, 23].map((h) => {
    const x = xAt(h).toFixed(1);
    return `<text x="${x}" y="${H - 5}" text-anchor="middle" fill="#64748b" font-size="9">${String(h).padStart(2, '0')}h</text>`;
  }).join('');

  svg.innerHTML = `
    ${gridLines}
    ${xTicks}
    <polyline fill="none" stroke="#f97316" stroke-width="2" points="${poly((d) => d.baseLoadKW)}" />
    <polyline fill="none" stroke="#38bdf8" stroke-width="2.2" points="${poly((d) => d.optLoadKW)}" />
    <polyline fill="none" stroke="#facc15" stroke-width="1.8" stroke-dasharray="4 3" points="${poly((d) => d.pvKW)}" />
    <line x1="${curX}" y1="${padT}" x2="${curX}" y2="${H - padB}" stroke="#e2e8f0" stroke-width="1.3" stroke-dasharray="2 2" />
    <circle cx="${curX}" cy="${yAt(snap.loadKW).toFixed(1)}" r="3.6" fill="#fff" stroke="#38bdf8" stroke-width="2" />
  `;
}

function refreshInspector(gid) {
  const space = state.metadata.spaces.find((s) => s.globalId === gid);
  if (!space) return;
  const el = space.electrical || {};
  const h0 = Math.floor(((state.totalMinutes % 1440) + 1440) % 1440 / 60);
  const h1 = (h0 + 1) % 24;
  const frac = (state.totalMinutes % 60) / 60;
  const arr = state.sim?.roomStates.get(gid);
  const s0 = arr?.[h0];
  const s1 = arr?.[h1];
  const isBase = state.scenario === 'base';

  document.getElementById('insp-storey').textContent = space.storeyName;
  document.getElementById('insp-title').textContent = space.longName ? `${space.name} — ${space.longName}` : space.name;

  const banner = document.getElementById('insp-sim-banner');
  if (s0 && s1) {
    const kw = isBase ? s0.baseKW + (s1.baseKW - s0.baseKW) * frac : s0.optKW + (s1.optKW - s0.optKW) * frac;
    const wm2 = isBase ? s0.baseWm2 + (s1.baseWm2 - s0.baseWm2) * frac : s0.optWm2 + (s1.optWm2 - s0.optWm2) * frac;
    const ov = isBase ? s0.overloadBase : s0.overloadOpt;
    banner.textContent = `${formatHHMM(state.totalMinutes)} (${isBase ? 'Cơ sở' : 'Tối ưu'}): ${kw.toFixed(2)} kW · ${wm2.toFixed(1)} W/m² ${ov ? '⚠ CẢNH BÁO QUÁ TẢI' : '· Bình thường'}`;
    banner.classList.toggle('overload', ov);
  }

  document.getElementById('insp-light').textContent = `${el.lightingCount || 0} bộ (${el.lightingPowerW || 0} W)`;
  document.getElementById('insp-fan').textContent = `${el.fanCount || 0} cái (${el.fanPowerW || 0} W)`;
  document.getElementById('insp-outlet').textContent = `${el.outletCount || 0} bộ (${el.outletPowerW || 0} W)`;
  document.getElementById('insp-sw-db').textContent = `${el.switchCount || 0} công tắc · Tủ: ${el.panelNames?.length ? el.panelNames.join(', ') : 'Cấp từ tủ tầng'}`;
  document.getElementById('insp-total-w').textContent = `${el.totalInstalledW || 0} W (${el.installedDensityWm2 || 0} W/m²)`;
  document.getElementById('insp-geom').textContent =
    `${space.areaM2 != null ? `${space.areaM2.toFixed(2)} m²` : '--'} · ${space.volumeM3 != null ? `${space.volumeM3.toFixed(1)} m³` : '--'}`;
  document.getElementById('insp-func').textContent = space.function || '--';
  document.getElementById('insp-gid').textContent = space.globalId;
  document.getElementById('insp-src').textContent = space.source;
}

function selectCampusBuilding(buildingId, focusCamera = true) {
  const b = CAMPUS_BUILDINGS_DATA.find((item) => item.id === buildingId);
  if (!b) return;
  selectSpace(null);
  state.selectedBuildingId = buildingId;
  state.campusCtrl?.highlightBuilding(buildingId);
  document.querySelectorAll('#campus-list .room-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.buildingId === buildingId);
  });

  if (focusCamera) {
    const [cx, cy, cz] = b.center;
    const [ox, oy, oz] = b.camOffset || [28, 22, 30];
    animateCameraTo(new THREE.Vector3(cx + ox, cy + oy, cz + oz), new THREE.Vector3(cx, cy, cz));
  }

  document.getElementById('insp-storey').textContent = 'Tổng thể khuôn viên CTUT';
  document.getElementById('insp-title').textContent = b.name;
  const banner = document.getElementById('insp-sim-banner');
  banner.textContent = b.floors;
  banner.classList.remove('overload');

  document.getElementById('insp-room-dl').classList.add('hidden');
  const campusBody = document.getElementById('insp-campus-body');
  campusBody.classList.remove('hidden');
  campusBody.innerHTML = `<p><strong>Mã khu:</strong> ${b.code}</p><p><strong>Chức năng chính:</strong> ${b.role}</p>`;
  document.getElementById('inspector-card').classList.remove('hidden');
}

function selectSpace(gid, focusCamera = false) {
  if (state.selectedEdgeHelper) {
    state.selectedEdgeHelper.parent?.remove(state.selectedEdgeHelper);
    state.selectedEdgeHelper.geometry.dispose();
    state.selectedEdgeHelper = null;
  }

  state.selectedGid = gid;
  state.selectedBuildingId = null;
  state.campusCtrl?.highlightBuilding(null);
  document.querySelectorAll('#campus-list .room-btn').forEach((btn) => btn.classList.remove('active'));
  document.querySelectorAll('#room-list .room-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.gid === gid);
  });

  const card = document.getElementById('inspector-card');
  if (!gid || !state.metadata) {
    card.classList.add('hidden');
    updateRoomVisuals();
    return;
  }
  document.getElementById('insp-campus-body').classList.add('hidden');
  document.getElementById('insp-room-dl').classList.remove('hidden');

  const mesh = state.spaceByGid.get(gid);
  if (mesh) {
    const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, 25);
    const edgeLine = new THREE.LineSegments(edgeGeo, selectedEdgeMat);
    mesh.add(edgeLine);
    state.selectedEdgeHelper = edgeLine;

    if (focusCamera) {
      const box = new THREE.Box3().setFromObject(mesh);
      const center = box.getCenter(new THREE.Vector3());
      const sz = box.getSize(new THREE.Vector3()).length();
      animateCameraTo(
        new THREE.Vector3(center.x + Math.max(8, sz * 0.9), center.y + Math.max(5, sz * 0.55), center.z + Math.max(9, sz * 0.95)),
        center
      );
    }
  }

  refreshInspector(gid);
  card.classList.remove('hidden');
  updateRoomVisuals();
}

function renderStoreyUI(storeys) {
  const wrap = document.getElementById('storey-list');
  wrap.innerHTML = '';
  for (const st of storeys) {
    state.storeyVisible.set(st.globalId, true);
    const kw = st.installedPowerKW?.total ?? 0;
    const pv = st.deviceCounts?.IfcSolarDevice ? `${st.deviceCounts.IfcSolarDevice} PV` : `${kw.toFixed(1)} kW`;
    const row = document.createElement('div');
    row.className = 'storey-item';
    row.innerHTML = `
      <label>
        <input type="checkbox" data-storey="${st.globalId}" checked />
        <span class="st-name" title="${st.name}">${st.name}</span>
      </label>
      <span class="st-meta">${pv}</span>
      <button type="button" class="btn-iso" data-iso="${st.globalId}" title="Cô lập tầng này">Soi</button>
    `;
    row.querySelector('input').addEventListener('change', (e) => {
      state.isolatedStoreyGid = null;
      document.querySelectorAll('.btn-iso').forEach((b) => b.classList.remove('active'));
      state.storeyVisible.set(st.globalId, e.target.checked);
      applyVisibilityAndExplode();
      updateBemsUI();
    });
    row.querySelector('.btn-iso').addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const isSame = state.isolatedStoreyGid === st.globalId;
      state.isolatedStoreyGid = isSame ? null : st.globalId;
      document.querySelectorAll('.btn-iso').forEach((b) => b.classList.toggle('active', b === btn && !isSame));
      applyVisibilityAndExplode();
      updateBemsUI();
    });
    wrap.appendChild(row);
  }
}

function renderRoomList(filterText = '') {
  const wrap = document.getElementById('room-list');
  const q = filterText.trim().toLowerCase();
  const spaces = state.metadata.spaces.filter((sp) => {
    if (!q) return true;
    return `${sp.name} ${sp.longName} ${sp.number} ${sp.function} ${sp.storeyName} ${sp.globalId}`
      .toLowerCase()
      .includes(q);
  });

  document.getElementById('room-count').textContent = `${spaces.length}/${state.metadata.spaces.length}`;
  wrap.innerHTML = '';
  for (const sp of spaces) {
    const el = sp.electrical || {};
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'room-btn' + (sp.globalId === state.selectedGid ? ' active' : '');
    btn.dataset.gid = sp.globalId;
    btn.innerHTML = `
      <div class="r-main">
        <div class="r-title">${sp.number ? `[${sp.number}] ` : ''}${sp.name}</div>
        <div class="r-sub">${sp.storeyName} · ${el.lightingCount || 0}Đ/${el.fanCount || 0}Q/${el.outletCount || 0}Ô</div>
      </div>
      <div class="r-area">${((el.totalInstalledW || 0) / 1000).toFixed(2)} kW<br><span style="color:#94a3b8">${sp.areaM2 != null ? `${sp.areaM2.toFixed(0)} m²` : ''}</span></div>
    `;
    btn.addEventListener('click', () => {
      state.isolatedStoreyGid = null;
      document.querySelectorAll('.btn-iso').forEach((b) => b.classList.remove('active'));
      state.storeyVisible.set(sp.storeyGlobalId, true);
      const cb = document.querySelector(`input[data-storey="${sp.storeyGlobalId}"]`);
      if (cb) cb.checked = true;
      applyVisibilityAndExplode();
      selectSpace(sp.globalId, true);
      updateBemsUI();
    });
    wrap.appendChild(btn);
  }
}

function renderCampusList() {
  const wrap = document.getElementById('campus-list');
  document.getElementById('campus-count').textContent = `${CAMPUS_BUILDINGS_DATA.length}`;
  wrap.innerHTML = '';
  for (const b of CAMPUS_BUILDINGS_DATA) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'room-btn';
    btn.dataset.buildingId = b.id;
    btn.innerHTML = `
      <div class="r-main">
        <div class="r-title">${b.isHero ? '★ ' : ''}${b.code}</div>
        <div class="r-sub">${b.floors}</div>
      </div>
      <div class="r-area">${b.isHero ? 'IFC4' : `~${b.heightM}m`}</div>
    `;
    btn.addEventListener('click', () => selectCampusBuilding(b.id, true));
    wrap.appendChild(btn);
  }
}

function renderPanelList(panels) {
  const wrap = document.getElementById('panel-list');
  wrap.innerHTML = '';
  for (const p of panels) {
    const div = document.createElement('button');
    div.type = 'button';
    div.className = 'room-btn';
    div.innerHTML = `
      <div class="r-main">
        <div class="r-title">${p.name} (${p.tag})</div>
        <div class="r-sub">${p.storeyName} · ${p.voltageV}V / ${p.mainsA}A / PF ${p.powerFactor} / ${p.ipCode}</div>
      </div>
      <div class="r-area">${p.totalConnectedPowerKW.toFixed(2)} kW<br><span style="color:#94a3b8">DF ${p.demandFactor}</span></div>
    `;
    div.addEventListener('click', () => {
      state.isolatedStoreyGid = p.storeyGlobalId;
      document.querySelectorAll('.btn-iso').forEach((b) => b.classList.toggle('active', b.dataset.iso === p.storeyGlobalId));
      applyVisibilityAndExplode();
      updateBemsUI();
    });
    wrap.appendChild(div);
  }
}

function setRealtimeMode(enabled) {
  state.realtimeMode = enabled;
  document.getElementById('btn-realtime').classList.toggle('btn-accent', enabled);
  if (enabled) {
    stopPlaying();
    state.totalMinutes = getSystemMinutes();
    updateBemsUI();
  }
}

function stopPlaying() {
  state.playing = false;
  document.getElementById('btn-play').textContent = '▶ Tua 24h';
  if (state.playTimer) {
    clearInterval(state.playTimer);
    state.playTimer = null;
  }
}

function handleResize() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (!w || !h) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  labelRenderer.setSize(w, h);
}

// Raycast room picking
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

renderer.domElement.addEventListener('pointerup', (e) => {
  const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
  if (moved > 5 || !state.layerVisible.spaces) return;

  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(pointer, camera);
  const visibleSpaces = state.layerVisible.spaces
    ? state.spaceMeshes.filter((m) => {
        let cur = m;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      })
    : [];
  const hits = raycaster.intersectObjects(visibleSpaces, false);
  if (hits.length > 0) {
    selectSpace(hits[0].object.userData.globalId, false);
    return;
  }
  if (state.landscapeVisible && state.campusCtrl?.pickableObjects?.length) {
    const campusHits = raycaster.intersectObjects(state.campusCtrl.pickableObjects, false);
    if (campusHits.length > 0) {
      const bId = campusHits[0].object.userData?.buildingId;
      if (bId) selectCampusBuilding(bId, false);
    }
  }
});

// UI events
document.getElementById('btn-toggle-sidebar').addEventListener('click', (e) => {
  const shell = document.getElementById('app-shell');
  const collapsed = shell.classList.toggle('collapsed');
  e.currentTarget.textContent = collapsed ? '◨ Mở bảng' : '◧ Thu gọn';
  setTimeout(handleResize, 20);
});

document.getElementById('btn-autorotate').addEventListener('click', (e) => {
  controls.autoRotate = !controls.autoRotate;
  e.currentTarget.classList.toggle('btn-accent', controls.autoRotate);
});

document.getElementById('toggle-xray').addEventListener('change', (e) => {
  state.xrayMode = e.target.checked;
  applyXrayMode();
});

document.getElementById('toggle-landscape').addEventListener('change', (e) => {
  state.landscapeVisible = e.target.checked;
  landscapeGroup.visible = state.landscapeVisible;
  update3DLabelVisibility();
});

document.getElementById('toggle-pvflow').addEventListener('change', (e) => {
  state.pvFlowVisible = e.target.checked;
  updateBemsUI();
});

document.getElementById('toggle-labels').addEventListener('change', (e) => {
  state.labelsVisible = e.target.checked;
  updateBemsUI();
});

document.querySelectorAll('input[data-layer]').forEach((cb) => {
  cb.addEventListener('change', (e) => {
    state.layerVisible[e.target.dataset.layer] = e.target.checked;
    applyVisibilityAndExplode();
  });
});

document.getElementById('explode-slider').addEventListener('input', (e) => {
  state.explodeFactor = parseFloat(e.target.value);
  document.getElementById('explode-val').textContent = `${state.explodeFactor.toFixed(1)} m`;
  applyVisibilityAndExplode();
  updateBemsUI();
});

document.getElementById('btn-show-all').addEventListener('click', () => {
  state.isolatedStoreyGid = null;
  document.querySelectorAll('.btn-iso').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('input[data-storey]').forEach((cb) => {
    cb.checked = true;
    state.storeyVisible.set(cb.dataset.storey, true);
  });
  applyVisibilityAndExplode();
  updateBemsUI();
});

document.getElementById('btn-hide-all').addEventListener('click', () => {
  state.isolatedStoreyGid = null;
  document.querySelectorAll('.btn-iso').forEach((b) => b.classList.remove('active'));
  document.querySelectorAll('input[data-storey]').forEach((cb) => {
    cb.checked = false;
    state.storeyVisible.set(cb.dataset.storey, false);
  });
  applyVisibilityAndExplode();
  updateBemsUI();
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b === btn));
    document.getElementById('tab-campus').classList.toggle('hidden', target !== 'campus');
    document.getElementById('tab-rooms').classList.toggle('hidden', target !== 'rooms');
    document.getElementById('tab-panels').classList.toggle('hidden', target !== 'panels');
  });
});

document.getElementById('room-search').addEventListener('input', (e) => renderRoomList(e.target.value));
document.getElementById('insp-close').addEventListener('click', () => {
  selectSpace(null);
  state.selectedBuildingId = null;
  state.campusCtrl?.highlightBuilding(null);
  document.querySelectorAll('#campus-list .room-btn').forEach((b) => b.classList.remove('active'));
});
document.getElementById('view-campus').addEventListener('click', () => setCameraView('campus'));
document.getElementById('view-iso').addEventListener('click', () => setCameraView('iso'));
document.getElementById('view-mep').addEventListener('click', () => {
  if (!state.xrayMode) {
    state.xrayMode = true;
    document.getElementById('toggle-xray').checked = true;
    applyXrayMode();
  }
  setCameraView('mep');
});
document.getElementById('view-top').addEventListener('click', () => setCameraView('top'));
document.getElementById('view-front').addEventListener('click', () => setCameraView('front'));
document.getElementById('view-reset').addEventListener('click', () => {
  state.explodeFactor = 0;
  state.isolatedStoreyGid = null;
  state.xrayMode = false;
  document.getElementById('toggle-xray').checked = false;
  applyXrayMode();
  controls.autoRotate = false;
  document.getElementById('btn-autorotate').classList.remove('btn-accent');
  document.querySelectorAll('.btn-iso').forEach((b) => b.classList.remove('active'));
  document.getElementById('explode-slider').value = '0';
  document.getElementById('explode-val').textContent = '0.0 m';
  applyVisibilityAndExplode();
  updateBemsUI();
  setCameraView('campus');
});

document.getElementById('btn-realtime').addEventListener('click', () => {
  setRealtimeMode(true);
});

document.getElementById('minute-slider').addEventListener('input', (e) => {
  setRealtimeMode(false);
  stopPlaying();
  state.totalMinutes = parseInt(e.target.value, 10);
  updateBemsUI();
});

document.getElementById('time-picker').addEventListener('change', (e) => {
  if (!e.target.value) return;
  const [hh, mm] = e.target.value.split(':').map((n) => parseInt(n, 10));
  if (!Number.isNaN(hh) && !Number.isNaN(mm)) {
    setRealtimeMode(false);
    stopPlaying();
    state.totalMinutes = hh * 60 + mm;
    updateBemsUI();
  }
});

document.querySelectorAll('input[name="scenario"]').forEach((r) => {
  r.addEventListener('change', (e) => {
    state.scenario = e.target.value;
    updateBemsUI();
  });
});

document.getElementById('toggle-heatmap').addEventListener('change', (e) => {
  state.heatmapMode = e.target.checked;
  document.getElementById('heatmap-legend').classList.toggle('hidden', !state.heatmapMode);
  updateRoomVisuals();
});

document.getElementById('toggle-overload').addEventListener('change', (e) => {
  state.injectOverload = e.target.checked;
  state.sim = simulateBuilding24h(state.metadata, { injectOverload: state.injectOverload });
  updateBemsUI();
});

document.getElementById('btn-play').addEventListener('click', () => {
  if (state.playing) {
    stopPlaying();
    return;
  }
  setRealtimeMode(false);
  state.playing = true;
  document.getElementById('btn-play').textContent = '⏸ Tạm dừng';
  state.playTimer = setInterval(() => {
    state.totalMinutes = (state.totalMinutes + 15) % 1440;
    updateBemsUI();
  }, 160);
});

window.addEventListener('resize', handleResize);

setInterval(() => {
  if (state.realtimeMode && state.sim) {
    const sysMin = getSystemMinutes();
    if (sysMin !== state.totalMinutes) {
      state.totalMinutes = sysMin;
      updateBemsUI();
    }
  }
}, 5000);

let frameCount = 0;
let lastFpsTime = performance.now();
let prevTime = performance.now();

function animate() {
  requestAnimationFrame(animate);
  const now = performance.now();
  const dt = Math.min(0.05, (now - prevTime) / 1000);
  prevTime = now;

  if (state.camAnim) {
    state.camAnim.t = Math.min(1, state.camAnim.t + 0.08);
    const k = 1 - Math.pow(1 - state.camAnim.t, 3);
    camera.position.lerpVectors(state.camAnim.startPos, state.camAnim.endPos, k);
    controls.target.lerpVectors(state.camAnim.startLook, state.camAnim.endLook, k);
    if (state.camAnim.t >= 1) state.camAnim = null;
  }

  // Animate PV energy flow beads proportionally to active kW
  if (pvFlowGroup.visible && pvFlowState.curve && pvFlowState.beads) {
    const pvRatio = Math.max(0.15, (state.currentSnap?.pvKW || 0) / 60);
    const speed = 0.09 + pvRatio * 0.22;
    const pos = new THREE.Vector3();
    for (let i = 0; i < pvFlowState.beadCount; i++) {
      pvFlowState.tOffsets[i] = (pvFlowState.tOffsets[i] + dt * speed) % 1;
      pvFlowState.curve.getPointAt(pvFlowState.tOffsets[i], pos);
      pvFlowState.dummy.position.copy(pos);
      const s = 0.7 + pvRatio * 0.5;
      pvFlowState.dummy.scale.set(s, s, s);
      pvFlowState.dummy.updateMatrix();
      pvFlowState.beads.setMatrixAt(i, pvFlowState.dummy.matrix);
    }
    pvFlowState.beads.instanceMatrix.needsUpdate = true;
  }

  // Pulse overloaded room emissive intensity
  const pulse = 0.45 + 0.65 * (0.5 + 0.5 * Math.sin(now * 0.007));
  for (const mesh of state.spaceMeshes) {
    if (mesh.userData.isOverloaded) {
      mesh.material.emissiveIntensity = pulse;
    }
  }

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);

  frameCount++;
  if (now - lastFpsTime >= 500) {
    const fps = Math.round((frameCount * 1000) / (now - lastFpsTime));
    document.getElementById('hud-fps').textContent = `${fps}`;
    document.getElementById('hud-tris').textContent = renderer.info.render.triangles.toLocaleString('vi-VN');
    frameCount = 0;
    lastFpsTime = now;
  }
}

async function init() {
  const t0 = performance.now();
  const metaRes = await fetch('./data/building_metadata.json');
  state.metadata = await metaRes.json();
  state.sim = simulateBuilding24h(state.metadata, { injectOverload: false });

  const p = state.metadata.project;
  document.getElementById('project-title').textContent = 'Toàn trường CTUT — Tòa nhà C 3D';
  document.getElementById('project-subtitle').textContent =
    `10 khu khuôn viên + IFC4 Tòa nhà C (${p.mappedDevicesToSpaces} thiết bị · ${(p.glbBytes / 1048576).toFixed(2)} MB)`;
  document.getElementById('hud-installed').textContent = `${p.installedLoadKW.total.toFixed(2)} kW`;
  document.getElementById('hud-glb').textContent = `${(p.glbBytes / 1048576).toFixed(2)} MB`;
  document.getElementById('pv-badge').textContent = `${state.metadata.solar.totalCapacityKWp} kWp PV`;

  renderCampusList();
  renderStoreyUI(state.metadata.storeys);
  renderRoomList();
  renderPanelList(state.metadata.panels);

  const loader = new GLTFLoader();
  loader.load(
    './data/building_6F.glb',
    (gltf) => {
      state.buildingRoot = gltf.scene;
      scene.add(gltf.scene);

      gltf.scene.traverse((obj) => {
        if (obj.userData?.kind === 'storey') {
          state.storeyNodes.push(obj);
          state.storeyBaseY.set(obj.userData.globalId, obj.position.y);
        }

        const layer = obj.userData?.layer;
        if (obj.userData?.kind === 'layer_batch' && layer === 'architecture') {
          obj.traverse((child) => {
            if (child.isMesh) {
              state.archMeshes.push(child);
              state.archOrigMats.set(child, child.material);
              const eg = new THREE.EdgesGeometry(child.geometry, 35);
              const line = new THREE.LineSegments(eg, archEdgeMat);
              child.add(line);
              state.archEdges.push(line);
            }
          });
        }

        if (obj.userData?.kind === 'layer_batch' && layer === 'mep_devices') {
          const stGid = obj.userData.storeyGlobalId;
          obj.traverse((child) => {
            if (child.isMesh && child.material?.color) {
              const c = child.material.color;
              // Detect yellow light fixture material (r~1.0, g~0.9, b~0.3)
              if (c.r > 0.85 && c.g > 0.72 && c.b < 0.45) {
                child.material = child.material.clone();
                state.lightFixtureMats.push({ mat: child.material, storeyGlobalId: stGid });
              }
            }
          });
        }

        if (obj.isMesh && obj.userData?.kind === 'space') {
          obj.material = new THREE.MeshStandardMaterial({
            color: 0x289ee8,
            transparent: true,
            opacity: 0.25,
            roughness: 0.35,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          state.spaceMeshes.push(obj);
          state.spaceByGid.set(obj.userData.globalId, obj);
          const sBox = new THREE.Box3().setFromObject(obj);
          state.spaceCenters.set(obj.userData.globalId, sBox.getCenter(new THREE.Vector3()));
        }
      });

      const elevMap = new Map(state.metadata.storeys.map((s) => [s.globalId, s.elevationM]));
      state.storeyNodes.sort((a, b) => (elevMap.get(a.userData.globalId) ?? 0) - (elevMap.get(b.userData.globalId) ?? 0));

      const box = new THREE.Box3().setFromObject(gltf.scene);
      state.center = box.getCenter(new THREE.Vector3());
      state.radius = box.getBoundingSphere(new THREE.Sphere()).radius;
      groundPlane.position.set(state.campusCenter.x, box.min.y - 0.05, state.campusCenter.z);
      grid.position.set(state.campusCenter.x, box.min.y - 0.02, state.campusCenter.z);

      state.campusCtrl = buildCampusEnvironment(box.min.y - 0.02);
      landscapeGroup.add(state.campusCtrl.campusGroup);
      buildPvEnergyFlow(state.metadata.solar?.centerGL, state.metadata.panels);
      buildStatic3DLabels();

      applyXrayMode();
      applyVisibilityAndExplode();
      updateBemsUI();

      camera.position.set(-18, 62, 68);
      controls.target.set(-3, 5, -36);
      controls.update();

      const loadSec = ((performance.now() - t0) / 1000).toFixed(2);
      document.getElementById('hud-load').textContent = `${loadSec}s`;
      loadingOverlay.classList.add('hidden');
    },
    (xhr) => {
      if (xhr.total) {
        const pct = Math.round((xhr.loaded / xhr.total) * 100);
        loadingText.textContent = `Đang nạp mô hình MEP & Điện (${pct}%)...`;
      }
    },
    (err) => {
      loadingText.textContent = `Lỗi tải GLB: ${err.message || err}`;
    }
  );
}

animate();
init();
