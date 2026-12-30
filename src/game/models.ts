import * as THREE from 'three';
import { BbqDishId } from './types';
import {
  createBambooWeaveTexture,
  createCharcoalTexture,
  createContactShadowTexture,
  createCornKernelTexture,
  createSkylineWindowTexture,
  createStoneFloorTextures,
  createWoodTexture,
} from './textures';

export interface SceneTextures {
  stoneMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  bambooMap: THREE.CanvasTexture;
  charcoalMap: THREE.CanvasTexture;
  skylineMap: THREE.CanvasTexture;
  shadowMap: THREE.CanvasTexture;
  cornMap: THREE.CanvasTexture;
}

export function createAllTextures(maxAnisotropy: number): SceneTextures {
  const stone = createStoneFloorTextures(maxAnisotropy);
  return {
    stoneMap: stone.map,
    stoneBump: stone.bumpMap,
    woodMap: createWoodTexture(maxAnisotropy),
    bambooMap: createBambooWeaveTexture(maxAnisotropy),
    charcoalMap: createCharcoalTexture(maxAnisotropy),
    skylineMap: createSkylineWindowTexture(maxAnisotropy),
    shadowMap: createContactShadowTexture(),
    cornMap: createCornKernelTexture(maxAnisotropy),
  };
}

export interface HandRig {
  root: THREE.Group;
  rightHand: THREE.Group;
  leftHand: THREE.Group;
  sparklerProp: THREE.Group;
  sparklerTip: THREE.Object3D;
  petasanProp: THREE.Group;
  rocketProp: THREE.Group;
  rocketTip: THREE.Object3D;
  lighterFlame: THREE.Mesh;
  fanProp: THREE.Group;
  brushProp: THREE.Group;
  tongsProp: THREE.Group;
}

function buildHandMesh(isRight: boolean, sleeveColor: number): THREE.Group {
  const g = new THREE.Group();
  const sign = isRight ? 1 : -1;

  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xd49c76,
    roughness: 0.72,
    metalness: 0.02,
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: sleeveColor,
    roughness: 0.88,
    metalness: 0.05,
  });
  const cuffMat = new THREE.MeshStandardMaterial({
    color: 0xf4c163,
    roughness: 0.6,
    metalness: 0.12,
  });

  // Forearm sleeve
  const forearm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.056, 0.068, 0.42, 12),
    sleeveMat,
  );
  forearm.rotation.x = Math.PI / 2;
  forearm.position.set(0, -0.02, 0.25);
  g.add(forearm);

  // Accent cuff band
  const cuff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.032, 12),
    cuffMat,
  );
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, -0.015, 0.065);
  g.add(cuff);

  // Wrist
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.05, 0.08, 10), skinMat);
  wrist.rotation.x = Math.PI / 2;
  wrist.position.set(0, -0.01, 0.03);
  g.add(wrist);

  // Sculpted palm (beveled rounded box silhouette)
  const palm = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.052, 0.11), skinMat);
  palm.position.set(0, 0, -0.035);
  g.add(palm);

  // Thumb
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.048, 6, 8), skinMat);
  thumb.position.set(-sign * 0.055, 0.018, -0.035);
  thumb.rotation.set(-0.5, 0, sign * 0.65);
  g.add(thumb);

  // 4 curved gripping fingers
  const fingerOffsets = [-0.033, -0.011, 0.011, 0.033];
  const fingerLengths = [0.052, 0.06, 0.056, 0.046];
  fingerOffsets.forEach((fx, idx) => {
    const f = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.012, fingerLengths[idx], 4, 8),
      skinMat,
    );
    f.position.set(fx, 0.016, -0.092);
    f.rotation.x = 1.05;
    g.add(f);
  });

  return g;
}

