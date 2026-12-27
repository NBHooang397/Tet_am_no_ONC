import React, { useCallback, useEffect, useRef, useState } from 'react';
import Scene3DCanvas from './components/Scene3DCanvas.jsx';
import StudioControls from './components/StudioControls.jsx';
import BeadCanvasPage from './components/BeadCanvasPage.jsx';
import { InventoryPageLeft } from './components/InventorySpread.jsx';
import BlueprintModal from './components/BlueprintModal.jsx';
import StoryOverlay from './components/StoryOverlay.jsx';
import OpeningCurtain from './components/OpeningCurtain.jsx';
import MaskEditorModal from './components/MaskEditorModal.jsx';
import ScrollBeadPreview from './components/ScrollBeadPreview.jsx';
import { TET_STORIES } from './data/tetStories.js';
import {
  DEFAULT_PALETTE_24,
  drawPresetToCanvas,
  exportClientPNG,
  processCanvasLocal,
} from './utils/paletteFallback.js';
import {
  exportPdfAPI,
  exportPngAPI,
  fetchHealth,
  fetchPalette,
  processImageAPI,
} from './utils/apiClient.js';
import {
  playBeadClickSound,
  playCatMeow,
  playChickenCluck,
  playDogBark,
  playFireWhooshBurst,
  playPageFlipSound,
  setFireCrackleVolume,
  startFireCrackleSound,
  startSpringBgm,
  stopFireCrackleSound,
  stopSpringBgm,
} from './utils/sound.js';

const COVER_ORDER = ['crimson', 'moss', 'ochre'];

const DEFAULT_PARAMS = {
  mode: 'chibi',
  beadMm: 2.6,
  gridW: 24,
  removeBg: true,
  bgThreshold: 0.5,
  useImageColors: false,
  outlineMode: 'auto',
  style: 'Ảnh thật sắc nét (không AI – khuyên dùng)',
  brightness: 0,
  contrast: 1.05,
  saturation: 1.15,
  dither: false,
  cleanup: true,
  roundBeads: true,
  showGridCode: false,
};

