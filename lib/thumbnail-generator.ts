'use client';

import * as THREE from 'three';
import type { Product3DFile } from './api';
import { loadProductModel } from './product-model-loader';

export interface ThumbnailGenerationOptions {
  files?: readonly Product3DFile[];
  productId?: number;
  size?: number;
  cameraPosition?: { x: number; y: number; z: number };
}

export function isFormatRenderable3D(format?: string | null): boolean {
  if (!format) return false;
  const clean = format.toLowerCase().replace('.', '').trim();
  return ['glb', 'gltf', 'obj', 'fbx'].includes(clean);
}

/** Formatos dos quais dá para gerar miniatura: os renderizáveis e ZIPs que contenham um deles. */
export function canGenerate3DThumbnail(format?: string | null): boolean {
  return isFormatRenderable3D(format) || format?.toLowerCase().replace('.', '').trim() === 'zip';
}

export async function generate3DThumbnailBlob(
  modelUrl: string,
  format?: string | null,
  options: ThumbnailGenerationOptions = {}
): Promise<Blob> {
  const { size = 512, cameraPosition, files, productId } = options;

  const effectiveFormat = (
    format ||
    modelUrl.split('.').pop() ||
    ''
  ).toLowerCase().replace('.', '').trim();

  if (!isFormatRenderable3D(effectiveFormat) && effectiveFormat !== 'zip') {
    throw new Error('Este formato requer uma imagem de capa. Para gerar a miniatura, envie um GLB, GLTF, FBX, OBJ ou um ZIP com um desses modelos.');
  }

  return new Promise((resolve, reject) => {
    // Timeout de segurança para não travar a UI caso o modelo demore muito
    const timeout = setTimeout(() => {
      cleanup();
      reject(new Error('Tempo limite excedido ao renderizar miniatura 3D.'));
    }, 25000);

    // 1. Off-screen canvas
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      clearTimeout(timeout);
      return reject(new Error('WebGL não disponível para renderização da thumbnail 3D.'));
    }

    renderer.setSize(size, size);
    renderer.setPixelRatio(1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;

    // 2. Cena
    const scene = new THREE.Scene();

    // 3. Câmera Isométrica de Estúdio (ângulo 3/4 perfeitamente nivelado)
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const camPos = cameraPosition || { x: 1.4, y: 0.45, z: 2.4 };
    camera.position.set(camPos.x, camPos.y, camPos.z);
    camera.lookAt(0, 0, 0);

    // 4. Iluminação de Estúdio Profissional
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x333344, 1.0);
    hemiLight.position.set(0, 15, 0);
    scene.add(hemiLight);

    // Luz principal de frente/topo
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.8);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    // Luz de preenchimento suave azulada (toque sutil de iluminação de catálogo)
    const fillLight = new THREE.DirectionalLight(0x00a2ff, 0.4);
    fillLight.position.set(-4, -1, -3);
    scene.add(fillLight);

    let finished = false;
    const cleanup = () => {
      finished = true;
      clearTimeout(timeout);
      renderer?.dispose();
      scene.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) {
          (c as THREE.Mesh).geometry?.dispose();
        }
      });
    };

    // 5. Callback ao carregar modelo
    const handleLoaded = (object: THREE.Object3D) => {
      if (finished) return;
      try {
        object.updateMatrixWorld(true);

        // Mede o bounding box preciso do modelo
        const box = new THREE.Box3().setFromObject(object);
        const center = new THREE.Vector3();
        box.getCenter(center);
        const objSize = new THREE.Vector3();
        box.getSize(objSize);

        // Centraliza no ponto zero exato
        object.position.x -= center.x;
        object.position.y -= center.y;
        object.position.z -= center.z;

        // Wrapper group garante enquadramento centralizado
        const wrapper = new THREE.Group();
        wrapper.add(object);

        const maxDim = Math.max(objSize.x, objSize.y, objSize.z);
        if (maxDim > 0) {
          const targetScale = 1.7 / maxDim;
          wrapper.scale.setScalar(targetScale);
        }

        object.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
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
        camera.lookAt(0, 0, 0);

        // Renderiza 1 frame de alta qualidade
        renderer!.render(scene, camera);

        // Exporta como PNG transparente
        canvas.toBlob(
          (blob) => {
            cleanup();
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Falha ao exportar imagem renderizada do modelo 3D.'));
            }
          },
          'image/png',
          0.95
        );
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    void loadProductModel(modelUrl, effectiveFormat, files, undefined, productId).then(handleLoaded, error => {
      cleanup();
      reject(error);
    });
  });
}
