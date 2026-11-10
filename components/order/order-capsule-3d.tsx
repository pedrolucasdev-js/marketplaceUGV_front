'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface OrderCapsule3DProps {
  color?: number | string;
  isOpened?: boolean;
  isDownloaded?: boolean;
  productTitle?: string;
  thumbnailUrl?: string | null;
  onClick?: () => void;
  width?: number | string;
  height?: number | string;
  className?: string;
}

export function OrderCapsule3D({
  color = 0x00ff66,
  isOpened = false,
  isDownloaded = false,
  productTitle = 'Produto UGC',
  thumbnailUrl = null,
  onClick,
  width = '100%',
  height = 220,
  className = '',
}: OrderCapsule3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const topHalfRef = useRef<THREE.Mesh | null>(null);
  const bottomHalfRef = useRef<THREE.Mesh | null>(null);
  const ringsRef = useRef<THREE.Group | null>(null);
  const coreRef = useRef<THREE.Mesh | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);

  const [isHovered, setIsHovered] = useState(false);
  const targetOpenVal = useRef(0);
  const currentOpenVal = useRef(0);

  useEffect(() => {
    targetOpenVal.current = isOpened ? 1 : 0;
  }, [isOpened]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let isDisposed = false;

    // 1. Scene
    const scene = new THREE.Scene();

    // 2. Camera
    const aspect = container.clientWidth / (container.clientHeight || 220);
    const camera = new THREE.PerspectiveCamera(45, aspect, 0.1, 100);
    camera.position.set(0, 0.4, 4.2);
    camera.lookAt(0, 0, 0);

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight || 220);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.4);
    dirLight1.position.set(3, 5, 4);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00a2ff, 1.0);
    dirLight2.position.set(-3, -2, -2);
    scene.add(dirLight2);

    const pointLight = new THREE.PointLight(
      isDownloaded ? 0x64748b : Number(color) || 0x00ff66,
      2,
      6
    );
    pointLight.position.set(0, 0, 1.5);
    scene.add(pointLight);

    // 5. Capsule Creation using THREE.CapsuleGeometry
    // THREE.CapsuleGeometry(radius, length, capSubdivisions, radialSegments)
    // Conforme especificado pelo usuário: THREE.CapsuleGeometry( 1, 1, 4, 8 ) ou versão refinada para estética premium
    const mainGroup = new THREE.Group();
    groupRef.current = mainGroup;
    scene.add(mainGroup);

    const baseHexColor = isDownloaded ? 0x94a3b8 : Number(color) || 0x00ff66;
    const accentHex = isDownloaded ? 0x64748b : 0x00ffaa;

    // A) Cápsula Completa / Casca Superior (Top Half)
    const capGeoTop = new THREE.CapsuleGeometry(0.85, 0.7, 12, 32);
    const capMatTop = new THREE.MeshPhysicalMaterial({
      color: baseHexColor,
      emissive: baseHexColor,
      emissiveIntensity: isDownloaded ? 0.05 : 0.25,
      roughness: 0.2,
      metalness: 0.35,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      transmission: 0.35,
      opacity: 0.95,
      transparent: true,
    });
    const topCapsule = new THREE.Mesh(capGeoTop, capMatTop);
    topCapsule.position.y = 0.35;
    topHalfRef.current = topCapsule;
    mainGroup.add(topCapsule);

    // B) Cápsula / Casca Inferior de Suporte (Bottom Base)
    const capGeoBottom = new THREE.CapsuleGeometry(0.88, 0.5, 8, 32);
    const capMatBottom = new THREE.MeshStandardMaterial({
      color: isDownloaded ? 0x334155 : 0x111827,
      metalness: 0.85,
      roughness: 0.25,
    });
    const bottomCapsule = new THREE.Mesh(capGeoBottom, capMatBottom);
    bottomCapsule.position.y = -0.45;
    bottomCapsule.scale.set(0.98, 0.98, 0.98);
    bottomHalfRef.current = bottomCapsule;
    mainGroup.add(bottomCapsule);

    // C) Anel de Energia Holográfica Central (Equator Ring)
    const ringGroup = new THREE.Group();
    ringsRef.current = ringGroup;
    mainGroup.add(ringGroup);

    const ringGeo = new THREE.TorusGeometry(0.92, 0.04, 16, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      wireframe: false,
    });
    const energyRing = new THREE.Mesh(ringGeo, ringMat);
    energyRing.rotation.x = Math.PI / 2;
    ringGroup.add(energyRing);

    // D) Wireframe Sci-fi Outer Lattice (Grade Holográfica)
    const wireGeo = new THREE.CapsuleGeometry(0.95, 1.2, 4, 16);
    const wireMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    mainGroup.add(wireMesh);

    // E) Núcleo de Energia Interno (Glowing Core)
    const coreGeo = new THREE.IcosahedronGeometry(0.38, 2);
    const coreMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      wireframe: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreRef.current = coreMesh;
    mainGroup.add(coreMesh);

    // F) Halo de Partículas / Poeira Cósmica
    const particleCount = 45;
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 2.8;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 2.8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 2.8;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: accentHex,
      size: 0.04,
      transparent: true,
      opacity: 0.6,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    mainGroup.add(particles);

    // 6. Animation Loop
    let clock = new THREE.Clock();

    const animate = () => {
      if (isDisposed) return;
      animFrameRef.current = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      // Interpolação suave do estado de abertura
      currentOpenVal.current += (targetOpenVal.current - currentOpenVal.current) * 0.1;

      if (topHalfRef.current) {
        // Quando abre, o topo da cápsula sobe e inclina suavemente
        topHalfRef.current.position.y = 0.35 + currentOpenVal.current * 1.2;
        topHalfRef.current.rotation.x = currentOpenVal.current * 0.35;
        topHalfRef.current.rotation.z = Math.sin(elapsedTime * 2) * 0.05 * currentOpenVal.current;
      }

      if (bottomHalfRef.current) {
        // A base desce ligeiramente
        bottomHalfRef.current.position.y = -0.45 - currentOpenVal.current * 0.3;
      }

      if (coreRef.current) {
        coreRef.current.rotation.x = elapsedTime * 1.2;
        coreRef.current.rotation.y = elapsedTime * 1.5;
        const pulse = 1 + Math.sin(elapsedTime * 4) * 0.12;
        coreRef.current.scale.set(pulse, pulse, pulse);
      }

      if (ringsRef.current) {
        ringsRef.current.rotation.z = elapsedTime * 0.8;
        ringsRef.current.rotation.x = (Math.PI / 2) + Math.sin(elapsedTime * 2) * 0.1;
      }

      // Rotação suave da cápsula inteira
      if (mainGroup) {
        const hoverSpeed = isHovered ? 2.5 : 0.8;
        mainGroup.rotation.y += 0.01 * hoverSpeed;
        mainGroup.position.y = Math.sin(elapsedTime * 1.6) * 0.08;
      }

      // Rotação sutil das partículas
      particles.rotation.y = elapsedTime * 0.15;

      renderer.render(scene, camera);
    };

    animate();

    // 7. Resize Observer
    const handleResize = () => {
      if (!container || !rendererRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      try {
        capGeoTop.dispose();
        capMatTop.dispose();
        capGeoBottom.dispose();
        capMatBottom.dispose();
        ringGeo.dispose();
        ringMat.dispose();
        wireGeo.dispose();
        wireMat.dispose();
        coreGeo.dispose();
        coreMat.dispose();
        particleGeo.dispose();
        particleMat.dispose();
        renderer.dispose();
      } catch {}
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, [color, isDownloaded, isHovered]);

  return (
    <div
      className={`relative group cursor-pointer select-none overflow-hidden rounded-2xl ${className}`}
      style={{ width, height }}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      title="Clique para abrir a cápsula 3D e inspecionar o produto"
    >
      {/* Canvas 3D */}
      <div ref={containerRef} className="w-full h-full" />

      {/* Overlay com Efeito Sci-fi e Badges */}
      <div className="absolute inset-x-0 bottom-2 flex items-center justify-between px-3 pointer-events-none">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono text-zinc-300">
          <span
            className={`w-2 h-2 rounded-full animate-pulse ${
              isDownloaded
                ? 'bg-slate-400 shadow-slate-400/50'
                : isOpened
                ? 'bg-amber-400 shadow-amber-400/50'
                : 'bg-emerald-400 shadow-emerald-400/50'
            }`}
          />
          <span>{isDownloaded ? 'Cápsula Baixada' : isOpened ? 'Aberta' : 'Cápsula 3D'}</span>
        </div>

        <div className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-[10px] font-bold text-white transition-all group-hover:scale-105">
          {isOpened ? 'Inspecionar' : 'Toque para Abrir'}
        </div>
      </div>

      {/* Holographic scanner line on hover */}
      <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute top-0 animate-[scan_2s_ease-in-out_infinite]" />
      </div>
    </div>
  );
}
