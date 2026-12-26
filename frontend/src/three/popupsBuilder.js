import * as THREE from 'three';
import {
  createGreetingLetterTexture,
  createLabelBadgeTexture,
  createRoofTileTexture,
  createScrollLabelTexture,
  createThankYouTextTexture,
} from './textures.js';

function tagInteractive(obj, id, label, extra = null) {
  obj.traverse((child) => {
    child.userData.interactiveId = id;
    child.userData.interactiveLabel = label;
    if (extra) Object.assign(child.userData, extra);
  });
}

// Helper tái sử dụng vẽ bảng hạt 3D bằng InstancedMesh
function createInstancedBeadBoard(interactiveId, interactiveLabel) {
  const boardGroup = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9ad4a, metalness: 0.62, roughness: 0.3 });

  const backBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.16, 1.16, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x26150b, roughness: 0.7 })
  );
  backBoard.castShadow = true;
  backBoard.receiveShadow = true;
  boardGroup.add(backBoard);

  const rimT = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.045, 0.072), goldMat);
  rimT.position.y = 0.59;
  const rimB = rimT.clone();
  rimB.position.y = -0.59;
  const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.22, 0.072), goldMat);
  rimL.position.x = -0.59;
  const rimR = rimL.clone();
  rimR.position.x = 0.59;
  boardGroup.add(rimT, rimB, rimL, rimR);

  const beadHolder = new THREE.Group();
  boardGroup.add(beadHolder);
  let instanced = null;
  let currentMax = 0;

  function updatePattern(pattern) {
    if (!pattern || !pattern.grid || !pattern.grid.length) return;
    const { width, height, grid, palette } = pattern;
    const stepX = width > 32 ? Math.ceil(width / 32) : 1;
    const stepY = height > 32 ? Math.ceil(height / 32) : 1;
    const dw = Math.ceil(width / stepX);
    const dh = Math.ceil(height / stepY);
    const maxCount = dw * dh;

    if (!instanced || maxCount > currentMax) {
      if (instanced) {
        beadHolder.remove(instanced);
        instanced.geometry.dispose();
        instanced.material.dispose();
      }
      currentMax = Math.max(maxCount, 1024);
      const geo = new THREE.CylinderGeometry(0.5, 0.5, 0.55, 10);
      geo.rotateX(Math.PI / 2);
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.05 });
      instanced = new THREE.InstancedMesh(geo, mat, currentMax);
      instanced.castShadow = true;
      instanced.userData.interactiveId = interactiveId;
      instanced.userData.interactiveLabel = interactiveLabel;
      beadHolder.add(instanced);
    }

    const span = 1.04;
    const cell = span / Math.max(dw, dh, 1);
    const ox = -((dw - 1) * cell) / 2;
    const oy = ((dh - 1) * cell) / 2;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    let count = 0;

    for (let y = 0; y < dh; y++) {
      for (let x = 0; x < dw; x++) {
        const srcX = Math.min(width - 1, x * stepX);
        const srcY = Math.min(height - 1, y * stepY);
        const cIdx = grid[srcY * width + srcX];
        if (cIdx < 0 || !palette[cIdx]) continue;

        dummy.position.set(ox + x * cell, oy - y * cell, 0.045);
        dummy.scale.set(cell * 0.88, cell * 0.88, Math.max(cell * 0.9, 0.045));
        dummy.updateMatrix();
        instanced.setMatrixAt(count, dummy.matrix);
        color.set(palette[cIdx].hex);
        instanced.setColorAt(count, color);
        count++;
      }
    }
    instanced.count = count;
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }

  return { boardGroup, updatePattern };
}

