import * as THREE from 'three';
import {
  createBambooBlindTexture,
  createBambooTexture,
  createBannerWideTexture,
  createBrickWallTexture,
  createDiamondBannerTexture,
  createRadioDialTexture,
  createRoofTileTexture,
  createSedgeMatTexture,
  createTerracottaTexture,
  createTetScrollTexture,
  createWoodTexture,
} from './textures.js';

export const TABLE_X = 1.05;

function tagInteractive(obj, id, label) {
  obj.traverse((child) => {
    child.userData.interactiveId = id;
    child.userData.interactiveLabel = label;
  });
}

function buildBanhChungMesh(size = 0.36) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(size, size * 0.36, size),
    new THREE.MeshStandardMaterial({ color: 0x2d6d37, roughness: 0.78 })
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const tieMat = new THREE.MeshStandardMaterial({ color: 0xeed9a8, roughness: 0.65 });
  const redTie = new THREE.MeshStandardMaterial({ color: 0xc22e24, roughness: 0.65 });
  const t1 = new THREE.Mesh(new THREE.BoxGeometry(size + 0.016, size * 0.38, 0.024), tieMat);
  const t2 = new THREE.Mesh(new THREE.BoxGeometry(0.024, size * 0.38, size + 0.016), tieMat);
  const t3 = new THREE.Mesh(new THREE.BoxGeometry(size + 0.018, size * 0.39, 0.02), redTie);
  t3.position.z = size * 0.22;
  g.add(t1, t2, t3);
  return g;
}

function buildBanhTetMesh(length = 0.5, radius = 0.115) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 14),
    new THREE.MeshStandardMaterial({ color: 0x2f7039, roughness: 0.75 })
  );
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  const tieMat = new THREE.MeshStandardMaterial({ color: 0xf1dfb4, roughness: 0.7 });
  [-0.16, -0.05, 0.05, 0.16].forEach((ox) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.005, 0.01, 6, 14), tieMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = ox;
    g.add(ring);
  });
  return g;
}

function buildPaperFan(scale = 1.4, fullCircle = false) {
  const g = new THREE.Group();
  const fanGeo = new THREE.CircleGeometry(0.32, 20, 0, fullCircle ? Math.PI * 2 : Math.PI);
  const fanMat = new THREE.MeshStandardMaterial({ color: 0xc21e19, side: THREE.DoubleSide, roughness: 0.65 });
  const fan = new THREE.Mesh(fanGeo, fanMat);
  fan.castShadow = true;
  g.add(fan);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.013, 6, 20, fullCircle ? Math.PI * 2 : Math.PI),
    new THREE.MeshStandardMaterial({ color: 0xebc664, metalness: 0.4, roughness: 0.4 })
  );
  g.add(rim);

  if (!fullCircle) {
    const smallFan = new THREE.Mesh(
      new THREE.CircleGeometry(0.145, 16),
      new THREE.MeshStandardMaterial({ color: 0xd02620, side: THREE.DoubleSide, roughness: 0.6 })
    );
    smallFan.position.y = -0.175;
    g.add(smallFan);
    const tassel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.036, 0.24, 8),
      new THREE.MeshStandardMaterial({ color: 0xd6a43e })
    );
    tassel.position.y = -0.42;
    g.add(tassel);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildFirecrackerString(count = 13, scale = 1.32) {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.009, count * 0.092, 6),
    new THREE.MeshStandardMaterial({ color: 0x7c1612 })
  );
  cord.position.y = -(count * 0.092) / 2;
  g.add(cord);

  const crackMat = new THREE.MeshStandardMaterial({ color: 0xcf241c, roughness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0c960, metalness: 0.5, roughness: 0.35 });
  for (let i = 0; i < count; i++) {
    const cr = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10), crackMat);
    cr.rotation.z = Math.PI / 2;
    cr.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.55;
    cr.position.set(i % 2 === 0 ? -0.045 : 0.045, -0.06 - i * 0.085, 0.015);
    cr.castShadow = true;
    g.add(cr);
    if (i % 4 === 0) {
      const tag = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.068, 0.012), goldMat);
      tag.rotation.z = Math.PI / 4;
      tag.position.set(0, -0.09 - i * 0.085, 0.045);
      g.add(tag);
    }
  }
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.052, 0.2, 8), crackMat);
  tassel.position.y = -count * 0.092 - 0.08;
  g.add(tassel);
  g.scale.setScalar(scale);
  return g;
}

function buildRedEnvelopeGarland(count = 4) {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.006, 0.006, count * 0.34, 6),
    new THREE.MeshStandardMaterial({ color: 0xe6be56 })
  );
  cord.position.y = -(count * 0.34) / 2;
  g.add(cord);

  const envMat = new THREE.MeshStandardMaterial({ color: 0xc9221c, roughness: 0.5 });
  const sealMat = new THREE.MeshStandardMaterial({ color: 0xf4ce6c, metalness: 0.5, roughness: 0.35 });
  for (let i = 0; i < count; i++) {
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.23, 0.016), envMat);
    env.position.set(0, -0.18 - i * 0.31, 0.01);
    env.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.1;
    env.castShadow = true;
    const seal = new THREE.Mesh(new THREE.CircleGeometry(0.032, 10), sealMat);
    seal.position.set(0, -0.15 - i * 0.31, 0.02);
    g.add(env, seal);
  }
  return g;
}

// Đèn lồng hội an / Tết chi tiết: nan tre uốn cong 8 múi, lõi sáng ấm, cổ đồng vàng, tua rua nhiều sợi
function buildLantern(scale = 1.05) {
  const g = new THREE.Group();
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x5c110d, roughness: 0.8 });
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.36, 8), cordMat);
  cord.position.y = 0.36;
  g.add(cord);

  // Vòng treo nhỏ trên đỉnh
  const ringTop = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.008, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xe6be56, metalness: 0.65, roughness: 0.3 })
  );
  ringTop.position.y = 0.21;
  g.add(ringTop);

  const capMat = new THREE.MeshStandardMaterial({ color: 0xd9a838, metalness: 0.55, roughness: 0.32 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf4d26a, metalness: 0.6, roughness: 0.28 });

  // Nắp trên và đáy dưới 2 tầng
  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.125, 0.048, 18), capMat);
  topCap.position.y = 0.17;
  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 8, 20), rimMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.15;

  const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.075, 0.048, 18), capMat);
  botCap.position.y = -0.17;
  const botRim = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.012, 8, 20), rimMat);
  botRim.rotation.x = Math.PI / 2;
  botRim.position.y = -0.15;
  g.add(topCap, topRim, botCap, botRim);

  // Lõi đèn phát sáng ấm dịu bên trong
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd578 })
  );
  g.add(core);

  // Bầu lụa đỏ son
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 22, 16),
    new THREE.MeshStandardMaterial({
      color: 0xb81e18,
      emissive: 0x8f1a0f,
      emissiveIntensity: 0.48,
      roughness: 0.46,
      transparent: true,
      opacity: 0.94,
    })
  );
  body.scale.set(1.12, 0.85, 1.12);
  body.castShadow = true;
  g.add(body);

  // 8 nan tre dọc tạo múi lồng đèn nổi khối
  const ribMat = new THREE.MeshStandardMaterial({ color: 0xe3b952, metalness: 0.45, roughness: 0.4 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(0.188, 0.0085, 6, 20), ribMat);
    rib.scale.set(1.24, 0.94, 1.0);
    rib.rotation.y = a;
    g.add(rib);
  }

  // Nút thắt trang trí dưới đáy + chùm tua rua vàng 6 sợi
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), rimMat);
  knot.position.y = -0.22;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.025, 10), capMat);
  collar.position.y = -0.255;
  g.add(knot, collar);

  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2;
    const strand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.009, 0.22, 6),
      s % 2 === 0 ? rimMat : capMat
    );
    strand.position.set(Math.cos(a) * 0.018, -0.37, Math.sin(a) * 0.018);
    strand.rotation.z = Math.cos(a) * 0.06;
    strand.rotation.x = Math.sin(a) * 0.06;
    g.add(strand);
  }

  g.scale.setScalar(scale);
  return g;
}

function buildNonLa(radius = 0.34, height = 0.2) {
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(radius, height, 24, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xe1c386, roughness: 0.88, side: THREE.DoubleSide })
  );
  cone.castShadow = true;
  cone.receiveShadow = true;
  return cone;
}