export function createHandRig(textures: SceneTextures): HandRig {
  const root = new THREE.Group();

  const rightHand = buildHandMesh(true, 0x1b2640);
  rightHand.position.set(0.36, -0.34, -0.52);
  rightHand.rotation.set(0.14, -0.22, 0.08);
  root.add(rightHand);

  const leftHand = buildHandMesh(false, 0x1b2640);
  leftHand.position.set(-0.38, -0.36, -0.54);
  leftHand.rotation.set(0.22, 0.36, -0.14);
  root.add(leftHand);

  // Brass lighter in left hand
  const lighterGroup = new THREE.Group();
  const lighterBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.036, 0.062, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xd4a442, roughness: 0.24, metalness: 0.92 }),
  );
  lighterGroup.add(lighterBody);
  const lighterShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.028, 0.02, 0.016),
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.2, metalness: 0.95 }),
  );
  lighterShield.position.y = 0.038;
  lighterGroup.add(lighterShield);
  const lighterFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.013, 0.044, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd166, fog: false }),
  );
  lighterFlame.position.set(0, 0.066, 0);
  lighterGroup.add(lighterFlame);
  lighterGroup.position.set(0.015, 0.04, -0.075);
  lighterGroup.rotation.set(-0.3, 0, -0.22);
  leftHand.add(lighterGroup);

  // 1. Sparkler prop (kembang api tangan)
  const sparklerProp = new THREE.Group();
  const wire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.005, 0.36, 8),
    new THREE.MeshStandardMaterial({ color: 0xaab2c0, roughness: 0.32, metalness: 0.88 }),
  );
  wire.rotation.x = Math.PI / 2;
  wire.position.set(0, 0.03, -0.17);
  sparklerProp.add(wire);

  const coating = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.01, 0.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x625f68, roughness: 0.88, metalness: 0.12 }),
  );
  coating.rotation.x = Math.PI / 2;
  coating.position.set(0, 0.03, -0.25);
  sparklerProp.add(coating);

  const emberGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.02, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false }),
  );
  emberGlow.position.set(0, 0.03, -0.355);
  sparklerProp.add(emberGlow);

  const sparklerTip = new THREE.Object3D();
  sparklerTip.position.set(0, 0.03, -0.365);
  sparklerProp.add(sparklerTip);
  rightHand.add(sparklerProp);

  // 2. Petasan (firecracker bundle)
  const petasanProp = new THREE.Group();
  const redPaper = new THREE.MeshStandardMaterial({ color: 0xd92626, roughness: 0.68, metalness: 0.06 });
  const goldBand = new THREE.MeshStandardMaterial({ color: 0xf4c145, roughness: 0.3, metalness: 0.85 });
  for (let i = -1; i <= 1; i++) {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 12), redPaper);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(i * 0.028, 0.034 + (i === 0 ? 0.012 : 0), -0.095);
    petasanProp.add(tube);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.022, 12), goldBand);
    band.rotation.x = Math.PI / 2;
    band.position.set(i * 0.028, 0.034 + (i === 0 ? 0.012 : 0), -0.095);
    petasanProp.add(band);
  }
  const fuse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, 0.072, 6),
    new THREE.MeshStandardMaterial({ color: 0x7cb369, roughness: 0.9 }),
  );
  fuse.rotation.x = 0.7;
  fuse.position.set(0, 0.07, -0.165);
  petasanProp.add(fuse);
  petasanProp.visible = false;
  rightHand.add(petasanProp);

  // 3. Sky Rocket Launch Tube (kembang api besar / Roman candle tube)
  const rocketProp = new THREE.Group();
  const tubeBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.032, 0.42, 14),
    new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.52, metalness: 0.3 }),
  );
  tubeBody.rotation.x = Math.PI / 2 + 0.38;
  tubeBody.position.set(0, 0.065, -0.15);
  rocketProp.add(tubeBody);

  const goldStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0305, 0.0305, 0.048, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4c145, roughness: 0.28, metalness: 0.88 }),
  );
  goldStripe.rotation.x = Math.PI / 2 + 0.38;
  goldStripe.position.set(0, 0.095, -0.23);
  rocketProp.add(goldStripe);

  const redStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0315, 0.0315, 0.032, 14),
    new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.45, metalness: 0.2 }),
  );
  redStripe.rotation.x = Math.PI / 2 + 0.38;
  redStripe.position.set(0, 0.032, -0.07);
  rocketProp.add(redStripe);

  const muzzleRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.029, 0.006, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.32, metalness: 0.8 }),
  );
  muzzleRim.rotation.x = 0.38;
  muzzleRim.position.set(0, 0.14, -0.34);
  rocketProp.add(muzzleRim);

  const rocketTip = new THREE.Object3D();
  rocketTip.position.set(0, 0.15, -0.36);
  rocketProp.add(rocketTip);
  rocketProp.visible = false;
  rightHand.add(rocketProp);

  // 4. BBQ Bamboo Fan (Kipas Anyaman Bambu)
  const fanProp = new THREE.Group();
  const fanHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.016, 0.26, 8),
    new THREE.MeshStandardMaterial({ color: 0x7c532d, roughness: 0.82, metalness: 0.05 }),
  );
  fanHandle.rotation.x = Math.PI / 2;
  fanHandle.position.set(0, 0.02, -0.1);
  fanProp.add(fanHandle);

  const fanBlade = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.016, 0.22),
    new THREE.MeshStandardMaterial({
      map: textures.bambooMap,
      roughness: 0.78,
      metalness: 0.04,
      color: 0xffffff,
    }),
  );
  fanBlade.position.set(0, 0.02, -0.27);
  fanProp.add(fanBlade);

  const fanEdge = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.008, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0x8f5b28, roughness: 0.8 }),
  );
  fanEdge.rotation.x = Math.PI / 2;
  fanEdge.scale.set(1.06, 0.96, 1);
  fanEdge.position.set(0, 0.02, -0.27);
  fanProp.add(fanEdge);
  fanProp.visible = false;
  rightHand.add(fanProp);

  // 5. BBQ Basting Brush (Kuas Bumbu)
  const brushProp = new THREE.Group();
  const bHandle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.018, 0.25, 10),
    new THREE.MeshStandardMaterial({ map: textures.woodMap, roughness: 0.75, color: 0xffffff }),
  );
  bHandle.rotation.x = Math.PI / 2;
  bHandle.position.set(0, 0.02, -0.1);
  brushProp.add(bHandle);

  const ferrule = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.022, 0.04, 10),
    new THREE.MeshStandardMaterial({ color: 0xc8ccd6, roughness: 0.25, metalness: 0.92 }),
  );
  ferrule.rotation.x = Math.PI / 2;
  ferrule.position.set(0, 0.02, -0.24);
  brushProp.add(ferrule);

  const bristles = new THREE.Mesh(
    new THREE.BoxGeometry(0.056, 0.024, 0.075),
    new THREE.MeshStandardMaterial({ color: 0x6b2f10, roughness: 0.42, metalness: 0.08 }),
  );
  bristles.position.set(0, 0.02, -0.295);
  brushProp.add(bristles);
  brushProp.visible = false;
  rightHand.add(brushProp);

  // 6. BBQ Steel Tongs (Capit)
  const tongsProp = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xd0d7e2, roughness: 0.22, metalness: 0.95 });
  const armL = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.34), steelMat);
  armL.position.set(-0.022, 0.02, -0.22);
  armL.rotation.y = -0.08;
  tongsProp.add(armL);
  const armR = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.34), steelMat);
  armR.position.set(0.022, 0.02, -0.22);
  armR.rotation.y = 0.08;
  tongsProp.add(armR);
  const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.025, 10), steelMat);
  pivot.position.set(0, 0.02, -0.05);
  tongsProp.add(pivot);
  tongsProp.visible = false;
  rightHand.add(tongsProp);

  return {
    root,
    rightHand,
    leftHand,
    sparklerProp,
    sparklerTip,
    petasanProp,
    rocketProp,
    rocketTip,
    lighterFlame,
    fanProp,
    brushProp,
    tongsProp,
  };
}

