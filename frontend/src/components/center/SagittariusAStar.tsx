import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import type { GraphResponse, GraphNode } from '../../types';
import { Play, Pause, RotateCcw, Search, Orbit, Network, Sliders, Tag, Plus, Minus } from 'lucide-react';

interface SagittariusProps {
  graphData: GraphResponse | null;
  onSelectNote: (noteId: string) => void;
  selectedNoteId?: string | null;
  searchFilter?: string;
}

const CLUSTER_COLORS: Record<string, number> = {
  'AI & Agents': 0x00f0ff,     // Electric Cyan
  'Finance': 0xfbbf24,         // Gold / Amber
  'Security': 0x10b981,        // Emerald Green
  'Architecture': 0xa855f7,    // Neon Purple
  'Infrastructure': 0xf43f5e,  // Cyber Rose / Red
  'System': 0x3b82f6,          // Deep Blue
  'General': 0x94a3b8,         // Silver / Slate
};

// Shaders for Relativistic Sagittarius A* Supermassive Black Hole & Corona
const eventHorizonVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const coreFragmentShader = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = clamp(1.0 - abs(dot(viewDir, vNormal)), 0.0, 1.0);
    float facing = max(0.0, dot(viewDir, vNormal));

    vec3 p = vPosition * 2.5;
    float t = uTime * 1.6;
    float w1 = sin(p.x * 2.2 + t) * cos(p.y * 2.2 - t * 0.9);
    float w2 = sin(p.y * 3.0 - t * 1.1) * cos(p.z * 3.0 + t * 0.8);
    float w3 = sin(p.z * 2.6 + t * 1.0) * sin(p.x * 2.6 - t * 1.2);
    float turbulence = clamp((w1 + w2 + w3) * 0.35 + 0.5, 0.0, 1.0);

    float doppler = clamp((vPosition.x + 1.9) / 3.8, 0.0, 1.0);

    vec3 singularityEye = vec3(0.02, 0.01, 0.05);
    vec3 fieryAmber = vec3(1.0, 0.42, 0.02);
    vec3 electricCyan = vec3(0.0, 0.95, 1.0);
    vec3 incandescentPeak = vec3(1.0, 0.98, 0.92);

    vec3 plasmaMix = mix(fieryAmber, electricCyan, doppler);
    plasmaMix = mix(plasmaMix, incandescentPeak, pow(turbulence, 3.0) * 0.65);

    float latitudeFilaments = sin(vPosition.y * 14.0 + uTime * 3.5) * 0.5 + 0.5;
    float longitudeWaves = cos(vPosition.x * 7.0 - uTime * 2.2) * 0.5 + 0.5;
    float quantumGrid = latitudeFilaments * longitudeWaves;

    float shadowMask = clamp(1.0 - pow(facing, 1.6), 0.0, 1.0);
    vec3 finalSurface = mix(singularityEye, plasmaMix, shadowMask * 0.82 + turbulence * 0.38);
    finalSurface += electricCyan * quantumGrid * 0.28;
    finalSurface += incandescentPeak * pow(fresnel, 2.2) * 0.85;

    gl_FragColor = vec4(finalSurface, 1.0);
  }
`;

const eventHorizonFragmentShader = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = clamp(1.0 - abs(dot(viewDir, vNormal)), 0.0, 1.0);
    float rim = pow(fresnel, 2.0);

    float doppler = clamp((vPosition.x + 2.0) / 4.0, 0.0, 1.0);
    vec3 colorCyan = vec3(0.0, 0.94, 1.0);
    vec3 colorAmber = vec3(1.0, 0.46, 0.02);
    vec3 colorWhite = vec3(1.0, 0.98, 0.92);

    vec3 baseColor = mix(colorAmber, colorCyan, doppler);
    baseColor = mix(baseColor, colorWhite, pow(fresnel, 3.2));

    float pulse = 0.85 + 0.15 * sin(uTime * 3.5 + vPosition.y * 3.0);
    float surfaceEnergy = 0.32 + 0.2 * sin(uTime * 2.8 + vPosition.x * 3.5);
    float alpha = clamp(rim * 0.85 + surfaceEnergy * 0.35, 0.0, 1.0) * pulse * 0.95;

    gl_FragColor = vec4(baseColor, alpha);
  }
`;

const polarJetVertexShader = `
  varying vec3 vPosition;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const polarJetFragmentShader = `
  uniform float uTime;
  varying vec3 vPosition;
  varying vec2 vUv;

  void main() {
    float len = abs(vPosition.y);
    float fade = clamp(1.0 - (len / 14.0), 0.0, 1.0);
    float pulse = 0.75 + 0.25 * sin(uTime * 5.0 - len * 1.2);
    vec3 jetColor = mix(vec3(0.0, 0.94, 1.0), vec3(1.0, 0.85, 0.4), sin(len * 0.5 + uTime) * 0.5 + 0.5);
    float edge = clamp(1.0 - abs(vUv.x - 0.5) * 2.0, 0.0, 1.0);
    float alpha = fade * pulse * edge * 0.55;
    gl_FragColor = vec4(jetColor, alpha);
  }