function buildMarigoldPot(scale = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.18, 0.3, 14),
    new THREE.MeshStandardMaterial({ color: 0x76513a, roughness: 0.88 })
  );
  pot.position.y = 0.15;
  pot.castShadow = true;
  g.add(pot);

  const foliage = new THREE.Mesh(
    new THREE.SphereGeometry(0.27, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.85 })
  );
  foliage.scale.set(1.15, 0.8, 1.15);
  foliage.position.y = 0.42;
  foliage.castShadow = true;
  g.add(foliage);

  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf7c324, roughness: 0.6 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? 0.2 : 0.12;
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), flowerMat);
    f.position.set(Math.cos(a) * rad, 0.54 + (i % 2) * 0.08, Math.sin(a) * rad);
    g.add(f);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildKumquatTree() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.22, 0.42, 16),
    new THREE.MeshStandardMaterial({ color: 0x8e4b30, roughness: 0.72 })
  );
  pot.position.y = 0.21;
  pot.castShadow = true;
  g.add(pot);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.07, 0.52, 8),
    new THREE.MeshStandardMaterial({ color: 0x52311d, roughness: 0.9 })
  );
  trunk.position.y = 0.6;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d6833, roughness: 0.78 });
  [
    [0, 0.98, 0, 0.4],
    [-0.22, 0.86, 0.14, 0.27],
    [0.24, 0.88, -0.1, 0.27],
    [0.05, 1.28, 0.04, 0.25],
  ].forEach(([x, y, z, r]) => {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), leafMat);
    bush.position.set(x, y, z);
    bush.castShadow = true;
    g.add(bush);
  });

  const fruitMat = new THREE.MeshStandardMaterial({ color: 0xf08c1e, roughness: 0.4 });
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const h = 0.76 + (i % 4) * 0.16;
    const rad = h > 1.18 ? 0.2 : 0.35;
    const fr = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), fruitMat);
    fr.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad);
    g.add(fr);
  }
  return g;
}

// Chồng rơm vàng 3D cao ngang bức tường gạch (~3.65 đơn vị)
function buildHaystack() {
  const g = new THREE.Group();
  const strawA = new THREE.MeshStandardMaterial({ color: 0xd4ae4d, roughness: 0.95 });
  const strawB = new THREE.MeshStandardMaterial({ color: 0xe3c368, roughness: 0.95 });

  // Cọc tre trung tâm cao quá đỉnh rơm
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.072, 3.95, 10),
    new THREE.MeshStandardMaterial({ color: 0x6e4720, roughness: 0.88 })
  );
  pole.position.y = 1.97;
  pole.castShadow = true;
  g.add(pole);

  // 6 tầng rơm vàng xếp cao ngang đỉnh tường gạch (3.85)
  [
    [1.18, 0.88, 0.44, strawA],
    [1.06, 0.86, 1.0, strawB],
    [0.92, 0.82, 1.54, strawA],
    [0.78, 0.78, 2.08, strawB],
    [0.62, 0.72, 2.58, strawA],
    [0.44, 0.68, 3.06, strawB],
  ].forEach(([r, h, y, mat]) => {
    const layer = new THREE.Mesh(new THREE.ConeGeometry(r, h, 18), mat);
    layer.position.y = y;
    layer.castShadow = true;
    layer.receiveShadow = true;
    g.add(layer);
  });

  // 2 bó rơm nhỏ nằm rơi cạnh chân chồng rơm
  [
    [-0.78, 0.14, 0.62, 0.45],
    [-0.45, 0.12, 0.86, -0.35],
  ].forEach(([bx, by, bz, ry]) => {
    const bundle = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.66, 10), strawB);
    bundle.rotation.z = Math.PI / 2;
    bundle.rotation.y = ry;
    bundle.position.set(bx, by, bz);
    bundle.castShadow = true;
    g.add(bundle);
  });

  tagInteractive(g, 'haystack', 'Cây rơm vàng cao ngang tường (nhấn để xem sự tích)');
  return g;
}

// Ghế đẩu trúc thấp đặt quanh bàn ngồi bệt
function buildBambooStool(bambooMat) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.055, 0.4), bambooMat);
  seat.position.y = 0.31;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  // Viền ống trúc 2 cạnh ghế
  [-0.2, 0.2].forEach((sz) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.6, 8), bambooMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, 0.3, sz);
    g.add(rail);
  });

  // 4 chân ghế
  [
    [-0.22, -0.14],
    [0.22, -0.14],
    [-0.22, 0.14],
    [0.22, 0.14],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.3, 8), bambooMat);
    leg.position.set(lx, 0.15, lz);
    leg.castShadow = true;
    g.add(leg);
  });

  // Thanh giằng ngang chân
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), bambooMat);
  b1.rotation.z = Math.PI / 2;
  b1.position.set(0, 0.11, -0.14);
  const b2 = b1.clone();
  b2.position.z = 0.14;
  g.add(b1, b2);
  return g;
}

// Chú Chó Vàng 3D chi tiết hơn (yếm kem, chân duỗi có ngón, vòng cổ đỏ chuông vàng, mắt sáng, tai cụp)
function buildSleepingDog() {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xdca24e, roughness: 0.86 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf6e6c6, roughness: 0.86 });
  const furDark = new THREE.MeshStandardMaterial({ color: 0x9c6022, roughness: 0.9 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x1e140c, roughness: 0.25, metalness: 0.2 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b120b });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xc2221c, roughness: 0.5 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xf0c954, metalness: 0.75, roughness: 0.25 });

  // Thân nằm cong + yếm ngực kem + mông sau
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), fur);
  body.scale.set(1.32, 0.72, 0.96);
  body.position.y = 0.19;
  body.castShadow = true;
  g.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), cream);
  chest.position.set(0.22, 0.18, 0.02);
  g.add(chest);

  // 2 chân trước duỗi phía trước có bàn chân tròn
  [-0.1, 0.12].forEach((fz) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 6, 8), fur);
    leg.rotation.z = Math.PI / 2;
    leg.position.set(0.32, 0.06, fz);
    leg.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), cream);
    paw.scale.set(1.25, 0.65, 1.0);
    paw.position.set(0.45, 0.04, fz);
    g.add(leg, paw);
  });

  // Đùi & chân sau gấp gọn
  [-0.16, 0.16].forEach((hz) => {
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), fur);
    thigh.scale.set(1.1, 0.85, 0.85);
    thigh.position.set(-0.2, 0.13, hz);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cream);
    paw.scale.set(1.15, 0.6, 0.9);
    paw.position.set(-0.08, 0.04, hz * 1.15);
    g.add(thigh, paw);
  });

  // Vòng cổ đỏ & chuông vàng nhỏ
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 18), collarMat);
  collar.rotation.y = Math.PI / 2;
  collar.rotation.x = 0.2;
  collar.position.set(0.25, 0.24, 0.02);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), bellMat);
  bell.position.set(0.38, 0.17, 0.02);
  g.add(collar, bell);

  // Đầu chi tiết
  const head = new THREE.Group();
  head.position.set(0.31, 0.29, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), fur);
  skull.castShadow = true;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), cream);
  muzzle.scale.set(1.3, 0.85, 0.95);
  muzzle.position.set(0.13, -0.04, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), noseMat);
  nose.position.set(0.22, -0.015, 0);
  head.add(skull, muzzle, nose);

  // Đôi mắt đen có điểm sáng long lanh
  [-0.072, 0.072].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), eyeMat);
    eye.position.set(0.13, 0.045, ez);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), shineMat);
    glint.position.set(0.15, 0.056, ez + (ez > 0 ? 0.008 : -0.008));
    head.add(eye, glint);
  });

  // 2 tai cụp mềm hai bên
  [-0.14, 0.14].forEach((ez) => {
    const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 6, 8), furDark);
    ear.position.set(-0.02, 0.04, ez);
    ear.rotation.x = ez > 0 ? 0.55 : -0.55;
    ear.rotation.z = 0.2;
    ear.castShadow = true;
    head.add(ear);
  });
  g.add(head);

  // Đuôi bông cong vẫy nhẹ
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.36, 0.2, 0);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.26, 6, 8), fur);
  tail.rotation.z = 0.95;
  tail.position.set(-0.11, 0.08, 0);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), cream);
  tip.position.set(-0.22, 0.15, 0);
  tailPivot.add(tail, tip);
  g.add(tailPivot);

  tagInteractive(g, 'dog', 'Chú chó vàng sưởi bếp (nhấn để nghe gâu gâu & xem chuyện)');
  return { group: g, body, tailPivot, head };
}