export interface GrillStationRefs {
  group: THREE.Group;
  charcoalMat: THREE.MeshStandardMaterial;
  emberLight: THREE.PointLight;
  foodAnchor: THREE.Group;
  itemGroups: THREE.Group[];
  itemMaterials: THREE.MeshStandardMaterial[];
  itemHitboxes: THREE.Mesh[];
}

export function buildGrillStation(textures: SceneTextures): GrillStationRefs {
  const group = new THREE.Group();
  // Positioned on the right courtyard deck, nicely angled toward the skyline
  group.position.set(3.2, 0, -1.6);
  group.rotation.y = -0.58;

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x22262f,
    roughness: 0.72,
    metalness: 0.58,
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0xbac3cf,
    roughness: 0.28,
    metalness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.04,
  });

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.75, 24),
    new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.015;
  group.add(shadow);

  // 4 sturdy angled legs
  const legPositions = [
    [-0.78, -0.34],
    [0.78, -0.34],
    [-0.78, 0.34],
    [0.78, 0.34],
  ];
  legPositions.forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.86, 10), ironMat);
    leg.position.set(lx, 0.43, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // Lower storage shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 0.66), woodMat);
  shelf.position.set(0, 0.32, 0);
  shelf.receiveShadow = true;
  group.add(shelf);

  // Main charcoal grill firebox (panggangan baja)
  const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 0.82), ironMat);
  firebox.position.set(0, 0.82, 0);
  firebox.castShadow = true;
  firebox.receiveShadow = true;
  group.add(firebox);

  // Steel rim around grill lip
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.9), trimSteelMat);
  rim.position.set(0, 0.955, 0);
  group.add(rim);

  // Glowing charcoal bed
  const charcoalMat = new THREE.MeshStandardMaterial({
    map: textures.charcoalMap,
    emissiveMap: textures.charcoalMap,
    emissive: new THREE.Color(0xff5214),
    emissiveIntensity: 0.75,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.05,
  });
  const charcoalBed = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.08, 0.68), charcoalMat);
  charcoalBed.position.set(0, 0.92, 0);
  group.add(charcoalBed);

  // Wire grate bars
  for (let i = -7; i <= 7; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.74, 6), trimSteelMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(i * 0.105, 0.99, 0);
    group.add(bar);
  }
  for (let j = -1; j <= 1; j++) {
    const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.62, 6), trimSteelMat);
    cross.rotation.z = Math.PI / 2;
    cross.position.set(0, 0.985, j * 0.22);
    group.add(cross);
  }

  // Side wooden prep table with sauce bowls & lime plate
  const sideTable = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.84), woodMat);
  sideTable.position.set(1.24, 0.92, 0);
  sideTable.castShadow = true;
  sideTable.receiveShadow = true;
  group.add(sideTable);

  const tableLegL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), ironMat);
  tableLegL.position.set(1.48, 0.45, -0.34);
  group.add(tableLegL);
  const tableLegR = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), ironMat);
  tableLegR.position.set(1.48, 0.45, 0.34);
  group.add(tableLegR);

  // Sauce bowl (kecap manis / bumbu kacang)
  const bowlCeramic = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.24, metalness: 0.08 });
  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.08, 16), bowlCeramic);
  bowl1.position.set(1.18, 0.985, -0.18);
  group.add(bowl1);
  const sauce1 = new THREE.Mesh(
    new THREE.CircleGeometry(0.095, 16),
    new THREE.MeshStandardMaterial({ color: 0x3b1808, roughness: 0.14, metalness: 0.1 }),
  );
  sauce1.rotation.x = -Math.PI / 2;
  sauce1.position.set(1.18, 1.022, -0.18);
  group.add(sauce1);

  // Sambal bowl
  const bowl2 = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.068, 14), bowlCeramic);
  bowl2.position.set(1.36, 0.978, 0.1);
  group.add(bowl2);
  const sauce2 = new THREE.Mesh(
    new THREE.CircleGeometry(0.072, 14),
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.22 }),
  );
  sauce2.rotation.x = -Math.PI / 2;
  sauce2.position.set(1.36, 1.01, 0.1);
  group.add(sauce2);

  // Ceramic serving plate
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.025, 20), bowlCeramic);
  plate.position.set(1.18, 0.96, 0.24);
  group.add(plate);

  // Jeruk nipis (lime wedges)
  const limeMat = new THREE.MeshStandardMaterial({ color: 0x62b638, roughness: 0.55 });
  const lime1 = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), limeMat);
  lime1.position.set(1.15, 1.0, 0.22);
  group.add(lime1);

  // Warm animated ember PointLight
  const emberLight = new THREE.PointLight(0xff6b24, 3.2, 6.5, 1.6);
  emberLight.position.set(0, 1.28, 0);
  group.add(emberLight);

  // Anchor where dish food meshes spawn
  const foodAnchor = new THREE.Group();
  foodAnchor.position.set(0, 1.02, 0);
  group.add(foodAnchor);

  return {
    group,
    charcoalMat,
    emberLight,
    foodAnchor,
    itemGroups: [],
    itemMaterials: [],
    itemHitboxes: [],
  };
}

