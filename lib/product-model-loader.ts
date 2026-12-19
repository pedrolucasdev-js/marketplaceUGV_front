import {
  Color,
  FileLoader,
  LoadingManager,
  SRGBColorSpace,
  TextureLoader,
  type Material,
  type Mesh,
  type Object3D,
  type Texture,
} from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js';
import { unzip } from 'three/addons/libs/fflate.module.js';
import { API_BASE_URL, resolveFileUrl, type Product3DFile } from './api';
import { buildModelVariants, buildTextureVariants, type TextureVariant } from './texture-variants';

const resourceFormat = /\.(?:mtl|bin|png|jpe?g|webp|gif|tga|bmp)$/i;
const emptyFiles: Product3DFile[] = [];
const modelFormats = ['glb', 'gltf', 'fbx', 'obj'];
const previewOrigin = 'https://archive-preview.invalid/';
const previewFileLimit = 100 * 1024 * 1024;

function unpackPreview(bytes: Uint8Array) {
  let total = 0;
  let count = 0;
  let exceedsLimits = false;
  return new Promise<Record<string, Uint8Array>>((resolve, reject) => {
    unzip(bytes, {
      filter: ({ name, originalSize, size }) => {
        total += originalSize;
        count++;
        if (count > 1000 || total > 2 * previewFileLimit || originalSize > previewFileLimit ||
            originalSize > Math.max(1024 * 1024, size * 200)) exceedsLimits = true;
        return !exceedsLimits && !name.endsWith('/') &&
          (modelFormats.includes(name.split('.').pop()?.toLowerCase() || '') || resourceFormat.test(name)) &&
          name.split('/').every(part => part && part !== '.' && part !== '..' && !/[\\:\x00-\x1f]/.test(part));
      },
    }, (error, data) => {
      if (exceedsLimits) reject(new Error('O ZIP ultrapassa os limites da prévia.'));
      else if (error) reject(new Error('Não foi possível ler o pacote ZIP.'));
      else resolve(data);
    });
  });
}

export interface ArchiveOptions {
  /** Caminho, dentro do ZIP, do modelo a exibir. Sem ele, usa o primeiro da lista. */
  entry?: string;
  /** Recebe todos os modelos que o ZIP contém, na ordem em que são oferecidos. */
  onEntries?: (entries: string[]) => void;
  /**
   * Recebe as texturas de cor alternativas do pacote (duas ou mais). As imagens
   * ficam disponíveis até `release` ser chamado.
   */
  onTextureVariants?: (variants: TextureVariant[], info: TextureVariantsInfo) => void;
}

export interface TextureVariantsInfo {
  /** Variação em uso ao abrir o modelo, quando ela faz parte da lista. */
  activeId?: string;
  /** GLB/GLTF não invertem o eixo V da textura; FBX e OBJ sim. */
  flipY: boolean;
  /** Libera as imagens das variações. Chame ao fechar o visualizador. */
  release: () => void;
}

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/**
 * Lista os modelos de um ZIP na ordem de preferência: formato (GLB primeiro),
 * depois pastas mais rasas e nome em ordem natural. Pastas de sistema ficam de fora.
 */
export function archiveModels(names: readonly string[]) {
  const rank = (name: string) => modelFormats.indexOf(name.split('.').pop()?.toLowerCase() || '');
  return names
    .filter(name => rank(name) >= 0 && !name.split('/').some(part => part === '__MACOSX' || part.startsWith('.')))
    .sort((a, b) =>
      rank(a) - rank(b) ||
      a.split('/').length - b.split('/').length ||
      collator.compare(a, b));
}

/** Nome curto para exibir um modelo do ZIP (sem pastas e sem extensão). */
export function archiveModelLabel(entry: string) {
  return entry.split('/').pop()!.replace(/\.[^.]+$/, '');
}

const imageFormat = /\.(?:png|jpe?g|webp|tga|bmp)$/i;
const textureSuffixes = [
  'alb', 'albedo', 'basecolor', 'base_color', 'diffuse', 'diff', 'color', 'col', 'tex', 'texture', 'd', '',
];

/**
 * Procura a textura de um modelo pelo nome: para "gato.fbx", aceita gato_ALB.png,
 * gato_albedo.png, gato-diffuse.jpg, gato.png etc. Se o pacote tiver uma única
 * imagem, ela é usada. Recebe os nomes de arquivo já em minúsculas.
 */
