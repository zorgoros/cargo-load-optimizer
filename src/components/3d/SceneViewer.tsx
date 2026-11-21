import { BrickWall, Crosshair } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { PackingResult, VehicleDefinition, WallClearance } from '../../types/cargo';

interface SceneViewerProps {
  vehicle: VehicleDefinition;
  packingResult: PackingResult;
  activeLayer: number;
  showVoidSpaces: boolean;
  showRails: boolean;
  viewAngle: 'perspective' | 'top' | 'side' | 'front';
  /** Bumped on every view-button press, so pressing the current view again re-frames the camera */
  viewNonce?: number;
  clearance?: WallClearance;
  theme?: AppTheme;
  lang?: Language;
  onCenterLoad?: () => void;
  onRegisterCapture?: (fn: () => string) => void;
  /** A small view in the side-by-side grid: no overlays, a shorter frame */
  compact?: boolean;
}

// Frees GPU memory of everything in a group before it is rebuilt (group.clear() alone leaks geometries and materials).
function clearGroup(group: THREE.Group) {
  group.traverse((o) => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
  });
  group.clear();
}

// A quiet floor grid: one colour for every line, so no bright axis lines cut through the scene.
function makeGrid(theme: AppTheme) {
  const c = theme === 'light' ? 0xcbd5e1 : theme === 'contrast' ? 0x854d0e : 0x1c2638;
  const grid = new THREE.GridHelper(60, 60, c, c);
  grid.position.y = -0.495;
  return grid;
}