// ===== 1. POP-UP TRANG 1–2: NGÔI NHÀ TẾT 3 GIAN + CÂY MAI + CÂY NÊU + THƯ LỜI NGỎ =====
export function createTetHousePopup() {
  const root = new THREE.Group();
  const foldRoot = new THREE.Group();
  root.add(foldRoot);

  const basePad = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.02, 1.35),
    new THREE.MeshStandardMaterial({ color: 0xb76847, roughness: 0.9 })
  );
  basePad.position.set(0, 0.01, 0.05);
  basePad.receiveShadow = true;
  foldRoot.add(basePad);

  const house = new THREE.Group();
  house.position.set(0, 0.02, -0.05);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1dfb6, roughness: 0.82 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x4f2c18, roughness: 0.72 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3b852, metalness: 0.6, roughness: 0.35 });

  const stepBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.48, 0.08, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x9c724d, roughness: 0.88 })
  );
  stepBase.position.y = 0.04;
  stepBase.receiveShadow = true;
  house.add(stepBase);

  const houseBody = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.54, 0.56), wallMat);
  houseBody.position.y = 0.35;
  houseBody.castShadow = true;
  houseBody.receiveShadow = true;
  house.add(houseBody);

  const innerGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xffc864 })
  );
  innerGlow.position.set(0, 0.28, 0.282);
  house.add(innerGlow);

  const leftDoorPivot = new THREE.Group();
  leftDoorPivot.position.set(-0.15, 0.28, 0.286);
  const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.02), pillarMat);
  leftDoor.position.x = 0.075;
  leftDoorPivot.add(leftDoor);

  const rightDoorPivot = new THREE.Group();
  rightDoorPivot.position.set(0.15, 0.28, 0.286);
  const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.4, 0.02), pillarMat);
  rightDoor.position.x = -0.075;
  rightDoorPivot.add(rightDoor);
  house.add(leftDoorPivot, rightDoorPivot);

  [-0.58, -0.2, 0.2, 0.58].forEach((px) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.54, 8), pillarMat);
    p.position.set(px, 0.35, 0.3);
    p.castShadow = true;
    house.add(p);
  });
  [-0.2, 0.2].forEach((cx) => {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.3, 0.015),
      new THREE.MeshStandardMaterial({ color: 0xc2221c })
    );
    c.position.set(cx, 0.34, 0.318);
    house.add(c);
  });

  [-0.4, 0.4].forEach((wx) => {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x5c3018 })
    );
    win.position.set(wx, 0.37, 0.282);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.04), goldMat);
    bar.position.set(wx, 0.37, 0.285);
    house.add(win, bar);
  });

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-0.38, 0);
  gableShape.lineTo(0, 0.34);
  gableShape.lineTo(0.38, 0);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1.44, bevelEnabled: false });
  gableGeo.translate(0, 0, -0.72);
  gableGeo.rotateY(Math.PI / 2);

  const roofTileMat = new THREE.MeshStandardMaterial({ map: createRoofTileTexture(), roughness: 0.65 });
  const roofPrism = new THREE.Mesh(gableGeo, [roofTileMat, wallMat]);
  roofPrism.position.y = 0.62;
  roofPrism.castShadow = true;
  house.add(roofPrism);

  const slopeGeo = new THREE.BoxGeometry(1.5, 0.036, 0.56);
  const frontSlope = new THREE.Mesh(slopeGeo, roofTileMat);
  frontSlope.position.set(0, 0.785, 0.215);
  frontSlope.rotation.x = 0.72;
  frontSlope.castShadow = true;
  const backSlope = new THREE.Mesh(slopeGeo, roofTileMat);
  backSlope.position.set(0, 0.785, -0.215);
  backSlope.rotation.x = -0.72;
  backSlope.castShadow = true;
  house.add(frontSlope, backSlope);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.048, 0.052), goldMat);
  ridge.position.y = 0.97;
  house.add(ridge);

  [-0.76, 0.76].forEach((rx) => {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.05), goldMat);
    fin.position.set(rx, 0.99, 0);
    fin.rotation.z = rx > 0 ? -0.35 : 0.35;
    house.add(fin);
  });

  tagInteractive(house, 'popupHouse', 'Ngôi nhà Tết 3 gian (nhấn để mở/đóng cửa & lá thư)');
  foldRoot.add(house);

  // Cây mai vàng 5 cánh
  const maiTree = new THREE.Group();
  maiTree.position.set(-1.02, 0.02, 0.2);

  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.22, 14),
    new THREE.MeshStandardMaterial({ color: 0x3b6342, roughness: 0.5 })
  );
  pot.position.y = 0.11;
  pot.castShadow = true;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.62, 8), pillarMat);
  trunk.position.set(0, 0.48, 0);
  trunk.rotation.z = 0.14;
  trunk.castShadow = true;
  maiTree.add(pot, trunk);

  const maiTop = new THREE.Group();
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xffd53b,
    emissive: 0x7a4e00,
    emissiveIntensity: 0.16,
    roughness: 0.48,
  });
  const centerMat = new THREE.MeshStandardMaterial({ color: 0xd96b14, roughness: 0.55 });
  [
    [0.14, 0.72, 0.04, -0.7],
    [-0.14, 0.66, -0.04, 0.72],
    [0.02, 0.84, -0.04, -0.18],
  ].forEach(([tx, ty, tz, rz]) => {
    const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.34, 6), pillarMat);
    twig.position.set(tx, ty, tz);
    twig.rotation.z = rz;
    maiTop.add(twig);
  });

  const makeMaiFlower = (scale = 1) => {
    const fg = new THREE.Group();
    for (let p = 0; p < 5; p++) {
      const ang = (p * Math.PI * 2) / 5;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 6), yellowMat);
      pet.scale.set(1, 0.45, 1.15);
      pet.position.set(Math.cos(ang) * 0.032, 0, Math.sin(ang) * 0.032);
      fg.add(pet);
    }
    fg.add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), centerMat));
    fg.scale.setScalar(scale);
    return fg;
  };
  [
    [-0.22, 0.76, 0.05, 0.4, 1.1],
    [-0.14, 0.64, 0.12, 0.8, 0.9],
    [-0.24, 0.62, -0.08, 0.2, 0.85],
    [0.18, 0.82, 0.06, -0.5, 1.15],
    [0.24, 0.68, -0.04, -0.8, 0.95],
    [0.04, 0.96, 0.04, 0.2, 1.05],
    [-0.06, 0.88, -0.08, -0.3, 0.95],
    [0.1, 0.72, 0.14, 0.7, 0.9],
    [0.0, 0.82, 0.14, 0.9, 0.85],
  ].forEach(([fx, fy, fz, rx, sc]) => {
    const fl = makeMaiFlower(sc);
    fl.position.set(fx, fy, fz);
    fl.rotation.set(rx, fx * 2, fz * 2);
    maiTop.add(fl);
  });
  maiTree.add(maiTop);

  const maiPetals = [];
  const mpGeo = new THREE.CircleGeometry(0.032, 5);
  const mpMat = new THREE.MeshBasicMaterial({ color: 0xffe054, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(mpGeo, mpMat);
    p.visible = false;
    p.userData = { vel: new THREE.Vector3(), life: 0 };
    maiTree.add(p);
    maiPetals.push(p);
  }
  tagInteractive(maiTree, 'popupMai', 'Cây mai vàng (nhấn để tung cánh hoa mai)');
  foldRoot.add(maiTree);

  // Cây nêu & đèn lồng đỏ
  const neuPole = new THREE.Group();
  neuPole.position.set(1.04, 0.02, 0.18);
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.028, 1.38, 8),
    new THREE.MeshStandardMaterial({ color: 0xc2984e, roughness: 0.7 })
  );
  pole.position.y = 0.69;
  pole.castShadow = true;
  const cross = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.024, 0.024), pillarMat);
  cross.position.set(-0.08, 1.24, 0);
  const lanternSwing = new THREE.Group();
  lanternSwing.position.set(-0.24, 1.23, 0);
  const lanBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xd12620, emissive: 0x9c1e16, emissiveIntensity: 0.55 })
  );
  lanBody.scale.set(1, 0.85, 1);
  lanBody.position.y = -0.18;
  const lanCord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), goldMat);
  lanCord.position.y = -0.08;
  lanternSwing.add(lanCord, lanBody);
  const neuGlow = new THREE.PointLight(0xffb44c, 0.7, 3.2);
  neuGlow.position.set(-0.24, 1.05, 0.12);
  neuPole.add(pole, cross, lanternSwing, neuGlow);

  tagInteractive(neuPole, 'popupNeu', 'Cây nêu ngày Tết (nhấn để rung đèn lồng)');
  foldRoot.add(neuPole);

  // Cuộn thư lời ngỏ bay ra từ cửa nhà
  const letterGroup = new THREE.Group();
  const letterMat = new THREE.MeshStandardMaterial({
    map: createGreetingLetterTexture(),
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  letterGroup.add(new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.78), letterMat));
  [-0.4, 0.4].forEach((ry) => {
    const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.28, 12), goldMat);
    roller.rotation.z = Math.PI / 2;
    roller.position.y = ry;
    letterGroup.add(roller);
  });
  letterGroup.visible = false;
  tagInteractive(letterGroup, 'popupHouse', 'Thư lời ngỏ đầu xuân (nhấn để thu vào nhà)');
  foldRoot.add(letterGroup);

  let doorOpen = false;
  let doorAngle = 0;
  let letterProgress = 0;
  let lanternBoost = 0;

  function setFold(t) {
    const clamped = Math.max(0, Math.min(1, t));
    foldRoot.rotation.x = -(1 - clamped) * (Math.PI * 0.48);
    foldRoot.scale.set(1, Math.max(0.02, clamped), Math.max(0.02, clamped));
    root.visible = clamped > 0.03;
    if (clamped < 0.35 && doorOpen) doorOpen = false;
  }

  function refreshFonts() {
    letterMat.map?.dispose();
    letterMat.map = createGreetingLetterTexture();
    letterMat.needsUpdate = true;
  }

  function trigger(id) {
    if (id === 'popupHouse') doorOpen = !doorOpen;
    if (id === 'popupMai') {
      maiPetals.forEach((p) => {
        p.visible = true;
        p.position.set((Math.random() - 0.5) * 0.35, 0.72 + Math.random() * 0.3, (Math.random() - 0.5) * 0.25);
        p.userData.vel.set((Math.random() - 0.5) * 0.9, 0.7 + Math.random() * 0.6, (Math.random() - 0.5) * 0.6);
        p.userData.life = 1.6 + Math.random() * 0.8;
      });
    }
    if (id === 'popupNeu') lanternBoost = 1.2;
  }

  function update(elapsed, dt) {
    const targetDoor = doorOpen ? 1.35 : 0;
    doorAngle += (targetDoor - doorAngle) * Math.min(1, dt * 6);
    leftDoorPivot.rotation.y = -doorAngle;
    rightDoorPivot.rotation.y = doorAngle;

    const targetLetter = doorOpen ? 1 : 0;
    letterProgress += (targetLetter - letterProgress) * Math.min(1, dt * 3.4);
    const ease = letterProgress * letterProgress * (3 - 2 * letterProgress);
    letterGroup.visible = letterProgress > 0.03;
    letterGroup.position.set(0, 0.3 + ease * 1.18 + Math.sin(elapsed * 2.1) * 0.04 * ease, 0.14 + ease * 0.22);
    letterGroup.scale.setScalar(Math.max(0.05, ease));
    letterGroup.rotation.x = -0.22 * ease;

    maiTop.rotation.z = Math.sin(elapsed * 1.6) * 0.035;
    lanternBoost = Math.max(0, lanternBoost - dt * 0.9);
    lanternSwing.rotation.z = Math.sin(elapsed * (2.1 + lanternBoost * 5)) * (0.09 + lanternBoost * 0.25);
    neuGlow.intensity = 0.65 + lanternBoost * 1.2 + Math.sin(elapsed * 3) * 0.08;

    maiPetals.forEach((p) => {
      if (p.userData.life > 0) {
        p.userData.life -= dt;
        p.position.addScaledVector(p.userData.vel, dt);
        p.userData.vel.y -= dt * 0.65;
        p.rotation.x += dt * 3;
        p.rotation.z += dt * 2;
        if (p.userData.life <= 0) p.visible = false;
      }
    });
  }

  setFold(0);
  return { root, setFold, update, trigger, refreshFonts };
}

