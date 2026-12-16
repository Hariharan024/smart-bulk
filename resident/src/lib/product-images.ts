/**
 * Local product imagery.
 *
 * Every image is required with a literal path so Metro can resolve and bundle
 * it at build time (works on native and React Native Web). All 32 catalogue
 * products now have a local asset; the remote `imageUrl` fallback from the API
 * is preserved for any future product that does not.
 */

export type ProductImageSource = number | { uri: string };

/** Product name (exactly as seeded) -> statically bundled asset. */
const LOCAL_PRODUCT_IMAGES: Record<string, number> = {
  'Sona Masoori Rice': require('../../assets/products/sona-masoori-rice.webp'),
  'Whole Wheat Atta': require('../../assets/products/whole-wheat-atta.webp'),
  'Toor Dal': require('../../assets/products/toor-dal.webp'),
  'Sunflower Oil': require('../../assets/products/sunflower-oil.webp'),
  'Groundnut Oil': require('../../assets/products/groundnut-oil.webp'),
  Tomatoes: require('../../assets/products/tomatoes.webp'),
  Onions: require('../../assets/products/onions.webp'),
  Potatoes: require('../../assets/products/potatoes.webp'),
  Bananas: require('../../assets/products/bananas.webp'),
  Milk: require('../../assets/products/milk.webp'),
  Curd: require('../../assets/products/curd.webp'),
  Paneer: require('../../assets/products/paneer.webp'),
  Eggs: require('../../assets/products/eggs.webp'),
  'Biscuits Family Pack': require('../../assets/products/biscuits-family-pack.webp'),
  Mixture: require('../../assets/products/mixture.webp'),
  'Detergent Powder': require('../../assets/products/detergent-powder.webp'),
  'Dishwash Liquid': require('../../assets/products/dishwash-liquid.webp'),
  'Floor Cleaner': require('../../assets/products/floor-cleaner.webp'),
  'Bath Soap': require('../../assets/products/bath-soap.webp'),
  Toothpaste: require('../../assets/products/toothpaste.webp'),
  'Basmati Rice': require('../../assets/products/basmati-rice.webp'),
  'Chana Dal': require('../../assets/products/chana-dal.webp'),
  Maida: require('../../assets/products/maida.webp'),
  Carrots: require('../../assets/products/carrots.webp'),
  'Green Chillies': require('../../assets/products/green-chillies.webp'),
  Apples: require('../../assets/products/apples.webp'),
  Butter: require('../../assets/products/butter.webp'),
  Ghee: require('../../assets/products/ghee.webp'),
  'Instant Noodles': require('../../assets/products/instant-noodles.webp'),
  'Toilet Cleaner': require('../../assets/products/toilet-cleaner.webp'),
  Shampoo: require('../../assets/products/shampoo.webp'),
  Handwash: require('../../assets/products/handwash.webp'),
};

export function productImageSource(product: {
  name: string;
  imageUrl?: string | null;
}): ProductImageSource | null {
  const local = LOCAL_PRODUCT_IMAGES[product.name];
  if (local) return local;

  // Original remote mapping, preserved as the fallback for any future product
  // that does not yet have a local asset.
  return product.imageUrl ? { uri: product.imageUrl } : null;
}