// Chú Mèo 3D cuộn tròn nằm cạnh chú chó (tai trong hồng, ria mép, mũi hồng, mắt sáng, nơ cổ chuông vàng)
function buildCurledCat(colorHex = 0xe8a44c, patchHex = 0xfff1d6) {
  const g = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82 });
  const patchMat = new THREE.MeshStandardMaterial({ color: patchHex, roughness: 0.84 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf497a9, roughness: 0.6 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b140c });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: 0xf8f3e6 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xc2221c, roughness: 0.5 });
  const bellMat = new THREE.MeshStandardMaterial({ color: 0xf2cd5c, metalness: 0.75, roughness: 0.25 });

  // Thân mèo nằm cuộn tròn ấm áp
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), fur);
  body.scale.set(1.22, 0.76, 0.98);
  body.position.y = 0.14;
  body.castShadow = true;
  g.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), patchMat);
  belly.scale.set(1.0, 0.75, 0.95);
  belly.position.set(0.08, 0.11, 0.08);
  g.add(belly);

  // Vằn/mảng màu trên lưng
  const backSpot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), patchMat);
  backSpot.scale.set(1.2, 0.6, 0.8);
  backSpot.position.set(-0.08, 0.21, -0.02);
  g.add(backSpot);

  // 2 chân trước nhỏ thu gọn
  [-0.07, 0.08].forEach((fz) => {
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), patchMat);
    paw.scale.set(1.3, 0.65, 0.9);
    paw.position.set(0.22, 0.045, fz);
    g.add(paw);
  });

  // Nơ cổ đỏ & chuông vàng
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 16), ribbonMat);
  collar.rotation.y = Math.PI / 2;
  collar.position.set(0.16, 0.2, 0.03);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), bellMat);
  bell.position.set(0.27, 0.15, 0.03);
  g.add(collar, bell);

  // Đầu tròn chi tiết
  const head = new THREE.Group();
  head.position.set(0.18, 0.27, 0.03);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), fur);
  skull.scale.set(1.04, 0.94, 1.04);
  skull.castShadow = true;
  head.add(skull);

  // Hai tai 2 lớp (ngoài lông, trong hồng)
  [-0.085, 0.085].forEach((ez) => {
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.11, 4), fur);
    outer.position.set(-0.01, 0.135, ez);
    outer.rotation.x = ez > 0 ? 0.18 : -0.18;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.068, 4), pinkMat);
    inner.position.set(0.016, 0.125, ez * 0.95);
    inner.rotation.x = ez > 0 ? 0.18 : -0.18;
    head.add(outer, inner);
  });

  // Mắt long lanh & mũi hồng
  [-0.056, 0.056].forEach((ez) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeMat);
    eye.position.set(0.125, 0.025, ez);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), shineMat);
    glint.position.set(0.142, 0.035, ez + (ez > 0 ? 0.007 : -0.007));
    head.add(eye, glint);
  });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), pinkMat);
  nose.position.set(0.142, -0.012, 0);
  head.add(nose);

  // 6 sợi ria mép 3D mảnh hai bên má
  [-1, 1].forEach((side) => {
    [-0.18, 0, 0.18].forEach((ang) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.11, 4), whiskerMat);
      w.rotation.x = Math.PI / 2;
      w.rotation.z = side * (0.25 + ang);
      w.position.set(0.125, -0.022 + ang * 0.05, side * 0.09);
      head.add(w);
    });
  });
  g.add(head);

  // Đuôi cong mềm vẫy nhẹ
  const tailPivot = new THREE.Group();
  tailPivot.position.set(-0.22, 0.1, 0.02);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.28, 6, 8), fur);
  tail.rotation.z = 0.85;
  tail.position.set(-0.12, 0.08, 0.04);
  const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), patchMat);
  tailTip.position.set(-0.22, 0.16, 0.06);
  tailPivot.add(tail, tailTip);
  g.add(tailPivot);

  tagInteractive(g, 'cat', 'Chú mèo quê sưởi ấm (nhấn để nghe meo meo & xem chuyện)');
  return { group: g, body, tailPivot };
}

// Chú Gà 3D mổ thóc cạnh bếp & rơm vàng
function buildChicken(isRooster = false) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: isRooster ? 0xc24928 : 0xf4ead8, roughness: 0.85 });
  const combMat = new THREE.MeshStandardMaterial({ color: 0xc9221c, roughness: 0.6 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf0a824, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), bodyMat);
  body.scale.set(1.25, 0.9, 0.9);
  body.position.y = 0.16;
  body.castShadow = true;
  g.add(body);

  const headPivot = new THREE.Group();
  headPivot.position.set(0.12, 0.24, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bodyMat);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.02), combMat);
  comb.position.set(0, 0.075, 0);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 6), beakMat);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.085, -0.01, 0);
  headPivot.add(head, comb, beak);
  g.add(headPivot);

  if (isRooster) {
    const tail = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.19, 8),
      new THREE.MeshStandardMaterial({ color: 0x204d2d, roughness: 0.6 })
    );
    tail.position.set(-0.15, 0.24, 0);
    tail.rotation.z = 0.85;
    g.add(tail);
  }

  tagInteractive(g, 'chicken', 'Gà quê đón xuân (nhấn để xem sự tích)');
  return { group: g, headPivot };
}

// Cây Nêu Ngày Tết cao đung đưa ở góc trái sân
function buildTallCayNeu() {
  const g = new THREE.Group();
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xc2984e, roughness: 0.72 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xc8241e, roughness: 0.52, side: THREE.DoubleSide });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xebd06c, metalness: 0.55, roughness: 0.3 });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 3.8, 10), bambooMat);
  pole.position.y = 1.9;
  pole.castShadow = true;
  g.add(pole);

  const topGroup = new THREE.Group();
  topGroup.position.y = 3.52;

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.04), bambooMat);
  arm.position.set(0.35, 0.05, 0);
  topGroup.add(arm);

  // Cờ phướn đỏ bay trong gió
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.92), redMat);
  flag.position.set(0.38, -0.42, 0);
  topGroup.add(flag);

  // Đèn lồng treo đầu cây nêu
  const neuLantern = buildLantern(0.68);
  neuLantern.position.set(0.75, -0.22, 0);
  topGroup.add(neuLantern);

  // Vòng tre & khánh nhỏ
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 6, 16), goldMat);
  ring.position.set(0.08, -0.18, 0);
  topGroup.add(ring);

  g.add(topGroup);
  tagInteractive(g, 'cayNeu', 'Cây nêu ngày Tết (nhấn để xem sự tích)');
  return { group: g, topGroup, flag };
}

function buildDetailedTeaSet() {
  const g = new THREE.Group();
  const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xede2cb, roughness: 0.32, metalness: 0.06 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x3f5b70, roughness: 0.38 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x9b6d34, roughness: 0.72 });

  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(0.56, 0.026, 0.38),
    new THREE.MeshStandardMaterial({ color: 0x61381e, roughness: 0.65 })
  );
  tray.position.y = 0.013;
  tray.receiveShadow = true;
  tray.castShadow = true;
  g.add(tray);

  const pot = new THREE.Group();
  pot.position.set(-0.08, 0.026, -0.02);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 18, 14), ceramicMat);
  body.scale.set(1.05, 0.85, 1.05);
  body.position.y = 0.09;
  body.castShadow = true;
  pot.add(body);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.012, 8, 18), accentMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.09;
  pot.add(band);

  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.024, 16), ceramicMat);
  lid.position.y = 0.18;
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), accentMat);
  knob.position.y = 0.2;
  pot.add(lid, knob);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.026, 0.12, 10), ceramicMat);
  spout.position.set(0.115, 0.115, 0);
  spout.rotation.z = -0.78;
  pot.add(spout);

  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.011, 8, 18, Math.PI), bambooMat);
  handle.position.y = 0.17;
  pot.add(handle);
  g.add(pot);

  [
    [0.13, 0.06],
    [0.18, -0.08],
  ].forEach(([cx, cz]) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.052, 14), ceramicMat);
    cup.position.set(cx, 0.052, cz);
    cup.castShadow = true;
    const tea = new THREE.Mesh(
      new THREE.CircleGeometry(0.029, 12),
      new THREE.MeshBasicMaterial({ color: 0x9b6b28 })
    );
    tea.rotation.x = -Math.PI / 2;
    tea.position.set(cx, 0.075, cz);
    g.add(cup, tea);
  });

  tagInteractive(g, 'teaSet', 'Ấm trà xuân (nhấn để xem câu chuyện)');
  return g;
}