// ===== 2. POP-UP TRANG 3–4: CUỘN GIẤY CÀI ĐẶT AI GẤP GỌN + KHUNG HẠT 3D =====
export function createBeadWorkshopPopup() {
  const root = new THREE.Group();
  const foldRoot = new THREE.Group();
  root.add(foldRoot);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5f351c, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9ad4a, metalness: 0.65, roughness: 0.28 });

  // Giá vẽ & Khung ghép hạt 3D bên phải (Trang 4)
  const easel = new THREE.Group();
  easel.position.set(0.76, 0.02, 0.0);
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 0.42), woodMat);
  standBase.position.y = 0.025;
  standBase.receiveShadow = true;
  easel.add(standBase);

  const board = createInstancedBeadBoard(
    'popupBeadBoard',
    'Khung hạt 3D (nhấn để mở trang Chấm sửa 2D & thông tin màu)'
  );
  board.boardGroup.position.set(0, 0.66, -0.02);
  board.boardGroup.rotation.x = -0.42;
  easel.add(board.boardGroup);
  tagInteractive(easel, 'popupBeadBoard', 'Khung hạt 3D (nhấn để mở trang Chấm sửa 2D & thông tin màu)');
  foldRoot.add(easel);

  // --- CUỘN GIẤY ĐỐI GẤP GỌN 3D Ở TRANG 3 (thay hộp đỏ 5 hạt khoanh cam!) ---
  const scrollWrap = new THREE.Group();
  scrollWrap.position.set(-0.76, 0.16, 0.06);

  const scrollLabelMat = new THREE.MeshStandardMaterial({
    map: createScrollLabelTexture(),
    roughness: 0.72,
  });
  const scrollBody = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.86, 20), scrollLabelMat);
  scrollBody.rotation.z = Math.PI / 2;
  scrollBody.castShadow = true;
  scrollWrap.add(scrollBody);

  // Hai đầu trục gỗ bịt vàng
  [-0.46, 0.46].forEach((rx) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.1, 14), goldMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = rx;
    scrollWrap.add(cap);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.012, 8, 20), goldMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = rx > 0 ? 0.42 : -0.42;
    scrollWrap.add(ring);
  });

  // Dải lụa đỏ thắt giữa cuộn giấy
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xba1f1a, roughness: 0.48 });
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.1, 20), ribbonMat);
  ribbon.rotation.z = Math.PI / 2;
  scrollWrap.add(ribbon);
  const bowL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.025, 0.06), ribbonMat);
  bowL.position.set(-0.08, 0.13, 0.02);
  bowL.rotation.z = 0.42;
  const bowR = bowL.clone();
  bowR.position.x = 0.08;
  bowR.rotation.z = -0.42;
  scrollWrap.add(bowL, bowR);

  // Đế gỗ nhỏ đỡ cuộn giấy khi nằm trên trang 3
  const scrollGlow = new THREE.PointLight(0xffcf6e, 0.35, 2.2);
  scrollGlow.position.set(0, 0.25, 0.15);
  scrollWrap.add(scrollGlow);

  tagInteractive(scrollWrap, 'aiScroll', 'Cuộn giấy Cài đặt AI (nhấn để bay lên & trải ra)');
  foldRoot.add(scrollWrap);

  let wavePulse = 0;
  let scrollFloating = false;
  let floatProgress = 0;

  function setScrollFloating(flag) {
    scrollFloating = Boolean(flag);
  }

  function refreshFonts() {
    scrollLabelMat.map?.dispose();
    scrollLabelMat.map = createScrollLabelTexture();
    scrollLabelMat.needsUpdate = true;
  }

  function setFold(t) {
    const clamped = Math.max(0, Math.min(1, t));
    foldRoot.rotation.x = -(1 - clamped) * (Math.PI * 0.48);
    foldRoot.scale.set(1, Math.max(0.02, clamped), Math.max(0.02, clamped));
    root.visible = clamped > 0.03;
  }

  function trigger() {
    wavePulse = 1.0;
  }

  function update(elapsed, dt) {
    wavePulse = Math.max(0, wavePulse - dt * 1.1);
    board.boardGroup.position.y = 0.66 + Math.sin(elapsed * 1.6) * 0.016 + wavePulse * 0.06;
    board.boardGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.04;

    const targetF = scrollFloating ? 1 : 0;
    floatProgress += (targetF - floatProgress) * Math.min(1, dt * 4.5);
    scrollWrap.position.y = 0.18 + floatProgress * 0.68 + Math.sin(elapsed * 2.2) * (0.025 + floatProgress * 0.05);
    scrollWrap.position.z = 0.06 + floatProgress * 0.35;
    scrollWrap.rotation.x = Math.sin(elapsed * 1.5) * (0.06 + floatProgress * 0.12);
    scrollWrap.rotation.y = floatProgress * Math.sin(elapsed * 1.1) * 0.25;
    scrollWrap.scale.setScalar(1 + floatProgress * 0.18);
    scrollGlow.intensity = 0.35 + floatProgress * 1.25;
  }

  setFold(0);
  return { root, setFold, update, updatePattern: board.updatePattern, setScrollFloating, refreshFonts, trigger };
}

