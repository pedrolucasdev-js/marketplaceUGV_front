import { Color, SRGBColorSpace, TextureLoader, type Material, type Mesh, type Object3D, type Texture } from 'three';

/**
 * Variações que o cliente escolhe no visualizador 3D:
 * - textura solta: várias texturas de cor com o mesmo UV para um modelo só
 *   (ex.: mochila_ALB.png, mochila_rosa_ALB.png); é aplicada sem recarregar;
 * - item do pacote: ZIP com vários modelos, cada um com a sua textura
 *   (ex.: mochila_gatinho.fbx + mochila_gatinho_ALB.png); troca o modelo inteiro.
 */
export interface TextureVariant {
  /** Identificador: nome da imagem em minúsculas ou caminho do modelo no ZIP. */
  id: string;
  /** Nome curto para exibir (ex.: "Gatinho"). */
  label: string;
  /** Endereço da imagem (miniatura e textura), válido enquanto o visualizador estiver aberto. */
  url: string;
  /** Caminho do modelo no ZIP, quando a variação é outro item do pacote. */
  entry?: string;
}

const imageFormat = /\.(?:png|jpe?g|webp|bmp)$/i;
/** Sufixos de mapa de cor (albedo/difusa). */
const colorSuffix = /[_\- ](?:alb|albedo|basecolor|base_color|diffuse|diff|color|col)$/i;
/** Sufixos de mapas que não são de cor e nunca viram variação. */
const nonColorSuffix =
  /[_\- ](?:n|nrm|nor|normal|normals|r|rgh|rough|roughness|m|mtl|metal|metallic|metalness|ao|occlusion|orm|arm|spec|specular|gloss|h|height|disp|displacement|bump|e|emissive|emission|mask|opacity|alpha)$/i;

const stem = (name: string) => name.replace(/\.[^.]+$/, '');

/**
 * Escolhe, entre as imagens do pacote, as que são texturas de cor alternativas:
 * com sufixo de cor (_ALB, _diffuse...) ou com nome começando pelo do modelo
 * (mochila.png, mochila_rosa.png). Fotos de divulgação ficam de fora.
 * Recebe nomes de arquivo (sem pastas). Só há variações com duas ou mais.
 */
export function pickTextureVariantNames(images: readonly string[], modelName?: string) {
  const base = modelName ? stem(modelName.split('/').pop()!).toLowerCase() : undefined;
  const chosen = images.filter(name => {
    const value = stem(name);
    if (!imageFormat.test(name) || nonColorSuffix.test(value)) return false;
    return colorSuffix.test(value) || Boolean(base && value.toLowerCase().startsWith(base));
  });
  return chosen.length >= 2 ? chosen : [];
}

const collator = new Intl.Collator('pt-BR', { numeric: true, sensitivity: 'base' });

/**
 * Gera nomes curtos removendo extensão, sufixo de cor e as palavras comuns a
 * todas as variações: "mochila_gatinho_ALB.png" vira "Gatinho".
 */
export function textureVariantLabels(names: readonly string[]) {
  const words = names.map(name =>
    stem(name).replace(colorSuffix, '').split(/[_\-\s.]+/).filter(Boolean).map(word => word.toLowerCase()));
  const common = words.length > 1
    ? words[0].filter(word => words.every(list => list.includes(word)))
    : [];
  return words.map((list, index) => {
    const own = list.filter(word => !common.includes(word));
    const text = (own.length ? own : list).join(' ') || stem(names[index]);
    return text.charAt(0).toUpperCase() + text.slice(1);
  });
}

/** Monta a lista de variações a partir dos nomes e de onde cada imagem pode ser lida. */
export function buildTextureVariants(
  names: readonly string[],
  urlOf: (name: string) => string | undefined,
  modelName?: string,
) {
  const picked = pickTextureVariantNames(names, modelName);
  const labels = textureVariantLabels(picked);
  return picked
    .map((name, index): TextureVariant | undefined => {
      const url = urlOf(name);
      return url ? { id: name.toLowerCase(), label: labels[index], url } : undefined;
    })
    .filter((variant): variant is TextureVariant => Boolean(variant))
    .sort((a, b) => collator.compare(a.label, b.label));
}

/**
 * Um item do pacote por modelo que tem textura própria. Recebe os modelos do ZIP
 * (caminhos), a textura casada com cada um e de onde ler cada imagem.
 */
export function buildModelVariants(
  models: readonly { entry: string; texture?: string }[],
  urlOf: (texture: string) => string | undefined,
) {
  const paired = models.filter(model => model.texture && urlOf(model.texture));
  if (paired.length < 2) return [];
  const labels = textureVariantLabels(paired.map(model => model.entry.split('/').pop()!));
  return paired.map((model, index): TextureVariant => ({
    id: model.entry,
    label: labels[index],
    url: urlOf(model.texture!)!,
    entry: model.entry,
  }));
}

type MappedMaterial = Material & { map?: Texture | null; color?: Color };

/** Estado original de cada material, para voltar à textura do arquivo. */
const originals = new WeakMap<Material, { map: Texture | null; color?: Color }>();
const loader = new TextureLoader();

function texturedMaterials(object: Object3D) {
  const materials = new Set<MappedMaterial>();
  object.traverse(child => {
    const mesh = child as Mesh;
    if (!mesh.isMesh || !mesh.geometry.getAttribute('uv')) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      if (material && 'map' in material) materials.add(material as MappedMaterial);
    }
  });
  return materials;
}

/**
 * Aplica uma variação no objeto (ou restaura a textura original com `null`).
 * GLB/GLTF usam UV sem inversão vertical; FBX e OBJ usam a convenção padrão.
 */
export async function applyTextureVariant(
  object: Object3D,
  variant: TextureVariant | null,
  options: { flipY: boolean },
) {
  const materials = texturedMaterials(object);
  for (const material of materials) {
    if (!originals.has(material)) originals.set(material, { map: material.map ?? null, color: material.color?.clone() });
  }

  if (!variant) {
    for (const material of materials) {
      const original = originals.get(material)!;
      material.map = original.map;
      if (original.color) material.color?.copy(original.color);
      material.needsUpdate = true;
    }
    return;
  }

  const texture = await loader.loadAsync(variant.url);
  texture.colorSpace = SRGBColorSpace;
  texture.flipY = options.flipY;
  texture.needsUpdate = true;
  for (const material of materials) {
    const previous = material.map;
    material.map = texture;
    // A cor do material multiplica a textura; o cinza do exportador a escureceria.
    material.color?.set(0xffffff);
    material.needsUpdate = true;
    if (previous && previous !== texture && previous !== originals.get(material)?.map) previous.dispose();
  }
}
