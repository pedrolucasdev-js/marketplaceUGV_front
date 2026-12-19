'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TbRotate2, TbPlayerPlay, TbPlayerPause, TbGridDots, TbArrowsMaximize, TbArrowsMinimize, TbBox, TbDownload, TbAlertCircle, TbLoader2, TbEye, TbStack2 } from 'react-icons/tb';
import { archiveModelLabel, loadProductModel } from '@/lib/product-model-loader';
import { applyTextureVariant, type TextureVariant } from '@/lib/texture-variants';
import { TextureVariantPicker } from './texture-variant-picker';
import type { Product3DFile } from '@/lib/api';
import { resolveFileUrl, getDownload3DUrl, downloadProductFile } from '@/lib/api';

interface Product3DViewerProps {
  modelUrl: string;
  files?: readonly Product3DFile[];
  filename?: string | null;
  format?: string | null;
  productId?: number;
  className?: string;
}

export function Product3DViewer({
  modelUrl,
  files,
  filename,
  format,
  productId,
  className = '',
}: Product3DViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentObjectRef = useRef<THREE.Object3D | null>(null);
  const gridHelperRef = useRef<THREE.GridHelper | null>(null);
  const animFrameIdRef = useRef<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isAutoRotating, setIsAutoRotating] = useState(true);
  const [isWireframe, setIsWireframe] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  // Modelos encontrados dentro de um ZIP e o que está sendo exibido.
  const [archiveEntries, setArchiveEntries] = useState<string[]>([]);
  const [archiveEntry, setArchiveEntry] = useState<string | undefined>();
  // Texturas alternativas do pacote (mesmo UV) que o cliente pode aplicar no modelo.
  const [textureVariants, setTextureVariants] = useState<TextureVariant[]>([]);
  const [activeTextureId, setActiveTextureId] = useState<string | null>(null);
  const [hasOriginalTexture, setHasOriginalTexture] = useState(false);
  const [isApplyingTexture, setIsApplyingTexture] = useState(false);
  const textureFlipYRef = useRef(true);
  const releaseTexturesRef = useRef<(() => void) | null>(null);

  // Determina o formato seguro
  const effectiveFormat = (
    format ||
    (filename ? filename.split('.').pop() : '') ||
    modelUrl.split('.').pop() ||
    ''
  ).toLowerCase().trim();

  const isRenderable = ['glb', 'gltf', 'obj', 'fbx', 'zip'].includes(effectiveFormat);
  const resolvedUrl = resolveFileUrl(modelUrl);

  // Outro produto: volta ao primeiro modelo do pacote.
  const [archiveUrl, setArchiveUrl] = useState(resolvedUrl);
  if (archiveUrl !== resolvedUrl) {
    setArchiveUrl(resolvedUrl);
    setArchiveEntries([]);
    setArchiveEntry(undefined);
  }
  const downloadUrl = productId ? getDownload3DUrl(productId) : resolvedUrl;
  const handleDownload = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!productId) return;
    event.preventDefault();
    void downloadProductFile(productId).catch(error => {
      window.alert(error instanceof Error ? error.message : 'Não foi possível baixar o modelo.');
    });
  };

  useEffect(() => {
    if (!isRenderable || !containerRef.current || !resolvedUrl) {
      setIsLoading(false);
      return;
    }

    const container = containerRef.current;
    let isDisposed = false;

    setIsLoading(true);
    setLoadingProgress(0);
    setErrorMsg(null);
    setTextureVariants([]);
    setActiveTextureId(null);

    // 1. Scene setup
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Fundo neutro e suave
    scene.background = new THREE.Color(0x0f1117);

    // 2. Camera setup
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 1.5, 3.5);
    cameraRef.current = camera;

    // 3. Renderer setup
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    rendererRef.current = renderer;

    // Remove any previous canvas
    while (container.firstChild) {
      container.removeChild(container.firstChild);
    }
    container.appendChild(renderer.domElement);

    // 4. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.autoRotate = isAutoRotating;
    controls.autoRotateSpeed = 2.0;
    controls.maxDistance = 15;
    controls.minDistance = 0.5;
    controlsRef.current = controls;

    // 5. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.8);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(5, 10, 7);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x00a2ff, 0.5);
    fillLight.position.set(-5, 5, -5);
    scene.add(fillLight);

    // 6. Grid Helper (Chão de Estúdio)
    const gridHelper = new THREE.GridHelper(6, 20, 0x00a2ff, 0x222634);
    gridHelper.position.y = -0.01;
    gridHelper.visible = showGrid;
    scene.add(gridHelper);
    gridHelperRef.current = gridHelper;

    // 7. Carregamento do modelo
    const handleModelLoaded = (object: THREE.Object3D) => {
      if (isDisposed) return;

      currentObjectRef.current = object;

      // Calcula a caixa delimitadora (BoundingBox) para centralizar e normalizar escala
      const box = new THREE.Box3().setFromObject(object);
      const size = new THREE.Vector3();
      box.getSize(size);
      const center = new THREE.Vector3();
      box.getCenter(center);

      // Centraliza no ponto zero (0, 0, 0)
      object.position.x -= center.x;
      object.position.y -= center.y;
      object.position.z -= center.z;

      // Normaliza o tamanho para caber perfeitamente no viewport
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0) {
        const targetScale = 2.0 / maxDim;
        object.scale.setScalar(targetScale);

        // Reposiciona para que a base fique alinhada ao chão
        const updatedBox = new THREE.Box3().setFromObject(object);
        object.position.y -= updatedBox.min.y;
      }

      // Aplica materiais padrão de alta qualidade para objetos OBJ sem textura
      object.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          if (!mesh.material) {
            mesh.material = new THREE.MeshStandardMaterial({
              color: 0xcccccc,
              roughness: 0.4,
              metalness: 0.2,
            });
          }
        }
      });

      scene.add(object);
      setIsLoading(false);

      // Ajusta câmera
      camera.position.set(0, 1.6, 3.2);
      camera.lookAt(0, 0.8, 0);
      controls.target.set(0, 0.8, 0);
      controls.update();
    };

    void loadProductModel(resolvedUrl, effectiveFormat, files, event => {
      if (!isDisposed && event.total > 0) setLoadingProgress(Math.round(event.loaded / event.total * 100));
    }, productId, {
      entry: archiveEntry,
      onEntries: entries => {
        if (isDisposed) return;
        setArchiveEntries(current => current.join('\n') === entries.join('\n') ? current : entries);
      },
      onTextureVariants: (variants, info) => {
        if (isDisposed) {
          info.release();
          return;
        }
        releaseTexturesRef.current = info.release;
        textureFlipYRef.current = info.flipY;
        setTextureVariants(variants);
        setActiveTextureId(info.activeId ?? null);
        setHasOriginalTexture(!info.activeId);
      },
    }).then(handleModelLoaded, error => {
      if (isDisposed) return;
      setIsLoading(false);
      setErrorMsg(error instanceof Error ? error.message : 'Falha ao carregar o modelo 3D.');
    });

    // 8. Animation Loop
    const animate = () => {
      animFrameIdRef.current = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // 9. Resize Listener
    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / (newHeight || 1);
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      isDisposed = true;
      window.removeEventListener('resize', handleResize);
      releaseTexturesRef.current?.();
      releaseTexturesRef.current = null;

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

      if (container && renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [resolvedUrl, effectiveFormat, isRenderable, files, productId, archiveEntry]);

  const handleSelectTexture = (variant: TextureVariant | null) => {
    if (variant?.entry) {
      // Outro item do pacote: recarrega com o modelo e a textura dele.
      setArchiveEntry(variant.entry);
      return;
    }
    const object = currentObjectRef.current;
    if (!object) return;
    setIsApplyingTexture(true);
    applyTextureVariant(object, variant, { flipY: textureFlipYRef.current })
      .then(() => setActiveTextureId(variant?.id ?? null))
      .catch(() => setErrorMsg('Não foi possível aplicar esta textura.'))
      .finally(() => setIsApplyingTexture(false));
  };

  // Atualiza autoRotate
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = isAutoRotating;
    }
  }, [isAutoRotating]);

  // Atualiza Grid
  useEffect(() => {
    if (gridHelperRef.current) {
      gridHelperRef.current.visible = showGrid;
    }
  }, [showGrid]);

  // Atualiza Wireframe
  useEffect(() => {
    if (currentObjectRef.current) {
      currentObjectRef.current.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => {
              (m as THREE.MeshStandardMaterial).wireframe = isWireframe;
            });
          } else if (mesh.material) {
            (mesh.material as THREE.MeshStandardMaterial).wireframe = isWireframe;
          }
        }
      });
    }
  }, [isWireframe]);

  const handleResetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.set(0, 1.6, 3.2);
      controlsRef.current.target.set(0, 0.8, 0);
      controlsRef.current.update();
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  // Se o formato não for renderizável no navegador nativamente (.rbxm, .zip)
  if (!isRenderable) {
    return (
      <div
        className={`w-full aspect-square bg-[#0c0d14] rounded-3xl border border-zinc-800 flex flex-col items-center justify-center p-6 text-center text-white relative overflow-hidden ${className}`}
      >
        <div className="w-20 h-20 rounded-2xl bg-indigo-950/60 border border-indigo-700/50 flex items-center justify-center mb-4 text-[#00a2ff] shadow-lg shadow-indigo-950/40 animate-pulse">
          <TbBox className="w-10 h-10" />
        </div>

        <span className="px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-[11px] font-bold uppercase tracking-wider mb-2 border border-indigo-500/20">
          Formato do Arquivo ({effectiveFormat.toUpperCase() || 'ARQUIVO 3D'})
        </span>

        <h4 className="text-base font-bold text-white mb-1">
          {filename || 'Modelo 3D Digital'}
        </h4>

        <p className="text-xs text-zinc-400 max-w-sm mb-6 leading-relaxed">
          Este item está em formato compactado ou binário (.zip/.rar).
          Para visualização interativa 3D direto no navegador e no card, envie em formato <strong>.GLB</strong>, <strong>.GLTF</strong> ou <strong>.OBJ</strong>.
        </p>

        {downloadUrl && (
          <a
            href={downloadUrl}
            onClick={handleDownload}
            download
            className="px-5 py-2.5 rounded-xl bg-[#00a2ff] hover:bg-[#008fe6] text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
          >
            <TbDownload className="w-4 h-4" />
            <span>Baixar Arquivo 3D Original</span>
          </a>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full aspect-square bg-[#0b0c12] rounded-3xl border border-zinc-800 overflow-hidden flex flex-col select-none ${
        isFullscreen ? 'fixed inset-4 z-50 aspect-auto h-[calc(100vh-2rem)]' : ''
      } ${className}`}
    >
      {/* Container WebGL Three.js */}
      <div
        ref={containerRef}
        className="w-full h-full cursor-grab active:cursor-grabbing outline-none"
      />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-[#0b0c12]/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
          <TbLoader2 className="w-10 h-10 text-[#00a2ff] animate-spin mb-3" />
          <p className="text-xs font-bold text-white mb-1">
            Carregando Modelo 3D...
          </p>
          <span className="text-[10px] text-zinc-400">
            {loadingProgress > 0 ? `${loadingProgress}% baixado` : 'Processando malha WebGL'}
          </span>
        </div>
      )}

      {/* Error Overlay */}
      {errorMsg && (
        <div className="absolute inset-0 bg-[#0b0c12]/90 flex flex-col items-center justify-center p-6 text-center z-20">
          <TbAlertCircle className="w-10 h-10 text-rose-500 mb-3" />
          <p className="text-xs font-bold text-white mb-1">Não foi possível exibir o modelo 3D</p>
          <p className="text-[11px] text-zinc-400 max-w-xs mb-4">{errorMsg}</p>
          {downloadUrl && (
            <a
              href={downloadUrl}
              onClick={handleDownload}
              download
              className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <TbDownload className="w-3.5 h-3.5" />
              <span>Baixar arquivo 3D</span>
            </a>
          )}
        </div>
      )}

      {/* Barra de Ferramentas / Controles Superiores */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-zinc-700/60 text-white text-[11px] font-bold flex items-center gap-1.5 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="uppercase">{effectiveFormat} 3D Live</span>
          </div>
          {archiveEntries.length > 1 && !textureVariants.some(variant => variant.entry) && (
            <select
              value={archiveEntry ?? archiveEntries[0]}
              onChange={event => setArchiveEntry(event.target.value)}
              disabled={isLoading}
              title={`${archiveEntries.length} modelos neste pacote`}
              aria-label="Modelo exibido"
              className="max-w-[11rem] px-3 py-1 rounded-full bg-black/70 backdrop-blur-md border border-zinc-700/60 text-white text-[11px] font-bold cursor-pointer focus:outline-none focus:border-[#00a2ff] disabled:opacity-60"
            >
              {archiveEntries.map(entry => (
                <option key={entry} value={entry} className="bg-zinc-900">
                  {archiveModelLabel(entry)}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5 pointer-events-auto">
          {/* Botão Reset Câmera */}
          <button
            type="button"
            onClick={handleResetCamera}
            title="Resetar Posição da Câmera"
            className="p-2 rounded-xl bg-black/60 hover:bg-black/90 text-zinc-300 hover:text-white backdrop-blur-md border border-zinc-700/60 transition-colors cursor-pointer"
          >
            <TbRotate2 className="w-3.5 h-3.5" />
          </button>

          {/* Botão Auto-Rotate */}
          <button
            type="button"
            onClick={() => setIsAutoRotating(!isAutoRotating)}
            title={isAutoRotating ? 'Pausar Rotação Automática' : 'Iniciar Rotação Automática'}
            className={`p-2 rounded-xl backdrop-blur-md border transition-colors cursor-pointer ${
              isAutoRotating
                ? 'bg-[#00a2ff]/20 text-[#00a2ff] border-[#00a2ff]/40'
                : 'bg-black/60 hover:bg-black/90 text-zinc-300 hover:text-white border-zinc-700/60'
            }`}
          >
            {isAutoRotating ? <TbPlayerPause className="w-3.5 h-3.5" /> : <TbPlayerPlay className="w-3.5 h-3.5" />}
          </button>

          {/* Botão Wireframe */}
          <button
            type="button"
            onClick={() => setIsWireframe(!isWireframe)}
            title={isWireframe ? 'Modo Sólido' : 'Modo Wireframe (Malha)'}
            className={`p-2 rounded-xl backdrop-blur-md border transition-colors cursor-pointer ${
              isWireframe
                ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                : 'bg-black/60 hover:bg-black/90 text-zinc-300 hover:text-white border-zinc-700/60'
            }`}
          >
            <TbStack2 className="w-3.5 h-3.5" />
          </button>

          {/* Botão Grid Chão */}
          <button
            type="button"
            onClick={() => setShowGrid(!showGrid)}
            title={showGrid ? 'Ocultar Grade' : 'Exibir Grade'}
            className={`p-2 rounded-xl backdrop-blur-md border transition-colors cursor-pointer ${
              showGrid
                ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/40'
                : 'bg-black/60 hover:bg-black/90 text-zinc-300 hover:text-white border-zinc-700/60'
            }`}
          >
            <TbGridDots className="w-3.5 h-3.5" />
          </button>

          {/* Botão Fullscreen */}
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Sair de Tela Cheia' : 'Tela Cheia'}
            className="p-2 rounded-xl bg-black/60 hover:bg-black/90 text-zinc-300 hover:text-white backdrop-blur-md border border-zinc-700/60 transition-colors cursor-pointer"
          >
            {isFullscreen ? <TbArrowsMinimize className="w-3.5 h-3.5" /> : <TbArrowsMaximize className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Variações de textura */}
      {textureVariants.length > 1 && !isLoading && !errorMsg && (
        <div className="absolute bottom-12 left-3 right-3 z-10">
          <TextureVariantPicker
            variants={textureVariants}
            activeId={activeTextureId}
            showOriginal={hasOriginalTexture}
            disabled={isApplyingTexture}
            onSelect={handleSelectTexture}
          />
        </div>
      )}

      {/* Dica de Interação no Rodapé */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[10px] text-zinc-400 pointer-events-none z-10">
        <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-zinc-800/80">
          Girar: Clique e arraste • Zoom: Roda do mouse • Mover: Clique direito
        </span>

        {downloadUrl && (
          <a
            href={downloadUrl}
            onClick={handleDownload}
            download
            className="pointer-events-auto px-3 py-1 rounded-full bg-zinc-800 hover:bg-zinc-700 text-white font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <TbDownload className="w-3 h-3 text-[#00a2ff]" />
            <span>Baixar 3D</span>
          </a>
        )}
      </div>
    </div>
  );
}
