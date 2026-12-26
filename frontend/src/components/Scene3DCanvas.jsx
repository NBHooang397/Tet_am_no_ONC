import React, { useEffect, useRef } from 'react';
import { BookScene3D } from '../three/BookScene3D.js';

export default function Scene3DCanvas({
  currentSpread,
  coverTheme,
  cameraView,
  focusCamera,
  soundEnabled,
  scrollOpen,
  pattern,
  basePalette24,
  highlightIdx,
  completedCodes,
  onInteract,
}) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const tooltipRef = useRef(null);
  const interactRef = useRef(onInteract);

  useEffect(() => {
    interactRef.current = onInteract;
  }, [onInteract]);

  useEffect(() => {
    if (!containerRef.current) return;
    const engine = new BookScene3D(containerRef.current, {
      basePalette24,
      onHover: (info) => {
        const el = tooltipRef.current;
        if (!el) return;
        if (!info) {
          el.style.opacity = '0';
          return;
        }
        const tx = Math.min(window.innerWidth - 260, info.x + 14);
        const ty = Math.max(16, info.y - 40);
        el.textContent = info.label;
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        el.style.opacity = '1';
      },
      onInteract: (id, info) => interactRef.current?.(id, info),
    });
    sceneRef.current = engine;
    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    sceneRef.current?.setSpread(currentSpread);
  }, [currentSpread]);

  useEffect(() => {
    sceneRef.current?.setCoverTheme(coverTheme);
  }, [coverTheme]);

  useEffect(() => {
    if (focusCamera?.pos && focusCamera?.target) {
      sceneRef.current?.focusCustomView(focusCamera.pos, focusCamera.target);
    } else {
      sceneRef.current?.setCameraView(cameraView);
    }
  }, [cameraView, focusCamera]);

  useEffect(() => {
    sceneRef.current?.setMusicPlaying(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    sceneRef.current?.setScrollFloating(scrollOpen);
  }, [scrollOpen]);

  useEffect(() => {
    sceneRef.current?.updatePattern(pattern);
  }, [pattern]);

  useEffect(() => {
    sceneRef.current?.updateInventory(pattern, highlightIdx, completedCodes);
  }, [pattern, highlightIdx, completedCodes]);

  return (
    <div className="scene3d-host" ref={containerRef}>
      <div ref={tooltipRef} className="scene3d-tooltip" />
    </div>
  );
}