// Mâm ngũ quả Tết chi tiết: đĩa bồng gốm viền vàng/lam, nải chuối xanh 2 tầng, bưởi vàng có cuống lá,
// thanh long có tai xanh, mãng cầu na, quýt chín và táo đỏ
function buildFiveFruitPlatter() {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd9ad42, metalness: 0.52, roughness: 0.32 });
  const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xf6ebd4, roughness: 0.28, metalness: 0.04 });
  const blueRimMat = new THREE.MeshStandardMaterial({ color: 0x264b7c, roughness: 0.35 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4b331b, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2f6d31, roughness: 0.65, side: THREE.DoubleSide });

  // Chân đế đĩa bồng + viền chỉ đồng vàng & men lam
  const footBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.195, 0.035, 24), porcelainMat);
  footBase.position.y = 0.018;
  const footStem = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.135, 0.075, 20), goldMat);
  footStem.position.y = 0.07;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.21, 0.068, 28), porcelainMat);
  plate.position.y = 0.125;
  plate.castShadow = true;
  plate.receiveShadow = true;
  const plateRimGold = new THREE.Mesh(new THREE.TorusGeometry(0.386, 0.011, 8, 32), goldMat);
  plateRimGold.rotation.x = Math.PI / 2;
  plateRimGold.position.y = 0.158;
  const plateRimBlue = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.006, 6, 32), blueRimMat);
  plateRimBlue.rotation.x = Math.PI / 2;
  plateRimBlue.position.y = 0.156;
  g.add(footBase, footStem, plate, plateRimGold, plateRimBlue);

  // Nải chuối xanh 2 tầng ôm gọn đáy mâm
  const bananaMat = new THREE.MeshStandardMaterial({ color: 0x5c9b32, roughness: 0.56 });
  const bananaTipMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1a, roughness: 0.9 });
  [
    { count: 6, r: 0.24, y: 0.195, zOff: -0.09, tilt: 0.42 },
    { count: 4, r: 0.175, y: 0.235, zOff: -0.145, tilt: 0.26 },
  ].forEach((tier) => {
    for (let i = 0; i < tier.count; i++) {
      const ang = -0.82 + (i / (tier.count - 1)) * 1.64;
      const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.029, 0.175, 6, 10), bananaMat);
      b.position.set(Math.sin(ang) * tier.r, tier.y, tier.zOff + Math.cos(ang) * 0.055);
      b.rotation.z = -ang * 0.58;
      b.rotation.x = tier.tilt;
      b.castShadow = true;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.01, 6, 6), bananaTipMat);
      tip.position.set(0, -0.105, 0);
      b.add(tip);
      g.add(b);
    }
  });

  // Quả bưởi vàng chính giữa có cuống & 2 lá xanh bóng
  const pomelo = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0xd9c236, roughness: 0.52 })
  );
  pomelo.scale.set(1.04, 0.96, 1.04);
  pomelo.position.set(0, 0.255, -0.01);
  pomelo.castShadow = true;
  const pomStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.012, 0.06, 6), stemMat);
  pomStem.position.set(0, 0.39, -0.01);
  pomStem.rotation.z = 0.12;
  const leafGeo = new THREE.SphereGeometry(0.052, 8, 6);
  const pLeaf1 = new THREE.Mesh(leafGeo, leafMat);
  pLeaf1.scale.set(1.4, 0.18, 0.65);
  pLeaf1.position.set(0.048, 0.385, 0.0);
  pLeaf1.rotation.z = -0.35;
  const pLeaf2 = pLeaf1.clone();
  pLeaf2.position.set(-0.045, 0.382, 0.01);
  pLeaf2.rotation.z = 0.42;
  g.add(pomelo, pomStem, pLeaf1, pLeaf2);

  // Thanh long đỏ rực có tai xanh
  const dragon = new THREE.Mesh(
    new THREE.SphereGeometry(0.082, 14, 12),
    new THREE.MeshStandardMaterial({ color: 0xc92556, roughness: 0.46 })
  );
  dragon.scale.set(1.12, 0.95, 0.95);
  dragon.position.set(-0.165, 0.21, 0.11);
  dragon.castShadow = true;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.058, 4), new THREE.MeshStandardMaterial({ color: 0x4b9435, roughness: 0.6 }));
    fin.position.set(Math.cos(a) * 0.068, Math.sin(a) * 0.032, 0.045);
    fin.rotation.z = a - Math.PI / 2;
    dragon.add(fin);
  }
  g.add(dragon);

  // Mãng cầu na xanh sần
  const custardMat = new THREE.MeshStandardMaterial({ color: 0x739c44, roughness: 0.72 });
  const custard = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), custardMat);
  custard.position.set(-0.05, 0.205, 0.2);
  custard.castShadow = true;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), custardMat);
    bump.position.set(Math.cos(a) * 0.056, 0.015 + (i % 2) * 0.02, Math.sin(a) * 0.056);
    custard.add(bump);
  }
  g.add(custard);

  // Cặp quýt chín có lá + táo đỏ bóng có cuống
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf27d1c, roughness: 0.42 });
  [
    [0.145, 0.20, 0.135, 0.058],
    [0.06, 0.195, 0.215, 0.052],
  ].forEach(([ox, oy, oz, r]) => {
    const org = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), orangeMat);
    org.scale.set(1.06, 0.9, 1.06);
    org.position.set(ox, oy, oz);
    org.castShadow = true;
    const oLeaf = new THREE.Mesh(leafGeo, leafMat);
    oLeaf.scale.set(0.75, 0.14, 0.38);
    oLeaf.position.set(0.02, r * 0.88, 0);
    oLeaf.rotation.z = -0.3;
    org.add(oLeaf);
    g.add(org);
  });

  const apple = new THREE.Mesh(
    new THREE.SphereGeometry(0.058, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xb8201b, roughness: 0.32, metalness: 0.06 })
  );
  apple.position.set(0.195, 0.208, -0.005);
  apple.castShadow = true;
  const aStem = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.04, 5), stemMat);
  aStem.position.set(0, 0.065, 0);
  apple.add(aStem);
  g.add(apple);

  tagInteractive(g, 'platter', 'Mâm ngũ quả Tết (nhấn để xem ý nghĩa)');
  return g;
}

