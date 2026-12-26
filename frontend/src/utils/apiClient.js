const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/+$/, '');

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/api/health`);
  if (!res.ok) throw new Error('Backend offline');
  return res.json();
}

export async function fetchPalette() {
  const res = await fetch(`${API_BASE}/api/palette`);
  if (!res.ok) throw new Error('Không tải được bảng màu');
  return res.json();
}

export async function segmentImageAPI(fileBlob, bgThreshold = 0.5) {
  const form = new FormData();
  form.append('file', fileBlob, fileBlob.name || 'image.png');
  form.append('bg_threshold', String(bgThreshold));

  const res = await fetch(`${API_BASE}/api/segment`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Lỗi tách nền ảnh từ máy chủ');
  }
  return data;
}

export async function processImageAPI(fileBlob, params) {
  const form = new FormData();
  form.append('file', fileBlob, fileBlob.name || 'image.png');
  Object.entries(params).forEach(([key, val]) => {
    if (val === undefined || val === null) return;
    if (val instanceof Blob) {
      form.append(key, val, val.name || 'mask.png');
    } else if (typeof val === 'object') {
      form.append(key, JSON.stringify(val));
    } else {
      form.append(key, String(val));
    }
  });

  const res = await fetch(`${API_BASE}/api/process`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Lỗi xử lý ảnh từ máy chủ Python');
  }
  return data;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function exportPdfAPI({ width, height, grid, palette, bead_mm, true_scale }) {
  const res = await fetch(`${API_BASE}/api/export/pdf`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ width, height, grid, palette, bead_mm, true_scale }),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Không xuất được PDF');
  }
  const blob = await res.blob();
  triggerDownload(blob, `TetXua_BanVe_${width}x${height}.pdf`);
}

export async function exportPngAPI({ width, height, grid, palette }) {
  const res = await fetch(`${API_BASE}/api/export/png`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ width, height, grid, palette }),
  });
  if (!res.ok) {
    const msg = await res.text();
    throw new Error(msg || 'Không xuất được PNG');
  }
  const blob = await res.blob();
  triggerDownload(blob, `TetXua_BanVe_${width}x${height}.png`);
}
