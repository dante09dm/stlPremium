import { FILAMENT_COLORS } from '@/components/common/ModelViewer';
import firebase from '@/services/firebase';

const CATALOG_FILE = 'catalogo.json';

/**
 * Sube de una sola vez una carpeta con catalogo.json, portadas, GLB y STL.
 * Los productos cuyo nombre ya existe se saltean, así se puede reintentar sin duplicar.
 */
const importCatalog = async (fileList, onProgress) => {
  const files = new Map(Array.from(fileList).map((f) => [f.name, f]));
  const catalogFile = files.get(CATALOG_FILE);
  if (!catalogFile) throw new Error(`La carpeta no tiene ${CATALOG_FILE}`);

  const catalog = JSON.parse(await catalogFile.text());
  const missing = catalog
    .flatMap((p) => [p.preview, ...p.models.flatMap((m) => [m.glb, ...m.stl])])
    .filter((name) => !files.has(name));
  if (missing.length) throw new Error(`Faltan archivos: ${missing.join(', ')}`);

  const added = [];
  let skipped = 0;

  // De a uno, para no saturar la conexión con archivos pesados
  for (let i = 0; i < catalog.length; i += 1) {
    const item = catalog[i];
    onProgress(i + 1, catalog.length, item.name);
    // eslint-disable-next-line no-await-in-loop
    if (await firebase.productNameExists(item.name)) {
      skipped += 1;
    } else {
      const id = firebase.generateKey();
      const base = `products/${id}`;
      const upload = (path, name) => firebase.storeFile(`${base}/${path}`, files.get(name));
      // eslint-disable-next-line no-await-in-loop
      const [previewImageURL, models] = await Promise.all([
        upload('preview.jpg', item.preview),
        Promise.all(item.models.map(async (m, j) => ({
          name: m.name,
          glbURL: await upload(`models/${j}/preview.glb`, m.glb),
          stlURLs: await Promise.all(m.stl.map((s, k) => upload(`models/${j}/stl_${k}.stl`, s)))
        })))
      ]);
      const product = {
        name: item.name,
        category: item.category,
        price: item.price,
        description: item.description,
        previewImageURL,
        models,
        availableColors: FILAMENT_COLORS,
        isFeatured: Boolean(item.isFeatured),
        isRecommended: Boolean(item.isRecommended),
        dateAdded: Date.now()
      };
      // eslint-disable-next-line no-await-in-loop
      await firebase.addProduct(id, product);
      added.push({ id, ...product });
    }
  }

  return { added, skipped };
};

export default importCatalog;