// Hộp mứt bánh kẹo Tết lục giác sơn mài đỏ: vách ngăn vàng 6 ô, từng loại mứt thật & bao lì xì có viền vàng
function buildCandyBoxAndEnvelopes() {
  const g = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x9f1c16, roughness: 0.36, metalness: 0.18 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x4b120e, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xe9c462, metalness: 0.68, roughness: 0.26 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.32, 0.11, 6), boxMat);
  base.position.y = 0.055;
  base.castShadow = true;
  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.015, 6), innerMat);
  innerFloor.position.y = 0.105;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.335, 0.016, 8, 6), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.11;
  g.add(base, innerFloor, rim);

  // 6 vách ngăn vàng chia 6 ngăn quanh ô tròn giữa
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI * 2) / 6;
    const div = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.048, 0.012), goldMat);
    div.position.set(Math.cos(a) * 0.19, 0.112, Math.sin(a) * 0.19);
    div.rotation.y = -a;
    g.add(div);
  }
  const centerCup = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.088, 0.055, 16), goldMat);
  centerCup.position.y = 0.112;
  g.add(centerCup);

  // Hạt dưa đỏ nâu trong ô trung tâm
  const seedMat = new THREE.MeshStandardMaterial({ color: 0x7c1c18, roughness: 0.55 });
  for (let s = 0; s < 14; s++) {
    const sa = (s / 14) * Math.PI * 2;
    const sr = s % 2 === 0 ? 0.04 : 0.068;
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), seedMat);
    seed.scale.set(1.4, 0.45, 0.72);
    seed.position.set(Math.cos(sa) * sr, 0.145 + (s % 3) * 0.008, Math.sin(sa) * sr);
    seed.rotation.y = sa;
    g.add(seed);
  }

  // Từng ngăn 6 loại bánh mứt đặc trưng:
  // 0: mứt dừa cuộn trắng, 1: mứt gừng vàng, 2: kẹo đỏ xoắn giấy, 3: kẹo lạc mè, 4: mứt bí xanh ngọc, 5: mứt cà rốt cam
  const slotMakers = [
    (cx, cz) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xf7efe0, roughness: 0.65 });
      for (let k = -1; k <= 1; k++) {
        const roll = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.012, 6, 12), m);
        roll.position.set(cx + k * 0.036, 0.132, cz + (k % 2) * 0.02);
        roll.rotation.x = Math.PI / 2 - 0.3;
        g.add(roll);
      }
    },
    (cx, cz) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xefbf45, roughness: 0.5 });
      for (let k = 0; k < 4; k++) {
        const slice = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.014, 0.038), m);
        slice.position.set(cx + (k - 1.5) * 0.022, 0.125 + k * 0.009, cz + (k % 2) * 0.02);
        slice.rotation.y = k * 0.5;
        g.add(slice);
      }
    },
    (cx, cz) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xc82520, roughness: 0.38 });
      for (let k = -1; k <= 1; k++) {
        const wrap = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.048, 5, 8), m);
        wrap.rotation.z = Math.PI / 2;
        wrap.rotation.y = k * 0.45;
        wrap.position.set(cx + k * 0.028, 0.135, cz + k * 0.016);
        g.add(wrap);
        const end = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.025, 5), goldMat);
        end.rotation.z = -Math.PI / 2;
        end.position.set(0.048, 0, 0);
        wrap.add(end);
      }
    },
    (cx, cz) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xc99352, roughness: 0.72 });
      for (let k = 0; k < 3; k++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.024, 0.038), m);
        bar.position.set(cx + (k - 1) * 0.018, 0.126 + k * 0.012, cz + (k - 1) * 0.026);
        bar.rotation.y = 0.28 * k;
        g.add(bar);
      }
    },
    (cx, cz) => {
      const m = new THREE.MeshStandardMaterial({ color: 0x8cc65c, roughness: 0.55 });
      for (let k = 0; k < 4; k++) {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.032, 0.045), m);
        cube.position.set(cx + (k % 2 ? 0.028 : -0.028), 0.128 + Math.floor(k / 2) * 0.02, cz + (k < 2 ? -0.025 : 0.025));
        cube.rotation.y = k * 0.35;
        g.add(cube);
      }
    },
    (cx, cz) => {
      const m = new THREE.MeshStandardMaterial({ color: 0xe87324, roughness: 0.48 });
      for (let k = 0; k < 3; k++) {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.018, 12), m);
        disc.position.set(cx + (k - 1) * 0.026, 0.125 + k * 0.012, cz + (k % 2) * 0.018);
        g.add(disc);
      }
    },
  ];
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * Math.PI * 2) / 6;
    slotMakers[i](Math.cos(a) * 0.205, Math.sin(a) * 0.205);
  }

  // Nắp hộp lục giác nghiêng cạnh bên có viền vàng & núm cầm vàng
  const lidGroup = new THREE.Group();
  const lidBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.034, 6), boxMat);
  const lidRim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.014, 6, 6), goldMat);
  lidRim.rotation.x = Math.PI / 2;
  lidRim.position.y = 0.016;
  const lidMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.01, 16), goldMat);
  lidMedallion.position.y = 0.019;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), goldMat);
  finial.position.y = 0.042;
  lidGroup.add(lidBody, lidRim, lidMedallion, finial);
  lidGroup.position.set(-0.37, 0.14, -0.22);
  lidGroup.rotation.set(0.36, 0.42, -0.82);
  lidGroup.castShadow = true;
  g.add(lidGroup);

  // 2 bao lì xì đỏ viền vàng sắc nét
  [
    [0.08, 0.012, 0.47, -0.25],
    [0.19, 0.022, 0.40, 0.18],
  ].forEach(([ex, ey, ez, ry]) => {
    const envGroup = new THREE.Group();
    const env = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.25), new THREE.MeshStandardMaterial({ color: 0xb81e18, roughness: 0.45 }));
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.132, 0.014, 0.215), goldMat);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.0155, 0.20), new THREE.MeshStandardMaterial({ color: 0xa81c16, roughness: 0.45 }));
    const seal = new THREE.Mesh(new THREE.CircleGeometry(0.032, 12), goldMat);
    seal.rotation.x = -Math.PI / 2;
    seal.position.y = 0.009;
    envGroup.add(env, frame, inner, seal);
    envGroup.position.set(ex, ey, ez);
    envGroup.rotation.y = ry;
    g.add(envGroup);
  });

  tagInteractive(g, 'candyBox', 'Hộp mứt Tết & bao lì xì (nhấn để xem ý nghĩa)');
  return g;
}

function buildVintageRadio() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x5c3018, roughness: 0.48 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xdcb04c, metalness: 0.65, roughness: 0.3 });

  const cabinet = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.34, 0.24), bodyMat);
  cabinet.position.y = 0.17;
  cabinet.castShadow = true;
  g.add(cabinet);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: 0xb78b3c }));
  grille.position.set(-0.1, 0.17, 0.122);
  g.add(grille);

  const dialMat = new THREE.MeshStandardMaterial({
    map: createRadioDialTexture(),
    emissive: 0x6b4a14,
    emissiveIntensity: 0.25,
  });
  const dial = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.08), dialMat);
  dial.position.set(0.13, 0.22, 0.129);
  g.add(dial);

  [0.09, 0.17].forEach((kx) => {
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.032, 12), goldMat);
    knob.rotation.x = Math.PI / 2;
    knob.position.set(kx, 0.11, 0.135);
    g.add(knob);
  });

  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.56, 6), goldMat);
  antenna.position.set(-0.16, 0.56, -0.06);
  antenna.rotation.z = -0.26;
  g.add(antenna);

  const ledMat = new THREE.MeshBasicMaterial({ color: 0x444444 });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), ledMat);
  led.position.set(0.2, 0.285, 0.129);
  g.add(led);

  const notes = [];
  const noteMat = new THREE.MeshBasicMaterial({ color: 0xffdf6e });
  for (let i = 0; i < 4; i++) {
    const ng = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 6), noteMat);
    head.scale.set(1.2, 0.85, 0.7);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), noteMat);
    stem.position.set(0.026, 0.055, 0);
    ng.add(head, stem);
    ng.visible = false;
    ng.userData = { phase: i * 0.25 };
    g.add(ng);
    notes.push(ng);
  }

  tagInteractive(g, 'radio', 'Đài phát nhạc xuân cổ (nhấn để bật/tắt nhạc)');
  return { group: g, dialMat, ledMat, notes };
}

