import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { makeLoader } from './ProductCardViewer';
import { FILAMENT_COLORS } from './ModelViewer';

const COLOR_NAMES = ['Rojo', 'Naranja', 'Celeste', 'Violeta', 'Natural', 'Plata'];
const COLORS = COLOR_NAMES
  .map((name) => FILAMENT_COLORS.find((c) => c.name === name))
  .filter(Boolean);

// Modelo 3D en vivo para la portada: gira solo, se arrastra y cambia de filamento.
const HeroModel = () => {
  const mountRef = useRef(null);
  const materialRef = useRef(null);
  const [color, setColor] = useState(COLORS[0]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      setFailed(true);
      return undefined;
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 1.35, 2.2);
    camera.lookAt(0, 0, 0);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.5;
    const key = new THREE.DirectionalLight(0xfff1e0, 2.2);
    key.position.set(-2, 4, 3);
    const rim = new THREE.DirectionalLight(0xff2442, 2.5);
    rim.position.set(3, 1, -3);
    scene.add(key, rim);

    const material = new THREE.MeshStandardMaterial({
      color: COLORS[0].threejs, roughness: 0.45, metalness: 0.05
    });
    materialRef.current = material;
    const pivot = new THREE.Group();
    pivot.rotation.y = 0.3;
    scene.add(pivot);

    let alive = true;
    let visible = true;
    let dragging = false;
    let lastX = 0;
    let raf;

    makeLoader().load('/hero.glb', (gltf) => {
      if (!alive) return;
      gltf.scene.traverse((c) => { if (c.isMesh) c.material = material; });
      pivot.add(gltf.scene);
    }, undefined, () => { if (alive) setFailed(true); });

    const resize = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    const viewObserver = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    viewObserver.observe(container);

    const onDown = (e) => {
      dragging = true;
      lastX = e.clientX;
      container.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (!dragging) return;
      pivot.rotation.y += (e.clientX - lastX) * 0.01;
      lastX = e.clientX;
    };
    const onUp = () => { dragging = false; };
    container.addEventListener('pointerdown', onDown);
    container.addEventListener('pointermove', onMove);
    container.addEventListener('pointerup', onUp);
    container.addEventListener('pointercancel', onUp);

    const loop = () => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      if (!dragging && !reduced) pivot.rotation.y += 0.005;
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      viewObserver.disconnect();
      container.removeEventListener('pointerdown', onDown);
      container.removeEventListener('pointermove', onMove);
      container.removeEventListener('pointerup', onUp);
      container.removeEventListener('pointercancel', onUp);
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      material.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    if (materialRef.current) materialRef.current.color.setHex(color.threejs);
  }, [color]);

  if (failed) return null;

  return (
    <div className="hero-model">
      <div
        aria-label="Modelo 3D de un pulpo articulado. Arrastrá para girarlo."
        className="hero-model-canvas"
        ref={mountRef}
        role="img"
      />
      <div className="hero-model-colors">
        {COLORS.map((c) => (
          <button
            aria-label={`Filamento ${c.name}`}
            aria-pressed={c.name === color.name}
            className={`hero-model-color${c.name === color.name ? ' is-active' : ''}`}
            key={c.name}
            onClick={() => setColor(c)}
            style={{ backgroundColor: c.hex }}
            title={c.name}
            type="button"
          />
        ))}
      </div>
      <p className="hero-model-hint">Arrastrá para girar · Probá un color</p>
      <p className="hero-model-credit">
        Modelo:
        {' '}
        <a href="https://github.com/DrLex0/print3d-funny-flexi-octopus" rel="noopener noreferrer" target="_blank">Funny Flexi Octopus, de DrLex</a>
        {' '}
        (CC BY 4.0, simplificado)
      </p>
    </div>
  );
};

export default HeroModel;
