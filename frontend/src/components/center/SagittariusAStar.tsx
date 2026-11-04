import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import type { GraphResponse, GraphNode } from '../../types';
import { Play, Pause, RotateCcw, Search, Orbit, Network } from 'lucide-react';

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

// GLSL Shaders for Relativistic Sagittarius A* Living Core, Event Horizon, Corona & Polar Jets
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

    // Multi-harmonic relativistic plasma turbulence on sphere surface
    vec3 p = vPosition * 2.5;
    float t = uTime * 1.6;
    float w1 = sin(p.x * 2.2 + t) * cos(p.y * 2.2 - t * 0.9);
    float w2 = sin(p.y * 3.0 - t * 1.1) * cos(p.z * 3.0 + t * 0.8);
    float w3 = sin(p.z * 2.6 + t * 1.0) * sin(p.x * 2.6 - t * 1.2);
    float turbulence = clamp((w1 + w2 + w3) * 0.35 + 0.5, 0.0, 1.0);

    // Relativistic Doppler beaming along rotation axis (approaching = cyan/white, receding = fiery amber)
    float doppler = clamp((vPosition.x + 1.9) / 3.8, 0.0, 1.0);

    vec3 singularityEye = vec3(0.02, 0.01, 0.05);   // Deep cosmic purple-black singularity
    vec3 fieryAmber = vec3(1.0, 0.42, 0.02);       // Relativistic hot plasma
    vec3 electricCyan = vec3(0.0, 0.95, 1.0);      // High-energy blue-shifted plasma
    vec3 incandescentPeak = vec3(1.0, 0.98, 0.92); // Photon emission peak

    vec3 plasmaMix = mix(fieryAmber, electricCyan, doppler);
    plasmaMix = mix(plasmaMix, incandescentPeak, pow(turbulence, 3.0) * 0.65);

    // Quantum gravitational filament waves (pulsating latitude rings)
    float latitudeFilaments = sin(vPosition.y * 14.0 + uTime * 3.5) * 0.5 + 0.5;
    float longitudeWaves = cos(vPosition.x * 7.0 - uTime * 2.2) * 0.5 + 0.5;
    float quantumGrid = latitudeFilaments * longitudeWaves;

    // Singularity shadow radius surrounded by energetic turbulent accretion mantle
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

    // Relativistic Doppler effect
    float doppler = clamp((vPosition.x + 2.0) / 4.0, 0.0, 1.0);
    vec3 colorCyan = vec3(0.0, 0.94, 1.0);     // Electric cyan
    vec3 colorAmber = vec3(1.0, 0.46, 0.02);   // Fiery amber
    vec3 colorWhite = vec3(1.0, 0.98, 0.92);   // Blazing photon peak

    vec3 baseColor = mix(colorAmber, colorCyan, doppler);
    baseColor = mix(baseColor, colorWhite, pow(fresnel, 3.2));

    // Dynamic energy pulse waves across surface and rim
    float pulse = 0.85 + 0.15 * sin(uTime * 3.5 + vPosition.y * 3.0);
    float surfaceEnergy = 0.32 + 0.2 * sin(uTime * 2.8 + vPosition.x * 3.5);
    float alpha = clamp(rim * 0.85 + surfaceEnergy * 0.35, 0.0, 1.0) * pulse * 0.95;

    gl_FragColor = vec4(baseColor, alpha);
  }
