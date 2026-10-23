'use client';

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { resolveFileUrl } from './api';

export interface ThumbnailGenerationOptions {
  size?: number;
  cameraPosition?: { x: number; y: number; z: number };
}

/**
 * Verifica se a extensão/formato 3D é diretamente renderizável via Three.js no navegador
 */
export function isFormatRenderable3D(format?: string | null): boolean {
  if (!format) return false;
  const clean = format.toLowerCase().replace('.', '').trim();
  return ['glb', 'gltf', 'obj', 'fbx'].includes(clean);
}

/**
 * Cria uma thumbnail gráfica elegante para arquivos 3D do Roblox Studio (.rbxm, .rbxmx)
 * que não possuem renderizador WebGL no navegador.
 */
function generateRobloxAssetThumbnailCanvas(size: number, formatLabel: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Fundo com gradiente suave estilo marketplace moderno
  const bgGrad = ctx.createLinearGradient(0, 0, size, size);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(1, '#020617');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, size, size);

  // Efeito de iluminação radial no centro
  const radial = ctx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size * 0.45);
  radial.addColorStop(0, 'rgba(0, 162, 255, 0.22)');
  radial.addColorStop(1, 'rgba(0, 162, 255, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  // Desenho de um cubo isométrico 3D (estilo Roblox)
  const cx = size / 2;
  const cy = size * 0.46;
  const r = size * 0.24;

  // Top Face
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r * 0.866, cy - r * 0.5);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx - r * 0.866, cy - r * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#38bdf8';
  ctx.fill();

  // Left Face
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.866, cy - r * 0.5);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r * 0.866, cy + r * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#0284c7';
  ctx.fill();

  // Right Face
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.866, cy - r * 0.5);
  ctx.lineTo(cx, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx + r * 0.866, cy + r * 0.5);
  ctx.closePath();
  ctx.fillStyle = '#0369a1';
  ctx.fill();

  // Linhas de contorno
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.lineWidth = Math.max(2, size * 0.006);
  ctx.stroke();

  // Texto de identificação
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(size * 0.065)}px sans-serif`;
  ctx.fillText('ROBLOX 3D ASSET', cx, size * 0.82);

  ctx.fillStyle = '#38bdf8';
  ctx.font = `600 ${Math.round(size * 0.045)}px sans-serif`;
  ctx.fillText(`.${formatLabel.toUpperCase() || 'RBXM'} • STUDIO`, cx, size * 0.89);

  return canvas;
}

/**
 * Renderiza um modelo 3D (.glb, .gltf, .obj, .fbx) em um canvas off-screen
 * no ângulo isométrico 3D clássico do marketplace do Roblox e exporta como PNG Blob.
 * Caso seja um formato exclusivo do Roblox Studio (.rbxm, .rbxmx), exporta thumbnail gráfica estúdio.
 */
export async function generate3DThumbnailBlob(
  modelUrl: string,
  format?: string | null,
  options: ThumbnailGenerationOptions = {}
): Promise<Blob> {
  const { size = 512, cameraPosition } = options;
  const resolvedUrl = resolveFileUrl(modelUrl);

  const effectiveFormat = (
    format ||
    modelUrl.split('.').pop() ||
    ''
  ).toLowerCase().replace('.', '').trim();

  // Se for um formato que não roda nativo no navegador (como .rbxm), gera uma thumbnail de badge 3D estilizada
  if (!isFormatRenderable3D(effectiveFormat)) {
    return new Promise((resolve, reject) => {
      try {
        const canvas = generateRobloxAssetThumbnailCanvas(size, effectiveFormat);
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Falha ao gerar miniatura para asset Roblox'));
        }, 'image/png');
      } catch (err) {
        reject(err);
      }
    });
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

    // 3. Câmera Isométrica estilo Roblox (ângulo 3/4 perfeitamente nivelado)
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    const camPos = cameraPosition || { x: 1.4, y: 0.45, z: 2.4 };
    camera.position.set(camPos.x, camPos.y, camPos.z);
    camera.lookAt(0, 0, 0);

    // 4. Iluminação de Estúdio Roblox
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

    const cleanup = () => {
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

    // 6. Carrega o formato adequado
    if (effectiveFormat === 'glb' || effectiveFormat === 'gltf') {
      const loader = new GLTFLoader();
      loader.load(
        resolvedUrl,
        (gltf) => handleLoaded(gltf.scene),
        undefined,
        () => {
          cleanup();
          reject(new Error('Erro ao carregar modelo GLB/GLTF para renderizar thumbnail.'));
        }
      );
    } else if (effectiveFormat === 'obj') {
      const loader = new OBJLoader();
      loader.load(
        resolvedUrl,
        (obj) => handleLoaded(obj),
        undefined,
        () => {
          cleanup();
          reject(new Error('Erro ao carregar malha OBJ para renderizar thumbnail.'));
        }
      );
    } else if (effectiveFormat === 'fbx') {
      const loader = new FBXLoader();
      loader.load(
        resolvedUrl,
        (fbx) => handleLoaded(fbx),
        undefined,
        () => {
          cleanup();
          reject(new Error('Erro ao carregar modelo FBX para renderizar thumbnail.'));
        }
      );
    } else {
      cleanup();
      reject(new Error(`Formato .${effectiveFormat.toUpperCase()} não suportado.`));
    }
  });
}