export function guessModelTexture(model: string, images: readonly string[]) {
  const base = archiveModelLabel(model).toLowerCase();
  const stem = (name: string) => name.replace(/\.[^.]+$/, '');
  const textures = images.filter(name => imageFormat.test(name));
  for (const suffix of textureSuffixes) {
    const found = textures.find(name => {
      const value = stem(name);
      return suffix ? value === `${base}_${suffix}` || value === `${base}-${suffix}` || value === `${base} ${suffix}` : value === base;
    });
    if (found) return found;
  }
  return textures.length === 1 ? textures[0] : undefined;
}

function hasTexture(material: Material) {
  return Boolean((material as Material & { map?: Texture | null }).map);
}

export function modelAttachments(value: Product3DFile[] | string | null | undefined) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return emptyFiles;
  try {
    const files: unknown = JSON.parse(value);
    return Array.isArray(files) ? files as Product3DFile[] : emptyFiles;
  } catch {
    return emptyFiles;
  }
}

function resourceName(path: string) {
  const basename = path.replaceAll('\\', '/').split(/[?#]/, 1)[0].split('/').pop() || '';
  try {
    return decodeURIComponent(basename);
  } catch {
    return basename;
  }
}

function fbxAxisSetting(bytes: ArrayBuffer, name: string): number | undefined {
  const data = new Uint8Array(bytes);
  const view = new DataView(bytes);
  const binary = new TextDecoder('latin1').decode(data.subarray(0, 21)) === 'Kaydara FBX Binary  \0';
  if (!binary) {
    const match = new TextDecoder().decode(data).match(new RegExp(`"${name}"\\s*,\\s*"int"\\s*,\\s*"Integer"\\s*,\\s*"[^"]*"\\s*,\\s*(-?\\d+)`));
    return match ? Number(match[1]) : undefined;
  }
  // Propriedade binária: 'S' + tamanho + nome, três strings de tipo e o valor 'I'.
  const key = new TextEncoder().encode(name);
  const pattern = new Uint8Array(5 + key.length);
  pattern[0] = 0x53;
  new DataView(pattern.buffer).setUint32(1, key.length, true);
  pattern.set(key, 5);
  outer: for (let start = 0; start <= data.length - pattern.length; start++) {
    for (let k = 0; k < pattern.length; k++) if (data[start + k] !== pattern[k]) continue outer;
    let offset = start + pattern.length;
    for (let field = 0; field < 4 && offset + 5 <= data.length; field++) {
      const type = data[offset++];
      if (type === 0x53) offset += 4 + view.getUint32(offset, true);
      else if (type === 0x49) return view.getInt32(offset, true);
      else return undefined;
    }
    return undefined;
  }
  return undefined;
}

/** Y para cima com a frente em -Z e o X invertido: o modelo está girado 180° no eixo Y. */
export function fbxFrontIsReversed(bytes: ArrayBuffer) {
  return (fbxAxisSetting(bytes, 'UpAxis') ?? 1) === 1 &&
    (fbxAxisSetting(bytes, 'UpAxisSign') ?? 1) === 1 &&
    fbxAxisSetting(bytes, 'FrontAxis') === 2 &&
    fbxAxisSetting(bytes, 'FrontAxisSign') === -1 &&
    fbxAxisSetting(bytes, 'CoordAxisSign') === -1;
}

/**
 * Malhas com UV mas sem textura (FBX exportado sem "Embed Textures", OBJ sem MTL)
 * recebem a textura encontrada pelo nome do modelo.
 */
function applyFallbackTexture(object: Object3D, source: string, manager: LoadingManager) {
  const meshes: Mesh[] = [];
  object.traverse(child => {
    const mesh = child as Mesh;
    if (!mesh.isMesh || !mesh.geometry.getAttribute('uv')) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (materials.some(material => material && !hasTexture(material))) meshes.push(mesh);
  });
  if (!meshes.length) return;
  const loader = (manager.getHandler(source) as TextureLoader | null) ?? new TextureLoader(manager);
  const texture = loader.load(source);
  texture.colorSpace = SRGBColorSpace;
  for (const mesh of meshes) {
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (!material || hasTexture(material) || !('map' in material)) continue;
      Object.assign(material, { map: texture });
      // A cor do material multiplica a textura; o cinza padrão do exportador a escurece.
      (material as Material & { color?: Color }).color?.set(0xffffff);
      material.needsUpdate = true;
    }
  }
}

export async function loadProductModel(
  url: string,
  format: string,
  files: readonly Product3DFile[] = emptyFiles,
  onProgress?: (event: ProgressEvent) => void,
  productId?: number,
  archiveOptions: ArchiveOptions = {},
): Promise<Object3D> {
  let model = new URL(resolveFileUrl(url), window.location.href).href;
  const archive = format === 'zip';
  const resources = new Map<string, string[]>();
  function addResource(name: string, resource: string) {
    name = name.toLowerCase();
    const paths = resources.get(name) ?? [];
    if (!paths.includes(resource)) resources.set(name, [...paths, resource]);
  }
  for (const file of files) {
    if (!file?.filename || !file.url || !resourceFormat.test(file.filename)) continue;
    addResource(file.filename, new URL(resolveFileUrl(file.url), window.location.href).href);
  }

  const local = new Map<string, string>();
  const keptBlobs = new Set<string>();
  let packageModels: string[] = [];
  let selectedEntry: string | undefined;
  const auth = window.localStorage.getItem('ugc_auth_token');
  async function fetchPreview(source: string) {
    const original = new URL(source);
    if (!/^\/uploads\/models\/[\w.-]+$/.test(original.pathname)) return undefined;
    const preview = new URL(API_BASE_URL + '/api/upload/model-preview/' + encodeURIComponent(resourceName(source)));
    if (productId) preview.searchParams.set('productId', String(productId));
    const response = await fetch(preview, {
      headers: auth ? { Authorization: 'Bearer ' + auth } : {},
      cache: 'no-store',
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) throw new Error('Não foi possível abrir ' + resourceName(source) + ' para prévia.');
    return response;
  }
  async function loadPrivateFile(source: string) {
    const response = await fetchPreview(source);
    if (response) local.set(source, URL.createObjectURL(await response.blob()));
  }
  try {
    if (archive) {
      const response = await fetchPreview(model);
      if (!response) throw new Error('Envie o ZIP pelo cadastro de produtos para gerar a miniatura.');
      if (Number(response.headers.get('content-length')) > previewFileLimit) {
        await response.body?.cancel();
        throw new Error('A prévia aceita ZIPs de até 100 MB. Use uma imagem de capa para pacotes maiores.');
      }
      const blob = await response.blob();
      if (blob.size > previewFileLimit) throw new Error('A prévia aceita ZIPs de até 100 MB. Use uma imagem de capa para pacotes maiores.');
      const entries = await unpackPreview(new Uint8Array(await blob.arrayBuffer()));
      const names = Object.keys(entries);
      const candidates = archiveModels(names);
      archiveOptions.onEntries?.(candidates);
      const selected = archiveOptions.entry && candidates.includes(archiveOptions.entry)
        ? archiveOptions.entry
        : candidates[0];
      if (!selected) throw new Error('O ZIP precisa conter um modelo GLB, GLTF, FBX ou OBJ para gerar a miniatura.');
      packageModels = candidates;
      selectedEntry = selected;
      const entryUrl = (name: string) => previewOrigin + name.split('/').map(encodeURIComponent).join('/');
      model = entryUrl(selected);
      format = selected.split('.').pop()!.toLowerCase();
      resources.clear();
      for (const name of names) {
        if (name !== selected && !resourceFormat.test(name)) continue;
        const resource = entryUrl(name);
        local.set(resource, URL.createObjectURL(new Blob([Uint8Array.from(entries[name])])));
        if (name !== selected) addResource(resourceName(name), resource);
      }
    } else {
      await loadPrivateFile(model);
      const assets = [...new Set([...resources.values()].flat())].filter(source => source !== model);
      await Promise.allSettled(assets.map(loadPrivateFile));
    }

    const directory = new URL('.', model).href;
    const textureName = guessModelTexture(resourceName(model), [...resources.keys()]);
    const textureSources = textureName ? resources.get(textureName) : undefined;
    const fallbackTexture = textureSources?.length === 1 ? textureSources[0] : undefined;
    let resourceError: Error | undefined;
    const manager = new LoadingManager();
    const resourcesLoaded = new Promise<void>(resolve => { manager.onLoad = resolve; });
    manager.onError = path => {
      resourceError ??= new Error(`Não foi possível carregar ${resourceName(path) || 'um arquivo do modelo'}.`);
    };
    manager.setURLModifier(path => {
      if (path === model || /^(?:blob:|data:)/i.test(path)) return local.get(path) ?? path;
      const resolved = URL.parse(path, directory)?.href;
      if (resolved && local.has(resolved)) return local.get(resolved)!;
      const name = resourceName(path);
      const candidates = resources.get(name.toLowerCase());
      if (candidates?.length === 1) return local.get(candidates[0]) ?? candidates[0];
      if (!archive && !candidates && resourceFormat.test(name) && resolved === directory + encodeURIComponent(name)) {
        // Produtos antigos podem ter dependências publicadas ao lado do arquivo principal.
        return directory + encodeURIComponent(name);
      }
      if (!candidates && imageFormat.test(name) && fallbackTexture) {
        // O modelo aponta para uma imagem que não veio no pacote: usa a textura achada pelo nome.
        return local.get(fallbackTexture) ?? fallbackTexture;
      }
      resourceError ??= new Error(candidates
        ? `Há mais de um anexo chamado ${name}. Renomeie os arquivos e atualize a referência no modelo.`
        : `Anexe o arquivo ${name || 'referenciado pelo modelo'} ou exporte um GLB com as texturas incorporadas.`);
      return 'data:application/octet-stream,';
    });
    manager.addHandler(/\.tga$/i, new TGALoader(manager));

    // FBX e OBJ podem terminar de montar a malha antes de as texturas carregarem.
    manager.itemStart(model);
    let object: Object3D;
    try {
      if (format === 'glb' || format === 'gltf') {
        object = (await new GLTFLoader(manager).loadAsync(model, onProgress)).scene;
      } else if (format === 'fbx') {
        const bytes = await new FileLoader(manager).setResponseType('arraybuffer').loadAsync(model, onProgress) as ArrayBuffer;
        object = new FBXLoader(manager).parse(bytes, directory);
        // O three.js só corrige FBX com Z para cima; a frente invertida (comum em
        // acessórios do Roblox exportados do Blender) faria o modelo abrir de costas.
        if (fbxFrontIsReversed(bytes)) object.rotateY(Math.PI);
      } else if (format === 'obj') {
        const filesLoader = new FileLoader(manager);
        const source = String(await filesLoader.loadAsync(model, onProgress));
        const libraries = Array.from(source.matchAll(/^\s*mtllib[ \t]+([^\r\n]+)$/gm), match => match[1].trim());
        const loader = new OBJLoader(manager);
        if (libraries.length) {
          const materials = await Promise.all(libraries.map(file => filesLoader.loadAsync(directory + file)));
          const materialBase = libraries.length === 1
            ? new URL('.', directory + libraries[0]).href
            : directory;
          loader.setMaterials(new MTLLoader(manager).parse(materials.join('\n'), materialBase));
        }
        object = loader.parse(source);
      } else {
        throw new Error('Este formato precisa de uma imagem de prévia.');
      }
      if (fallbackTexture) applyFallbackTexture(object, fallbackTexture, manager);
    } catch (error) {
      throw resourceError ?? error;
    } finally {
      manager.itemEnd(model);
    }

    await resourcesLoaded;
    if (resourceError) throw resourceError;
    if (!object.getObjectByProperty('isMesh', true)) {
      throw new Error('O arquivo não tem uma malha para renderizar. Envie uma imagem de prévia ou um GLB do personagem.');
    }

    if (archiveOptions.onTextureVariants) {
      const imageNames = [...resources.keys()];
      const urlOf = (name: string) => {
        const sources = resources.get(name);
        return sources?.length === 1 ? local.get(sources[0]) ?? sources[0] : undefined;
      };
      // Itens do pacote: cada modelo com a textura casada pelo nome.
      const models = packageModels.map(entry => ({ entry, texture: guessModelTexture(resourceName(entry), imageNames) }));
      const ownTextures = new Set(models.length > 1 ? models.map(model => model.texture).filter(Boolean) : []);
      const modelVariants = buildModelVariants(models, urlOf);
      if (selectedEntry && modelVariants.length && textureName && !modelVariants.some(v => v.id === selectedEntry)) {
        // O modelo aberto precisa aparecer na lista para ficar marcado.
        const url = urlOf(textureName);
        if (url) modelVariants.unshift({ id: selectedEntry, label: archiveModelLabel(selectedEntry), url, entry: selectedEntry });
      }
      // Texturas soltas: imagens de cor que não pertencem a outro modelo do pacote.
      const looseTextures = buildTextureVariants(
        imageNames.filter(name => !ownTextures.has(name) || (!modelVariants.length && name === textureName)),
        urlOf,
        resourceName(model),
      );
      const variants = [...modelVariants, ...looseTextures];
      if (variants.length > 1) {
        // As imagens das variações continuam abertas até o visualizador liberá-las.
        const kept = variants.map(variant => variant.url).filter(url => url.startsWith('blob:'));
        for (const url of kept) keptBlobs.add(url);
        const activeId = modelVariants.length
          ? selectedEntry
          : textureName && looseTextures.some(variant => variant.id === textureName) ? textureName : undefined;
        archiveOptions.onTextureVariants(variants, {
          activeId,
          flipY: format !== 'glb' && format !== 'gltf',
          release: () => kept.forEach(url => URL.revokeObjectURL(url)),
        });
      }
    }
    return object;
  } finally {
    for (const blob of local.values()) if (!keptBlobs.has(blob)) URL.revokeObjectURL(blob);
  }
}