export function populateDishMeshes(
  station: GrillStationRefs,
  dishId: BbqDishId,
  textures: SceneTextures,
): void {
  // Clear previous dish meshes safely
  while (station.foodAnchor.children.length > 0) {
    const child = station.foodAnchor.children[0];
    station.foodAnchor.remove(child);
  }
  station.itemGroups = [];
  station.itemMaterials = [];
  station.itemHitboxes = [];

  const skewerWoodMat = new THREE.MeshStandardMaterial({
    color: 0xd9be8a,
    roughness: 0.85,
  });

  if (dishId === 'sate') {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const g = new THREE.Group();
      const x = (i - (count - 1) / 2) * 0.28;
      g.position.set(x, 0.04, 0);

      const mat = new THREE.MeshStandardMaterial({
        color: 0xdca57d,
        roughness: 0.58,
        metalness: 0.05,
      });

      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.68, 6), skewerWoodMat);
      stick.rotation.x = Math.PI / 2;
      g.add(stick);

      for (let c = 0; c < 4; c++) {
        const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.058, 0.092), mat);
        chunk.position.set((c % 2 === 0 ? 1 : -1) * 0.006, 0, -0.2 + c * 0.115);
        chunk.rotation.y = (c * 0.4) % 0.8;
        chunk.castShadow = true;
        g.add(chunk);
      }

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.26, 0.72),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitbox.userData = { bbqIndex: i };
      hitbox.layers.set(1);
      g.add(hitbox);

      station.foodAnchor.add(g);
      station.itemGroups.push(g);
      station.itemMaterials.push(mat);
      station.itemHitboxes.push(hitbox);
    }
  } else if (dishId === 'barbekue') {
    const positions = [-0.52, -0.18, 0.18, 0.52];
    positions.forEach((x, i) => {
      const g = new THREE.Group();
      g.position.set(x, 0.045, 0);

      const mat = new THREE.MeshStandardMaterial({
        color: i < 2 ? 0xc45e4c : 0xd67157,
        roughness: 0.5,
        metalness: 0.08,
      });

      if (i < 2) {
        // Thick rib/steak slab
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.068, 0.42), mat);
        slab.castShadow = true;
        g.add(slab);
        const bone = new THREE.Mesh(
          new THREE.CylinderGeometry(0.018, 0.02, 0.48, 8),
          new THREE.MeshStandardMaterial({ color: 0xe8dfd0, roughness: 0.7 }),
        );
        bone.rotation.x = Math.PI / 2;
        bone.position.set(0.08, 0, 0.03);
        g.add(bone);
      } else {
        // Gourmet sausage link
        const sausage = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.34, 8, 12), mat);
        sausage.rotation.x = Math.PI / 2;
        sausage.castShadow = true;
        g.add(sausage);
      }

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.28, 0.62),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitbox.userData = { bbqIndex: i };
      hitbox.layers.set(1);
      g.add(hitbox);

      station.foodAnchor.add(g);
      station.itemGroups.push(g);
      station.itemMaterials.push(mat);
      station.itemHitboxes.push(hitbox);
    });
  } else if (dishId === 'ikan') {
    const positions = [-0.36, 0.36];
    positions.forEach((x, i) => {
      const g = new THREE.Group();
      g.position.set(x, 0.055, 0);

      const mat = new THREE.MeshStandardMaterial({
        color: 0xc2b9ae,
        roughness: 0.42,
        metalness: 0.22,
      });

      // Sculpted whole fish body (gurame)
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), mat);
      body.scale.set(0.88, 0.34, 1.55);
      body.castShadow = true;
      g.add(body);

      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 6), mat);
      tail.rotation.x = -Math.PI / 2;
      tail.scale.set(1, 1, 0.25);
      tail.position.set(0, 0, 0.32);
      g.add(tail);

      const fin = new THREE.Mesh(
        new THREE.BoxGeometry(0.02, 0.06, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x7c756c, roughness: 0.6 }),
      );
      fin.position.set(0.13, 0.01, -0.02);
      g.add(fin);

      const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x161616, roughness: 0.1 }),
      );
      eye.position.set(0.06, 0.045, -0.18);
      g.add(eye);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.3, 0.72),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitbox.userData = { bbqIndex: i };
      hitbox.layers.set(1);
      g.add(hitbox);

      station.foodAnchor.add(g);
      station.itemGroups.push(g);
      station.itemMaterials.push(mat);
      station.itemHitboxes.push(hitbox);
    });
  } else {
    // Jagung Bakar (3 sweet corn cobs)
    const positions = [-0.42, 0, 0.42];
    positions.forEach((x, i) => {
      const g = new THREE.Group();
      g.position.set(x, 0.075, 0);

      const mat = new THREE.MeshStandardMaterial({
        map: textures.cornMap,
        color: 0xffffff,
        roughness: 0.48,
        metalness: 0.06,
      });

      const cob = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.08, 0.46, 14), mat);
      cob.rotation.x = Math.PI / 2;
      cob.castShadow = true;
      g.add(cob);

      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.063, 12, 10), mat);
      tip.position.set(0, 0, -0.23);
      g.add(tip);

      const huskHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.042, 0.18, 10),
        new THREE.MeshStandardMaterial({ color: 0x5c8b3f, roughness: 0.8 }),
      );
      huskHandle.rotation.x = Math.PI / 2;
      huskHandle.position.set(0, 0, 0.3);
      g.add(huskHandle);

      const hitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.3, 0.72),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitbox.userData = { bbqIndex: i };
      hitbox.layers.set(1);
      g.add(hitbox);

      station.foodAnchor.add(g);
      station.itemGroups.push(g);
      station.itemMaterials.push(mat);
      station.itemHitboxes.push(hitbox);
    });
  }
}

