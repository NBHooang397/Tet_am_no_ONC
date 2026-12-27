import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TABLE_X, buildRuralTetRoom } from './roomBuilder.js';
import {
  createBeadWorkshopPopup,
  createTetHousePopup,
  createThankYouPopup,
  createTrayAndLanternPopup,
} from './popupsBuilder.js';
import { createCoverTexture, createPageArrowTexture, createPageTexture } from './textures.js';

const CAMERA_PRESETS = {
  book: { pos: new THREE.Vector3(0.55, 2.05, 3.65), target: new THREE.Vector3(0.45, 0.4, -0.35) },
  yard: { pos: new THREE.Vector3(0.85, 2.35, 6.2), target: new THREE.Vector3(-0.35, 0.48, -1.55) },
  kitchen: { pos: new THREE.Vector3(-1.15, 0.72, 2.05), target: new THREE.Vector3(-3.45, -0.02, -0.25) },
  wall: { pos: new THREE.Vector3(0.5, 1.35, 2.9), target: new THREE.Vector3(0.5, 1.25, -3.45) },
};

export class BookScene3D {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.cb = callbacks;
    this.disposed = false;
    this.currentSpread = 1;
    this.coverTheme = 'crimson';
    this.cameraView = 'book';
    this.camLerpActive = false;
    this.camTargetPos = CAMERA_PRESETS.book.pos.clone();
    this.camTargetLook = CAMERA_PRESETS.book.target.clone();

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xdecba8);
    this.scene.fog = new THREE.FogExp2(0xdecba8, 0.026);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 50);
    this.camera.position.copy(CAMERA_PRESETS.book.pos);

    this.isDragging = false;
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.copy(CAMERA_PRESETS.book.target);
    this.controls.minDistance = 1.65;
    this.controls.maxDistance = 9.0;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.addEventListener('start', () => {
      this.camLerpActive = false;
      this.isDragging = true;
    });
    this.controls.addEventListener('end', () => {
      this.isDragging = false;
    });

    const hemi = new THREE.HemisphereLight(0xfff4df, 0x8a5e3c, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffe6bd, 1.9);
    sun.position.set(4.8, 6.8, 4.6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 20;
    sun.shadow.camera.left = -6.5;
    sun.shadow.camera.right = 6.5;
    sun.shadow.camera.top = 6.5;
    sun.shadow.camera.bottom = -6.5;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    const bounce = new THREE.DirectionalLight(0xf6d8b4, 0.42);
    bounce.position.set(-4, 2.8, 3);
    this.scene.add(bounce);

    this.room = buildRuralTetRoom();
    this.scene.add(this.room.group);

    this._buildBook();

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.lastHoverCheck = 0;
    this.interactiveMeshes = [];
    this._rebuildInteractiveCache();

    this._onResize = this._handleResize.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
    this._boundAnimate = this._animate.bind(this);

    window.addEventListener('resize', this._onResize);
    this.renderer.domElement.addEventListener('pointermove', this._onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this._onPointerUp);

    this.clock = new THREE.Clock();
    this.leafAngles = [0, 0, 0, 0];
    this.popupFolds = [0, 0, 0, 0];
    this.bookCenterX = TABLE_X;

    if (document.fonts && document.fonts.ready) {
      Promise.allSettled([
        document.fonts.load('700 68px "Charmonman"'),
        document.fonts.load('700 32px "Charm"'),
        document.fonts.ready,
      ]).then(() => {
        if (this.disposed) return;
        this.setCoverTheme(this.coverTheme);
        this.room.refreshFonts?.();
        this.popupHouse.refreshFonts?.();
        this.popupWorkshop.refreshFonts?.();
        this.popupThankYou.refreshFonts?.();
      });
    }

    this._boundAnimate();
  }

  _buildBook() {
    this.bookGroup = new THREE.Group();
    this.bookGroup.position.set(TABLE_X, 0.015, 0.14);

    const pageW = 1.56;
    const pageD = 2.02;
    const pageThick = 0.014;

    this.coverMat = new THREE.MeshStandardMaterial({
      map: createCoverTexture('crimson'),
      roughness: 0.48,
      metalness: 0.08,
    });
    const coverBackMat = new THREE.MeshStandardMaterial({ color: 0x7b1411, roughness: 0.65 });
    const spineMat = new THREE.MeshStandardMaterial({ color: 0xb78831, metalness: 0.55, roughness: 0.35 });

    this.boardL = new THREE.Mesh(new THREE.BoxGeometry(pageW + 0.06, 0.032, pageD + 0.08), coverBackMat);
    this.boardL.position.set(-pageW / 2 - 0.01, 0.016, 0);
    this.boardL.receiveShadow = true;
    this.boardL.castShadow = true;

    const boardR = new THREE.Mesh(new THREE.BoxGeometry(pageW + 0.06, 0.032, pageD + 0.08), coverBackMat);
    boardR.position.set(pageW / 2 + 0.01, 0.016, 0);
    boardR.receiveShadow = true;
    boardR.castShadow = true;

    this.spine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.044, pageD + 0.09), spineMat);
    this.spine.position.set(0, 0.02, 0);
    this.bookGroup.add(this.boardL, boardR, this.spine);

    // Trang cuối nền phải (Trang 8 — Lời kết)
    const p8Tex = createPageTexture({
      kicker: 'Khép Lại Sổ Tay',
      title: 'Hẹn Gặp Mùa Xuân Mới',
      bodyLines: ['Chúc bạn ghép nên những', 'tác phẩm hạt nhựa thật ấm áp!'],
      pageNum: 'Trang 8',
      side: 'right',
      groundHint: 'meadow',
    });
    const pageEdgeMat = new THREE.MeshStandardMaterial({ color: 0xe6d4b2, roughness: 0.9 });
    const basePageR = new THREE.Mesh(new THREE.BoxGeometry(pageW, 0.036, pageD), [
      pageEdgeMat,
      pageEdgeMat,
      new THREE.MeshStandardMaterial({ map: p8Tex, roughness: 0.88 }),
      pageEdgeMat,
      pageEdgeMat,
      pageEdgeMat,
    ]);
    basePageR.position.set(pageW / 2, 0.05, 0);
    basePageR.receiveShadow = true;
    this.bookGroup.add(basePageR);

    const createLeaf = (frontTex, backTex, yBase, coverFront = false) => {
      const pivot = new THREE.Group();
      pivot.position.set(0, yBase, 0);

      const core = new THREE.Mesh(new THREE.BoxGeometry(pageW, pageThick, pageD), pageEdgeMat);
      core.position.set(pageW / 2, 0, 0);
      core.castShadow = true;
      core.receiveShadow = true;
      pivot.add(core);

      const frontGeo = new THREE.PlaneGeometry(pageW, pageD);
      frontGeo.rotateX(-Math.PI / 2);
      const frontMat = coverFront
        ? this.coverMat
        : new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.88 });
      const frontMesh = new THREE.Mesh(frontGeo, frontMat);
      frontMesh.position.set(pageW / 2, pageThick / 2 + 0.0012, 0);
      frontMesh.receiveShadow = true;
      pivot.add(frontMesh);

      const backGeo = new THREE.PlaneGeometry(pageW, pageD);
      backGeo.rotateX(-Math.PI / 2);
      backGeo.rotateZ(Math.PI);
      const backMesh = new THREE.Mesh(backGeo, new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.88 }));
      backMesh.position.set(pageW / 2, -pageThick / 2 - 0.0012, 0);
      backMesh.receiveShadow = true;
      pivot.add(backMesh);

      return pivot;
    };

    const p1Tex = createPageTexture({
      kicker: 'Lời Ngỏ Đầu Xuân',
      title: 'Tết Ấm No',
      bodyLines: ['Nhấn vào cửa gỗ ngôi nhà', 'để mở lá thư lời ngỏ bay lên!'],
      pageNum: 'Trang 1',
      side: 'left',
      groundHint: 'meadow',
    });
    const p2Tex = createPageTexture({
      kicker: 'Mô Hình Giấy Nổi 3D',
      title: 'Sân Nhà Quê Ngày Tết',
      bodyLines: ['Nhấn vào nhà gỗ, cây mai, cây nêu.'],
      pageNum: 'Trang 2',
      side: 'right',
      groundHint: 'yard',
    });
    const p3Tex = createPageTexture({
      kicker: 'Xưởng Chế Tác Hạt Nhựa',
      title: 'Cuộn Giấy Tải Ảnh',
      bodyLines: ['Nhấn vào cuộn giấy để bay lên', 'và mở bảng tải ảnh tạo mẫu!'],
      pageNum: 'Trang 3',
      side: 'left',
      groundHint: 'workshop',
    });
    const p4Tex = createPageTexture({
      kicker: 'Bảng Ghép Tương Tác 3D',
      title: 'Khung Hạt Nhựa',
      bodyLines: ['Nhấn khung hạt để chấm sửa 2D', 'và xem danh sách màu đang dùng.'],
      pageNum: 'Trang 4',
      side: 'right',
      groundHint: 'workshop',
    });
    const p5Tex = createPageTexture({
      kicker: 'Kiểm Kê Vật Liệu',
      title: 'Khay 24 Màu Hạt',
      bodyLines: ['Nhấn từng ô màu để soi vị trí.'],
      pageNum: 'Trang 5',
      side: 'left',
      groundHint: 'workshop',
    });
    const p6Tex = createPageTexture({
      kicker: 'Tác Phẩm Hoàn Chỉnh',
      title: 'Bản Vẽ 2D & Tải Xuống',
      bodyLines: ['Nhấn khung hạt để phóng to bản vẽ', 'đánh số 01–24 & tải PNG / PDF.'],
      pageNum: 'Trang 6',
      side: 'right',
      groundHint: 'workshop',
    });
    const p7Tex = createPageTexture({
      kicker: 'Lời Cảm Ơn',
      title: 'Chúc Mừng Năm Mới',
      bodyLines: ['Cảm ơn bạn đã đồng hành cùng', 'cuốn sổ tay Tết Ấm No 3D!'],
      pageNum: 'Trang 7',
      side: 'left',
      groundHint: 'meadow',
    });

    this.leaves = [
      createLeaf(null, p1Tex, 0.155, true), // leaf 0: Bìa / Trang 1
      createLeaf(p2Tex, p3Tex, 0.132, false), // leaf 1: Trang 2 / Trang 3
      createLeaf(p4Tex, p5Tex, 0.109, false), // leaf 2: Trang 4 / Trang 5
      createLeaf(p6Tex, p7Tex, 0.086, false), // leaf 3: Trang 6 / Trang 7
    ];
    this.leaves[0].traverse((c) => {
      c.userData.interactiveId = 'cover';
      c.userData.interactiveLabel = 'Bìa sách Tết Ấm No (nhấn để mở sách)';
    });
    this.leaves.forEach((l) => this.bookGroup.add(l));

    this.popupHouse = createTetHousePopup();
    this.popupHouse.root.position.set(0, 0.135, 0.02);
    this.popupWorkshop = createBeadWorkshopPopup();
    this.popupWorkshop.root.position.set(0, 0.135, 0.02);
    this.popupTray = createTrayAndLanternPopup(this.cb.basePalette24);
    this.popupTray.root.position.set(0, 0.135, 0.02);
    this.popupThankYou = createThankYouPopup();
    this.popupThankYou.root.position.set(0, 0.135, 0.02);

    this.bookGroup.add(
      this.popupHouse.root,
      this.popupWorkshop.root,
      this.popupTray.root,
      this.popupThankYou.root
    );

    // 2 nút mũi tên lật trang 3D gắn ngay góc dưới ngoài của 2 trang sách
    const arrowGeo = new THREE.PlaneGeometry(0.28, 0.28);
    arrowGeo.rotateX(-Math.PI / 2);

    this.prevArrowBtn = new THREE.Mesh(
      arrowGeo,
      new THREE.MeshBasicMaterial({ map: createPageArrowTexture('←'), transparent: true })
    );
    this.prevArrowBtn.position.set(-pageW + 0.24, 0.2, pageD / 2 - 0.24);
    this.prevArrowBtn.userData.interactiveId = 'pagePrev';
    this.prevArrowBtn.userData.interactiveLabel = 'Lật về trang trước';

    this.nextArrowBtn = new THREE.Mesh(
      arrowGeo.clone(),
      new THREE.MeshBasicMaterial({ map: createPageArrowTexture('→'), transparent: true })
    );
    this.nextArrowBtn.position.set(pageW - 0.24, 0.2, pageD / 2 - 0.24);
    this.nextArrowBtn.userData.interactiveId = 'pageNext';
    this.nextArrowBtn.userData.interactiveLabel = 'Lật sang trang tiếp theo';

    this.bookGroup.add(this.prevArrowBtn, this.nextArrowBtn);
    this.scene.add(this.bookGroup);
  }

  _rebuildInteractiveCache() {
    const list = [];
    this.scene.traverse((obj) => {
      if (obj.userData?.interactiveId && obj.isMesh) {
        list.push(obj);
      }
    });
    this.interactiveMeshes = list;
  }

  setSpread(spread) {
    this.currentSpread = Math.max(0, Math.min(4, spread));
    this.leaves[0].traverse((c) => {
      if (this.currentSpread === 0) {
        c.userData.interactiveId = 'cover';
        c.userData.interactiveLabel = 'Bìa sách Tết Ấm No (nhấn để mở sách)';
      } else {
        delete c.userData.interactiveId;
        delete c.userData.interactiveLabel;
      }
    });
    this._rebuildInteractiveCache();
  }

  setCoverTheme(theme) {
    this.coverTheme = theme;
    const oldMap = this.coverMat.map;
    this.coverMat.map = createCoverTexture(theme);
    this.coverMat.needsUpdate = true;
    if (oldMap) oldMap.dispose();
  }

  setMusicPlaying(flag) {
    this.room.setMusicPlaying?.(flag);
  }

  setScrollFloating(flag) {
    this.popupWorkshop.setScrollFloating?.(flag);
  }

  setCameraView(view) {
    const preset = CAMERA_PRESETS[view] || CAMERA_PRESETS.book;
    this.cameraView = view;
    this.camTargetPos.copy(preset.pos);
    this.camTargetLook.copy(preset.target);
    this.camLerpActive = true;
  }

  focusCustomView(posArr, targetArr) {
    this.camTargetPos.set(posArr[0], posArr[1], posArr[2]);
    this.camTargetLook.set(targetArr[0], targetArr[1], targetArr[2]);
    this.camLerpActive = true;
  }

  updatePattern(pattern) {
    this.popupWorkshop.updatePattern(pattern);
    this.popupTray.updatePattern(pattern);
    this._rebuildInteractiveCache();
  }

  updateInventory(pattern, highlightIdx, completedCodes) {
    this.popupTray.updateInventory(pattern, highlightIdx, completedCodes);
  }

  _handleResize() {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  _pick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    for (const hit of hits) {
      if (hit.object.userData?.interactiveId) {
        let vis = true;
        let p = hit.object;
        while (p) {
          if (!p.visible) {
            vis = false;
            break;
          }
          p = p.parent;
        }
        if (vis) return hit.object.userData;
      }
    }
    return null;
  }

  _handlePointerMove(e) {
    if (this.isDragging) return;
    const now = performance.now();
    if (now - this.lastHoverCheck < 40) return;
    this.lastHoverCheck = now;

    const info = this._pick(e);
    this.renderer.domElement.style.cursor = info ? 'pointer' : 'grab';
    if (this.cb.onHover) {
      this.cb.onHover(info ? { label: info.interactiveLabel, x: e.clientX, y: e.clientY } : null);
    }
  }

  _handlePointerDown(e) {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  _handlePointerUp(e) {
    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    if (dx * dx + dy * dy > 36) return;

    const info = this._pick(e);
    if (!info) return;

    const id = info.interactiveId;
    if (id === 'kitchen' || id === 'peachTree' || id === 'decor' || id === 'cayNeu') {
      this.room.triggerInteraction(id);
    } else if (id === 'popupHouse' || id === 'popupMai' || id === 'popupNeu') {
      this.popupHouse.trigger(id);
    } else if (id === 'popupBeadBoard') {
      this.popupWorkshop.trigger();
    } else if (id === 'popupLantern') {
      this.popupTray.trigger();
    }

    if (this.cb.onInteract) {
      this.cb.onInteract(id, info);
    }
  }

  _animate() {
    if (this.disposed) return;
    requestAnimationFrame(this._boundAnimate);

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    const desiredBookX = this.currentSpread === 0 ? TABLE_X - 0.78 : TABLE_X;
    this.bookCenterX += (desiredBookX - this.bookCenterX) * (1 - Math.exp(-5.4 * dt));
    this.bookGroup.position.x = this.bookCenterX;

    const kLeaf = 1 - Math.exp(-6.0 * dt);
    for (let i = 0; i < this.leaves.length; i++) {
      const leaf = this.leaves[i];
      const targetAngle = this.currentSpread > i ? Math.PI : 0;
      this.leafAngles[i] += (targetAngle - this.leafAngles[i]) * kLeaf;
      leaf.rotation.z = this.leafAngles[i];
      const t = this.leafAngles[i] / Math.PI;
      leaf.position.y = 0.08 + (3 - i) * 0.022 * (1 - t) + i * 0.022 * t;
    }

    this.boardL.visible = this.leafAngles[0] > 0.12;
    this.prevArrowBtn.visible = this.currentSpread >= 1;
    this.nextArrowBtn.visible = this.currentSpread >= 1 && this.currentSpread < 4;
    if (this.prevArrowBtn.visible || this.nextArrowBtn.visible) {
      const pulse = 1 + Math.sin(elapsed * 3.2) * 0.06;
      this.prevArrowBtn.scale.setScalar(pulse);
      this.nextArrowBtn.scale.setScalar(pulse);
    }

    const popups = [this.popupHouse, this.popupWorkshop, this.popupTray, this.popupThankYou];
    for (let idx = 0; idx < popups.length; idx++) {
      const pop = popups[idx];
      const active = this.currentSpread === idx + 1 ? 1 : 0;
      const rate = active ? 4.4 : 7.8;
      this.popupFolds[idx] += (active - this.popupFolds[idx]) * (1 - Math.exp(-rate * dt));
      pop.setFold(this.popupFolds[idx]);
      if (this.popupFolds[idx] >= 0.005) {
        pop.update(elapsed, dt);
      }
    }

    this.room.update(elapsed, dt);

    if (this.camLerpActive) {
      const kCam = 1 - Math.exp(-5.0 * dt);
      this.camera.position.lerp(this.camTargetPos, kCam);
      this.controls.target.lerp(this.camTargetLook, kCam);
      if (this.camera.position.distanceTo(this.camTargetPos) < 0.015) {
        this.camLerpActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    window.removeEventListener('resize', this._onResize);
    this.renderer.domElement.removeEventListener('pointermove', this._onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this._onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this._onPointerUp);
    this.controls.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