// ===== 3. POP-UP TRANG 5–6: KHAY 24 MÀU (TRÁI) & KHUNG HẠT HOÀN CHỈNH 3D (PHẢI) =====
export function createTrayAndLanternPopup(basePalette24) {
  const root = new THREE.Group();
  const foldRoot = new THREE.Group();
  root.add(foldRoot);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.65 });

  // --- Khay gỗ 24 màu 3D bên TRÁI (Trang 5) — nghiêng hướng về phía người xem! ---
  const trayGroup = new THREE.Group();
  trayGroup.position.set(-0.76, 0.08, 0.14);
  trayGroup.rotation.x = 0.26;

  const trayBase = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.94), woodMat);
  trayBase.position.y = 0.04;
  trayBase.castShadow = true;
  trayBase.receiveShadow = true;
  trayGroup.add(trayBase);

  const cellStacks = [];
  const list = basePalette24 || [];
  for (let i = 0; i < 24; i++) {
    const row = Math.floor(i / 6);
    const col = i % 6;
    const cx = -0.49 + col * 0.196;
    const cz = -0.29 + row * 0.196;
    const item = list[i] || { code: String(i + 1).padStart(2, '0'), hex: '#d5bc92', name: '' };

    const cellWrap = new THREE.Group();
    cellWrap.position.set(cx, 0.08, cz);

    const cup = new THREE.Mesh(
      new THREE.BoxGeometry(0.17, 0.06, 0.17),
      new THREE.MeshStandardMaterial({ color: 0x2a160c, roughness: 0.85 })
    );
    cup.position.y = 0.03;
    cellWrap.add(cup);

    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.064, 0.14, 14),
      new THREE.MeshStandardMaterial({ color: item.hex, roughness: 0.35, metalness: 0.06 })
    );
    stack.position.y = 0.1;
    stack.castShadow = true;
    cellWrap.add(stack);

    const badge = new THREE.Mesh(
      new THREE.CircleGeometry(0.04, 16),
      new THREE.MeshBasicMaterial({ map: createLabelBadgeTexture(item.code, item.hex) })
    );
    badge.rotation.x = -Math.PI / 2;
    badge.position.y = 0.172;
    cellWrap.add(badge);

    tagInteractive(cellWrap, 'trayCell', `Màu ${item.code} · ${item.name || ''}`, { colorCode: item.code });
    trayGroup.add(cellWrap);
    cellStacks.push({ code: item.code, wrap: cellWrap, stack, badge, cup, targetH: 0.1 });
  }
  foldRoot.add(trayGroup);

  // --- Đèn lồng mini phía sau khay màu (Trang 5) ---
  const lanternStand = new THREE.Group();
  lanternStand.position.set(-1.12, 0.02, -0.58);
  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.82, 8), woodMat);
  standPost.position.set(-0.08, 0.41, 0);
  const standArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.024), woodMat);
  standArm.position.set(0.03, 0.82, 0);
  const spinner = new THREE.Group();
  spinner.position.set(0.12, 0.56, 0);
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe3b852, metalness: 0.65, roughness: 0.3 });
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0xc8241e, emissive: 0x991a12, emissiveIntensity: 0.65 })
  );
  body.scale.set(1.05, 0.88, 1.05);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.01, 6, 18), goldMat);
  ring.rotation.y = Math.PI / 2;
  const lanLight = new THREE.PointLight(0xffb556, 0.75, 3.2);
  spinner.add(body, ring, lanLight);
  lanternStand.add(standPost, standArm, spinner);
  tagInteractive(lanternStand, 'popupLantern', 'Đèn lồng Tết 3D (nhấn để tăng tốc xoay)');
  foldRoot.add(lanternStand);

  // --- KHUNG GHÉP HẠT NHỰA HOÀN CHỈNH 3D BÊN PHẢI (Trang 6) ---
  const finalEasel = new THREE.Group();
  finalEasel.position.set(0.76, 0.02, 0.0);
  const finalBase = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.44), woodMat);
  finalBase.position.y = 0.03;
  finalEasel.add(finalBase);

  const finalBoard = createInstancedBeadBoard(
    'finalBeadBoard',
    'Khung hạt hoàn chỉnh (nhấn để xem bản vẽ 2D đánh số phóng to & tải xuống)'
  );
  finalBoard.boardGroup.position.set(0, 0.7, -0.02);
  finalBoard.boardGroup.rotation.x = -0.36;
  finalEasel.add(finalBoard.boardGroup);
  tagInteractive(
    finalEasel,
    'finalBeadBoard',
    'Khung hạt hoàn chỉnh (nhấn để xem bản vẽ 2D đánh số phóng to & tải xuống)'
  );
  foldRoot.add(finalEasel);

  let spinBoost = 0;

  function updateInventory(pattern, highlightIdx, completedCodes) {
    const countsByCode = {};
    let maxCnt = 1;
    if (pattern && pattern.grid && pattern.palette) {
      pattern.grid.forEach((cIdx) => {
        if (cIdx >= 0 && pattern.palette[cIdx]) {
          const code = pattern.palette[cIdx].code;
          countsByCode[code] = (countsByCode[code] || 0) + 1;
          if (countsByCode[code] > maxCnt) maxCnt = countsByCode[code];
        }
      });
    }
    const hlCode = highlightIdx !== null && pattern?.palette?.[highlightIdx]?.code;

    cellStacks.forEach((cs) => {
      const cnt = countsByCode[cs.code] || 0;
      const h = cnt > 0 ? 0.06 + (cnt / maxCnt) * 0.34 : 0.025;
      cs.targetH = h;
      const isSelected = hlCode === cs.code;
      const isDone = completedCodes?.has(cs.code);
      cs.cup.material.color.setHex(isSelected ? 0xe7c268 : isDone ? 0x3d7a43 : 0x2a160c);
      cs.cup.material.emissive.setHex(isSelected ? 0x8a6418 : 0x000000);
      cs.stack.material.opacity = cnt > 0 ? 1 : 0.32;
      cs.stack.material.transparent = cnt === 0;
      cs.wrap.userData.interactiveLabel = `Màu ${cs.code} (${cnt} hạt)`;
    });
  }

  function setFold(t) {
    const clamped = Math.max(0, Math.min(1, t));
    foldRoot.rotation.x = -(1 - clamped) * (Math.PI * 0.48);
    foldRoot.scale.set(1, Math.max(0.02, clamped), Math.max(0.02, clamped));
    root.visible = clamped > 0.03;
  }

  function trigger() {
    spinBoost = 1.6;
  }

  function update(elapsed, dt) {
    spinBoost = Math.max(0, spinBoost - dt * 0.8);
    spinner.rotation.y += dt * (0.65 + spinBoost * 3.5);
    lanLight.intensity = 0.72 + spinBoost * 1.1 + Math.sin(elapsed * 2.5) * 0.08;
    finalBoard.boardGroup.position.y = 0.7 + Math.sin(elapsed * 1.5) * 0.018;
    finalBoard.boardGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.045;

    cellStacks.forEach((cs) => {
      const curH = cs.stack.scale.y * 0.14;
      const nextH = curH + (cs.targetH - curH) * Math.min(1, dt * 6);
      cs.stack.scale.y = Math.max(0.15, nextH / 0.14);
      cs.stack.position.y = 0.05 + nextH / 2;
      cs.badge.position.y = 0.055 + nextH;
    });
  }

  setFold(0);
  return { root, setFold, update, updatePattern: finalBoard.updatePattern, updateInventory, trigger };
}