export interface EnvironmentRefs {
  waterMesh: THREE.Mesh;
  lanternLights: THREE.Mesh[];
  stringBulbs: THREE.Mesh[];
  mortarTubes: THREE.Mesh[];
  rackPosition: THREE.Vector3;
  grill: GrillStationRefs;
  cityGlowMat: THREE.MeshStandardMaterial;
}

export function buildNewYearEnvironment(
  scene: THREE.Scene,
  textures: SceneTextures,
): EnvironmentRefs {
  // 1. Stone Rooftop Courtyard Deck
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.stoneMap,
    bumpMap: textures.stoneBump,
    bumpScale: 0.025,
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.08,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(22, 0.4, 16), floorMat);
  floor.position.set(0, -0.2, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle decorative border trim along bay edge
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.65, metalness: 0.25 });
  const frontCurb = new THREE.Mesh(new THREE.BoxGeometry(22, 0.32, 0.42), edgeMat);
  frontCurb.position.set(0, 0.16, -7.8);
  frontCurb.receiveShadow = true;
  scene.add(frontCurb);

  // Parapet railing posts & horizontal bars overlooking the bay
  const railMetalMat = new THREE.MeshStandardMaterial({
    color: 0x262c3a,
    roughness: 0.35,
    metalness: 0.85,
  });
  for (let x = -10; x <= 10; x += 2.5) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.02, 8), railMetalMat);
    post.position.set(x, 0.72, -7.8);
    scene.add(post);
  }
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 20.5, 10), railMetalMat);
  topRail.rotation.z = Math.PI / 2;
  topRail.position.set(0, 1.2, -7.8);
  scene.add(topRail);
  const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 20.5, 8), railMetalMat);
  midRail.rotation.z = Math.PI / 2;
  midRail.position.set(0, 0.76, -7.8);
  scene.add(midRail);

  // 2. Wooden corner poles & festive string lights + glowing lanterns (lampion)
  const poleMat = new THREE.MeshStandardMaterial({
    map: textures.woodMap,
    color: 0xffffff,
    roughness: 0.8,
  });
  const lanternLights: THREE.Mesh[] = [];
  const stringBulbs: THREE.Mesh[] = [];

  const poleCoords = [
    [-7.2, -7.2],
    [7.2, -7.2],
    [-7.2, 4.2],
    [7.2, 4.2],
  ];
  poleCoords.forEach(([px, pz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 4.6, 10), poleMat);
    pole.position.set(px, 2.3, pz);
    pole.castShadow = true;
    scene.add(pole);

    // Warm paper lantern near top
    const lMat = new THREE.MeshStandardMaterial({
      color: 0xffd166,
      emissive: new THREE.Color(0xff9f1c),
      emissiveIntensity: 1.55,
      roughness: 0.65,
    });
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), lMat);
    lantern.scale.set(1, 1.22, 1);
    lantern.position.set(px + (px < 0 ? 0.32 : -0.32), 4.05, pz);
    scene.add(lantern);
    lanternLights.push(lantern);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.05, 10), railMetalMat);
    cap.position.set(lantern.position.x, 4.35, pz);
    scene.add(cap);
  });

  // Catenary festive string lights across the bay front
  const bulbMatWarm = new THREE.MeshBasicMaterial({ color: 0xffe29a });
  const bulbMatCoral = new THREE.MeshBasicMaterial({ color: 0xff9e7d });
  const stringPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = THREE.MathUtils.lerp(-7.2, 7.2, t);
    const sag = Math.sin(t * Math.PI) * 0.65;
    const y = 4.42 - sag;
    const z = -7.2;
    stringPoints.push(new THREE.Vector3(x, y, z));
    if (i > 0 && i < 16) {
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.068, 8, 8),
        i % 2 === 0 ? bulbMatWarm : bulbMatCoral,
      );
      bulb.position.set(x, y - 0.1, z);
      scene.add(bulb);
      stringBulbs.push(bulb);
    }
  }
  const cordCurve = new THREE.CatmullRomCurve3(stringPoints);
  const cord = new THREE.Mesh(
    new THREE.TubeGeometry(cordCurve, 24, 0.015, 6, false),
    railMetalMat,
  );
  scene.add(cord);

  // 3. Fireworks Mortar Launch Rack (left-center near parapet)
  const rackGroup = new THREE.Group();
  const rackPosition = new THREE.Vector3(-1.35, 0, -5.1);
  rackGroup.position.copy(rackPosition);

  const rackBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.14, 0.68), poleMat);
  rackBase.position.y = 0.07;
  rackBase.castShadow = true;
  rackGroup.add(rackBase);

  const rackShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.4, 20),
    new THREE.MeshBasicMaterial({
      map: textures.shadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.6,
    }),
  );
  rackShadow.rotation.x = -Math.PI / 2;
  rackShadow.position.y = 0.015;
  rackGroup.add(rackShadow);

  const mortarTubes: THREE.Mesh[] = [];
  const tubeColors = [0xd92626, 0x2563eb, 0xf59e0b, 0x10b981, 0xc026d3];
  for (let i = 0; i < 5; i++) {
    const tMat = new THREE.MeshStandardMaterial({
      color: tubeColors[i],
      roughness: 0.45,
      metalness: 0.28,
    });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.115, 0.85, 14), tMat);
    tube.position.set((i - 2) * 0.36, 0.52, 0);
    tube.rotation.z = (i - 2) * -0.06;
    tube.castShadow = true;
    rackGroup.add(tube);
    mortarTubes.push(tube);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.112, 0.015, 6, 14),
      new THREE.MeshStandardMaterial({ color: 0xf4c145, roughness: 0.3, metalness: 0.85 }),
    );
    band.rotation.x = Math.PI / 2;
    band.position.set((i - 2) * 0.36, 0.9, 0);
    rackGroup.add(band);
  }
  scene.add(rackGroup);

  // Decorative crate of extra petasan & fireworks next to the rack
  const crate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.56), poleMat);
  crate.position.set(-3.1, 0.21, -4.6);
  crate.rotation.y = 0.32;
  crate.castShadow = true;
  scene.add(crate);
  const redBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.26, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.6 }),
  );
  redBox.position.set(-3.05, 0.55, -4.55);
  redBox.rotation.y = -0.15;
  scene.add(redBox);

  // 4. Shimmering Midnight Bay Water below the terrace
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x050b1c,
    roughness: 0.22,
    metalness: 0.62,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(340, 280), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -4.5, -135);
  scene.add(waterMesh);

  // 5. Distant City Skyline across the bay (with warm glowing windows & water reflections)
  const cityGlowMat = new THREE.MeshStandardMaterial({
    map: textures.skylineMap,
    emissiveMap: textures.skylineMap,
    emissive: new THREE.Color(0xffc96b),
    emissiveIntensity: 1.05,
    color: 0x161f36,
    roughness: 0.62,
    metalness: 0.28,
  });

  const buildingSpecs: [number, number, number, number][] = [
    [-68, 22, 12, -98],
    [-54, 34, 11, -104],
    [-40, 26, 13, -96],
    [-26, 46, 11, -108],
    [-12, 32, 10, -102],
    [2, 54, 12, -112],
    [16, 38, 11, -104],
    [30, 48, 13, -108],
    [45, 29, 10, -98],
    [59, 42, 12, -105],
    [74, 24, 14, -99],
  ];
  const reflMat = new THREE.MeshBasicMaterial({
    color: 0xffc864,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  buildingSpecs.forEach(([bx, bh, bw, bz], idx) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw * 0.8), cityGlowMat);
    b.position.set(bx, -4.5 + bh / 2, bz);
    scene.add(b);

    // Subtle shimmering golden skyline reflection strip on the bay surface
    const refl = new THREE.Mesh(new THREE.PlaneGeometry(bw * 0.72, 26 + bh * 0.45), reflMat);
    refl.rotation.x = -Math.PI / 2;
    refl.position.set(bx * 0.9, -4.44, bz + 26);
    scene.add(refl);

    // Tall spire / beacon on tallest towers
    if (idx === 3 || idx === 5 || idx === 7) {
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.5, 9, 8), railMetalMat);
      spire.position.set(bx, -4.5 + bh + 4.5, bz);
      scene.add(spire);
      const beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.46, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xff4d4f, fog: false }),
      );
      beacon.position.set(bx, -4.5 + bh + 9, bz);
      scene.add(beacon);
    }
  });

  // 6. Starfield in the deep New Year night sky (fog-free so stars sparkle crisply)
  const starCount = 520;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 185;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 10;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r - 30;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xfff5d6,
    size: 1.35,
    transparent: true,
    opacity: 0.9,
    fog: false,
    sizeAttenuation: true,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // 7. Distant Luminous Full Moon high above the bay (fog-free so it glows ivory!)
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 24, 20),
    new THREE.MeshBasicMaterial({ color: 0xfff4cf, fog: false }),
  );
  moon.position.set(-46, 66, -162);
  scene.add(moon);
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hCtx = haloCanvas.getContext('2d')!;
  const hGrad = hCtx.createRadialGradient(64, 64, 16, 64, 64, 62);
  hGrad.addColorStop(0, 'rgba(255, 242, 198, 0.52)');
  hGrad.addColorStop(0.45, 'rgba(255, 224, 150, 0.16)');
  hGrad.addColorStop(1, 'rgba(255, 200, 120, 0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  haloTex.colorSpace = THREE.SRGBColorSpace;
  const moonHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      fog: false,
      depthWrite: false,
    }),
  );
  moonHalo.scale.set(28, 28, 1);
  moonHalo.position.set(-46, 66, -164);
  scene.add(moonHalo);

  // 8. Decorative potted tropical palms flanking the terrace
  const planterMat = new THREE.MeshStandardMaterial({ color: 0x4b4340, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f5d38, roughness: 0.72 });
  [
    [-6.6, -5.2],
    [6.6, -5.2],
  ].forEach(([px, pz]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 0.62, 10), planterMat);
    pot.position.set(px, 0.31, pz);
    pot.castShadow = true;
    scene.add(pot);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.35, 8), poleMat);
    trunk.position.set(px, 1.25, pz);
    scene.add(trunk);
    for (let f = 0; f < 6; f++) {
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2, 5), leafMat);
      frond.position.set(px, 1.92, pz);
      frond.rotation.z = 1.05;
      frond.rotation.y = (f / 6) * Math.PI * 2;
      frond.translateY(0.45);
      scene.add(frond);
    }
  });

  // 9. Dapur Bakar Grill Station
  const grill = buildGrillStation(textures);
  scene.add(grill.group);

  return {
    waterMesh,
    lanternLights,
    stringBulbs,
    mortarTubes,
    rackPosition,
    grill,
    cityGlowMat,
  };
}