`;

const coronaFragmentShader = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vPosition;
  varying vec3 vWorldPosition;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPosition);
    float fresnel = clamp(1.0 - abs(dot(viewDir, vNormal)), 0.0, 1.0);

    // Multi-frequency sinusoidal plasma turbulence
    float n1 = sin(vPosition.x * 5.0 + uTime * 2.4);
    float n2 = sin(vPosition.y * 5.0 - uTime * 1.9);
    float n3 = sin(vPosition.z * 5.0 + uTime * 2.6);
    float plasma = clamp((n1 * n2 + n2 * n3 + n3 * n1) * 0.5 + 0.5, 0.0, 1.0);

    vec3 plasmaColor = mix(vec3(1.0, 0.38, 0.02), vec3(0.0, 0.92, 1.0), plasma);
    plasmaColor = mix(plasmaColor, vec3(1.0, 0.98, 0.88), pow(fresnel, 2.6));

    float pulse = 0.82 + 0.18 * sin(uTime * 3.2);
    float alpha = (pow(fresnel, 1.6) * 0.65 + 0.25 * plasma) * pulse * 0.9;
    gl_FragColor = vec4(plasmaColor, alpha);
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

interface ActiveEdge {
  id: string;
  sourceId: string;
  targetId: string;
  line: THREE.Line;
  lineGeo: THREE.BufferGeometry;
  mat: THREE.LineBasicMaterial;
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
  const [selectedCluster, setSelectedCluster] = useState<string>('All');
  const [localSearch, setLocalSearch] = useState('');
  const [showEdges, setShowEdges] = useState(true);
  const [hoveredNode, setHoveredNode] = useState<{ node: GraphNode; x: number; y: number } | null>(null);

  // References for Three.js state
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const nodesMeshGroup = useRef<THREE.Group | null>(null);
  const orbitsGroup = useRef<THREE.Group | null>(null);
  const edgesGroupRef = useRef<THREE.Group | null>(null);
  const accretionParticles = useRef<THREE.Points | null>(null);
  const photonRingMesh = useRef<THREE.Mesh | null>(null);
  const secondaryPhotonRingMesh = useRef<THREE.Mesh | null>(null);
  const polarJetsGroup = useRef<THREE.Group | null>(null);
  const shockwaveMesh = useRef<THREE.Mesh | null>(null);
  const coreMeshRef = useRef<THREE.Mesh | null>(null);
  const coreUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const horizonUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const coronaUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const jetUniforms = useRef<{ uTime: { value: number } } | null>(null);
  const centerLightAmber = useRef<THREE.PointLight | null>(null);
  const centerLightCyan = useRef<THREE.PointLight | null>(null);
  const reqIdRef = useRef<number | null>(null);
  const isDragging = useRef(false);
  const prevMousePos = useRef({ x: 0, y: 0 });
  const cameraAngle = useRef({ theta: 0.8, phi: 1.1, radius: 36 });
  const targetCameraAngle = useRef({ theta: 0.8, phi: 1.1, radius: 36 });
  const hitTargets = useRef<THREE.Mesh[]>([]);

  const nodeMeshes = useRef<Map<string, {
    mesh: THREE.Mesh;
    halo: THREE.Sprite;
    hitMesh: THREE.Mesh;
    data: GraphNode;
  }>>(new Map());

  const activeEdges = useRef<ActiveEdge[]>([]);

  const activeSearch = searchFilter || localSearch;

  // Recursive dispose helper to prevent GPU leaks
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
          child.material.forEach((m: any) => {
            if (m.map) m.map.dispose();
            m.dispose();
          });
        } else {
          if (child.material.map) child.material.map.dispose();
          child.material.dispose();
        }
      }
      obj.remove(child);
    }
  };

  // Initialize Three.js Scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // 1. Scene
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x030712, 0.012);
    sceneRef.current = scene;

    // 2. Camera
    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 1000);
    cameraRef.current = camera;
    updateCameraPosition();

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Lights with dynamic central pulsating cores
    const ambientLight = new THREE.AmbientLight(0x223344, 1.2);
    scene.add(ambientLight);

    const pointLight = new THREE.PointLight(0xffa500, 3.8, 60);
    pointLight.position.set(0, 0, 0);
    scene.add(pointLight);
    centerLightAmber.current = pointLight;

    const cyanRimLight = new THREE.PointLight(0x00f0ff, 2.5, 45);
    cyanRimLight.position.set(0, 3, 0);
    scene.add(cyanRimLight);
    centerLightCyan.current = cyanRimLight;

    // 5. Sagittarius A* Center: Cinematic Relativistic Supermassive Black Hole
    // Layer 1: Relativistic Turbulent Plasma Singularity Core (Vibrant living core)
    const cCoreUniforms = { uTime: { value: 0 } };
    coreUniforms.current = cCoreUniforms;
    const innerCoreGeo = new THREE.SphereGeometry(1.90, 64, 64);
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

    // Layer 2: Glowing Relativistic Event Horizon Shell (Doppler Beaming & Fresnel Rim)
    const hUniforms = { uTime: { value: 0 } };
    horizonUniforms.current = hUniforms;
    const horizonGeo = new THREE.SphereGeometry(2.02, 64, 64);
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

    // Layer 3: Pulsating Plasma Corona Flare Shell
    const cUniforms = { uTime: { value: 0 } };
    coronaUniforms.current = cUniforms;
    const coronaGeo = new THREE.SphereGeometry(2.22, 48, 48);
    const coronaMat = new THREE.ShaderMaterial({
      vertexShader: eventHorizonVertexShader,
      fragmentShader: coronaFragmentShader,
      uniforms: cUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coronaMesh = new THREE.Mesh(coronaGeo, coronaMat);
    scene.add(coronaMesh);

    // Layer 4: Primary Equatorial Photon Ring (Dense incandescent ring)
    const ringGeo = new THREE.TorusGeometry(2.35, 0.09, 32, 100);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe0aa,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });
    const photonRing = new THREE.Mesh(ringGeo, ringMat);
    photonRing.rotation.x = Math.PI / 2.18;
    scene.add(photonRing);
    photonRingMesh.current = photonRing;

    // Layer 5: Vertically Warped Secondary Gravitational Lensing Ring (Interstellar Gargantua Style)
    const secondaryRingGeo = new THREE.TorusGeometry(2.48, 0.08, 32, 100);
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

    // Layer 6: Relativistic Polar Plasma Jets (+Y and -Y Collimated Beams)
    const jUniforms = { uTime: { value: 0 } };
    jetUniforms.current = jUniforms;
    const jetsGroup = new THREE.Group();
    const jetGeo = new THREE.CylinderGeometry(0.85, 0.18, 14, 32, 1, true);
    const jetMat = new THREE.ShaderMaterial({
      vertexShader: polarJetVertexShader,
      fragmentShader: polarJetFragmentShader,
      uniforms: jUniforms,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    // North Jet
    const northJet = new THREE.Mesh(jetGeo, jetMat);
    northJet.position.y = 7.0;
    jetsGroup.add(northJet);
    // South Jet
    const southJet = new THREE.Mesh(jetGeo, jetMat);
    southJet.position.y = -7.0;
    southJet.rotation.x = Math.PI;
    jetsGroup.add(southJet);
    scene.add(jetsGroup);
    polarJetsGroup.current = jetsGroup;

    // Layer 7: Gravitational Wave Ripple Ring (Shockwave Pulse)
    const shockwaveGeo = new THREE.RingGeometry(2.1, 2.3, 64);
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

    // Layer 8: Multi-layer Accretion Glow Halo Sprite
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256;
    haloCanvas.height = 256;
    const ctx = haloCanvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 180, 50, 0.95)');
    grad.addColorStop(0.25, 'rgba(255, 110, 20, 0.55)');
    grad.addColorStop(0.65, 'rgba(0, 240, 255, 0.25)');
    grad.addColorStop(0.85, 'rgba(168, 85, 247, 0.12)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    const haloTex = new THREE.CanvasTexture(haloCanvas);
    const haloSpriteMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      opacity: 0.9,
    });
    const blackHoleGlow = new THREE.Sprite(haloSpriteMat);
    blackHoleGlow.scale.set(11, 11, 1);
    scene.add(blackHoleGlow);

    // 6. Accretion Disk Particles (1,800 particles swirling)
    const particleCount = 1800;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const particleParams = new Float32Array(particleCount * 3); // radius, speed, phase

    const color1 = new THREE.Color(0xff9900); // Amber core
    const color2 = new THREE.Color(0xff4400); // Red flare
    const color3 = new THREE.Color(0x00f0ff); // Relativistic cyan

    for (let i = 0; i < particleCount; i++) {
      const r = THREE.MathUtils.lerp(2.6, 16.0, Math.pow(Math.random(), 0.6));
      const phase = Math.random() * Math.PI * 2;
      const speed = (2.2 / Math.sqrt(r)) * (0.8 + Math.random() * 0.4);
      const verticalJitter = (Math.random() - 0.5) * (0.1 + r * 0.05);

      positions[i * 3] = Math.cos(phase) * r;
      positions[i * 3 + 1] = verticalJitter;
      positions[i * 3 + 2] = Math.sin(phase) * r;

      const t = (r - 2.6) / 14.0;
      const c = new THREE.Color();
      if (t < 0.4) {
        c.lerpColors(color1, color2, t / 0.4);
      } else {
        c.lerpColors(color2, color3, (t - 0.4) / 0.6);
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
      size: 0.18,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);
    accretionParticles.current = particles;

    // 7. Groups for Notes, Orbits, and Gravitational Backlink Edges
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

        cameraAngle.current.theta -= dx * 0.006;
        cameraAngle.current.phi = Math.max(0.1, Math.min(Math.PI - 0.1, cameraAngle.current.phi - dy * 0.006));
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
      cameraAngle.current.radius = Math.max(8, Math.min(80, cameraAngle.current.radius + e.deltaY * 0.03));
      targetCameraAngle.current.radius = cameraAngle.current.radius;
      updateCameraPosition();
    };

    const handleClick = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / container.clientWidth) * 2 - 1;
      const y = -((e.clientY - rect.top) / container.clientHeight) * 2 + 1;

      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(x, y), camera);

      // Raycast against enlarged invisible hit-targets for smooth selection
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

    // 8. Animation Loop
    let lastTime = performance.now();
    const animate = () => {
      reqIdRef.current = requestAnimationFrame(animate);

      const now = performance.now();
      const delta = (now - lastTime) / 1000;
      lastTime = now;
      const elapsedTime = now * 0.001;

      // Update Relativistic Shaders Uniforms & Animate Living Singularity Core
      if (coreUniforms.current) coreUniforms.current.uTime.value = elapsedTime;
      if (coreMeshRef.current) {
        coreMeshRef.current.rotation.y += 0.005;
        const coreScale = 1.0 + Math.sin(elapsedTime * 2.2) * 0.015;
        coreMeshRef.current.scale.set(coreScale, coreScale, coreScale);
      }
      if (horizonUniforms.current) horizonUniforms.current.uTime.value = elapsedTime;
      if (coronaUniforms.current) coronaUniforms.current.uTime.value = elapsedTime;
      if (jetUniforms.current) jetUniforms.current.uTime.value = elapsedTime;

      // Animate Dual Photon Rings
      if (photonRingMesh.current) {
        photonRingMesh.current.rotation.z += 0.005;
      }
      if (secondaryPhotonRingMesh.current) {
        secondaryPhotonRingMesh.current.rotation.y += 0.003;
        secondaryPhotonRingMesh.current.rotation.z -= 0.002;
      }

      // Animate Relativistic Polar Jets
      if (polarJetsGroup.current) {
        polarJetsGroup.current.rotation.y += 0.007;
      }

      // Animate Gravitational Shockwave Pulse
      if (shockwaveMesh.current) {
        const swProgress = (elapsedTime * 0.4) % 1.0;
        const swScale = 1.0 + swProgress * 2.8;
        shockwaveMesh.current.scale.set(swScale, swScale, swScale);
        const swMat = shockwaveMesh.current.material as THREE.MeshBasicMaterial;
        swMat.opacity = Math.max(0, (1.0 - swProgress) * 0.45);
      }

      // Pulsate Central Cosmic Lights
      if (centerLightAmber.current) {
        centerLightAmber.current.intensity = 3.6 + Math.sin(elapsedTime * 2.5) * 1.4;
      }
      if (centerLightCyan.current) {
        centerLightCyan.current.intensity = 2.4 + Math.cos(elapsedTime * 2.8) * 0.9;
      }

      // Animate Accretion Particles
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

      // Animate Orbital Notes & Synchronize Hit Targets
      if (isPlaying && nodeMeshes.current.size > 0) {
        const effectiveSpeed = delta * 0.5 * speedMultiplier;
        nodeMeshes.current.forEach(({ mesh, halo, hitMesh, data }) => {
          data.initial_phase += data.orbit_speed * effectiveSpeed;
          const r = data.orbit_radius;
          const p = data.initial_phase;
          const inc = data.orbit_inclination;

          const x = Math.cos(p) * r;
          const z = Math.sin(p) * r;
          const y = Math.sin(p) * r * Math.sin(inc);

          mesh.position.set(x, y, z);
          halo.position.set(x, y, z);
          hitMesh.position.set(x, y, z);
        });

        // Synchronize 3D Gravitational Backlinks (Graph Edges)
        if (activeEdges.current.length > 0) {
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

  // Build / Rebuild Notes, Orbits and Gravitational Edges in 3D Scene
  useEffect(() => {
    if (!sceneRef.current || !nodesMeshGroup.current || !orbitsGroup.current || !edgesGroupRef.current || !graphData) return;

    // Properly dispose previous geometry & materials without leaks
    disposeHierarchy(nodesMeshGroup.current);
    disposeHierarchy(orbitsGroup.current);
    disposeHierarchy(edgesGroupRef.current);

    nodeMeshes.current.clear();
    hitTargets.current = [];
    activeEdges.current = [];

    const sphereGeo = new THREE.SphereGeometry(0.35, 24, 24);
    const hitGeo = new THREE.SphereGeometry(1.2, 8, 8);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const visibleNodeIds = new Set<string>();

    // 1. Create Orbital Notes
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
      const isSelected = selectedNoteId === node.id;

      // Orbital Ring Trace
      const ringGeo = new THREE.BufferGeometry();
      const ringPts = [];
      const segments = 80;
      for (let i = 0; i <= segments; i++) {
        const theta = (i / segments) * Math.PI * 2;
        const rx = Math.cos(theta) * node.orbit_radius;
        const rz = Math.sin(theta) * node.orbit_radius;
        const ry = Math.sin(theta) * node.orbit_radius * Math.sin(node.orbit_inclination);
        ringPts.push(new THREE.Vector3(rx, ry, rz));
      }
      ringGeo.setFromPoints(ringPts);
      const ringMat = new THREE.LineBasicMaterial({
        color: hexColor,
        transparent: true,
        opacity: matchesSearch ? (isSelected ? 0.6 : 0.15) : 0.04,
      });
      const orbitLine = new THREE.Line(ringGeo, ringMat);
      orbitsGroup.current!.add(orbitLine);

      // Node Sphere
      const meshMat = new THREE.MeshStandardMaterial({
        color: hexColor,
        emissive: hexColor,
        emissiveIntensity: matchesSearch ? (isSelected ? 1.6 : 0.8) : 0.2,
        roughness: 0.2,
        metalness: 0.8,
      });
      const mesh = new THREE.Mesh(sphereGeo, meshMat);
      const scale = (node.size * 0.75) * (isSelected ? 1.6 : 1.0);
      mesh.scale.set(scale, scale, scale);

      // Luminous Glow Sprite
      const spriteCanvas = document.createElement('canvas');
      spriteCanvas.width = 64;
      spriteCanvas.height = 64;
      const sCtx = spriteCanvas.getContext('2d')!;
      const sGrad = sCtx.createRadialGradient(32, 32, 2, 32, 32, 32);
      const rgb = new THREE.Color(hexColor);
      sGrad.addColorStop(0, `rgba(${Math.floor(rgb.r * 255)}, ${Math.floor(rgb.g * 255)}, ${Math.floor(rgb.b * 255)}, 0.9)`);
      sGrad.addColorStop(0.5, `rgba(${Math.floor(rgb.r * 255)}, ${Math.floor(rgb.g * 255)}, ${Math.floor(rgb.b * 255)}, 0.3)`);
      sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sCtx.fillStyle = sGrad;
      sCtx.fillRect(0, 0, 64, 64);
      const spriteTex = new THREE.CanvasTexture(spriteCanvas);
      const spriteMat = new THREE.SpriteMaterial({
        map: spriteTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        opacity: matchesSearch ? (isSelected ? 0.95 : 0.75) : 0.2,
      });
      const halo = new THREE.Sprite(spriteMat);
      halo.scale.set(scale * 3.0, scale * 3.0, 1);

      // Enlarged Hit Target for seamless clicking
      const hitMesh = new THREE.Mesh(hitGeo, hitMat);
      hitMesh.userData = { noteId: node.id };

      // Initial position
      const p = node.initial_phase;
      const r = node.orbit_radius;
      const x = Math.cos(p) * r;
      const z = Math.sin(p) * r;
      const y = Math.sin(p) * r * Math.sin(node.orbit_inclination);
      mesh.position.set(x, y, z);
      halo.position.set(x, y, z);
      hitMesh.position.set(x, y, z);

      nodesMeshGroup.current!.add(mesh);
      nodesMeshGroup.current!.add(halo);
      nodesMeshGroup.current!.add(hitMesh);

      hitTargets.current.push(hitMesh);
      nodeMeshes.current.set(node.id, { mesh, halo, hitMesh, data: { ...node } });
    });

    // 2. Build 3D Gravitational Backlinks (Graph Edges)
    if (showEdges && graphData.edges && graphData.edges.length > 0) {
      const edgesToAdd = graphData.edges.filter(
        (e) => visibleNodeIds.has(e.source) && visibleNodeIds.has(e.target)
      );

      edgesToAdd.forEach((edge) => {
        const isRelevant = selectedNoteId === edge.source || selectedNoteId === edge.target;
        const lineGeo = new THREE.BufferGeometry();
        const positions = new Float32Array(6); // 2 vertices * 3 coords
        lineGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const lineMat = new THREE.LineBasicMaterial({
          color: isRelevant ? 0x00f0ff : 0x6366f1,
          transparent: true,
          opacity: isRelevant ? 0.85 : 0.18,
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
  }, [graphData, selectedCluster, activeSearch, selectedNoteId, showEdges]);

  // Update edge opacities on hover or selected note changes
  useEffect(() => {
    if (activeEdges.current.length === 0) return;
    const focusId = selectedNoteId || hoveredNode?.node.id;

    activeEdges.current.forEach((edge) => {
      const isConnected = focusId ? (edge.sourceId === focusId || edge.targetId === focusId) : false;
      if (focusId) {
        if (isConnected) {
          edge.mat.color.setHex(0x00f0ff);
          edge.mat.opacity = 0.9;
        } else {
          edge.mat.color.setHex(0x6366f1);
          edge.mat.opacity = 0.04;
        }
      } else {
        edge.mat.color.setHex(0x6366f1);
        edge.mat.opacity = 0.18;
      }
    });
  }, [selectedNoteId, hoveredNode]);

  const resetCamera = () => {
    cameraAngle.current = { theta: 0.8, phi: 1.1, radius: 36 };
    targetCameraAngle.current = { theta: 0.8, phi: 1.1, radius: 36 };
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
          <Orbit className="w-4 h-4 text-cyan-400 animate-spin" style={{ animationDuration: '12s' }} />
          <span className="text-xs font-semibold text-cyan-300 tracking-wider uppercase">
            Sagittarius A* • {graphData?.total_notes || 0} Notas • {graphData?.edges?.length || 0} Backlinks
          </span>
        </div>

        {/* Search Input */}
        <div className="relative flex items-center">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filtrar notas no disco..."
            className="w-44 md:w-56 pl-8 pr-3 py-1 text-xs bg-slate-900/80 border border-slate-700/60 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-400 backdrop-blur-md transition-all"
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

        {/* Orbit Speed, Backlink Toggle & Play Controls */}
        <div className="flex items-center gap-1.5 bg-slate-900/80 backdrop-blur-md px-2 py-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setShowEdges(!showEdges)}
            title={showEdges ? 'Ocultar Gravitational Links' : 'Exibir Gravitational Links'}
            className={`p-1.5 rounded-lg transition ${
              showEdges ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => setIsPlaying(!isPlaying)}
            title={isPlaying ? 'Pausar Órbita' : 'Iniciar Órbita'}
            className="p-1.5 rounded-lg text-slate-300 hover:text-cyan-400 hover:bg-slate-800 transition"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>

          <button
            onClick={() => setSpeedMultiplier((s) => (s >= 2.0 ? 0.5 : s + 0.5))}
            className="px-2 py-0.5 text-[10px] font-mono font-medium rounded text-cyan-300 hover:bg-slate-800 transition"
            title="Velocidade Orbital"
          >
            {speedMultiplier}x
          </button>

          <button
            onClick={resetCamera}
            title="Recentralizar Câmera"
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
          return (
            <button
              key={c}
              onClick={() => setSelectedCluster(c)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border backdrop-blur-md transition-all ${
                isAct
                  ? 'bg-cyan-500/20 border-cyan-400/80 text-cyan-200 shadow-md shadow-cyan-500/20'
                  : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {c}
            </button>
          );
        })}
      </div>

      {/* 3D WebGL Canvas */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing flex-1" />

      {/* Floating Holographic Tooltip on Hover */}
      {hoveredNode && (
        <div
          className="absolute z-30 pointer-events-none transform -translate-x-1/2 -translate-y-full mb-3 px-3 py-2 bg-slate-900/95 border border-cyan-400/60 rounded-xl shadow-2xl backdrop-blur-lg text-left"
          style={{ left: hoveredNode.x, top: hoveredNode.y }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-2 h-2 rounded-full shadow-sm"
              style={{ backgroundColor: `#${(CLUSTER_COLORS[hoveredNode.node.cluster] || 0x94a3b8).toString(16).padStart(6, '0')}` }}
            />
            <span className="text-[10px] uppercase font-mono font-bold tracking-wider text-cyan-400">
              {hoveredNode.node.cluster}
            </span>
          </div>
          <div className="text-xs font-semibold text-slate-100 max-w-[200px] truncate">
            {hoveredNode.node.title}
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-2">
            <span>🔗 {hoveredNode.node.backlinks_count} backlinks</span>
            <span>⚡ Raio: {hoveredNode.node.orbit_radius} AU</span>
          </div>
          {hoveredNode.node.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1.5">
              {hoveredNode.node.tags.slice(0, 3).map((t) => (
                <span key={t} className="text-[9px] px-1.5 py-0.2 bg-cyan-950/60 text-cyan-300 rounded border border-cyan-800/40">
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