export default function App() {
  const [currentSpread, setCurrentSpread] = useState(1);
  const [cameraView, setCameraView] = useState('book');
  const [activeStoryId, setActiveStoryId] = useState(null);
  const [activeModal, setActiveModal] = useState(null); // null | 'aiScroll' | 'editor2d' | 'blueprint'
  const [coverTheme, setCoverTheme] = useState('crimson');
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [toastVisible, setToastVisible] = useState(false);
  const toastTimerRef = useRef(null);

  const [backendInfo, setBackendInfo] = useState(null);
  const [basePalette24, setBasePalette24] = useState(DEFAULT_PALETTE_24);
  const [params, setParams] = useState(DEFAULT_PARAMS);
  const [activePreset, setActivePreset] = useState('mai');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [customMaskBlob, setCustomMaskBlob] = useState(null);
  const [maskEditorOpen, setMaskEditorOpen] = useState(false);
  const [colorPickerOpen, setColorPickerOpen] = useState(false);
  const [customHex, setCustomHex] = useState('#E83E35');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const sourceCanvasRef = useRef(null);
  const uploadedImgCanvasRef = useRef(null);
  const processSeqRef = useRef(0);

  const [pattern, setPattern] = useState(() => ({
    width: 24,
    height: 24,
    grid: [],
    palette: DEFAULT_PALETTE_24,
    totalBeads: 0,
    colorsUsed: 0,
    estMinutes: [5, 10],
    pieces: 1,
    methodLabel: 'Mẫu Tết 3D',
    cutoutPreview: null,
  }));

  const [undoStack, setUndoStack] = useState([]);
  const [selectedBrushIdx, setSelectedBrushIdx] = useState(15);
  const [highlightIdx, setHighlightIdx] = useState(null);
  const [completedCodes, setCompletedCodes] = useState(() => new Set());

  const showToast = useCallback((msg) => {
    setToastMsg(msg);
    setToastVisible(true);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastVisible(false), 2600);
  }, []);

  useEffect(() => {
    document.body.setAttribute('data-cover', coverTheme);
  }, [coverTheme]);

  useEffect(() => {
    document.body.classList.toggle('high-contrast', highContrast);
  }, [highContrast]);

  useEffect(() => {
    let alive = true;
    fetchHealth()
      .then((info) => {
        if (!alive) return;
        setBackendInfo(info);
        return fetchPalette();
      })
      .then((palData) => {
        if (alive && palData?.palette?.length === 24) {
          setBasePalette24(palData.palette);
        }
      })
      .catch(() => {
        if (alive) setBackendInfo(null);
      });
    return () => {
      alive = false;
      stopSpringBgm();
      stopFireCrackleSound();
    };
  }, []);

  // Điều chỉnh âm lượng tiếng lửa cháy khi phóng to góc nhìn bếp bánh chưng
  useEffect(() => {
    if (!soundEnabled) return;
    const nearFire = cameraView === 'kitchen' || activeStoryId === 'kitchen';
    setFireCrackleVolume(nearFire ? 0.72 : 0.34);
  }, [soundEnabled, cameraView, activeStoryId]);

  useEffect(() => {
    const c = drawPresetToCanvas('mai');
    sourceCanvasRef.current = c;
    const res = processCanvasLocal(c, {
      gridW: DEFAULT_PARAMS.gridW,
      brightness: DEFAULT_PARAMS.brightness,
      contrast: DEFAULT_PARAMS.contrast,
      saturation: DEFAULT_PARAMS.saturation,
      dither: DEFAULT_PARAMS.dither,
      cleanup: DEFAULT_PARAMS.cleanup,
      disabledCodes: ['19'],
      basePalette: basePalette24,
      beadMm: DEFAULT_PARAMS.beadMm,
    });
    setPattern(res);
    const redIdx = res.palette.findIndex((p) => p.code === '16');
    setSelectedBrushIdx(redIdx >= 0 ? redIdx : 0);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sourceCanvasRef.current && !uploadedFile) return;

    const timer = setTimeout(async () => {
      const seq = ++processSeqRef.current;

      if (uploadedFile && backendInfo) {
        setIsProcessing(true);
        try {
          const data = await processImageAPI(uploadedFile, {
            mode: params.mode,
            grid_w: params.gridW,
            bead_mm: params.beadMm,
            remove_bg: params.removeBg,
            bg_threshold: params.bgThreshold,
            custom_mask: params.removeBg ? customMaskBlob : null,
            use_image_colors: params.useImageColors,
            disabled_codes: ['19'],
            outline_mode: params.outlineMode,
            style: 'Ảnh thật sắc nét (không AI – khuyên dùng)',
            brightness: params.brightness,
            contrast: params.contrast,
            saturation: params.saturation,
            dither: params.dither,
            cleanup: params.cleanup,
          });
          if (seq !== processSeqRef.current) return;
          setPattern(data);
          setUndoStack([]);
          setHighlightIdx(null);
          if (data.warning) showToast(data.warning);
        } catch (err) {
          if (seq !== processSeqRef.current) return;
          showToast(err.message || 'Lỗi xử lý ảnh');
        } finally {
          if (seq === processSeqRef.current) setIsProcessing(false);
        }
        return;
      }

      const canvasToUse = uploadedFile ? uploadedImgCanvasRef.current : sourceCanvasRef.current;
      if (!canvasToUse) return;
      const res = processCanvasLocal(canvasToUse, {
        gridW: params.gridW,
        brightness: params.brightness,
        contrast: params.contrast,
        saturation: params.saturation,
        dither: params.dither,
        cleanup: params.cleanup,
        disabledCodes: ['19'],
        basePalette: basePalette24,
        beadMm: params.beadMm,
      });
      setPattern(res);
      setUndoStack([]);
      setHighlightIdx(null);
    }, uploadedFile && backendInfo ? 320 : 40);

    return () => clearTimeout(timer);
  }, [
    uploadedFile,
    customMaskBlob,
    activePreset,
    backendInfo,
    basePalette24,
    params.mode,
    params.gridW,
    params.beadMm,
    params.removeBg,
    params.bgThreshold,
    params.useImageColors,
    params.outlineMode,
    params.style,
    params.brightness,
    params.contrast,
    params.saturation,
    params.dither,
    params.cleanup,
    showToast,
  ]);

  const handleGoSpread = useCallback(
    (target) => {
      const clamped = Math.max(0, Math.min(4, target));
      if (clamped !== currentSpread && soundEnabled) {
        playPageFlipSound();
      }
      setActiveModal(null);
      setActiveStoryId(null);
      setCurrentSpread(clamped);
      setCameraView('book');
      if (clamped === 4) {
        showToast('Cảm ơn các bạn rất nhiều. Chúc mừng năm mới.');
      }
    },
    [currentSpread, soundEnabled, showToast]
  );

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        playPageFlipSound();
        startSpringBgm();
        startFireCrackleSound(cameraView === 'kitchen' || activeStoryId === 'kitchen' ? 0.72 : 0.34);
        showToast('Đài phát nhạc xuân và tiếng bếp lửa đã bật.');
      } else {
        stopSpringBgm();
        stopFireCrackleSound();
        showToast('Đã tắt âm thanh.');
      }
      return next;
    });
  }, [showToast, cameraView, activeStoryId]);

  const handle3DInteract = useCallback(
    (id, info) => {
      if (id === 'cover') {
        handleGoSpread(1);
        showToast('Đang mở sách Tết Ấm No — Ngôi nhà 3D dựng lên!');
      } else if (id === 'pagePrev') {
        handleGoSpread(currentSpread - 1);
      } else if (id === 'pageNext') {
        handleGoSpread(currentSpread + 1);
      } else if (id === 'popupHouse') {
        showToast('Cửa gỗ mở/đóng — lá thư lời ngỏ đầu xuân đang bay!');
      } else if (id === 'popupMai') {
        showToast('Gió xuân tung cánh hoa mai vàng!');
      } else if (id === 'popupNeu') {
        showToast('Đèn lồng trên cây nêu đung đưa rực sáng!');
      } else if (id === 'radio') {
        handleToggleSound();
      } else if (TET_STORIES[id]) {
        if (id === 'cat') playCatMeow();
        else if (id === 'dog') playDogBark();
        else if (id === 'chicken') playChickenCluck();
        else if (id === 'kitchen') {
          playFireWhooshBurst();
          startFireCrackleSound(0.76);
        }
        setActiveModal(null);
        setActiveStoryId(id);
      } else if (id === 'aiScroll') {
        if (soundEnabled) playPageFlipSound();
        setActiveStoryId(null);
        setActiveModal('aiScroll');
        showToast('Cuộn giấy tải ảnh đã mở!');
      } else if (id === 'popupBeadBoard') {
        setActiveStoryId(null);
        setActiveModal('editor2d');
      } else if (id === 'finalBeadBoard') {
        setActiveStoryId(null);
        setActiveModal('blueprint');
      } else if (id === 'popupLantern') {
        showToast('Đèn lồng Tết 3D quay nhanh rực rỡ!');
      } else if (id === 'trayCell' && info?.colorCode) {
        const idx = pattern.palette.findIndex((p) => p.code === info.colorCode);
        if (idx >= 0) {
          setHighlightIdx((cur) => (cur === idx ? null : idx));
          setActiveStoryId(null);
          setActiveModal('blueprint');
          showToast(`Đang soi màu ${info.colorCode} trên bản vẽ 2D`);
        } else {
          showToast(`Mẫu hiện tại chưa dùng màu ${info.colorCode}`);
        }
      }
    },
    [currentSpread, handleGoSpread, handleToggleSound, pattern.palette, soundEnabled, showToast]
  );

  const handleCycleCover = () => {
    setCoverTheme((cur) => COVER_ORDER[(COVER_ORDER.indexOf(cur) + 1) % COVER_ORDER.length]);
  };

  const handleSelectPreset = (presetId) => {
    const c = drawPresetToCanvas(presetId);
    sourceCanvasRef.current = c;
    setUploadedFile(null);
    setCustomMaskBlob(null);
    setActivePreset(presetId);
    setCompletedCodes(new Set());
  };

  const handleUploadFile = (file) => {
    setUploadedFile(file);
    setCustomMaskBlob(null);
    setCompletedCodes(new Set());
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        uploadedImgCanvasRef.current = c;
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    showToast(backendInfo ? 'Đang chuyển ảnh thành mẫu hạt...' : 'Đã tải ảnh (chế độ trình duyệt)');
  };

  const handleToggleRemoveBg = (checked) => {
    setParams((prev) => ({ ...prev, removeBg: checked }));
    if (checked && uploadedFile) {
      setMaskEditorOpen(true);
    } else if (!checked) {
      setCustomMaskBlob(null);
    }
  };

  const handleApplyCustomMask = (blob, newThreshold) => {
    setCustomMaskBlob(blob);
    setParams((prev) => ({ ...prev, removeBg: true, bgThreshold: newThreshold }));
    setMaskEditorOpen(false);
    showToast('Đã áp dụng vùng tách nền bạn chỉnh!');
  };

  const handlePaintCell = (row, col, isStart) => {
    const idx = row * pattern.width + col;
    if (pattern.grid[idx] === selectedBrushIdx) return;
    if (isStart) {
      setUndoStack((prev) => [...prev.slice(-19), pattern.grid.slice()]);
      if (soundEnabled) playBeadClickSound();
    }
    setPattern((prev) => {
      const nextGrid = prev.grid.slice();
      nextGrid[idx] = selectedBrushIdx;
      return { ...prev, grid: nextGrid };
    });
  };

  const handleUndo = () => {
    setUndoStack((prev) => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      setPattern((cur) => ({ ...cur, grid: last }));
      return prev.slice(0, -1);
    });
  };

  const handleAddBeadColor = (bead) => {
    const targetHex = bead.hex.toUpperCase();
    const existingIdx = pattern.palette.findIndex(
      (p) => p.code === bead.code || p.hex.toUpperCase() === targetHex
    );
    if (existingIdx >= 0) {
      setSelectedBrushIdx(existingIdx);
      setColorPickerOpen(false);
      showToast(`Đã chọn màu ${pattern.palette[existingIdx].code} – ${pattern.palette[existingIdx].name}`);
      return;
    }
    const newIdx = pattern.palette.length;
    setPattern((prev) => ({
      ...prev,
      palette: [...prev.palette, { ...bead, hex: targetHex }],
    }));
    setSelectedBrushIdx(newIdx);
    setColorPickerOpen(false);
    showToast(`Đã thêm màu ${bead.code} – ${bead.name} vào bảng cọ!`);
  };

  const handleAddCustomHex = () => {
    const hex = customHex.toUpperCase();
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    const customNum = pattern.palette.filter((p) => String(p.code).startsWith('C')).length + 1;
    handleAddBeadColor({
      code: `C${customNum}`,
      id: `custom_${customNum}`,
      name: `Màu tự chọn ${hex}`,
      hex,
      rgb: [r, g, b],
    });
  };

  const handleToggleDone = (code) => {
    setCompletedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleExportPng = async () => {
    setIsExporting(true);
    try {
      if (backendInfo) {
        await exportPngAPI({
          width: pattern.width,
          height: pattern.height,
          grid: pattern.grid,
          palette: pattern.palette,
        });
        showToast('Đã tải bản vẽ PNG sắc nét từ Python!');
      } else {
        exportClientPNG(pattern.width, pattern.height, pattern.grid, pattern.palette);
        showToast('Đã tải bản mẫu PNG kèm chú thích màu!');
      }
    } catch {
      exportClientPNG(pattern.width, pattern.height, pattern.grid, pattern.palette);
      showToast('Đã xuất PNG dự phòng trên trình duyệt.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPdf = async () => {
    if (!backendInfo) {
      showToast('Cần chạy Python backend (./start_tet_xua.sh) để xuất PDF 300 DPI.');
      return;
    }
    setIsExporting(true);
    try {
      await exportPdfAPI({
        width: pattern.width,
        height: pattern.height,
        grid: pattern.grid,
        palette: pattern.palette,
        bead_mm: params.beadMm,
        true_scale: params.beadMm >= 5.0,
      });
      showToast('Đã tải PDF 300 DPI chia bảng 29×29 ô!');
    } catch (err) {
      showToast(err.message || 'Lỗi xuất PDF');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="app-3d-shell">
      <Scene3DCanvas
        currentSpread={currentSpread}
        coverTheme={coverTheme}
        cameraView={cameraView}
        focusCamera={
          activeStoryId && TET_STORIES[activeStoryId]
            ? { pos: TET_STORIES[activeStoryId].camPos, target: TET_STORIES[activeStoryId].camTarget }
            : null
        }
        soundEnabled={soundEnabled}
        scrollOpen={activeModal === 'aiScroll'}
        pattern={pattern}
        basePalette24={basePalette24}
        highlightIdx={highlightIdx}
        completedCodes={completedCodes}
        onInteract={handle3DInteract}
      />

      <div className={`toast ${toastVisible ? 'show' : ''}`}>{toastMsg}</div>

      {activeStoryId && (
        <StoryOverlay
          storyId={activeStoryId}
          onBack={() => {
            setActiveStoryId(null);
            setCameraView('book');
          }}
        />
      )}

      {/* 1) MODAL CUỘN GIẤY TRẢI RA — TẢI ẢNH & TẠO MẪU */}
      {activeModal === 'aiScroll' && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="scroll-modal" onClick={(e) => e.stopPropagation()}>
            <div className="scroll-roller top" />
            <div className="scroll-paper">
              <div className="scroll-top-bar scroll-top-bar-compact">
                <button
                  type="button"
                  className="modal-close-btn dark"
                  onClick={() => setActiveModal(null)}
                  title="Cuộn lại"
                >
                  ×
                </button>
              </div>
              <div className="scroll-inner-body">
                <div className="scroll-split-layout">
                  <ScrollBeadPreview
                    pattern={pattern}
                    roundBeads={params.roundBeads}
                    onChangeFormat={(isRound) => setParams((prev) => ({ ...prev, roundBeads: isRound }))}
                    isProcessing={isProcessing}
                  />
                  <div className="scroll-controls-col">
                    <StudioControls
                      isActive
                      activePreset={activePreset}
                      hasUploadedFile={Boolean(uploadedFile)}
                      uploadedFileName={uploadedFile?.name || ''}
                      hasCustomMask={Boolean(customMaskBlob)}
                      cutoutPreview={uploadedFile ? pattern.cutoutPreview : null}
                      params={params}
                      onChangeParams={(patch) => setParams((prev) => ({ ...prev, ...patch }))}
                      onToggleRemoveBg={handleToggleRemoveBg}
                      onOpenMaskEditor={() => setMaskEditorOpen(true)}
                      onSelectPreset={handleSelectPreset}
                      onUploadFile={handleUploadFile}
                      onFlipPrev={() => setActiveModal(null)}
                      isProcessing={isProcessing}
                    />
                  </div>
                </div>
              </div>
              <div className="scroll-footer">
                <button
                  type="button"
                  className="btn-vintage secondary"
                  onClick={() => setActiveModal(null)}
                >
                  Cuộn lại và xem khung 3D
                </button>
                <button
                  type="button"
                  className="btn-vintage"
                  onClick={() => setActiveModal('editor2d')}
                >
                  Mở bàn chấm hạt
                </button>
              </div>
            </div>
            <div className="scroll-roller bottom" />
          </div>
        </div>
      )}

      {/* 2) MODAL CHẤM SỬA 2D KÈM THÔNG TIN MÀU ĐANG DÙNG */}
      {activeModal === 'editor2d' && (
        <div className="modal-backdrop" onClick={() => setActiveModal(null)}>
          <div className="modal-card editor2d-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="section-kicker" style={{ color: '#f4d98d', marginBottom: 1 }}>
                  Chỉnh Sửa Thủ Công · Cập Nhật Trực Tiếp Lên Khung 3D
                </div>
                <h3 className="modal-title">Chấm Sửa 2D &amp; Thông Tin Màu Đang Dùng</h3>
              </div>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn-vintage secondary"
                  style={{ padding: '5px 10px', fontSize: 11.5 }}
                  onClick={() => setHighContrast((v) => !v)}
                >
                  {highContrast ? 'Tắt tương phản' : 'Tương phản'}
                </button>
                <button
                  type="button"
                  className="btn-vintage gold"
                  style={{ padding: '6px 13px', fontSize: 12 }}
                  onClick={() => {
                    setActiveModal(null);
                    handleGoSpread(3);
                    showToast('Đã xác nhận mẫu. Lật sang Khung Ghép Hạt Hoàn Chỉnh.');
                  }}
                >
                  Xác nhận và sang trang hoàn chỉnh
                </button>
                <button
                  type="button"
                  className="modal-close-btn"
                  onClick={() => setActiveModal(null)}
                  title="Đóng"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="editor2d-layout">
              <div className="editor2d-canvas-col">
                <BeadCanvasPage
                  isActive
                  pattern={pattern}
                  roundBeads={params.roundBeads}
                  showGridCode={params.showGridCode}
                  highContrast={highContrast}
                  selectedBrushIdx={selectedBrushIdx}
                  onSelectBrush={setSelectedBrushIdx}
                  onOpenAddColor={() => setColorPickerOpen(true)}
                  onPaintCell={handlePaintCell}
                  onUndo={handleUndo}
                  canUndo={undoStack.length > 0}
                  isProcessing={isProcessing}
                  isExporting={isExporting}
                  onExportPng={handleExportPng}
                  onExportPdf={handleExportPdf}
                  onFlipNext={() => handleGoSpread(3)}
                />
              </div>
              <div className="editor2d-stats-col">
                <InventoryPageLeft
                  isActive
                  pattern={pattern}
                  beadMm={params.beadMm}
                  highlightIdx={highlightIdx}
                  onToggleHighlight={(i) => setHighlightIdx((cur) => (cur === i ? null : i))}
                  completedCodes={completedCodes}
                  onToggleDone={handleToggleDone}
                  onOpenAddColor={() => setColorPickerOpen(true)}
                  onFlipPrev={() => setActiveModal('aiScroll')}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3) MODAL BẢN VẼ 2D PHÓNG TO / THU NHỎ + ĐÁNH SỐ + TẢI XUỐNG */}
      {activeModal === 'blueprint' && (
        <BlueprintModal
          pattern={pattern}
          beadMm={params.beadMm}
          highlightIdx={highlightIdx}
          onToggleHighlight={(i) => setHighlightIdx((cur) => (cur === i ? null : i))}
          completedCodes={completedCodes}
          onToggleDone={handleToggleDone}
          isExporting={isExporting}
          onExportPng={handleExportPng}
          onExportPdf={handleExportPdf}
          onClose={() => setActiveModal(null)}
          onGoThankYou={() => handleGoSpread(4)}
        />
      )}

      {/* 4) MODAL TỰ CHỈNH VÙNG TÁCH NỀN */}
      {maskEditorOpen && uploadedFile && (
        <MaskEditorModal
          file={uploadedFile}
          initialThreshold={params.bgThreshold}
          backendInfo={backendInfo}
          onApply={handleApplyCustomMask}
          onCancel={() => setMaskEditorOpen(false)}
        />
      )}

      {/* 5) MODAL CHỌN MÀU HẠT MỚI ĐỂ THÊM VÀO KHUNG CHẤM SỬA 2D */}
      {colorPickerOpen && (
        <div className="modal-backdrop color-picker-backdrop" onClick={() => setColorPickerOpen(false)}>
          <div className="modal-card color-picker-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="section-kicker" style={{ color: '#f4d98d', marginBottom: 1 }}>
                  Bảng 24 Màu Chuẩn &amp; Màu Tự Chọn
                </div>
                <h3 className="modal-title">Thêm Màu Hạt Mới</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setColorPickerOpen(false)}
                aria-label="Đóng"
              >
                ×
              </button>
            </div>
            <div className="color-picker-body">
              <div className="color-picker-grid">
                {basePalette24.map((b) => {
                  const exists = pattern.palette.some(
                    (p) => p.code === b.code || p.hex.toUpperCase() === b.hex.toUpperCase()
                  );
                  return (
                    <button
                      key={b.code}
                      type="button"
                      className={`cp-bead-item ${exists ? 'exists' : ''}`}
                      onClick={() => handleAddBeadColor(b)}
                    >
                      <span className="cp-bead-dot" style={{ backgroundColor: b.hex }} />
                      <span className="cp-bead-meta">
                        <strong>{b.code}</strong>
                        <small>{b.name}</small>
                      </span>
                      {exists && <span className="cp-check">Đã có</span>}
                    </button>
                  );
                })}
              </div>

              <div className="cp-custom-row">
                <label className="cp-custom-label">
                  <span>Hoặc chọn màu bất kỳ:</span>
                  <input
                    type="color"
                    value={customHex}
                    onChange={(e) => setCustomHex(e.target.value)}
                    className="cp-color-input"
                  />
                  <span className="cp-hex-tag">{customHex.toUpperCase()}</span>
                </label>
                <button type="button" className="btn-vintage gold" onClick={handleAddCustomHex}>
                  + Thêm màu này
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <OpeningCurtain
        currentSpread={currentSpread}
        onGoSpread={handleGoSpread}
        cameraView={cameraView}
        onChangeCamera={(view) => {
          setActiveStoryId(null);
          setCameraView(view);
        }}
        backendInfo={backendInfo}
        onOpenAiScroll={() => {
          if (currentSpread !== 2) setCurrentSpread(2);
          setActiveModal('aiScroll');
        }}
        soundEnabled={soundEnabled}
        onToggleSound={handleToggleSound}
        coverTheme={coverTheme}
        onCycleCover={handleCycleCover}
      />
    </div>
  );
}