export function buildRuralTetRoom() {
  const root = new THREE.Group();
  const floorY = -0.68;

  const bambooTex = createBambooTexture();
  const tileTex = createTerracottaTexture();
  const brickTex = createBrickWallTexture();
  const blindTex = createBambooBlindTexture();
  const matTex = createSedgeMatTexture();
  const roofTex = createRoofTileTexture();
  const woodTex = createWoodTexture('#4c2b17', '#6c3e21');

  const bambooMat = new THREE.MeshStandardMaterial({ map: bambooTex, roughness: 0.56 });
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 });

  // ===== 1. SÂN GẠCH TÀU & TƯỜNG GẠCH TRẦN RỘNG =====
  const courtyard = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 16),
    new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.88 })
  );
  courtyard.rotation.x = -Math.PI / 2;
  courtyard.position.y = floorY;
  courtyard.receiveShadow = true;
  root.add(courtyard);

  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.92 });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(17, 3.85, 0.28), brickMat);
  backWall.position.set(0, floorY + 1.92, -3.65);
  backWall.receiveShadow = true;
  root.add(backWall);

  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 9.5), brickMat);
  sideWallL.position.set(-6.4, floorY + 1.65, 0.4);
  root.add(sideWallL);

  const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.3, 9.5), brickMat);
  sideWallR.position.set(6.4, floorY + 1.65, 0.4);
  root.add(sideWallR);

  const eave = new THREE.Mesh(
    new THREE.BoxGeometry(17.2, 0.14, 1.35),
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.72 })
  );
  eave.position.set(0, floorY + 3.88, -3.18);
  eave.rotation.x = 0.22;
  eave.castShadow = true;
  root.add(eave);

  const eaveBeam = new THREE.Mesh(new THREE.BoxGeometry(17.2, 0.16, 0.18), woodMat);
  eaveBeam.position.set(0, floorY + 3.68, -3.44);
  root.add(eaveBeam);

  // ===== 2. MÀNH TRE, BĂNG RÔN, CÂU ĐỐI & PHỤ KIỆN TẾT LỚN RỰC RỠ =====
  const blindX = 0.6;
  const blind = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 3.25, 0.04),
    new THREE.MeshStandardMaterial({ map: blindTex, roughness: 0.85 })
  );
  blind.position.set(blindX, floorY + 1.9, -3.48);
  blind.receiveShadow = true;
  root.add(blind);

  const bannerMat = new THREE.MeshStandardMaterial({
    map: createBannerWideTexture('Cung Chúc Tân Xuân'),
    roughness: 0.42,
  });
  const topBanner = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.78, 0.04), bannerMat);
  topBanner.position.set(blindX, floorY + 3.24, -3.41);
  root.add(topBanner);

  // Tục treo câu đối Việt:
  // Vế trên (chữ cuối thanh TRẮC: "đỏ") treo bên PHẢI người xem
  // Vế dưới (chữ cuối thanh BẰNG: "xanh") treo bên TRÁI người xem
  const VERSE_LEFT = ['Cây', 'nêu', 'tràng', 'pháo', 'bánh', 'chưng', 'xanh'];
  const VERSE_RIGHT = ['Thịt', 'mỡ', 'dưa', 'hành', 'câu', 'đối', 'đỏ'];

  const scrollLMat = new THREE.MeshStandardMaterial({
    map: createTetScrollTexture(VERSE_LEFT),
    roughness: 0.45,
  });
  const scrollRMat = new THREE.MeshStandardMaterial({
    map: createTetScrollTexture(VERSE_RIGHT),
    roughness: 0.45,
  });

  const rodMat = new THREE.MeshStandardMaterial({ color: 0x4b2410, roughness: 0.55 });
  const tasselGoldMat = new THREE.MeshStandardMaterial({ color: 0xe3b94c, metalness: 0.5, roughness: 0.35 });

  const buildCoupletMount = (mat, xPos) => {
    const grp = new THREE.Group();
    grp.position.set(xPos, floorY + 1.82, -3.41);

    const scrollMesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 2.52, 0.032), mat);
    grp.add(scrollMesh);

    // Thanh treo gỗ nâu sẫm trên đỉnh
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.9, 12), rodMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, 1.28, 0.015);
    grp.add(rod);

    // Tua vàng 3 sợi thẳng dưới chân câu đối
    [-0.032, 0, 0.032].forEach((tx) => {
      const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, 0.24, 6), tasselGoldMat);
      strand.position.set(tx, -1.38, 0.01);
      grp.add(strand);
    });

    tagInteractive(grp, 'decor', 'Câu đối Tết (nhấn để xem ý nghĩa)');
    return grp;
  };

  const scrollL = buildCoupletMount(scrollLMat, blindX - 2.04);
  const scrollR = buildCoupletMount(scrollRMat, blindX + 2.04);
  root.add(scrollL, scrollR);

  // Cụm trang trí trung tâm phóng to hơn
  const centerCluster = new THREE.Group();
  centerCluster.position.set(blindX, floorY + 2.15, -3.41);
  const fanBackL = buildPaperFan(1.42, true);
  fanBackL.position.set(-0.68, 0.02, -0.02);
  const fanBackR = buildPaperFan(1.42, true);
  fanBackR.position.set(0.68, 0.02, -0.02);
  const centerMet = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.04, 24), bambooMat);
  centerMet.rotation.x = Math.PI / 2;
  const tetDiamondMat = new THREE.MeshBasicMaterial({
    map: createDiamondBannerTexture('Tết'),
    transparent: true,
    side: THREE.DoubleSide,
  });
  const tetDiamond = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), tetDiamondMat);
  tetDiamond.position.set(0, 0.04, 0.05);
  const decoBC1 = buildBanhChungMesh(0.32);
  decoBC1.rotation.x = Math.PI / 2;
  decoBC1.rotation.z = 0.25;
  decoBC1.position.set(-0.56, -0.25, 0.08);
  const decoBC2 = buildBanhChungMesh(0.32);
  decoBC2.rotation.x = Math.PI / 2;
  decoBC2.rotation.z = -0.25;
  decoBC2.position.set(0.56, -0.25, 0.08);
  centerCluster.add(fanBackL, fanBackR, centerMet, tetDiamond, decoBC1, decoBC2);
  tagInteractive(centerCluster, 'decor', 'Trang trí Tết (nhấn để xem ý nghĩa)');
  root.add(centerCluster);

  const plaqueMats = [];
  [
    { x: blindX - 3.25, y: floorY + 2.45, ch: 'Chúc' },
    { x: blindX - 3.25, y: floorY + 1.55, ch: 'Mừng' },
    { x: blindX + 3.25, y: floorY + 2.45, ch: 'Năm' },
    { x: blindX + 3.25, y: floorY + 1.55, ch: 'Mới' },
  ].forEach((pd) => {
    const met = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.035, 20), bambooMat);
    met.rotation.x = Math.PI / 2;
    met.position.set(pd.x, pd.y, -3.48);
    const pMat = new THREE.MeshBasicMaterial({ map: createDiamondBannerTexture(pd.ch), transparent: true });
    const diamond = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.68), pMat);
    diamond.position.set(pd.x, pd.y, -3.45);
    root.add(met, diamond);
    plaqueMats.push({ mat: pMat, ch: pd.ch });
  });

  // Đèn lồng, quạt giấy lớn & dây pháo lớn
  const lanternL = buildLantern(1.08);
  lanternL.position.set(blindX - 2.7, floorY + 3.22, -3.0);
  const lanternR = buildLantern(1.08);
  lanternR.position.set(blindX + 2.7, floorY + 3.22, -3.0);
  const fanL = buildPaperFan(1.42);
  fanL.position.set(blindX - 4.25, floorY + 2.85, -3.44);
  const fanR = buildPaperFan(1.42);
  fanR.position.set(blindX + 4.25, floorY + 2.85, -3.44);
  const crackerL = buildFirecrackerString(13, 1.32);
  crackerL.position.set(-4.95, floorY + 3.25, -3.32);
  const crackerR = buildFirecrackerString(13, 1.32);
  crackerR.position.set(5.35, floorY + 3.25, -3.32);
  tagInteractive(fanL, 'decor', 'Quạt giấy đỏ (nhấn để xem ý nghĩa)');
  tagInteractive(fanR, 'decor', 'Quạt giấy đỏ (nhấn để xem ý nghĩa)');
  tagInteractive(crackerL, 'decor', 'Dây pháo Tết (nhấn để xem ý nghĩa)');
  tagInteractive(crackerR, 'decor', 'Dây pháo Tết (nhấn để xem ý nghĩa)');
  const envGarlandL = buildRedEnvelopeGarland(4);
  envGarlandL.position.set(blindX - 2.5, floorY + 3.38, -3.4);
  const envGarlandR = buildRedEnvelopeGarland(4);
  envGarlandR.position.set(blindX + 2.5, floorY + 3.38, -3.4);
  root.add(lanternL, lanternR, fanL, fanR, crackerL, crackerR, envGarlandL, envGarlandR);

  // ===== 3. 2 CHÚ MÈO NẰM CẠNH CHÚ CHÓ SƯỞI ẤM BÊN BẾP BÁNH CHƯNG =====
  const cat1 = buildCurledCat(0xe8a44c, 0xfff3de);
  cat1.group.position.set(-2.02, floorY, 0.92);
  cat1.group.rotation.y = 0.55;
  const cat2 = buildCurledCat(0x7c7b78, 0xf2e4c9);
  cat2.group.position.set(-3.08, floorY, 1.18);
  cat2.group.rotation.y = -0.45;
  root.add(cat1.group, cat2.group);

  // ===== 3B. 4 CHIẾC GHẾ ĐẨU TRÚC QUANH BÀN NGỒI BỆT =====
  [
    [TABLE_X - 1.15, floorY, 1.92, 0.08],
    [TABLE_X + 1.15, floorY, 1.92, -0.06],
    [TABLE_X + 3.05, floorY, 0.05, Math.PI / 2 - 0.1],
    [TABLE_X - 0.95, floorY, -1.96, 0.05],
  ].forEach(([sx, sy, sz, ry]) => {
    const stool = buildBambooStool(bambooMat);
    stool.position.set(sx, sy, sz);
    stool.rotation.y = ry;
    root.add(stool);
  });

  // ===== 4. CHIẾU CÓI & BÀN TRÚC NGỒI BỆT (DỊCH SANG BÊN PHẢI x = TABLE_X) =====
  const sedgeMat = new THREE.Mesh(
    new THREE.BoxGeometry(5.5, 0.025, 3.8),
    new THREE.MeshStandardMaterial({ map: matTex, roughness: 0.94 })
  );
  sedgeMat.position.set(TABLE_X, floorY + 0.015, -0.05);
  sedgeMat.receiveShadow = true;
  root.add(sedgeMat);

  const table = new THREE.Group();
  table.position.x = TABLE_X;
  const tableW = 5.2;
  const tableD = 3.05;
  const topThick = 0.1;
  const bambooNodeMat = new THREE.MeshStandardMaterial({ color: 0xa67c37, roughness: 0.62 });

  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(tableW, topThick, tableD), bambooMat);
  tableTop.position.y = -topThick / 2;
  tableTop.receiveShadow = true;
  tableTop.castShadow = true;
  table.add(tableTop);

  const railGeoX = new THREE.CylinderGeometry(0.075, 0.075, tableW + 0.16, 14);
  railGeoX.rotateZ(Math.PI / 2);
  const railF = new THREE.Mesh(railGeoX, bambooMat);
  railF.position.set(0, -0.06, tableD / 2 + 0.02);
  const railB = new THREE.Mesh(railGeoX, bambooMat);
  railB.position.set(0, -0.06, -tableD / 2 - 0.02);
  const railGeoZ = new THREE.CylinderGeometry(0.075, 0.075, tableD + 0.16, 14);
  railGeoZ.rotateX(Math.PI / 2);
  const railL = new THREE.Mesh(railGeoZ, bambooMat);
  railL.position.set(-tableW / 2 - 0.02, -0.06, 0);
  const railR = new THREE.Mesh(railGeoZ, bambooMat);
  railR.position.set(tableW / 2 + 0.02, -0.06, 0);
  table.add(railF, railB, railL, railR);

  const legH = Math.abs(floorY) - 0.04;
  [
    [-tableW / 2 + 0.28, -tableD / 2 + 0.28],
    [tableW / 2 - 0.28, -tableD / 2 + 0.28],
    [-tableW / 2 + 0.28, tableD / 2 - 0.28],
    [tableW / 2 - 0.28, tableD / 2 - 0.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, legH, 14), bambooMat);
    leg.position.set(lx, -legH / 2 - 0.04, lz);
    leg.castShadow = true;
    table.add(leg);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.015, 8, 14), bambooNodeMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(lx, -legH * 0.52, lz);
    table.add(ring);
  });

  // Đồ Tết trên mặt bàn trúc
  const platter = buildFiveFruitPlatter();
  platter.position.set(-2.05, 0.0, -0.92);
  table.add(platter);

  const tableBC1 = buildBanhChungMesh(0.36);
  tableBC1.position.set(-1.98, 0.064, -0.2);
  tableBC1.rotation.y = 0.24;
  const tableBC2 = buildBanhChungMesh(0.32);
  tableBC2.position.set(-2.02, 0.175, -0.22);
  tableBC2.rotation.y = -0.3;
  tagInteractive(tableBC1, 'kitchen', 'Bánh chưng xanh (nhấn để xem sự tích Lang Liêu)');
  tagInteractive(tableBC2, 'kitchen', 'Bánh chưng xanh (nhấn để xem sự tích Lang Liêu)');
  table.add(tableBC1, tableBC2);

  const radio = buildVintageRadio();
  radio.group.position.set(-2.02, 0.0, 0.72);
  radio.group.rotation.y = 0.42;
  table.add(radio.group);

  const teaSet = buildDetailedTeaSet();
  teaSet.position.set(1.92, 0.005, -0.92);
  teaSet.rotation.y = -0.32;
  table.add(teaSet);

  const miniNon = buildNonLa(0.26, 0.16);
  miniNon.position.set(2.18, 0.1, -0.28);
  miniNon.rotation.set(0.22, -0.3, -0.58);
  table.add(miniNon);

  const candyBox = buildCandyBoxAndEnvelopes();
  candyBox.position.set(2.04, 0.0, 0.62);
  candyBox.rotation.y = -0.28;
  table.add(candyBox);

  root.add(table);

  // ===== 5. GÓC BÊN TRÁI RỘNG RÃI: BẾP BÁNH CHƯNG, CHÓ VÀNG, GÀ, ĐÀO, CÂY NÊU =====
  const kitchen = new THREE.Group();
  kitchen.position.set(-3.45, floorY, -0.25);

  const strawBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.65, 0.05, 22),
    new THREE.MeshStandardMaterial({ color: 0xc9a857, roughness: 0.96 })
  );
  strawBase.position.y = 0.025;
  strawBase.receiveShadow = true;
  kitchen.add(strawBase);

  const brickRedMat = new THREE.MeshStandardMaterial({ color: 0x9b4632, roughness: 0.92 });
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3 + 0.4;
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.22), brickRedMat);
    brick.position.set(Math.cos(ang) * 0.4, 0.19, Math.sin(ang) * 0.4);
    brick.rotation.y = -ang;
    brick.castShadow = true;
    kitchen.add(brick);
  }

  const logMat = new THREE.MeshStandardMaterial({ color: 0x56321b, roughness: 0.94 });
  [0, 0.85, 1.85, 2.65].forEach((a, i) => {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.064, 0.95, 8), logMat);
    log.rotation.z = Math.PI / 2 - 0.14;
    log.rotation.y = a;
    log.position.set(Math.cos(a) * 0.1, 0.14 + (i % 2) * 0.04, Math.sin(a) * 0.1);
    kitchen.add(log);
  });

  const flames = [];
  [
    { r: 0.28, h: 0.46, color: 0xff5a18, y: 0.27 },
    { r: 0.2, h: 0.37, color: 0xffab26, y: 0.28 },
    { r: 0.12, h: 0.27, color: 0xffe875, y: 0.27 },
  ].forEach((f, idx) => {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(f.r, f.h, 10),
      new THREE.MeshBasicMaterial({ color: f.color, transparent: true, opacity: 0.9 - idx * 0.08 })
    );
    cone.position.y = f.y;
    kitchen.add(cone);
    flames.push(cone);
  });
  const fireLight = new THREE.PointLight(0xff8432, 2.2, 6.2, 1.5);
  fireLight.position.set(0, 0.52, 0.18);
  kitchen.add(fireLight);

  const potMat = new THREE.MeshStandardMaterial({ color: 0x45413d, metalness: 0.5, roughness: 0.48 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.45, 0.62, 24), potMat);
  pot.position.y = 0.66;
  pot.castShadow = true;
  const potLid = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 0.09, 24), potMat);
  potLid.position.y = 1.01;
  const lidHandle = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.018, 8, 16, Math.PI), potMat);
  lidHandle.position.y = 1.05;
  kitchen.add(pot, potLid, lidHandle);

  // Bánh chưng & bánh tét kích thước lớn hơn hẳn (~1.35×)
  [
    [0.78, 0.1, 0.56, 0.2],
    [1.12, 0.1, 0.24, -0.35],
    [-0.86, 0.1, 0.58, -0.25],
  ].forEach(([x, y, z, ry]) => {
    const bc = buildBanhChungMesh(0.38);
    bc.position.set(x, y, z);
    bc.rotation.y = ry;
    kitchen.add(bc);
  });
  const bt1 = buildBanhTetMesh(0.52, 0.115);
  bt1.position.set(0.32, 0.13, 0.96);
  bt1.rotation.y = 0.5;
  kitchen.add(bt1);

  const steamPuffs = [];
  const steamGeo = new THREE.SphereGeometry(0.13, 10, 8);
  for (let i = 0; i < 9; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xf8f3e8, transparent: true, opacity: 0.36, depthWrite: false });
    const puff = new THREE.Mesh(steamGeo, mat);
    puff.userData = { phase: i / 9, speed: 0.25 + (i % 3) * 0.05, angle: (i * 2.1) % (Math.PI * 2) };
    kitchen.add(puff);
    steamPuffs.push(puff);
  }
  tagInteractive(kitchen, 'kitchen', 'Bếp bánh chưng (nhấn để xem sự tích Lang Liêu)');
  root.add(kitchen);

  // Chú Chó Vàng nằm sưởi ấm ngay cạnh nồi bánh chưng
  const dog = buildSleepingDog();
  dog.group.position.set(-2.65, floorY, 0.52);
  dog.group.rotation.y = -0.65;
  root.add(dog.group);

  // 2 chú gà (gà trống & gà mái) mổ thóc cạnh rơm vàng & bếp
  const rooster = buildChicken(true);
  rooster.group.position.set(-2.15, floorY, -1.25);
  rooster.group.rotation.y = 0.6;
  const hen = buildChicken(false);
  hen.group.position.set(-2.55, floorY, -1.55);
  hen.group.rotation.y = -0.8;
  root.add(rooster.group, hen.group);

  // Cây nêu ngày Tết cao đung đưa ở góc trái sân
  const cayNeu = buildTallCayNeu();
  cayNeu.group.position.set(-4.95, floorY, -1.85);
  root.add(cayNeu.group);

  const m1 = buildMarigoldPot(0.95);
  m1.position.set(-4.95, floorY, 0.72);
  const m2 = buildMarigoldPot(0.8);
  m2.position.set(-4.52, floorY, 1.25);
  root.add(m1, m2);

  // Bình gốm hoa đào hồng sát tường trái
  const peachTree = new THREE.Group();
  peachTree.position.set(-3.35, floorY, -2.35);
  const vase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.23, 0.32, 0.68, 16),
    new THREE.MeshStandardMaterial({ color: 0x9b5535, roughness: 0.65 })
  );
  vase.position.y = 0.34;
  vase.castShadow = true;
  peachTree.add(vase);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x52301e, roughness: 0.92 });
  const branchGroup = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.068, 1.38, 8), barkMat);
  trunk.position.set(0, 1.2, 0);
  trunk.rotation.z = -0.14;
  branchGroup.add(trunk);

  const pinkA = new THREE.MeshStandardMaterial({ color: 0xf58ca6, roughness: 0.6 });
  const pinkB = new THREE.MeshStandardMaterial({ color: 0xfcbcd0, roughness: 0.6 });
  [
    { pos: [0.32, 1.78, 0.08], rot: [0.1, 0.15, -0.78], len: 1.25 },
    { pos: [-0.28, 1.88, -0.08], rot: [-0.08, 0, 0.74], len: 1.15 },
    { pos: [0.16, 2.28, -0.16], rot: [-0.35, 0.1, -0.3], len: 1.0 },
    { pos: [0.46, 1.44, 0.22], rot: [0.38, 0.2, -1.0], len: 0.85 },
  ].forEach((b, bi) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.036, b.len, 7), barkMat);
    br.position.set(...b.pos);
    br.rotation.set(...b.rot);
    branchGroup.add(br);
    for (let k = 0; k < 14; k++) {
      const t = (k / 13 - 0.35) * b.len;
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.052 + (k % 2) * 0.015, 7, 6), (k + bi) % 2 ? pinkA : pinkB);
      flower.scale.set(1.15, 0.72, 1.15);
      flower.position.set(
        b.pos[0] + Math.sin(-b.rot[2]) * t + ((k % 3) - 1) * 0.09,
        b.pos[1] + Math.cos(b.rot[2]) * t * 0.8 + (k % 2) * 0.06,
        b.pos[2] + ((k % 4) - 1.5) * 0.08
      );
      branchGroup.add(flower);
    }
  });
  peachTree.add(branchGroup);

  const fallingPetals = [];
  const pGeo = new THREE.CircleGeometry(0.038, 6);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xf7a8bc, side: THREE.DoubleSide });
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(pGeo, pMat);
    p.position.set((Math.random() - 0.5) * 2.0, 0.4 + Math.random() * 2.3, (Math.random() - 0.5) * 1.6);
    p.userData = { speed: 0.26 + Math.random() * 0.22, sway: Math.random() * Math.PI * 2 };
    peachTree.add(p);
    fallingPetals.push(p);
  }
  tagInteractive(peachTree, 'peachTree', 'Cành hoa đào (nhấn để xem sự tích)');
  root.add(peachTree);

  // ===== 6. GÓC BÊN PHẢI: CHẬU QUẤT GẦN CHÂN BÀN & Ụ RƠM CAO NGANG TƯỜNG =====
  const kumquat = buildKumquatTree();
  kumquat.position.set(4.12, floorY, 0.98);
  tagInteractive(kumquat, 'kumquat', 'Cây quất trĩu quả (nhấn để xem ý nghĩa)');
  root.add(kumquat);

  const haystack = buildHaystack();
  haystack.position.set(4.95, floorY, -2.55);
  root.add(haystack);

  // ===== TRẠNG THÁI & HOẠT ẢNH =====
  let fireBoost = 0;
  let peachShake = 0;
  let decorSwing = 0;
  let musicPlaying = false;

  function setMusicPlaying(flag) {
    musicPlaying = Boolean(flag);
    radio.ledMat.color.setHex(musicPlaying ? 0x52eb74 : 0x444444);
    radio.dialMat.emissiveIntensity = musicPlaying ? 0.65 : 0.22;
    radio.notes.forEach((n) => {
      n.visible = musicPlaying;
    });
  }

  function refreshFonts() {
    bannerMat.map?.dispose();
    bannerMat.map = createBannerWideTexture('Cung Chúc Tân Xuân');
    bannerMat.needsUpdate = true;
    scrollLMat.map?.dispose();
    scrollLMat.map = createTetScrollTexture(VERSE_LEFT);
    scrollLMat.needsUpdate = true;
    scrollRMat.map?.dispose();
    scrollRMat.map = createTetScrollTexture(VERSE_RIGHT);
    scrollRMat.needsUpdate = true;
    tetDiamondMat.map?.dispose();
    tetDiamondMat.map = createDiamondBannerTexture('Tết');
    tetDiamondMat.needsUpdate = true;
    plaqueMats.forEach((pm) => {
      pm.mat.map?.dispose();
      pm.mat.map = createDiamondBannerTexture(pm.ch);
      pm.mat.needsUpdate = true;
    });
  }

  function triggerInteraction(id) {
    if (id === 'kitchen') fireBoost = 1.0;
    if (id === 'peachTree') peachShake = 1.0;
    if (id === 'decor' || id === 'cayNeu') decorSwing = 1.0;
  }

  function update(elapsed, dt) {
    fireBoost = Math.max(0, fireBoost - dt * 0.45);
    peachShake = Math.max(0, peachShake - dt * 0.85);
    decorSwing = Math.max(0, decorSwing - dt * 0.7);

    lanternL.rotation.z = Math.sin(elapsed * 0.95) * (0.04 + decorSwing * 0.12);
    lanternR.rotation.z = Math.sin(elapsed * 0.85 + 1.2) * (0.04 + decorSwing * 0.12);
    crackerL.rotation.z = Math.sin(elapsed * 1.3) * (0.025 + decorSwing * 0.16);
    crackerR.rotation.z = Math.sin(elapsed * 1.2 + 0.9) * (0.025 + decorSwing * 0.16);
    envGarlandL.rotation.z = Math.sin(elapsed * 1.1) * 0.035;
    envGarlandR.rotation.z = Math.sin(elapsed * 1.1 + 1.3) * 0.035;

    // Cây nêu đung đưa nhẹ trong gió xuân
    cayNeu.group.rotation.z = Math.sin(elapsed * 0.95) * (0.022 + decorSwing * 0.04);
    cayNeu.flag.rotation.y = Math.sin(elapsed * 2.8) * 0.25;

    // Chó vàng thở & vẫy đuôi nhẹ
    dog.body.scale.y = 0.68 + Math.sin(elapsed * 1.8) * 0.03;
    dog.tailPivot.rotation.y = Math.sin(elapsed * 5.2) * 0.35;

    // Mèo thở nhẹ & vẫy đuôi
    cat1.body.scale.y = 0.76 + Math.sin(elapsed * 2.1) * 0.028;
    cat2.body.scale.y = 0.76 + Math.sin(elapsed * 1.9 + 1.0) * 0.028;
    cat1.tailPivot.rotation.z = Math.sin(elapsed * 2.2) * 0.18;
    cat2.tailPivot.rotation.z = Math.sin(elapsed * 2.0 + 1.1) * 0.2;

    // Đàn gà mổ thóc nhịp nhàng
    rooster.headPivot.rotation.z = Math.sin(elapsed * 4.5) > 0.6 ? -0.65 : 0;
    hen.headPivot.rotation.z = Math.sin(elapsed * 3.8 + 1.5) > 0.5 ? -0.72 : 0;

    const flicker = 0.88 + Math.sin(elapsed * 14) * 0.1 + Math.sin(elapsed * 23) * 0.06 + fireBoost * 0.65;
    flames.forEach((f, idx) => {
      f.scale.set(
        0.92 + Math.sin(elapsed * (10 + idx * 3)) * 0.12 + fireBoost * 0.35,
        flicker + (idx === 0 ? 0.1 : 0),
        0.92 + Math.cos(elapsed * (11 + idx * 2)) * 0.12 + fireBoost * 0.35
      );
      f.rotation.y = elapsed * (1.2 + idx * 0.4);
    });
    fireLight.intensity = 2.05 * flicker + fireBoost * 2.0;

    steamPuffs.forEach((p) => {
      const life = (elapsed * (p.userData.speed + fireBoost * 0.25) + p.userData.phase) % 1;
      const sway = Math.sin(elapsed * 1.4 + p.userData.angle) * 0.2 * life;
      p.position.set(sway, 1.12 + life * 1.65, Math.cos(elapsed * 1.1 + p.userData.angle) * 0.14 * life);
      p.scale.setScalar(0.55 + life * 1.7);
      p.material.opacity = Math.sin(life * Math.PI) * (0.3 + fireBoost * 0.15);
    });

    branchGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.018 + Math.sin(elapsed * 18) * 0.05 * peachShake;
    fallingPetals.forEach((p) => {
      p.position.y -= dt * (p.userData.speed + peachShake * 0.85);
      p.position.x += Math.sin(elapsed * 1.5 + p.userData.sway) * dt * 0.22;
      p.rotation.x += dt * 1.2;
      p.rotation.y += dt * 0.9;
      if (p.position.y < 0.08) {
        p.position.y = 2.55 + Math.random() * 0.4;
        p.position.x = (Math.random() - 0.5) * 1.8;
      }
    });

    if (musicPlaying) {
      radio.notes.forEach((n, idx) => {
        const life = (elapsed * 0.48 + n.userData.phase) % 1;
        n.position.set(
          -0.08 + Math.sin(elapsed * 2.4 + idx) * 0.14,
          0.38 + life * 0.65,
          0.06 + Math.cos(elapsed * 2 + idx) * 0.06
        );
        n.rotation.y = Math.sin(elapsed * 2 + idx) * 0.5;
        n.scale.setScalar(0.55 + Math.sin(life * Math.PI) * 0.65);
      });
    }
  }

  return { group: root, update, triggerInteraction, setMusicPlaying, refreshFonts };
}
