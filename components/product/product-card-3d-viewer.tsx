'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { Loader2, AlertCircle, RotateCcw } from 'lucide-react';
import { resolveFileUrl } from '@/lib/api';

interface ProductCard3DViewerProps {
  modelUrl: string;
  format?: string | null;
  filename?: string | null;
  className?: string;
  staticMode?: boolean;
}

export function ProductCard3DViewer({
  modelUrl,
  format,
  filename,
  className = '',
  staticMode = false,
}: ProductCard3DViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveFormat = (
    format ||
    (filename ? filename.split('.').pop() : '') ||
    modelUrl.split('.').pop() ||
    ''
  ).toLowerCase().trim();

  const isRenderable = ['glb', 'gltf', 'obj', 'fbx'].includes(effectiveFormat);
  const resolvedUrl = resolveFileUrl(modelUrl);

  useEffect(() => {
    if (!isRenderable || !containerRef.current || !resolvedUrl) {
      setIsLoading(false);
      if (!isRenderable) {
        setErrorMsg('Formato não renderizável na Web');
      }
      return;
    }

    const container = containerRef.current;
    let isDisposed = false;

    setIsLoading(true);
    setErrorMsg(null);

    // 1. Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // 2. Camera - Ângulo Isométrico estilo Roblox (perfeitamente nivelado e centralizado)
    const width = container.clientWidth || 250;
    const height = container.clientHeight || 250;
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.set(1.4, 0.45, 2.4);
    camera.lookAt(0, 0, 0);
    cameraRef.current = camera;

    // 3. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;
    rendererRef.current = renderer;

    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // 4. OrbitControls - NUNCA rotaciona sozinho (estático)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.autoRotate = false; // Não fica rodando sozinho
    controls.autoRotateSpeed = 0;
    controls.enableZoom = false; // Não captura o scroll da página
    controls.enablePan = false;
    controls.maxDistance = 6;
    controls.minDistance = 1;
    controlsRef.current = controls;

    // 5. Iluminação de Estúdio Roblox
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.3);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x333344, 0.9);
    hemiLight.position.set(0, 10, 0);
    scene.add(hemiLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 1.7);
    dirLight1.position.set(4, 6, 5);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x00a2ff, 0.4);
    dirLight2.position.set(-4, -1, -3);
    scene.add(dirLight2);

    // 6. Centralização rigorosa e Enquadramento do Modelo (Evita corte e modelo baixo)
    const handleLoadedObject = (object: THREE.Object3D) => {
      if (isDisposed) return;

      // Atualiza transformações de todo o grafo do modelo
      object.updateMatrixWorld(true);

      // Mede o bounding box preciso do modelo
      const box = new THREE.Box3().setFromObject(object);
      const center = new THREE.Vector3();
      box.getCenter(center);
      const size = new THREE.Vector3();
      box.getSize(size);

      // Desloca o modelo para que o centro exato fique na origem local (0, 0, 0)
      object.position.x -= center.x;
      object.position.y -= center.y;
      object.position.z -= center.z;

      // Wrapper group garante que qualquer escala ou rotação seja em torno de (0, 0, 0)
      const wrapper = new THREE.Group();
      wrapper.add(object);

      // Enquadramento seguro (1.7 de fator de escala garante margem confortável para não cortar)
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0) {
        const targetScale = 1.7 / maxDim;
        wrapper.scale.setScalar(targetScale);
      }

      object.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          if (!mesh.material) {
            mesh.material = new THREE.MeshStandardMaterial({
              color: 0xcccccc,
              roughness: 0.35,
              metalness: 0.15,
            });
          }
        }
      });

      scene.add(wrapper);
      setIsLoading(false);

      // Posiciona câmera na altura correta (nível central)
      camera.position.set(1.4, 0.45, 2.4);
      camera.lookAt(0, 0, 0);
      controls.target.set(0, 0, 0);
      controls.update();
      renderer.render(scene, camera);
    };

    // 7. Load GLTF / GLB / OBJ
    if (effectiveFormat === 'glb' || effectiveFormat === 'gltf') {
      const loader = new GLTFLoader();
      loader.load(
        resolvedUrl,
        (gltf) => {
          handleLoadedObject(gltf.scene);
        },
        undefined,
        () => {
          if (isDisposed) return;
          setIsLoading(false);
          setErrorMsg('Falha ao carregar modelo 3D');
        }
      );
    } else if (effectiveFormat === 'obj') {
      const loader = new OBJLoader();
      loader.load(
        resolvedUrl,
        (obj) => {
          handleLoadedObject(obj);
        },
        undefined,
        () => {
          if (isDisposed) return;
          setIsLoading(false);
          setErrorMsg('Falha ao carregar malha OBJ');
        }
      );
    } else if (effectiveFormat === 'fbx') {
      const loader = new FBXLoader();
      loader.load(
        resolvedUrl,
        (fbx) => {
          handleLoadedObject(fbx);
        },
        undefined,
        () => {
          if (isDisposed) return;
          setIsLoading(false);
          setErrorMsg('Falha ao carregar modelo FBX');
        }
      );
    }

    // 8. Renderização estática sob demanda (sem animação contínua girando)
    controls.addEventListener('change', () => {
      if (!isDisposed && sceneRef.current && cameraRef.current && rendererRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    });

    // 9. Resize Observer para acompanhar o tamanho do card responsivo
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: newWidth, height: newHeight } = entry.contentRect;
        if (newWidth > 0 && newHeight > 0 && cameraRef.current && rendererRef.current) {
          cameraRef.current.aspect = newWidth / newHeight;
          cameraRef.current.updateProjectionMatrix();
          rendererRef.current.setSize(newWidth, newHeight);
        }
      }
    });
    resizeObserver.observe(container);

    // Cleanup
    return () => {
      isDisposed = true;
      resizeObserver.disconnect();

      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
      if (controlsRef.current) {
        controlsRef.current.dispose();
      }
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
      if (sceneRef.current) {
        sceneRef.current.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.geometry?.dispose();
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => m.dispose());
            } else if (mesh.material) {
              mesh.material.dispose();
            }
          }
        });
      }
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    };
  }, [resolvedUrl, effectiveFormat, isRenderable]);

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center select-none overflow-hidden ${className}`}
      onClick={(e) => {
        // Evita abrir a página do produto ao clicar ou arrastar no canvas 3D
        e.preventDefault();
        e.stopPropagation();
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      {/* Container Three.js */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-xs text-white z-10 pointer-events-none">
          <Loader2 className="w-6 h-6 animate-spin text-[#00a2ff] mb-1.5" />
          <span className="text-[10px] font-bold text-zinc-300">Carregando 3D...</span>
        </div>
      )}

      {/* Erro */}
      {errorMsg && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 p-3 text-center text-white z-10">
          <AlertCircle className="w-6 h-6 text-amber-400 mb-1" />
          <span className="text-[10px] text-zinc-300">{errorMsg}</span>
        </div>
      )}

      {/* Badge limpo e estático */}
      {!isLoading && !errorMsg && (
        <div className="absolute bottom-2 left-2 z-10 pointer-events-none flex items-center gap-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[9px] font-semibold text-zinc-300 backdrop-blur-xs border border-white/10">
          <span className="w-1.5 h-1.5 rounded-full bg-[#00a2ff]" />
          <span>3D Roblox</span>
        </div>
      )}
    </div>
  );
}
