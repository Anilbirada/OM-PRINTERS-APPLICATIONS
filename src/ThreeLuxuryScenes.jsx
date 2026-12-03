import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function checkWebGLAvailable() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * GPU-optimized Three.js 3D scene for the OM PRINTS luxury homepage.
 * Pauses rendering when off-screen via IntersectionObserver and falls back
 * gracefully to AI-generated editorial artwork when WebGL or motion is disabled.
 */
export default function ThreeLuxuryScene({
  variant = 'hero',
  fallbackImage = '/luxury/business-branding.jpg',
  fallbackAlt = 'OM PRINTS Luxury Printing Showcase',
  className = ''
}) {
  const mountRef = useRef(null);
  const [fallbackActive, setFallbackActive] = useState(() => !checkWebGLAvailable() || prefersReducedMotion());

  useEffect(() => {
    if (fallbackActive) return;
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFallbackActive(true);
      return;
    }

    const width = Math.max(300, container.clientWidth || 800);
    const height = Math.max(260, container.clientHeight || 600);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.4, variant === 'hero' ? 7.2 : 6.0);

    // Warm champagne studio lighting + metallic gold rim highlight
    const ambient = new THREE.AmbientLight(0xfff8ef, 1.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff3d6, 2.2);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const goldRim = new THREE.PointLight(0xd4af37, 2.8, 18);
    goldRim.position.set(-4.5, 2.5, 4);
    scene.add(goldRim);

    const indigoFill = new THREE.PointLight(0x6366f1, 1.35, 16);
    indigoFill.position.set(4.5, -2.5, 3);
    scene.add(indigoFill);

    // Shared luxury PBR materials
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      metalness: 0.88,
      roughness: 0.22
    });
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xfbf8f1,
      metalness: 0.08,
      roughness: 0.52
    });
    const obsidianMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.25,
      roughness: 0.38
    });
    const navyMat = new THREE.MeshStandardMaterial({
      color: 0x141b4d,
      metalness: 0.2,
      roughness: 0.42
    });
    const crystalMat = new THREE.MeshPhysicalMaterial({
      color: 0xeff6ff,
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.55,
      transparent: true,
      opacity: 0.85
    });

    const disposables = [goldMat, ivoryMat, obsidianMat, navyMat, crystalMat];
    const animatedMeshes = [];
    const rootGroup = new THREE.Group();
    scene.add(rootGroup);

    const makeBox = (w, h, d, mat) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      disposables.push(geo);
      return new THREE.Mesh(geo, mat);
    };

    let boxLidGroup = null;

    if (variant === 'hero') {
      // 1. Floating Luxury Ivory Paper Sheets
      for (let i = 0; i < 4; i++) {
        const sheet = makeBox(2.2, 1.45, 0.03, i % 2 === 0 ? ivoryMat : crystalMat);
        sheet.position.set((i - 1.5) * 1.45, (i % 2 === 0 ? 0.8 : -0.65), -1.1 - i * 0.35);
        sheet.rotation.set(0.22 * i, -0.35 + i * 0.2, 0.14 * (i - 1));
        rootGroup.add(sheet);
        animatedMeshes.push({ mesh: sheet, baseY: sheet.position.y, speed: 0.7 + i * 0.15, amp: 0.18, rotY: 0.12 });
      }

      // 2. Rotating Gold-Foiled Business Cards
      const cardGroup = new THREE.Group();
      const cardBody = makeBox(2.1, 1.25, 0.06, obsidianMat);
      const foilEdge = makeBox(2.14, 1.29, 0.025, goldMat);
      const foilCrest = makeBox(0.55, 0.55, 0.075, goldMat);
      foilCrest.rotation.z = Math.PI / 4;
      foilCrest.position.set(-0.55, 0, 0);
      const foilLine = makeBox(0.85, 0.05, 0.075, goldMat);
      foilLine.position.set(0.32, 0.12, 0);
      cardGroup.add(cardBody, foilEdge, foilCrest, foilLine);
      cardGroup.position.set(1.85, 0.35, 0.9);
      cardGroup.rotation.set(-0.25, -0.45, 0.12);
      rootGroup.add(cardGroup);
      animatedMeshes.push({ mesh: cardGroup, baseY: 0.35, speed: 1.0, amp: 0.22, rotY: 0.28 });

      // 3. Luxury Packaging Box on Left/Center
      const pkgGroup = new THREE.Group();
      const base = makeBox(1.5, 0.85, 1.5, navyMat);
      const lid = makeBox(1.58, 0.28, 1.58, ivoryMat);
      lid.position.y = 0.52;
      const ribbonX = makeBox(1.61, 0.92, 0.16, goldMat);
      ribbonX.position.y = 0.08;
      const ribbonZ = makeBox(0.16, 0.92, 1.61, goldMat);
      ribbonZ.position.y = 0.08;
      pkgGroup.add(base, lid, ribbonX, ribbonZ);
      pkgGroup.position.set(0.35, -0.95, 0.55);
      pkgGroup.rotation.set(0.35, 0.5, -0.1);
      rootGroup.add(pkgGroup);
      animatedMeshes.push({ mesh: pkgGroup, baseY: -0.95, speed: 0.85, amp: 0.14, rotY: 0.18 });
    } else if (variant === 'packaging') {
      // Interactive Opening Luxury Presentation Box
      const pkgRoot = new THREE.Group();
      const baseBox = makeBox(2.4, 1.1, 2.4, navyMat);
      const innerTray = makeBox(2.2, 0.2, 2.2, ivoryMat);
      innerTray.position.y = 0.48;
      const goldTrim = makeBox(2.44, 0.12, 2.44, goldMat);
      goldTrim.position.y = 0.52;
      pkgRoot.add(baseBox, innerTray, goldTrim);

      boxLidGroup = new THREE.Group();
      const lidTop = makeBox(2.52, 0.36, 2.52, ivoryMat);
      const lidBand1 = makeBox(2.56, 0.38, 0.22, goldMat);
      const lidBand2 = makeBox(0.22, 0.38, 2.56, goldMat);
      const seal = makeBox(0.42, 0.41, 0.42, goldMat);
      seal.rotation.y = Math.PI / 4;
      boxLidGroup.add(lidTop, lidBand1, lidBand2, seal);
      boxLidGroup.position.y = 0.82;
      pkgRoot.add(boxLidGroup);

      pkgRoot.rotation.set(0.42, -0.55, 0.08);
      rootGroup.add(pkgRoot);
      animatedMeshes.push({ mesh: pkgRoot, baseY: -0.2, speed: 0.7, amp: 0.1, rotY: 0.24 });
    } else {
      // Showcase: Floating Brochures, Posters & Acrylic Planes
      const materials = [ivoryMat, navyMat, crystalMat, obsidianMat];
      for (let i = 0; i < 5; i++) {
        const plane = makeBox(1.55, 2.1, 0.04, materials[i % materials.length]);
        const border = makeBox(1.6, 2.15, 0.015, goldMat);
        const group = new THREE.Group();
        group.add(plane, border);
        group.position.set((i - 2) * 1.15, (i % 2 === 0 ? 0.35 : -0.35), -Math.abs(i - 2) * 0.45);
        group.rotation.set(0.15, -0.3 + i * 0.15, (i - 2) * 0.06);
        rootGroup.add(group);
        animatedMeshes.push({ mesh: group, baseY: group.position.y, speed: 0.8 + i * 0.12, amp: 0.16, rotY: 0.14 });
      }
    }

    // Subtle Metallic Gold Foil Dust Particles
    const particleCount = 48;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 10;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 6;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({ color: 0xd4af37, size: 0.06, transparent: true, opacity: 0.65 });
    disposables.push(pGeo, pMat);
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let mouseX = 0;
    let mouseY = 0;
    const onPointerMove = e => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let isVisible = true;
    let rafId = 0;
    const clock = new THREE.Clock();

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            entries => {
              isVisible = Boolean(entries[0]?.isIntersecting);
            },
            { threshold: 0.05 }
          )
        : null;
    if (observer) observer.observe(container);

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;
      const t = clock.getElapsedTime();

      animatedMeshes.forEach((item, idx) => {
        item.mesh.position.y = item.baseY + Math.sin(t * item.speed + idx) * item.amp;
        item.mesh.rotation.y += item.rotY * 0.008;
      });

      if (boxLidGroup) {
        // Smoothly lifts and closes the luxury packaging lid
        const lift = (Math.sin(t * 1.15) + 1) * 0.5;
        boxLidGroup.position.y = 0.8 + lift * 0.68;
        boxLidGroup.rotation.x = -lift * 0.18;
      }

      particles.rotation.y = t * 0.03;
      rootGroup.rotation.y += (mouseX * 0.22 - rootGroup.rotation.y) * 0.03;
      rootGroup.rotation.x += (-mouseY * 0.14 - rootGroup.rotation.x) * 0.03;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      if (observer) observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach(d => d.dispose && d.dispose());
      renderer.dispose();
    };
  }, [variant, fallbackActive]);

  if (fallbackActive) {
    return (
      <div className={`three-fallback-wrap ${className}`}>
        <img src={fallbackImage} alt={fallbackAlt} className="three-fallback-img" loading="lazy" />
      </div>
    );
  }

  return <div ref={mountRef} className={`three-canvas-host ${className}`} aria-label={fallbackAlt} />;
}