// ===== 4. POP-UP TRANG CUỐI (SPREAD 4): CHỮ 3D "Cảm ơn các bạn rất nhiều" BAY LƠ LỬNG =====
export function createThankYouPopup() {
  const root = new THREE.Group();
  const foldRoot = new THREE.Group();
  root.add(foldRoot);

  const textGroup = new THREE.Group();
  textGroup.position.set(0, 0.92, 0.08);
  foldRoot.add(textGroup);

  const layers = [];
  const planeGeo = new THREE.PlaneGeometry(2.55, 0.85);
  const depthSteps = 10;

  let frontMat = new THREE.MeshBasicMaterial({
    map: createThankYouTextTexture({ fill: '#ffe88e', stroke: '#7a1612', lineWidth: 10 }),
    transparent: true,
    depthWrite: false,
  });
  let bodyMat = new THREE.MeshBasicMaterial({
    map: createThankYouTextTexture({ fill: '#9f1d18', stroke: '#5a0e0c', lineWidth: 14 }),
    transparent: true,
    depthWrite: false,
  });

  for (let i = 0; i < depthSteps; i++) {
    const isFront = i === depthSteps - 1;
    const mesh = new THREE.Mesh(planeGeo, isFront ? frontMat : bodyMat);
    mesh.position.z = (i - depthSteps / 2) * 0.015;
    textGroup.add(mesh);
    layers.push(mesh);
  }

  // Hạt sáng vàng lấp lánh bay xung quanh dòng chữ 3D
  const sparkles = [];
  const spGeo = new THREE.OctahedronGeometry(0.036, 0);
  const spMat = new THREE.MeshBasicMaterial({ color: 0xffe680 });
  for (let i = 0; i < 16; i++) {
    const sp = new THREE.Mesh(spGeo, spMat);
    sp.userData = {
      angle: (i / 16) * Math.PI * 2,
      radX: 1.0 + (i % 3) * 0.28,
      radY: 0.35 + (i % 2) * 0.22,
      speed: 0.55 + (i % 4) * 0.14,
      phase: i * 0.7,
    };
    textGroup.add(sp);
    sparkles.push(sp);
  }

  const glowLight = new THREE.PointLight(0xffcf6e, 1.25, 4.2);
  glowLight.position.set(0, 0.9, 0.5);
  foldRoot.add(glowLight);

  function refreshFonts() {
    frontMat.map?.dispose();
    frontMat.map = createThankYouTextTexture({ fill: '#ffe88e', stroke: '#7a1612', lineWidth: 10 });
    frontMat.needsUpdate = true;

    bodyMat.map?.dispose();
    bodyMat.map = createThankYouTextTexture({ fill: '#9f1d18', stroke: '#5a0e0c', lineWidth: 14 });
    bodyMat.needsUpdate = true;
  }

  function setFold(t) {
    const clamped = Math.max(0, Math.min(1, t));
    foldRoot.scale.setScalar(Math.max(0.02, clamped));
    foldRoot.position.y = (1 - clamped) * -0.4;
    root.visible = clamped > 0.03;
  }

  function update(elapsed) {
    textGroup.position.y = 0.92 + Math.sin(elapsed * 1.8) * 0.09;
    textGroup.rotation.y = Math.sin(elapsed * 0.85) * 0.22;
    textGroup.rotation.x = -0.18 + Math.sin(elapsed * 1.1) * 0.04;
    glowLight.intensity = 1.1 + Math.sin(elapsed * 2.6) * 0.25;

    sparkles.forEach((sp) => {
      const a = sp.userData.angle + elapsed * sp.userData.speed;
      sp.position.set(
        Math.cos(a) * sp.userData.radX,
        Math.sin(a * 1.3 + sp.userData.phase) * sp.userData.radY,
        Math.sin(a) * 0.28
      );
      sp.rotation.x = elapsed * 2;
      sp.rotation.y = elapsed * 2.4;
      sp.scale.setScalar(0.6 + Math.sin(elapsed * 4 + sp.userData.phase) * 0.45);
    });
  }

  setFold(0);
  return { root, setFold, update, refreshFonts };
}
