'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TbAlertCircle, TbLoader2, TbMinus, TbPlus, TbRotate2 } from 'react-icons/tb';
import { loadProductModel } from '@/lib/product-model-loader';
import type { Product3DFile } from '@/lib/api';

interface ProductCard3DViewerProps {
  modelUrl: string;
  productId: number;
  files: readonly Product3DFile[];
  format: string;
  staticMode?: boolean;
  fallback?: React.ReactNode;
}

type ViewAction = 'reset' | 'in' | 'out' | 'left' | 'right' | 'up' | 'down';

function disposeModel(object: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  object.traverse(child => {
    if (!(child instanceof THREE.Mesh)) return;
    geometries.add(child.geometry);
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) {
      materials.add(material);
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) textures.add(value);
      }
    }
  });
  geometries.forEach(geometry => geometry.dispose());
  materials.forEach(material => material.dispose());
  textures.forEach(texture => texture.dispose());
}

export function ProductCard3DViewer({
  modelUrl,
  productId,
  files,
  format,
  staticMode = false,
  fallback,
}: ProductCard3DViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const runViewAction = useRef<(action: ViewAction) => void>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [poster, setPoster] = useState<string>();

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let disposed = false;
    let model: THREE.Object3D | undefined;
    let releaseRenderer: (() => void) | undefined;

    function start() {
      if (!container || disposed) return;
      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        setStatus('error');
        return;
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.domElement.style.display = 'block';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(34, 1, 0.01, 500);
      const initialDirection = new THREE.Vector3(0.72, 0.38, 1).normalize();
      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enabled = !staticMode;
      controls.enablePan = false;
      controls.rotateSpeed = 0.85;
      controls.zoomSpeed = 0.9;
      controls.touches.ONE = THREE.TOUCH.ROTATE;
      controls.touches.TWO = THREE.TOUCH.DOLLY_PAN;
      controls.minPolarAngle = 0.12;
      controls.maxPolarAngle = Math.PI - 0.12;

      scene.add(new THREE.HemisphereLight(0xffffff, 0x818794, 1.55));
      const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
      keyLight.position.set(4, 6, 5);
      scene.add(keyLight);
      const fillLight = new THREE.DirectionalLight(0xf1f5ff, 1.15);
      fillLight.position.set(-4, 2, -3);
      scene.add(fillLight);

      let fitDistance = 0;
      const render = () => renderer.render(scene, camera);
      const reset = () => {
        camera.position.copy(initialDirection).multiplyScalar(fitDistance);
        controls.update();
        render();
      };
      const resize = () => {
        const width = container.clientWidth;
        const height = container.clientHeight;
        if (!width || !height) return;
        const previousFit = fitDistance;
        camera.aspect = width / height;
        const verticalFov = THREE.MathUtils.degToRad(camera.fov / 2);
        const horizontalFov = Math.atan(Math.tan(verticalFov) * camera.aspect);
        fitDistance = 1.13 / Math.sin(Math.min(verticalFov, horizontalFov));
        controls.minDistance = Math.max(1.15, fitDistance * 0.5);
        controls.maxDistance = fitDistance * 2.5;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
        if (previousFit) {
          camera.position.multiplyScalar(fitDistance / previousFit);
          controls.update();
          render();
        } else reset();
      };

      controls.addEventListener('change', render);
      const observer = new ResizeObserver(resize);
      observer.observe(container);
      resize();

      runViewAction.current = action => {
        if (action === 'reset') {
          reset();
          return;
        }
        const orbit = new THREE.Spherical().setFromVector3(camera.position);
        if (action === 'left') orbit.theta -= 0.22;
        if (action === 'right') orbit.theta += 0.22;
        if (action === 'up') orbit.phi -= 0.17;
        if (action === 'down') orbit.phi += 0.17;
        if (action === 'in') orbit.radius *= 0.82;
        if (action === 'out') orbit.radius /= 0.82;
        camera.position.setFromSpherical(orbit);
        controls.update();
        render();
      };

      const onContextLost = (event: Event) => {
        event.preventDefault();
        setStatus('error');
      };
      const onContextRestored = () => {
        if (!model) return;
        render();
        setStatus('ready');
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      releaseRenderer = () => {
        observer.disconnect();
        controls.dispose();
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      };

      void loadProductModel(modelUrl, format, files, undefined, productId).then(object => {
        if (disposed) {
          disposeModel(object);
          return;
        }
        const sphere = new THREE.Box3().setFromObject(object).getBoundingSphere(new THREE.Sphere());
        if (!Number.isFinite(sphere.radius) || sphere.radius <= 0) {
          disposeModel(object);
          setStatus('error');
          return;
        }
        model = object;
        const pivot = new THREE.Group();
        pivot.add(object);
        object.position.sub(sphere.center);
        pivot.scale.setScalar(1 / sphere.radius);
        scene.add(pivot);
        render();
        if (staticMode) {
          setPoster(renderer.domElement.toDataURL());
          disposeModel(object);
          model = undefined;
          releaseRenderer?.();
          releaseRenderer = undefined;
        }
        setStatus('ready');
      }).catch(() => {
        if (!disposed) setStatus('error');
      });
    }

    const visibility = staticMode && typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries, observer) => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer.disconnect();
        start();
      })
      : null;
    if (visibility) visibility.observe(container);
    else start();

    return () => {
      disposed = true;
      visibility?.disconnect();
      runViewAction.current = null;
      if (model) disposeModel(model);
      releaseRenderer?.();
    };
  }, [modelUrl, format, files, productId, staticMode]);

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    const actions: Record<string, ViewAction> = {
      ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
      '+': 'in', '=': 'in', '-': 'out', Home: 'reset',
    };
    const action = actions[event.key];
    if (!action || status !== 'ready' || event.target !== event.currentTarget) return;
    event.preventDefault();
    runViewAction.current?.(action);
  }

  const controls = [
    { action: 'out', label: 'Afastar', Icon: TbMinus },
    { action: 'in', label: 'Aproximar', Icon: TbPlus },
    { action: 'reset', label: 'Restaurar vista', Icon: TbRotate2 },
  ] as const;

  return (
    <div className={`absolute inset-0 isolate overflow-hidden bg-[radial-gradient(ellipse_at_48%_44%,#f8fafc,#e0e7f0)] dark:bg-[radial-gradient(ellipse_at_48%_44%,#30394e,#101522)] ${staticMode ? 'pointer-events-none' : 'z-10'}`}>
      <div
        ref={containerRef}
        role={staticMode ? undefined : 'group'}
        aria-label={staticMode ? undefined : 'Modelo 3D. Use as setas para girar e mais ou menos para ajustar o zoom.'}
        tabIndex={staticMode || status !== 'ready' ? undefined : 0}
        onKeyDown={staticMode ? undefined : handleKey}
        className={`absolute inset-0 outline-offset-[-3px] ${status === 'error' ? 'invisible' : ''} ${!staticMode ? 'cursor-grab active:cursor-grabbing' : ''}`}
      />
      {poster && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster} alt="" className="absolute inset-0 size-full object-contain" />
      )}
      {staticMode && status === 'loading' && <div className="absolute inset-0 grid place-items-center">{fallback}</div>}
      {status === 'loading' && !staticMode && (
        <div role="status" className="pointer-events-none absolute inset-0 grid place-content-center justify-items-center gap-2 bg-slate-50/65 text-xs font-medium text-slate-700 dark:bg-slate-950/35 dark:text-slate-200">
          <TbLoader2 aria-hidden="true" className="size-5 animate-spin" />
          Carregando modelo 3D…
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 grid place-items-center">
          {fallback}
          {!staticMode && (
            <p role="status" className="absolute inset-x-2 bottom-2 flex items-center justify-center gap-1 rounded-md bg-slate-950/85 px-2 py-1 text-center text-xs text-white">
              <TbAlertCircle aria-hidden="true" className="size-3.5 shrink-0" />
              Prévia 3D indisponível
            </p>
          )}
        </div>
      )}
      {status === 'ready' && !staticMode && (
        <div role="group" aria-label="Controles 3D" className="pointer-events-none absolute inset-x-2 bottom-2 flex items-center justify-center">
          <div className="pointer-events-auto flex divide-x divide-slate-300/60 rounded-lg border border-slate-300/65 bg-white/90 text-slate-800 shadow-sm backdrop-blur dark:divide-slate-600 dark:border-slate-600 dark:bg-slate-900/90 dark:text-slate-100">
            {controls.map(({ action, label, Icon }) => (
              <button key={action} type="button" title={label} aria-label={label} onClick={() => runViewAction.current?.(action)} className="grid size-8 place-items-center first:rounded-l-lg last:rounded-r-lg hover:bg-slate-200 focus-visible:z-10 dark:hover:bg-slate-700">
                <Icon aria-hidden="true" className="size-4" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