export const SceneViewer: React.FC<SceneViewerProps> = ({
  vehicle,
  packingResult,
  activeLayer,
  showVoidSpaces,
  showRails,
  viewAngle,
  viewNonce = 0,
  clearance,
  theme = 'dark',
  lang = 'fa',
  onCenterLoad,
  onRegisterCapture,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const gridRef = useRef<THREE.GridHelper | null>(null);

  const [wallStyle, setWallStyle] = useState<'transparent' | 'wireframe_only' | 'open_cutaway'>('open_cutaway');

  const vehicleGroupRef = useRef<THREE.Group>(new THREE.Group());
  const cargoGroupRef = useRef<THREE.Group>(new THREE.Group());
  const voidGroupRef = useRef<THREE.Group>(new THREE.Group());
  const clearanceGroupRef = useRef<THREE.Group>(new THREE.Group());
  // Draw only when something changed: several views side by side must not keep a laptop's GPU busy.
  const dirty = useRef(true);

  const SCALE = 0.001; // 1 unit = 1000 mm (1 meter)
  const t = translations[lang];

  // Initialize Three.js
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    const isLight = theme === 'light';
    const bgColor = isLight ? '#e2e8f0' : theme === 'contrast' ? '#000000' : '#0f1729';
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, 0.012);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 150);
    camera.position.set(13, 9, 15);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isLight ? 1.05 : 1.2;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 + 0.02;
    controls.minDistance = 3;
    controls.maxDistance = 60;
    controlsRef.current = controls;
    controls.addEventListener('change', () => { dirty.current = true; });

    // Lighting Setup
    const hemiLight = new THREE.HemisphereLight(
      isLight ? 0xffffff : 0xe0f2fe,
      isLight ? 0x94a3b8 : 0x0f172a,
      isLight ? 0.9 : 0.7
    );
    hemiLight.position.set(0, 30, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.4);
    keyLight.position.set(22, 28, 20);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 80;
    keyLight.shadow.bias = -0.0001;
    keyLight.shadow.normalBias = 0.02;
    // The default shadow box is 10 m wide, shorter than a wagon; cover the whole vehicle.
    Object.assign(keyLight.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
    scene.add(keyLight);

    // Invisible ground that only shows the shadows, so the vehicle sits on something.
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.ShadowMaterial({ opacity: isLight ? 0.18 : 0.35 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.49;
    ground.receiveShadow = true;
    scene.add(ground);

    const fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.6);
    fillLight.position.set(-20, 16, -18);
    scene.add(fillLight);

    // Ground Grid
    const gridHelper = makeGrid(theme);
    gridRef.current = gridHelper;
    scene.add(gridHelper);

    scene.add(vehicleGroupRef.current);
    scene.add(cargoGroupRef.current);
    scene.add(voidGroupRef.current);
    scene.add(clearanceGroupRef.current);

    // Snapshot function with pure white background for printing
    if (onRegisterCapture) {
      onRegisterCapture(() => {
        const prevBg = scene.background;
        const prevFog = scene.fog;
        const grid = gridRef.current;
        const prevGridVis = grid?.visible ?? false;

        // Force crisp studio white background for print
        scene.background = new THREE.Color('#ffffff');
        scene.fog = null;
        if (grid) grid.visible = false;

        renderer.render(scene, camera);
        const dataUrl = renderer.domElement.toDataURL('image/png');

        // Restore active theme background
        scene.background = prevBg;
        scene.fog = prevFog;
        if (grid) grid.visible = prevGridVis;
        renderer.render(scene, camera);

        return dataUrl;
      });
    }

    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
      dirty.current = true;
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      if (dirty.current) {
        dirty.current = false;
        renderer.render(scene, camera);
      }
    };
    animate();

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      renderer.forceContextLoss(); // browsers cap live WebGL contexts; the grid opens and closes several
      controls.dispose();
    };
  }, []);

  // Update theme background colors on theme change
  useEffect(() => {
    const scene = sceneRef.current;
    const grid = gridRef.current;
    if (!scene) return;

    const isLight = theme === 'light';
    const bgColor = isLight ? '#e2e8f0' : theme === 'contrast' ? '#000000' : '#0f1729';
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, 0.012);

    if (grid) {
      scene.remove(grid);
      grid.dispose();
      const next = makeGrid(theme);
      gridRef.current = next;
      scene.add(next);
    }
    dirty.current = true;
  }, [theme]);

  // Camera presets
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const vL = vehicle.internalLength * SCALE;
    const vH = (vehicle.allowOverHeight && vehicle.maxLoadingHeight ? vehicle.maxLoadingHeight : vehicle.internalHeight) * SCALE;
    const vW = vehicle.internalWidth * SCALE;
    const target = new THREE.Vector3(0, vH / 2, 0);
    controls.target.copy(target);

    const radius = 0.5 * Math.hypot(vL, vW, vH);
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);

    const dir =
      viewAngle === 'top' ? new THREE.Vector3(0, 1, 0.0001)
      : viewAngle === 'side' ? new THREE.Vector3(0, 0, 1)
      : viewAngle === 'front' ? new THREE.Vector3(-1, 0, 0)
      : new THREE.Vector3(0.55, 0.5, 0.75);
    dir.normalize();

    // Start from the bounding sphere (always fits), then move in while every corner of the vehicle stays on screen.
    const corners = [-1, 1].flatMap((sx) => [0, 1].flatMap((sy) => [-1, 1].map((sz) =>
      new THREE.Vector3((sx * vL) / 2, sy * vH, (sz * vW) / 2))));
    const fits = (d: number) => {
      camera.position.copy(target).addScaledVector(dir, d);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      return corners.every((c) => {
        const p = c.clone().project(camera);
        return Math.abs(p.x) <= 0.92 && Math.abs(p.y) <= 0.85;
      });
    };
    let dist = radius / Math.sin(Math.min(vFov, hFov) / 2);
    for (let i = 0; i < 30 && fits(dist * 0.95); i++) dist *= 0.95;
    camera.position.copy(target).addScaledVector(dir, dist);
    controls.maxDistance = Math.max(60, dist * 2.5);
    controls.update();
    dirty.current = true;
  }, [viewAngle, viewNonce, vehicle]);

  // Build Detailed 3D Vehicle (Wagon or Container with Industrial Realism)
  useEffect(() => {
    const group = vehicleGroupRef.current;
    clearGroup(group);

    const vL = vehicle.internalLength * SCALE;
    const wallH = vehicle.internalHeight * SCALE;
    const vW = vehicle.internalWidth * SCALE;
    const isWagon = vehicle.category === 'wagon';

    // 1. Heavy Steel Floor Deck
    const floorThickness = 0.08;
    const floorGeo = new THREE.BoxGeometry(vL + 0.1, floorThickness, vW + 0.1);
    const floorMat = new THREE.MeshStandardMaterial({
      color: isWagon ? 0x1e293b : 0x334155,
      roughness: 0.6,
      metalness: 0.4,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -floorThickness / 2, 0);
    floor.receiveShadow = true;
    group.add(floor);

    // 2. Corner Stanchions & Top Edge Rails
    const postGeo = new THREE.BoxGeometry(0.08, wallH, 0.08);
    const postMat = new THREE.MeshStandardMaterial({
      color: isWagon ? 0xf59e0b : 0x1d4ed8,
      metalness: 0.5,
      roughness: 0.4,
    });

    // 4 Corner Posts
    [[-vL / 2, -vW / 2], [-vL / 2, vW / 2], [vL / 2, -vW / 2], [vL / 2, vW / 2]].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(px, wallH / 2, pz);
      group.add(post);
    });

    // Top Reinforcement Rim Beams
    const topBeamGeoX = new THREE.BoxGeometry(vL, 0.05, 0.05);
    const topBeamMat = new THREE.MeshStandardMaterial({
      color: isWagon ? 0xd97706 : 0x0369a1,
      metalness: 0.6,
      roughness: 0.3,
    });
    const beamFar = new THREE.Mesh(topBeamGeoX, topBeamMat);
    beamFar.position.set(0, wallH, -vW / 2);
    group.add(beamFar);

    const beamNear = new THREE.Mesh(topBeamGeoX, topBeamMat);
    beamNear.position.set(0, wallH, vW / 2);
    group.add(beamNear);

    // 3. Realistic Corrugated Vertical Ribs (تیرک‌های تقویت دیواره شیاردار)
    const ribCount = Math.floor(vL / 0.8);
    const ribGeo = new THREE.BoxGeometry(0.04, wallH, 0.03);
    const ribMat = new THREE.MeshStandardMaterial({
      color: isWagon ? 0x3b4758 : 0x1e3a5f,
      roughness: 0.5,
      metalness: 0.3,
    });

    for (let i = 1; i < ribCount; i++) {
      const rx = -vL / 2 + (i * vL) / ribCount;
      // Far wall rib
      const ribFar = new THREE.Mesh(ribGeo, ribMat);
      ribFar.position.set(rx, wallH / 2, -vW / 2 - 0.015);
      group.add(ribFar);

      // Near wall rib (only if transparent or full walls)
      if (wallStyle !== 'open_cutaway') {
        const ribNear = new THREE.Mesh(ribGeo, ribMat);
        ribNear.position.set(rx, wallH / 2, vW / 2 + 0.015);
        group.add(ribNear);
      }
    }

    // 4. Wall Paneling based on WallStyle
    const boxGeo = new THREE.BoxGeometry(vL, wallH, vW);
    if (wallStyle === 'transparent') {
      const wallMat = new THREE.MeshPhysicalMaterial({
        color: isWagon ? 0x475569 : 0x1e293b,
        transparent: true,
        opacity: 0.2,
        roughness: 0.3,
        metalness: 0.3,
        side: THREE.DoubleSide,
      });
      const wallMesh = new THREE.Mesh(boxGeo, wallMat);
      wallMesh.position.set(0, wallH / 2, 0);
      group.add(wallMesh);
    } else if (wallStyle === 'open_cutaway') {
      // Cutaway: Show Solid Rear Wall and End Wall, keep near side and top open
      const rearWallGeo = new THREE.PlaneGeometry(vL, wallH);
      const wallMat = new THREE.MeshStandardMaterial({
        color: isWagon ? 0x334155 : 0x1e293b,
        roughness: 0.5,
        metalness: 0.2,
        side: THREE.DoubleSide,
      });
      const farWall = new THREE.Mesh(rearWallGeo, wallMat);
      farWall.position.set(0, wallH / 2, -vW / 2);
      group.add(farWall);

      const endWallGeo = new THREE.PlaneGeometry(vW, wallH);
      const endWall = new THREE.Mesh(endWallGeo, wallMat);
      endWall.rotation.y = Math.PI / 2;
      endWall.position.set(vL / 2, wallH / 2, 0);
      group.add(endWall);
    }

    // Wireframe edge boundary
    const edgesGeo = new THREE.EdgesGeometry(boxGeo);
    const edgesMat = new THREE.LineBasicMaterial({
      color: isWagon ? 0xf59e0b : 0x1d4ed8,
      linewidth: 2,
    });
    const wireframeBox = new THREE.LineSegments(edgesGeo, edgesMat);
    wireframeBox.position.set(0, wallH / 2, 0);
    group.add(wireframeBox);

    // 5. Over-Height loading frame (گیج بارگیری راه‌آهن)
    if (vehicle.allowOverHeight && vehicle.maxLoadingHeight && vehicle.maxLoadingHeight > vehicle.internalHeight) {
      const maxH = vehicle.maxLoadingHeight * SCALE;
      const extraH = maxH - wallH;

      const gaugeBoxGeo = new THREE.BoxGeometry(vL, extraH, vW);
      const gaugeEdges = new THREE.EdgesGeometry(gaugeBoxGeo);
      const gaugeLine = new THREE.LineSegments(
        gaugeEdges,
        new THREE.LineDashedMaterial({
          color: 0xf59e0b,
          dashSize: 0.3,
          gapSize: 0.15,
        })
      );
      gaugeLine.computeLineDistances();
      gaugeLine.position.set(0, wallH + extraH / 2, 0);
      group.add(gaugeLine);
    }

    // 6. Railway Couplers, Buffers, Track & Bogies
    if (isWagon) {
      // Couplers & Buffers at both ends
      const bufferGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.15, 12);
      bufferGeo.rotateX(Math.PI / 2);
      const bufferMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.9, roughness: 0.2 });

      [-vL / 2 - 0.08, vL / 2 + 0.08].forEach((bx) => {
        // Left buffer
        const bufL = new THREE.Mesh(bufferGeo, bufferMat);
        bufL.position.set(bx, -0.05, -0.5);
        group.add(bufL);
        // Right buffer
        const bufR = new THREE.Mesh(bufferGeo, bufferMat);
        bufR.position.set(bx, -0.05, 0.5);
        group.add(bufR);
        // Central train coupler
        const couplerGeo = new THREE.BoxGeometry(0.16, 0.12, 0.15);
        const coupler = new THREE.Mesh(couplerGeo, bufferMat);
        coupler.position.set(bx, -0.05, 0);
        group.add(coupler);
      });

      if (showRails) {
        // Ballast Bed (بستر سنگی زیر ریل)
        const ballastGeo = new THREE.BoxGeometry(vL * 1.5, 0.15, 2.6);
        const ballastMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.9,
          metalness: 0.1,
        });
        const ballast = new THREE.Mesh(ballastGeo, ballastMat);
        ballast.position.set(0, -0.42, 0);
        ballast.receiveShadow = true;
        group.add(ballast);

        // Sleepers (تراورس‌های چوبی/بتنی)
        const sleeperCount = Math.floor(vL * 1.5 / 0.55);
        const sleeperGeo = new THREE.BoxGeometry(0.18, 0.08, 2.2);
        const sleeperMat = new THREE.MeshStandardMaterial({
          color: 0x27272a,
          roughness: 0.85,
        });
        for (let i = 0; i < sleeperCount; i++) {
          const sleeper = new THREE.Mesh(sleeperGeo, sleeperMat);
          sleeper.position.set(-vL * 0.75 + i * 0.55, -0.32, 0);
          group.add(sleeper);
        }

        // Shiny Steel Rails (ریل‌های فلزی درخشان)
        const railGeo = new THREE.BoxGeometry(vL * 1.5, 0.09, 0.06);
        const railMat = new THREE.MeshStandardMaterial({
          color: 0xcfd8dc,
          metalness: 0.95,
          roughness: 0.15,
        });

        const leftRail = new THREE.Mesh(railGeo, railMat);
        leftRail.position.set(0, -0.24, -0.715);
        group.add(leftRail);

        const rightRail = new THREE.Mesh(railGeo, railMat);
        rightRail.position.set(0, -0.24, 0.715);
        group.add(rightRail);

        // Realistic Bogies & Wheels (چرخ‌ها و فنرهای بوژی)
        const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.08, 18);
        const wheelMat = new THREE.MeshStandardMaterial({
          color: 0x1e293b,
          metalness: 0.9,
          roughness: 0.2,
        });
        wheelGeo.rotateZ(Math.PI / 2);

        const bogieSpan = (vehicle.bogieDistance || vehicle.internalLength * 0.7) * SCALE;
        [-bogieSpan / 2, bogieSpan / 2].forEach((bx) => {
          // Bogie side frame
          const frameGeo = new THREE.BoxGeometry(1.6, 0.12, 0.06);
          const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 });
          const f1 = new THREE.Mesh(frameGeo, frameMat);
          f1.position.set(bx, -0.15, -0.72);
          group.add(f1);
          const f2 = new THREE.Mesh(frameGeo, frameMat);
          f2.position.set(bx, -0.15, 0.72);
          group.add(f2);

          [-0.55, 0.55].forEach((axleOffset) => {
            const w1 = new THREE.Mesh(wheelGeo, wheelMat);
            w1.position.set(bx + axleOffset, -0.16, -0.715);
            group.add(w1);

            const w2 = new THREE.Mesh(wheelGeo, wheelMat);
            w2.position.set(bx + axleOffset, -0.16, 0.715);
            group.add(w2);

            const axleGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.45, 10);
            axleGeo.rotateX(Math.PI / 2);
            const axle = new THREE.Mesh(axleGeo, wheelMat);
            axle.position.set(bx + axleOffset, -0.16, 0);
            group.add(axle);
          });
        });
      }
    } else {
      // Container: Add Corner Castings (گوشواره‌های کانتینری در ۸ گوشه)
      const cornerGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      const cornerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 });
      [
        [-vL / 2, 0, -vW / 2], [-vL / 2, 0, vW / 2], [vL / 2, 0, -vW / 2], [vL / 2, 0, vW / 2],
        [-vL / 2, wallH, -vW / 2], [-vL / 2, wallH, vW / 2], [vL / 2, wallH, -vW / 2], [vL / 2, wallH, vW / 2]
      ].forEach(([cx, cy, cz]) => {
        const corner = new THREE.Mesh(cornerGeo, cornerMat);
        corner.position.set(cx, cy, cz);
        group.add(corner);
      });
    }

    // Door Aperture Indicator (Front open indicator)
    const doorFrameGeo = new THREE.PlaneGeometry(vW, wallH);
    const doorFrameEdges = new THREE.EdgesGeometry(doorFrameGeo);
    const doorFrameLine = new THREE.LineSegments(
      doorFrameEdges,
      new THREE.LineDashedMaterial({ color: 0x22c55e, dashSize: 0.3, gapSize: 0.1 })
    );
    doorFrameLine.computeLineDistances();
    doorFrameLine.rotation.y = Math.PI / 2;
    doorFrameLine.position.set(-vL / 2, wallH / 2, 0);
    group.add(doorFrameLine);
    dirty.current = true;
  }, [vehicle, showRails, wallStyle]);

  // Render Wall Clearance Boundary
  useEffect(() => {
    const group = clearanceGroupRef.current;
    clearGroup(group);
    dirty.current = true;

    if (!clearance?.enabled) return;

    const vL = vehicle.internalLength * SCALE;
    const vW = vehicle.internalWidth * SCALE;
    const effectiveH = (vehicle.allowOverHeight && vehicle.maxLoadingHeight ? vehicle.maxLoadingHeight : vehicle.internalHeight) * SCALE;

    const front = packingResult.effectiveClearance.front * SCALE;
    const rear = packingResult.effectiveClearance.rear * SCALE;
    const left = packingResult.effectiveClearance.left * SCALE;
    const right = packingResult.effectiveClearance.right * SCALE;
    const top = packingResult.effectiveClearance.top * SCALE;

    const usableL = vL - (front + rear);
    const usableW = vW - (left + right);
    const usableH = effectiveH - top;

    if (usableL <= 0 || usableW <= 0 || usableH <= 0) return;

    const clearanceBoxGeo = new THREE.BoxGeometry(usableL, usableH, usableW);
    const edges = new THREE.EdgesGeometry(clearanceBoxGeo);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0x60a5fa,
      dashSize: 0.25,
      gapSize: 0.1,
    });
    const lineMesh = new THREE.LineSegments(edges, lineMat);
    lineMesh.computeLineDistances();

    const posX = -vL / 2 + front + usableL / 2;
    const posY = usableH / 2;
    const posZ = -vW / 2 + left + usableW / 2;

    lineMesh.position.set(posX, posY, posZ);
    group.add(lineMesh);

  }, [clearance, packingResult, vehicle]);

  // Render Cargo Packages (with realistic textures, bevel borders & packaging details)
  useEffect(() => {
    const group = cargoGroupRef.current;
    clearGroup(group);
    dirty.current = true;

    const vL = vehicle.internalLength * SCALE;
    const vW = vehicle.internalWidth * SCALE;
    const offsetX = -vL / 2;
    const offsetZ = -vW / 2;

    const placedBoxes = packingResult.placedBoxes;
    if (!placedBoxes || placedBoxes.length === 0) return;

    const geoCache = new Map<string, THREE.BoxGeometry>();
    const edgeCache = new Map<THREE.BoxGeometry, THREE.EdgesGeometry>();
    const matCache = new Map<string, THREE.MeshStandardMaterial>();
    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.55 });

    placedBoxes.forEach((b) => {
      if (activeLayer > 0 && b.layerIndex !== activeLayer) {
        return;
      }

      const bw = b.dimX * SCALE;
      const bh = b.dimY * SCALE;
      const bd = b.dimZ * SCALE;

      const posX = offsetX + b.x * SCALE + bw / 2;
      const posY = b.y * SCALE + bh / 2;
      const posZ = offsetZ + b.z * SCALE + bd / 2;

      const geoKey = `${bw}|${bh}|${bd}`;
      let geometry = geoCache.get(geoKey);
      if (!geometry) {
        geometry = new THREE.BoxGeometry(bw - 0.01, bh - 0.01, bd - 0.01);
        geoCache.set(geoKey, geometry);
        edgeCache.set(geometry, new THREE.EdgesGeometry(geometry));
      }
      const shade = b.layerIndex % 2 === 0 ? 0.84 : 1;
      const matKey = `${b.color}|${shade}`;
      let material = matCache.get(matKey);
      if (!material) {
        material = new THREE.MeshStandardMaterial({
          color: new THREE.Color(b.color).multiplyScalar(shade),
          roughness: 0.6,
          metalness: 0.05,
        });
        matCache.set(matKey, material);
      }

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(posX, posY, posZ);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Dark edge line for separation
      const wireframe = new THREE.LineSegments(edgeCache.get(geometry), lineMaterial);
      mesh.add(wireframe);

      group.add(mesh);
    });
  }, [packingResult, activeLayer, vehicle]);

  // Render Void Spaces
  useEffect(() => {
    const group = voidGroupRef.current;
    clearGroup(group);
    dirty.current = true;

    if (!showVoidSpaces) return;

    const vL = vehicle.internalLength * SCALE;
    const vW = vehicle.internalWidth * SCALE;
    const offsetX = -vL / 2;
    const offsetZ = -vW / 2;

    packingResult.voidSpaces.forEach((vs) => {
      const vw = vs.dimX * SCALE;
      const vh = vs.dimY * SCALE;
      const vd = vs.dimZ * SCALE;

      const posX = offsetX + vs.x * SCALE + vw / 2;
      const posY = vs.y * SCALE + vh / 2;
      const posZ = offsetZ + vs.z * SCALE + vd / 2;

      const geometry = new THREE.BoxGeometry(vw, vh, vd);
      const material = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.18,
      });

      const mesh = new THREE.Mesh(geometry, material);
      mesh.position.set(posX, posY, posZ);

      const edges = new THREE.EdgesGeometry(geometry);
      const lineMaterial = new THREE.LineBasicMaterial({
        color: 0xf87171,
        linewidth: 1,
      });
      const wireframe = new THREE.LineSegments(edges, lineMaterial);
      mesh.add(wireframe);

      group.add(mesh);
    });
  }, [packingResult, showVoidSpaces, vehicle]);

  return (
    <div
      className={`relative w-full ${compact ? 'h-[240px] sm:h-[280px]' : 'h-[50vh] min-h-[380px] max-h-[560px]'} rounded-2xl overflow-hidden shadow-2xl border transition-colors flex flex-col ${
        theme === 'light'
          ? 'bg-slate-200 border-slate-300'
          : theme === 'contrast'
          ? 'bg-black border-2 border-yellow-400'
          : 'bg-slate-950 border-slate-800'
      }`}
    >
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing flex-1" />

      {!compact && (<>
      {/* Floating Toolbar on Top Right */}
      <div
        className={`absolute top-3 right-3 flex items-center gap-1.5 backdrop-blur-md rounded-xl p-1 shadow-xl text-xs select-none z-10 border ${
          theme === 'light'
            ? 'bg-white/90 border-slate-300 text-slate-800'
            : theme === 'contrast'
            ? 'bg-black border-yellow-400 text-yellow-300'
            : 'bg-slate-900/85 border-slate-700/60 text-slate-200'
        }`}
      >
        <button
          onClick={() =>
            setWallStyle((prev) =>
              prev === 'open_cutaway'
                ? 'transparent'
                : prev === 'transparent'
                ? 'wireframe_only'
                : 'open_cutaway'
            )
          }
          className={`px-2.5 py-1 rounded-lg transition-colors flex items-center gap-1 ${
            theme === 'light'
              ? 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
          }`}
          title={t.wallCutaway}
        >
          <BrickWall className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[11px]">
            {wallStyle === 'open_cutaway'
              ? t.wallCutaway
              : wallStyle === 'transparent'
              ? t.wallGlass
              : t.wallWireframe}
          </span>
        </button>

        {onCenterLoad && (
          <button
            onClick={onCenterLoad}
            className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white transition-colors flex items-center gap-1 font-bold text-[11px] shadow-sm"
            title={t.centerLoad}
          >
            <Crosshair className="w-3.5 h-3.5 shrink-0" />
            <span>{t.centerLoad}</span>
          </button>
        )}
      </div>

      {/* Camera hint on Top Left */}
      <div
        className={`hidden lg:block absolute top-3 left-3 px-2 py-1 rounded-lg text-[10px] select-none border backdrop-blur-md ${
          theme === 'light'
            ? 'bg-white/80 border-slate-300 text-slate-600'
            : 'bg-slate-900/80 border-slate-800 text-slate-400'
        }`}
      >
        {t.cameraHint}
      </div>

      {/* Legend & Clearances Indicator on Bottom */}
      <div
        className={`absolute bottom-3 right-3 backdrop-blur-md rounded-lg px-2.5 py-1.5 text-[11px] flex flex-wrap items-center gap-3 shadow-lg select-none z-10 border ${
          theme === 'light'
            ? 'bg-white/90 border-slate-300 text-slate-800'
            : theme === 'contrast'
            ? 'bg-black border-yellow-400 text-yellow-300'
            : 'bg-slate-900/85 border-slate-700/60 text-slate-200'
        }`}
      >
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-amber-400 border border-amber-600"></div>
          <span>{t.boxesLoaded}</span>
        </div>

        {vehicle.allowOverHeight && (
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded border border-dashed border-amber-500 bg-amber-500/20"></div>
            <span className="text-amber-500 font-medium">
              {t.gaugeLimit} ({vehicle.maxLoadingHeight || 2800}mm)
            </span>
          </div>
        )}

        {clearance?.enabled && (
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded border border-dashed border-sky-400 bg-sky-500/20"></div>
            <span className="text-sky-500 font-medium">{t.clearanceDistance}</span>
          </div>
        )}

        {showVoidSpaces && (
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded bg-red-500/30 border border-red-500"></div>
            <span className="text-rose-500 font-medium">{t.showVoid}</span>
          </div>
        )}
      </div>
      </>)}
    </div>
  );
};