`;

// Procedural Planet Texture Generator with Memory Caching
const planetTextureCache = new Map<string, THREE.CanvasTexture>();

function createPlanetTexture(cluster: string, seed: string): THREE.CanvasTexture {
  const cacheKey = `${cluster}_${seed.slice(0, 6)}`;
  if (planetTextureCache.has(cacheKey)) {
    return planetTextureCache.get(cacheKey)!;
  }

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h << 5) - h + seed.charCodeAt(i);
    h |= 0;
  }
  const absH = Math.abs(h);

  // Base Gradient based on Planet Theme
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  if (cluster === 'AI & Agents') {
    grad.addColorStop(0, '#041d33');
    grad.addColorStop(0.5, '#004c6d');
    grad.addColorStop(1, '#02182b');
  } else if (cluster === 'Finance') {
    grad.addColorStop(0, '#382103');
    grad.addColorStop(0.5, '#8c5309');
    grad.addColorStop(1, '#2b1702');
  } else if (cluster === 'Security') {
    grad.addColorStop(0, '#042718');
    grad.addColorStop(0.5, '#065f46');
    grad.addColorStop(1, '#021f14');
  } else if (cluster === 'Architecture') {
    grad.addColorStop(0, '#240b3b');
    grad.addColorStop(0.5, '#581c87');
    grad.addColorStop(1, '#1a062d');
  } else if (cluster === 'Infrastructure') {
    grad.addColorStop(0, '#360913');
    grad.addColorStop(0.5, '#881337');
    grad.addColorStop(1, '#24040c');
  } else if (cluster === 'System') {
    grad.addColorStop(0, '#0a1d37');
    grad.addColorStop(0.5, '#1e3a8a');
    grad.addColorStop(1, '#051329');
  } else {
    grad.addColorStop(0, '#111827');
    grad.addColorStop(0.5, '#334155');
    grad.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Atmospheric Bands & Storm Belts
  const bandCount = 7 + (absH % 5);
  for (let b = 0; b < bandCount; b++) {
    const y = (b / bandCount) * 128;
    const bandHeight = 128 / bandCount;
    const alpha = 0.22 + 0.28 * Math.sin(b * 1.6 + (absH % 10));

    if (cluster === 'AI & Agents') {
      ctx.fillStyle = b % 2 === 0 ? `rgba(0, 240, 255, ${alpha})` : `rgba(168, 85, 247, ${alpha * 0.7})`;
    } else if (cluster === 'Finance') {
      ctx.fillStyle = b % 2 === 0 ? `rgba(251, 191, 36, ${alpha})` : `rgba(245, 158, 11, ${alpha * 0.8})`;
    } else if (cluster === 'Security') {
      ctx.fillStyle = b % 2 === 0 ? `rgba(16, 185, 129, ${alpha})` : `rgba(52, 211, 153, ${alpha * 0.7})`;
    } else if (cluster === 'Architecture') {
      ctx.fillStyle = b % 2 === 0 ? `rgba(192, 132, 252, ${alpha})` : `rgba(147, 51, 234, ${alpha * 0.8})`;
    } else if (cluster === 'Infrastructure') {
      ctx.fillStyle = b % 2 === 0 ? `rgba(244, 63, 94, ${alpha})` : `rgba(251, 113, 133, ${alpha * 0.6})`;
    } else if (cluster === 'System') {
      ctx.fillStyle = b % 2 === 0 ? `rgba(59, 130, 246, ${alpha})` : `rgba(96, 165, 250, ${alpha * 0.7})`;
    } else {
      ctx.fillStyle = b % 2 === 0 ? `rgba(148, 163, 184, ${alpha})` : `rgba(203, 213, 225, ${alpha * 0.5})`;
    }

    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 256; x += 16) {
      const wave = Math.sin((x / 256) * Math.PI * 4 + b * 2.2) * (bandHeight * 0.38);
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(256, y + bandHeight);
    ctx.lineTo(0, y + bandHeight);
    ctx.closePath();
    ctx.fill();
  }

  // Giant Atmospheric Storm Vortex (Great Spot)
  if (absH % 2 === 0) {
    const spotX = (absH * 31) % 200 + 28;
    const spotY = (absH * 17) % 60 + 34;
    const spotGrad = ctx.createRadialGradient(spotX, spotY, 2, spotX, spotY, 16);
    spotGrad.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
    spotGrad.addColorStop(0.5, cluster === 'Finance' ? 'rgba(251, 191, 36, 0.6)' : 'rgba(0, 240, 255, 0.5)');
    spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = spotGrad;
    ctx.beginPath();
    ctx.ellipse(spotX, spotY, 16, 8, Math.PI / 10, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  planetTextureCache.set(cacheKey, tex);
  return tex;
}

let ringTextureCache: THREE.CanvasTexture | null = null;
function createRingTexture(): THREE.CanvasTexture {
  if (ringTextureCache) return ringTextureCache;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 16;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.12, 'rgba(200, 230, 255, 0.55)');
  grad.addColorStop(0.38, 'rgba(255, 255, 255, 0.85)');
  grad.addColorStop(0.48, 'rgba(0, 0, 0, 0.15)'); // Cassini Division
  grad.addColorStop(0.54, 'rgba(180, 220, 255, 0.7)');
  grad.addColorStop(0.85, 'rgba(160, 200, 255, 0.4)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 16);
  const tex = new THREE.CanvasTexture(canvas);
  ringTextureCache = tex;
  return tex;
}

interface ActiveEdge {
  id: string;
  sourceId: string;
  targetId: string;
  line: THREE.Line;
  lineGeo: THREE.BufferGeometry;
  mat: THREE.LineBasicMaterial;
}

interface ProjectedPlanetLabel {
  id: string;
  title: string;
  cluster: string;
  x: number;
  y: number;
  visible: boolean;
  isSelected: boolean;
  backlinks: number;
}

export const SagittariusAStar: React.FC<SagittariusProps> = ({
  graphData,
  onSelectNote,
  selectedNoteId,
  searchFilter = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMultiplier, setSpeedMultiplier] = useState(1.0);
  const [spacingMultiplier, setSpacingMultiplier] = useState(1.5); // Default generous breathing room
  const [labelMode, setLabelMode] = useState<'hubs' | 'all' | 'none'>('hubs'); // 'hubs' | 'all' | 'none'
  const [selectedCluster, setSelectedCluster] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState('');
  const [showEdges, setShowEdges] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<{ node: GraphNode; x: number; y: number } | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedPlanetLabel[]>([]);

  // Real-time synchronization refs for 60 FPS animation loop
  const spacingMultiplierRef = useRef(1.5);
  spacingMultiplierRef.current = spacingMultiplier;

  const selectedNoteIdRef = useRef<string | null>(selectedNoteId || null);
  selectedNoteIdRef.current = selectedNoteId || null;

  const labelModeRef = useRef<'hubs' | 'all' | 'none'>('hubs');
  labelModeRef.current = labelMode;

  const showEdgesRef = useRef(true);
  showEdgesRef.current = showEdges;

  // Three.js Scene References
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const nodesMeshGroup = useRef<THREE.Group | null>(null);
  const orbitsGroup = useRef<THREE.Group | null>(null);
  const edgesGroupRef = useRef<THREE.Group | null>(null);
  const milkyWayGroup = useRef<THREE.Points | null>(null);
  const accretionParticles = useRef<THREE.Points | null>(null);
  const photonRingMesh = useRef<THREE.Mesh | null>(null);
  const secondaryPhotonRingMesh = useRef<THREE.Mesh | null>(null);
  const polarJetsGroup = useRef<THREE.Group | null>(null);
  const shockwaveMesh = useRef<THREE.Mesh | null>(null);
  const coreMeshRef = useRef<THREE.Mesh | null>(null);
  const coreUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const horizonUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const jetUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const centerLightAmber = useRef<THREE.PointLight | null>(null);
  const centerLightCyan = useRef<THREE.PointLight | null>(null);
  const reqIdRef = useRef<number | null>(null);
  const isDragging = useRef(false);
  const prevMousePos = useRef({ x: 0, y: 0 });
  const cameraAngle = useRef({ theta: 0.8, phi: 1.15, radius: 46 });
  const targetCameraAngle = useRef({ theta: 0.8, phi: 1.15, radius: 46 });
  const hitTargets = useRef<THREE.Mesh[]>([]);

  const nodeMeshes = useRef<Map<string, {
    mesh: THREE.Mesh;
    hitMesh: THREE.Mesh;
    moonMesh?: THREE.Mesh | null;
    data: GraphNode;
    hVal: number;
    planetScale: number;
  }>>(new Map());

  const activeEdges = useRef<ActiveEdge[]>([]);
  const activeSearch = searchFilter || localSearch;

  // Recursive dispose helper without disposing shared cached textures
  const disposeHierarchy = (obj: THREE.Object3D | null) => {
    if (!obj) return;
    while (obj.children.length > 0) {
      const child = obj.children[0] as any;
      if (child.children && child.children.length > 0) {
        disposeHierarchy(child);
      }
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) {
          child.material.forEach((m: any) => m.dispose());
        } else {
          child.material.dispose();
        }
      }
      obj.remove(child);
    }
  };


  // 1. Initialize Three.js Scene, Camera, Sagittarius A* Core & Milky Way Galaxy
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.008);
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 1500);
    cameraRef.current = camera;
    updateCameraPosition();

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Dynamic Cosmic Lights
    const ambientLight = new THREE.AmbientLight(0x223344, 1.4);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xffa500, 4.0, 90);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);
    centerLightAmber.current = pointLight;

    const cyanRimLight = new THREE.PointLight(0x00f0ff, 3.0, 70);
    cyanRimLight.position.set(0, 4, 0);
    scene.add(cyanRimLight);
    centerLightCyan.current = cyanRimLight;

    // Supermassive Black Hole (Sagittarius A*) Core
    const cCoreUniforms = { uTime: { value: 0 } };
    coreUniforms.current = cCoreUniforms;
    const innerCoreGeo = new THREE.SphereGeometry(2.1, 64, 64);
    const innerCoreMat = new THREE.ShaderMaterial({
      vertexShader: eventHorizonVertexShader,
      fragmentShader: coreFragmentShader,
      uniforms: cCoreUniforms,
      transparent: false,
      side: THREE.FrontSide,
    });
    const innerCoreMesh = new THREE.Mesh(innerCoreGeo, innerCoreMat);
    scene.add(innerCoreMesh);
    coreMeshRef.current = innerCoreMesh;

    // Relativistic Event Horizon Shell
    const hUniforms = { uTime: { value: 0 } };
    horizonUniforms.current = hUniforms;
    const horizonGeo = new THREE.SphereGeometry(2.24, 64, 64);
    const horizonMat = new THREE.ShaderMaterial({
      vertexShader: eventHorizonVertexShader,
      fragmentShader: eventHorizonFragmentShader,
      uniforms: hUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const eventHorizon = new THREE.Mesh(horizonGeo, horizonMat);
    scene.add(eventHorizon);

    // Primary Equatorial Photon Ring
    const ringGeo = new THREE.TorusGeometry(2.55, 0.1, 32, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe4b5,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const photonRing = new THREE.Mesh(ringGeo, ringMat);
    photonRing.rotation.x = Math.PI / 2.18;
    scene.add(photonRing);
    photonRingMesh.current = photonRing;

    // Secondary Vertically Lensed Photon Ring
    const secondaryRingGeo = new THREE.TorusGeometry(2.7, 0.09, 32, 100);
    const secondaryRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const secondaryPhotonRing = new THREE.Mesh(secondaryRingGeo, secondaryRingMat);
    secondaryPhotonRing.rotation.y = Math.PI / 2.8;
    secondaryPhotonRing.rotation.x = Math.PI / 6.0;
    scene.add(secondaryPhotonRing);
    secondaryPhotonRingMesh.current = secondaryPhotonRing;

    // Relativistic Polar Jets
    const jUniforms = { uTime: { value: 0 } };
    jetUniforms.current = jUniforms;
    const jetsGroup = new THREE.Group();
    const jetGeo = new THREE.CylinderGeometry(0.9, 0.2, 16, 32, 1, true);
    const jetMat = new THREE.ShaderMaterial({
      vertexShader: polarJetVertexShader,
      fragmentShader: polarJetFragmentShader,
      uniforms: jUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const northJet = new THREE.Mesh(jetGeo, jetMat);
    northJet.position.y = 8.0;
    jetsGroup.add(northJet);
    const southJet = new THREE.Mesh(jetGeo, jetMat);
    southJet.position.y = -8.0;
    southJet.rotation.x = Math.PI;
    jetsGroup.add(southJet);
    scene.add(jetsGroup);
    polarJetsGroup.current = jetsGroup;

    // Gravitational Shockwave Pulse Ring
    const shockwaveGeo = new THREE.RingGeometry(2.3, 2.5, 64);
    const shockwaveMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const shockwave = new THREE.Mesh(shockwaveGeo, shockwaveMat);
    shockwave.rotation.x = Math.PI / 2;
    scene.add(shockwave);
    shockwaveMesh.current = shockwave;

    // Galactic Core Halo Glow
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256;
    haloCanvas.height = 256;
    const hCtx = haloCanvas.getContext('2d')!;
    const hGrad = hCtx.createRadialGradient(128, 128, 8, 128, 128, 128);
    hGrad.addColorStop(0, 'rgba(255, 180, 50, 0.95)');
    hGrad.addColorStop(0.25, 'rgba(255, 110, 20, 0.55)');
    hGrad.addColorStop(0.65, 'rgba(0, 240, 255, 0.25)');
    hGrad.addColorStop(0.85, 'rgba(168, 85, 247, 0.12)');
    hGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    hCtx.fillStyle = hGrad;
    hCtx.fillRect(0, 0, 256, 256);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    const haloSpriteMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.9,
    });
    const blackHoleGlow = new THREE.Sprite(haloSpriteMat);
    blackHoleGlow.scale.set(13, 13, 1);
    scene.add(blackHoleGlow);

    // Accretion Disk Swirling Particles (Near Black Hole)
    const particleCount = 1400;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const particleParams = new Float32Array(particleCount * 3);

    const cAmber = new THREE.Color(0xff9900);
    const cRed = new THREE.Color(0xff3300);
    const cCyan = new THREE.Color(0x00f0ff);

    for (let i = 0; i < particleCount; i++) {
      const r = THREE.MathUtils.lerp(2.8, 14.0, Math.pow(Math.random(), 0.6));
      const phase = Math.random() * Math.PI * 2;
      const speed = (2.2 / Math.sqrt(r)) * (0.8 + Math.random() * 0.4);
      const verticalJitter = (Math.random() - 0.5) * (0.12 + r * 0.04);

      positions[i * 3] = Math.cos(phase) * r;
      positions[i * 3 + 1] = verticalJitter;
      positions[i * 3 + 2] = Math.sin(phase) * r;

      const t = (r - 2.8) / 12.0;
      const c = new THREE.Color();
      if (t < 0.4) {
        c.lerpColors(cAmber, cRed, t / 0.4);
      } else {
        c.lerpColors(cRed, cCyan, (t - 0.4) / 0.6);
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;

      particleParams[i * 3] = r;
      particleParams[i * 3 + 1] = speed;
      particleParams[i * 3 + 2] = phase;
    }

    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    particleGeo.setAttribute('params', new THREE.BufferAttribute(particleParams, 3));

    const particleMat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);
    accretionParticles.current = particles;

    // 2. Via Láctea (Milky Way) Spiral Galactic Dust Arms
    const mwCount = 5500;
    const mwGeo = new THREE.BufferGeometry();
    const mwPositions = new Float32Array(mwCount * 3);
    const mwColors = new Float32Array(mwCount * 3);

    const cGalacticBulge = new THREE.Color(0xffdf9e);
    const cGalacticPurple = new THREE.Color(0xa855f7);
    const cGalacticCyan = new THREE.Color(0x00f0ff);
    const cGalacticBlue = new THREE.Color(0x38bdf8);
    const cGalacticWhite = new THREE.Color(0xf8fafc);

    for (let i = 0; i < mwCount; i++) {
      const armIndex = i % 4; // 4 logarithmic spiral arms of the Via Láctea
      const armOffset = armIndex * (Math.PI / 2);
      const frac = Math.pow(Math.random(), 0.65);
      const r = 4.5 + frac * 82.0;

      // Logarithmic Spiral: theta = offset + b * ln(r / r0)
      const angle = armOffset + 2.1 * Math.log(r / 4.2) + (Math.random() - 0.5) * 0.45;
      const verticalThickness = (Math.random() - 0.5) * (0.5 + r * 0.05);
      const radialJitter = r + (Math.random() - 0.5) * 2.0;

      mwPositions[i * 3] = Math.cos(angle) * radialJitter;
      mwPositions[i * 3 + 1] = verticalThickness;
      mwPositions[i * 3 + 2] = Math.sin(angle) * radialJitter;

      const c = new THREE.Color();
      if (r < 16.0) {
        c.lerpColors(cGalacticBulge, cGalacticPurple, r / 16.0);
      } else if (r < 40.0) {
        const t = (r - 16.0) / 24.0;
        c.lerpColors(cGalacticPurple, cGalacticCyan, t);
      } else {
        const t = (r - 40.0) / 42.0;
        c.lerpColors(cGalacticCyan, Math.random() > 0.45 ? cGalacticWhite : cGalacticBlue, t);
      }

      mwColors[i * 3] = c.r;
      mwColors[i * 3 + 1] = c.g;
      mwColors[i * 3 + 2] = c.b;
    }

    mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPositions, 3));
    mwGeo.setAttribute('color', new THREE.BufferAttribute(mwColors, 3));

    const mwMat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
    });
    const milkyWayPoints = new THREE.Points(mwGeo, mwMat);
    scene.add(milkyWayPoints);
    milkyWayGroup.current = milkyWayPoints;


    // Groups for Planets, Orbits, and Edges
    const orbits = new THREE.Group();
    const edgesGroup = new THREE.Group();
    const nodeGroup = new THREE.Group();
    scene.add(orbits);
    scene.add(edgesGroup);
    scene.add(nodeGroup);
    orbitsGroup.current = orbits;
    edgesGroupRef.current = edgesGroup;
    nodesMeshGroup.current = nodeGroup;

    // Resize Handler
    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Mouse Interaction (Orbit Controls)
    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) {
        isDragging.current = true;
        prevMousePos.current = { x: e.clientX, y: e.clientY };
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging.current) {
        const dx = e.clientX - prevMousePos.current.x;
        const dy = e.clientY - prevMousePos.current.y;
        prevMousePos.current = { x: e.clientX, y: e.clientY };

        cameraAngle.current.theta -= dx * 0.005;
        cameraAngle.current.phi = Math.max(0.12, Math.min(Math.PI - 0.12, cameraAngle.current.phi - dy * 0.005));
        targetCameraAngle.current.theta = cameraAngle.current.theta;
        targetCameraAngle.current.phi = cameraAngle.current.phi;
        updateCameraPosition();
      } else {
        checkRaycastHover(e);
      }
    };

    const handleMouseUp = () => {
      isDragging.current = false;
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      cameraAngle.current.radius = Math.max(10, Math.min(130, cameraAngle.current.radius + e.deltaY * 0.04));
      targetCameraAngle.current.radius = cameraAngle.current.radius;
      updateCameraPosition();
    };

    const handleClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
      const y = -((e.clientY - rect.top) / container.clientHeight) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);

      const intersects = raycaster.intersectObjects(hitTargets.current, false);
      if (intersects.length > 0) {
        const hit = intersects[0].object;
        const nid = hit.userData?.noteId;
        if (nid) {
          onSelectNote(nid);
        }
      }
    };

    container.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('click', handleClick);

    // Animation Loop
    let lastTime = performance.now();
    let frameCount = 0;

    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);
      frameCount++;

      const now = performance.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      const elapsedTime = now * 0.001;

      // Update Black Hole Shaders
      if (coreUniforms.current) coreUniforms.current.uTime.value = elapsedTime;
      if (coreMeshRef.current) {
        coreMeshRef.current.rotation.y += 0.004;
        const coreScale = 1.0 + Math.sin(elapsedTime * 2.2) * 0.012;
        coreMeshRef.current.scale.set(coreScale, coreScale, coreScale);
      }
      if (horizonUniforms.current) horizonUniforms.current.uTime.value = elapsedTime;
      if (jetUniforms.current) jetUniforms.current.uTime.value = elapsedTime;

      // Animate Photon Rings & Polar Jets
      if (photonRingMesh.current) photonRingMesh.current.rotation.z += 0.004;
      if (secondaryPhotonRingMesh.current) {
        secondaryPhotonRingMesh.current.rotation.y += 0.0025;
        secondaryPhotonRingMesh.current.rotation.z -= 0.0015;
      }
      if (polarJetsGroup.current) polarJetsGroup.current.rotation.y += 0.006;

      // Shockwave Pulse
      if (shockwaveMesh.current) {
        const swProgress = (elapsedTime * 0.35) % 1.0;
        const swScale = 1.0 + swProgress * 3.0;
        shockwaveMesh.current.scale.set(swScale, swScale, swScale);
        const swMat = shockwaveMesh.current.material as THREE.MeshBasicMaterial;
        swMat.opacity = Math.max(0, (1.0 - swProgress) * 0.4);
      }

      // Milky Way Galactic Dust Arms Smooth Rotation
      if (milkyWayGroup.current && isPlaying) {
        milkyWayGroup.current.rotation.y += 0.0005 * speedMultiplier;
      }

      // Accretion Disk Swirl
      if (accretionParticles.current && isPlaying) {
        const posAttr = accretionParticles.current.geometry.attributes.position as THREE.BufferAttribute;
        const paramsAttr = accretionParticles.current.geometry.attributes.params as THREE.BufferAttribute;
        const posArray = posAttr.array as Float32Array;
        const paramsArray = paramsAttr.array as Float32Array;

        for (let i = 0; i < particleCount; i++) {
          const r = paramsArray[i * 3];
          const speed = paramsArray[i * 3 + 1] * speedMultiplier;
          let phase = paramsArray[i * 3 + 2];
          phase += speed * delta * 0.8;
          paramsArray[i * 3 + 2] = phase;

          posArray[i * 3] = Math.cos(phase) * r;
          posArray[i * 3 + 2] = Math.sin(phase) * r;
        }
        posAttr.needsUpdate = true;
      }

      // Animate Planetary Orbits & Axial Rotation
      if (isPlaying && nodeMeshes.current.size > 0) {
        const effectiveSpeed = delta * 0.4 * speedMultiplier;
        const currentSpacing = spacingMultiplierRef.current;

        nodeMeshes.current.forEach(({ mesh, hitMesh, moonMesh, data, hVal, planetScale }) => {
          data.initial_phase += data.orbit_speed * effectiveSpeed;
          const currentRadius = data.orbit_radius * currentSpacing;
          const p = data.initial_phase;
          const inc = data.orbit_inclination;

          const x = Math.cos(p) * currentRadius;
          const z = Math.sin(p) * currentRadius;
          const y = Math.sin(p) * currentRadius * Math.sin(inc);

          mesh.position.set(x, y, z);
          hitMesh.position.set(x, y, z);

          // Planetary axial spin
          mesh.rotation.y += 0.012;

          // Moon micro-orbit around parent planet
          if (moonMesh) {
            const mAngle = elapsedTime * 2.2 + hVal;
            const mDist = planetScale * 2.4;
            moonMesh.position.set(
              Math.cos(mAngle) * mDist,
              Math.sin(mAngle * 0.7) * 0.25 * mDist,
              Math.sin(mAngle) * mDist
            );
          }
        });

        // Synchronize 3D Gravitational Backlinks (Graph Edges)
        if (showEdgesRef.current && activeEdges.current.length > 0) {
          activeEdges.current.forEach((edge) => {
            const src = nodeMeshes.current.get(edge.sourceId);
            const tgt = nodeMeshes.current.get(edge.targetId);
            if (src && tgt) {
              const posAttr = edge.lineGeo.attributes.position as THREE.BufferAttribute;
              const arr = posAttr.array as Float32Array;
              arr[0] = src.mesh.position.x;
              arr[1] = src.mesh.position.y;
              arr[2] = src.mesh.position.z;
              arr[3] = tgt.mesh.position.x;
              arr[4] = tgt.mesh.position.y;
              arr[5] = tgt.mesh.position.z;
              posAttr.needsUpdate = true;
            }
          });
        }
      }

      // Update 2D Screen-Projected Holographic Planet Labels (Throttled to every 6 frames ~ 100ms)
      const currentLabelMode = labelModeRef.current;
      if (currentLabelMode !== 'none' && frameCount % 6 === 0 && cameraRef.current && containerRef.current) {
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        const candidates: ProjectedPlanetLabel[] = [];
        const projVec = new THREE.Vector3();
        const selId = selectedNoteIdRef.current;

        nodeMeshes.current.forEach(({ mesh, data }) => {
          // If in 'hubs' mode, prioritize notes with backlinks or the currently selected note
          if (currentLabelMode === 'hubs' && data.backlinks_count < 1 && data.id !== selId) {
            return;
          }

          projVec.copy(mesh.position);
          projVec.project(cameraRef.current!);

          // Check if planet is in front of camera
          if (projVec.z < 1.0) {
            const screenX = ((projVec.x + 1) * w) / 2;
            const screenY = ((-projVec.y + 1) * h) / 2;

            if (screenX >= 25 && screenX <= w - 25 && screenY >= 25 && screenY <= h - 25) {
              candidates.push({
                id: data.id,
                title: data.title,
                cluster: data.cluster,
                x: Math.round(screenX),
                y: Math.round(screenY),
                visible: true,
                isSelected: selId === data.id,
                backlinks: data.backlinks_count,
              });
            }
          }
        });

        // Priority sorting: Selected note first, then most connected hubs
        candidates.sort((a, b) => {
          if (a.isSelected) return -1;
          if (b.isSelected) return 1;
          return b.backlinks - a.backlinks;
        });

        // 2D Collision Detection: Prevent overlapping labels from stacking
        const placed: ProjectedPlanetLabel[] = [];
        for (const cand of candidates) {
          if (cand.isSelected) {
            placed.push(cand);
            continue;
          }
          if (placed.length >= 16) break; // Clean label budget per screen

          const overlaps = placed.some(
            (p) => Math.abs(p.x - cand.x) < 88 && Math.abs(p.y - cand.y) < 24
          );
          if (!overlaps) {
            placed.push(cand);
          }
        }

        setProjectedLabels(placed);
      } else if (currentLabelMode === 'none' && projectedLabels.length > 0) {
        setProjectedLabels([]);
      }


      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      container.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('click', handleClick);
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);

      disposeHierarchy(scene);
      renderer.dispose();
    };
  }, []);

  const updateCameraPosition = () => {
    if (!cameraRef.current) return;
    const { theta, phi, radius } = cameraAngle.current;
    const x = radius * Math.sin(phi) * Math.sin(theta);
    const y = radius * Math.cos(phi);
    const z = radius * Math.sin(phi) * Math.cos(theta);
    cameraRef.current.position.set(x, y, z);
    cameraRef.current.lookAt(0, 0, 0);
  };

  const checkRaycastHover = (e: MouseEvent) => {
    if (!containerRef.current || !cameraRef.current || hitTargets.current.length === 0) return;
    const container = containerRef.current;
    const rect = container.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
    const y = -((e.clientY - rect.top) / container.clientHeight) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(x, y), cameraRef.current);

    const intersects = raycaster.intersectObjects(hitTargets.current, false);

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      const nid = hit.userData?.noteId;
      const entry = nodeMeshes.current.get(nid);
      if (entry) {
        setHoveredNode({
          node: entry.data,
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
        return;
      }
    }
    setHoveredNode(null);
  };

  // Dynamic orbital spacing scaling without tearing down scene or resetting orbital phase
  useEffect(() => {
    spacingMultiplierRef.current = spacingMultiplier;
    if (orbitsGroup.current) {
      orbitsGroup.current.scale.set(spacingMultiplier, 1.0, spacingMultiplier);
    }
  }, [spacingMultiplier]);

  // Toggle edge visibility directly
  useEffect(() => {
    showEdgesRef.current = showEdges;
    if (edgesGroupRef.current) {
      edgesGroupRef.current.visible = showEdges;
    }
  }, [showEdges]);

  // In-place selection highlighting without destroying scene or teleporting planets
  useEffect(() => {
    selectedNoteIdRef.current = selectedNoteId || null;

    nodeMeshes.current.forEach(({ mesh }, id) => {
      const isSelected = selectedNoteId === id;
      const targetScale = isSelected ? 1.35 : 1.0;
      mesh.scale.set(targetScale, targetScale, targetScale);

      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.emissiveIntensity = isSelected ? 1.0 : 0.45;
      }

      // Atmospheric glow shell (first child if present)
      if (mesh.children && mesh.children.length > 0) {
        const atmoMesh = mesh.children[0] as THREE.Mesh;
        if (atmoMesh && atmoMesh.material) {
          const atmoMat = atmoMesh.material as THREE.MeshBasicMaterial;
          atmoMat.opacity = isSelected ? 0.45 : 0.22;
        }
      }
    });
  }, [selectedNoteId]);

  // Build / Rebuild Procedural Planets, Orbits & Gravitational Edges
  useEffect(() => {
    if (!sceneRef.current || !nodesMeshGroup.current || !orbitsGroup.current || !edgesGroupRef.current || !graphData) return;

    // Preserve running orbital phases so planets never abruptly jump or teleport
    const previousPhases = new Map<string, number>();
    nodeMeshes.current.forEach((val, id) => {
      previousPhases.set(id, val.data.initial_phase);
    });

    disposeHierarchy(nodesMeshGroup.current);
    disposeHierarchy(orbitsGroup.current);
    disposeHierarchy(edgesGroupRef.current);

    nodeMeshes.current.clear();
    hitTargets.current = [];
    activeEdges.current = [];

    const visibleNodeIds = new Set<string>();

    graphData.nodes.forEach((node) => {
      // Filter by cluster
      if (selectedCluster !== 'All' && node.cluster !== selectedCluster) {
        return;
      }

      // Filter by search
      const matchesSearch =
        !activeSearch ||
        node.title.toLowerCase().includes(activeSearch.toLowerCase()) ||
        node.tags.some((t) => t.toLowerCase().includes(activeSearch.toLowerCase()));

      visibleNodeIds.add(node.id);

      const hexColor = CLUSTER_COLORS[node.cluster] || CLUSTER_COLORS['General'];
      const isSelected = selectedNoteIdRef.current === node.id;
      const baseRadius = node.orbit_radius;

      // 1. Orbital Ring Trace in the Milky Way (unscaled, parent orbitsGroup scales with spacingMultiplier)
      const ringGeo = new THREE.BufferGeometry();
      const ringPts = [];
      const segments = 90;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const rx = Math.cos(theta) * baseRadius;
        const rz = Math.sin(theta) * baseRadius;
        const ry = Math.sin(theta) * baseRadius * Math.sin(node.orbit_inclination);
        ringPts.push(new THREE.Vector3(rx, ry, rz));
      }
      ringGeo.setFromPoints(ringPts);
      const ringMat = new THREE.LineBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: matchesSearch ? (isSelected ? 0.65 : 0.18) : 0.04,
      });
      const orbitLine = new THREE.Line(ringGeo, ringMat);
      orbitsGroup.current!.add(orbitLine);

      // 2. Procedural Thematic Planet Mesh
      let hVal = 0;
      for (let i = 0; i < node.id.length; i++) {
        hVal = (hVal << 5) - hVal + node.id.charCodeAt(i);
        hVal |= 0;
      }
      const absH = Math.abs(hVal);

      const planetScale = node.size * 0.6;
      const planetGeo = new THREE.SphereGeometry(planetScale, 32, 32);
      const planetTex = createPlanetTexture(node.cluster, node.id);

      const planetMat = new THREE.MeshStandardMaterial({
        map: planetTex,
        roughness: 0.45,
        metalness: 0.2,
        emissive: hexColor,
        emissiveIntensity: matchesSearch ? (isSelected ? 1.0 : 0.45) : 0.1,
      });
      const mesh = new THREE.Mesh(planetGeo, planetMat);
      if (isSelected) {
        mesh.scale.set(1.35, 1.35, 1.35);
      }
      mesh.rotation.z = ((absH % 36) - 18) * (Math.PI / 180);

      // 3. Atmospheric Fresnel Glow Shell
      const atmoGeo = new THREE.SphereGeometry(planetScale * 1.15, 24, 24);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: matchesSearch ? (isSelected ? 0.45 : 0.22) : 0.05,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
      });
      const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
      mesh.add(atmoMesh);

      // 4. Planetary Rings (for notes with backlinks >= 1 or deterministically for prominent worlds)
      if (node.backlinks_count >= 1 || absH % 3 === 0) {
        const ringGeoP = new THREE.RingGeometry(planetScale * 1.4, planetScale * 2.3, 64);
        const ringTex = createRingTexture();
        const ringMatP = new THREE.MeshBasicMaterial({
          map: ringTex,
          color: hexColor,
          transparent: true,
          opacity: matchesSearch ? (isSelected ? 0.8 : 0.55) : 0.15,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        const pRing = new THREE.Mesh(ringGeoP, ringMatP);
        pRing.rotation.x = Math.PI / 2.3;
        pRing.rotation.y = ((absH % 24) - 12) * (Math.PI / 180);
        mesh.add(pRing);
      }

      // 5. Orbiting Moon (for hub notes with backlinks >= 2)
      let moonMesh: THREE.Mesh | null = null;
      if (node.backlinks_count >= 2) {
        const moonGeo = new THREE.SphereGeometry(planetScale * 0.22, 16, 16);
        const moonMat = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.8,
          metalness: 0.1,
          emissive: hexColor,
          emissiveIntensity: 0.25,
        });
        moonMesh = new THREE.Mesh(moonGeo, moonMat);
        moonMesh.position.set(planetScale * 2.5, 0, 0);
        mesh.add(moonMesh);
      }

      // 6. Enlarged Invisible Hit Target for Crisp Selection
      const hitRadius = Math.max(1.6, planetScale * 2.2);
      const hitGeo = new THREE.SphereGeometry(hitRadius, 8, 8);
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { noteId: node.id };

      // Preserve phase if node was already orbiting
      const initialPhase = previousPhases.has(node.id) ? previousPhases.get(node.id)! : node.initial_phase;
      const currentRadius = baseRadius * spacingMultiplierRef.current;
      const x = Math.cos(initialPhase) * currentRadius;
      const z = Math.sin(initialPhase) * currentRadius;
      const y = Math.sin(initialPhase) * currentRadius * Math.sin(node.orbit_inclination);
      mesh.position.set(x, y, z);
      hitMesh.position.set(x, y, z);

      nodesMeshGroup.current!.add(mesh);
      nodesMeshGroup.current!.add(hitMesh);

      hitTargets.current.push(hitMesh);
      nodeMeshes.current.set(node.id, {
        mesh,
        hitMesh,
        moonMesh,
        data: { ...node, initial_phase: initialPhase },
        hVal: absH,
        planetScale,
      });
    });

    // 7. 3D Gravitational Backlink Beams
    if (graphData.edges && graphData.edges.length > 0) {
      const edgesToAdd = graphData.edges.filter(
        (e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)
      );

      edgesToAdd.forEach((edge) => {
        const isRelevant = selectedNoteIdRef.current === edge.source || selectedNoteIdRef.current === edge.target;
        const lineGeo = new THREE.BufferGeometry();
        const linePositions = new Float32Array(6);
        lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));

        const lineMat = new THREE.LineBasicMaterial({
          color: isRelevant ? 0x00f0ff : 0x6366f1,
          transparent: true,
          opacity: isRelevant ? 0.9 : 0.2,
          blending: THREE.AdditiveBlending,
        });

        const line = new THREE.Line(lineGeo, lineMat);
        edgesGroupRef.current!.add(line);

        activeEdges.current.push({
          id: `${edge.source}->${edge.target}`,
          sourceId: edge.source,
          targetId: edge.target,
          line,
          lineGeo,
          mat: lineMat,
        });
      });
    }

    if (orbitsGroup.current) {
      orbitsGroup.current.scale.set(spacingMultiplierRef.current, 1.0, spacingMultiplierRef.current);
    }
    if (edgesGroupRef.current) {
      edgesGroupRef.current.visible = showEdgesRef.current;
    }
  }, [graphData, selectedCluster, activeSearch]);


  // Update edge opacities on hover or selected note changes
  useEffect(() => {
    if (activeEdges.current.length === 0) return;
    const focusId = selectedNoteId || hoveredNode?.node.id;

    activeEdges.current.forEach((edge) => {
      const isConnected = focusId ? edge.sourceId === focusId || edge.targetId === focusId : false;
      if (focusId) {
        if (isConnected) {
          edge.mat.color.setHex(0x00f0ff);
          edge.mat.opacity = 0.92;
        } else {
          edge.mat.color.setHex(0x6366f1);
          edge.mat.opacity = 0.04;
        }
      } else {
        edge.mat.color.setHex(0x6366f1);
        edge.mat.opacity = 0.2;
      }
    });
  }, [selectedNoteId, hoveredNode]);

  const resetCamera = () => {
    cameraAngle.current = { theta: 0.8, phi: 1.15, radius: 46 };
    targetCameraAngle.current = { theta: 0.8, phi: 1.15, radius: 46 };
    updateCameraPosition();
  };

  const clusters = useMemo(() => {
    return ['All', ...(graphData?.clusters || [])];
  }, [graphData]);

  return (
    <div className="relative w-full h-full min-h-[580px] flex flex-col bg-slate-950/80 rounded-2xl border border-cyan-500/20 overflow-hidden shadow-2xl shadow-cyan-950/20">
      {/* Top HUD Overlay Controls */}
      <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-xl border border-cyan-500/20">
          <Orbit className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '16s' }} />
          <span className="text-xs font-semibold text-cyan-300 tracking-wider uppercase">
            Via Láctea • {graphData?.total_notes || 0} Planetas • {graphData?.edges?.length || 0} Vínculos
          </span>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Buscar planeta no disco..."
            className="w-40 md:w-52 pl-8 pr-3 py-1 text-xs bg-slate-900/80 border border-slate-700/60 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400 backdrop-blur-md transition-all font-mono"
          />
          {localSearch && (
            <button
              onClick={() => setLocalSearch('')}
              className="absolute right-2 text-xs text-slate-400 hover:text-white"
            >
              ×
            </button>
          )}
        </div>

        {/* Spacing Multiplier & Display Controls */}
        <div className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md px-2 py-1 rounded-xl border border-slate-800">
          {/* Spacing / Breathing Room Slider Control */}
          <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-950/60 border border-slate-800 text-[10px] font-mono">
            <Sliders className="w-3 h-3 text-cyan-400" />
            <span className="text-slate-400 hidden lg:inline">Espaço:</span>
            <button
              onClick={() => setSpacingMultiplier((s) => Math.max(0.6, +(s - 0.2).toFixed(1)))}
              className="p-0.5 text-slate-400 hover:text-cyan-300 transition"
              title="Aproximar órbitas"
            >
              <Minus className="w-2.5 h-2.5" />
            </button>
            <span className="text-cyan-300 font-bold min-w-[28px] text-center">
              {spacingMultiplier.toFixed(1)}x
            </span>
            <button
              onClick={() => setSpacingMultiplier((s) => Math.min(3.5, +(s + 0.2).toFixed(1)))}
              className="p-0.5 text-slate-400 hover:text-cyan-300 transition"
              title="Espaçar planetas na Via Láctea"
            >
              <Plus className="w-2.5 h-2.5" />
            </button>
          </div>

          {/* Toggle Planet Names Labels Mode (Hubs -> Todos -> Oculto) */}
          <button
            onClick={() =>
              setLabelMode((m) => (m === 'hubs' ? 'all' : m === 'all' ? 'none' : 'hubs'))
            }
            title={
              labelMode === 'hubs'
                ? 'Modo Hubs ativo (mostrando notas conectadas). Clique para ver Todos.'
                : labelMode === 'all'
                ? 'Mostrando todos os planetas não-sobrepostos. Clique para Ocultar.'
                : 'Nomes ocultos. Clique para ativar modo Hubs.'
            }
            className={`p-1.5 rounded-lg text-xs transition flex items-center gap-1 ${
              labelMode !== 'none'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Tag className="w-3 h-3" />
            <span className="text-[10px] hidden sm:inline">
              {labelMode === 'hubs' ? 'Hubs' : labelMode === 'all' ? 'Todos' : 'Oculto'}
            </span>
          </button>


          {/* Toggle Gravitational Edge Links */}
          <button
            onClick={() => setShowEdges(!showEdges)}
            title={showEdges ? 'Ocultar vínculos gravitacionais' : 'Exibir vínculos gravitacionais'}
            className={`p-1.5 rounded-lg transition ${
              showEdges ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
          </button>

          {/* Pause / Play Orbit Rotation */}
          <button
            onClick={() => setIsPlaying(!isPlaying)}
            title={isPlaying ? 'Pausar Órbita' : 'Iniciar Órbita'}
            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          {/* Speed Multiplier */}
          <button
            onClick={() => setSpeedMultiplier((s) => (s >= 2.0 ? 0.5 : s + 0.5))}
            className="px-2 py-0.5 text-[10px] font-mono font-medium rounded text-cyan-300 hover:bg-slate-800 transition"
            title="Velocidade Orbital"
          >
            {speedMultiplier}x
          </button>

          {/* Reset Camera */}
          <button
            onClick={resetCamera}
            title="Recentralizar Câmera no Núcleo de Sagittarius A*"
            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Cluster Pill Filters */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-center gap-1.5 flex-wrap pointer-events-auto">
        {clusters.map((c) => {
          const isAct = selectedCluster === c;
          const color = CLUSTER_COLORS[c] || 0x94a3b8;
          return (
            <button
              key={c}
              onClick={() => setSelectedCluster(c)}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border backdrop-blur-md transition-all ${
                isAct
                  ? 'bg-cyan-500/20 border-cyan-400/80 text-cyan-200 shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              <span
                className="w-1.5 h-1.5 rounded-full"
                style={{ backgroundColor: `#${color.toString(16).padStart(6, '0')}` }}
              />
              <span>{c}</span>
            </button>
          );
        })}
      </div>

      {/* 3D WebGL Canvas */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing flex-1" />

      {/* Crisp 2D Holographic Planet Labels Layer */}
      {labelMode !== 'none' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-10">
          {projectedLabels.map((lbl) => {
            const hex = `#${(CLUSTER_COLORS[lbl.cluster] || 0x94a3b8).toString(16).padStart(6, '0')}`;
            return (
              <div
                key={lbl.id}
                onClick={() => onSelectNote(lbl.id)}
                className={`absolute transform -translate-x-1/2 -translate-y-full mb-2 pointer-events-auto cursor-pointer transition-all duration-75 select-none ${
                  lbl.isSelected
                    ? 'scale-110 z-30'
                    : 'hover:scale-105 z-10'
                }`}
                style={{ left: lbl.x, top: lbl.y }}
              >
                <div
                  className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md backdrop-blur-md text-[10px] font-mono shadow-lg border transition-all ${
                    lbl.isSelected
                      ? 'bg-cyan-950/90 border-cyan-400 text-cyan-200 shadow-cyan-500/30'
                      : 'bg-slate-950/75 border-slate-800/80 hover:border-cyan-500/60 text-slate-300'
                  }`}
                >
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: hex }}
                  />
                  <span className="truncate max-w-[110px] font-semibold">{lbl.title}</span>
                  {lbl.backlinks > 0 && (
                    <span className="text-[9px] text-cyan-400 font-bold bg-cyan-950/80 px-1 rounded border border-cyan-900/60">
                      {lbl.backlinks}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Holographic Tooltip on Hover */}
      {hoveredNode && (
        <div
          className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 px-3 py-2 bg-slate-900/95 border border-cyan-400/60 rounded-xl shadow-2xl backdrop-blur-lg text-left"
          style={{ left: hoveredNode.x, top: hoveredNode.y }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-2.5 h-2.5 rounded-full shadow-sm"
              style={{
                backgroundColor: `#${(CLUSTER_COLORS[hoveredNode.node.cluster] || 0x94a3b8)
                  .toString(16)
                  .padStart(6, '0')}`,
              }}
            />
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-cyan-400">
              Planeta • {hoveredNode.node.cluster}
            </span>
          </div>
          <div className="text-xs font-semibold text-slate-100 max-w-[210px] truncate">
            {hoveredNode.node.title}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
            <span>🔗 {hoveredNode.node.backlinks_count} vínculos gravitacionais</span>
            <span>⚡ Raio: {(hoveredNode.node.orbit_radius * spacingMultiplier).toFixed(1)} AU</span>
          </div>
          {hoveredNode.node.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {hoveredNode.node.tags.slice(0, 3).map((t) => (
                <span
                  key={t}
                  className="text-[9px] px-1.5 py-0.2 bg-cyan-950/60 text-cyan-300 rounded border border-cyan-800/40 font-mono"
                >
                  #{t}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SagittariusAStar;
