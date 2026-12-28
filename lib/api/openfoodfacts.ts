// OpenFoodFacts API integration for nutrition data
// Free API, no key required

export interface FoodProduct {
  code: string;
  product_name: string;
  brands?: string | string[]; // text from a barcode lookup, a list from search
  categories?: string | string[];
  image_url?: string;
  nutriments: {
    'energy-kcal_100g'?: number;
    proteins_100g?: number;
    carbohydrates_100g?: number;
    fat_100g?: number;
    fiber_100g?: number;
    sugars_100g?: number;
    sodium_100g?: number;
    salt_100g?: number;
    caffeine_100g?: number;
  };
  allergens?: string;
  allergens_tags?: string[];
  serving_size?: string;
  quantity?: string;
}

export interface SearchResult {
  products: FoodProduct[];
  count: number;
  page: number;
  page_count: number;
  page_size: number;
}

const PRODUCT_URL = 'https://world.openfoodfacts.org/api/v2/product';
const SEARCH_URL = 'https://search.openfoodfacts.org/search';
const FIELDS = 'code,product_name,brands,categories,image_url,nutriments,allergens,allergens_tags,serving_size,quantity';
// Open Food Facts asks every app to say who it is.
const HEADERS = { 'User-Agent': 'LifeScore/1.0' };

/** Both APIs may prefix values with a language code, such as "xx:Chiquita". */
function asText(value: string | string[] | undefined): string {
  return [value ?? []].flat().join(', ').replace(/(^|, ?|,)[a-z]{2}:/g, '$1');
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Anyone can edit this database. A missing or impossible amount means "not known", never 0. */
const known = (grams: number | undefined, most: number): number | null =>
  (typeof grams === 'number' && grams >= 0 && grams <= most ? grams : null);
const roundKnown = (n: number | null) => (n === null ? null : round1(n));
const inMg = (grams: number | null) => (grams === null ? null : Math.round(grams * 1000));

/** Salt is about 40% sodium. Some labels only give the salt. */
const sodiumOf = ({ sodium_100g, salt_100g }: FoodProduct['nutriments']) =>
  inMg(known(sodium_100g ?? (salt_100g === undefined ? undefined : salt_100g / 2.5), 40));

export class OpenFoodFactsAPI {
  // Search for foods by name
  static async searchFoods(query: string, page = 1, pageSize = 20): Promise<SearchResult> {
    const params = new URLSearchParams({ q: query, page: String(page), page_size: String(pageSize), fields: FIELDS });
    const response = await fetch(`${SEARCH_URL}?${params}`, { headers: HEADERS, signal: AbortSignal.timeout(15_000) });
    if (!response.ok) throw new Error(`Food search failed with status ${response.status}`);
    const { hits, ...rest } = await response.json();
    return { ...rest, products: hits ?? [] };
  }

  // Get product by barcode
  static async getProductByBarcode(barcode: string): Promise<FoodProduct | null> {
    const response = await fetch(`${PRODUCT_URL}/${encodeURIComponent(barcode)}.json?fields=${FIELDS}`, { headers: HEADERS, signal: AbortSignal.timeout(15_000) });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Barcode lookup failed with status ${response.status}`);
    const data = await response.json();
    return data.status === 1 && data.product ? data.product : null;
  }

  // Check for allergens
  static checkAllergens(product: FoodProduct, userAllergies: string[]): string[] {
    const foundAllergens: string[] = [];
    
    if (!product.allergens_tags || userAllergies.length === 0) {
      return foundAllergens;
    }

    // Map common allergen names to OpenFoodFacts tags
    const allergenMap: Record<string, string[]> = {
      dairy: ['en:milk'],
      eggs: ['en:eggs'],
      nuts: ['en:nuts', 'en:tree-nuts'],
      peanuts: ['en:peanuts'],
      shellfish: ['en:crustaceans', 'en:molluscs'],
      fish: ['en:fish'],
      soy: ['en:soybeans'],
      gluten: ['en:gluten'],
      sesame: ['en:sesame-seeds'],
    };

    userAllergies.forEach(allergy => {
      const tags = allergenMap[allergy.toLowerCase()] || [allergy.toLowerCase()];
      
      tags.forEach(tag => {
        if (product.allergens_tags?.some(productTag => 
          productTag.toLowerCase().includes(tag.toLowerCase())
        )) {
          if (!foundAllergens.includes(allergy)) {
            foundAllergens.push(allergy);
          }
        }
      });
    });

    return foundAllergens;
  }

  // Get suggested serving size in grams
  static getSuggestedServingSize(product: FoodProduct): number {
    // Try to parse serving size from product
    if (product.serving_size) {
      const match = product.serving_size.match(/(\d+)\s*g/i);
      if (match) {
        return parseInt(match[1]);
      }
    }

    // Default serving sizes by category
    const categories = asText(product.categories).toLowerCase();
    
    if (categories.includes('fruit')) return 150;
    if (categories.includes('vegetable')) return 100;
    if (categories.includes('meat')) return 100;
    if (categories.includes('fish')) return 100;
    if (categories.includes('dairy')) return 200;
    if (categories.includes('bread')) return 30;
    if (categories.includes('cereal')) return 40;
    if (categories.includes('pasta')) return 80;
    if (categories.includes('rice')) return 80;
    if (categories.includes('snack')) return 30;
    if (categories.includes('beverage')) return 250;
    
    // Default
    return 100;
  }

  // Format product for display
  static formatProduct(product: FoodProduct) {
    return {
      id: product.code,
      name: product.product_name || 'Unknown Product',
      brand: asText(product.brands),
      image: product.image_url || '',
      category: asText(product.categories).split(',')[0],
      nutrition: {
        calories: Math.round(product.nutriments['energy-kcal_100g'] || 0),
        protein: round1(product.nutriments.proteins_100g || 0),
        carbs: round1(product.nutriments.carbohydrates_100g || 0),
        fat: round1(product.nutriments.fat_100g || 0),
        fiber: roundKnown(known(product.nutriments.fiber_100g, 100)),
        sugar: roundKnown(known(product.nutriments.sugars_100g, 100)),
        sodium: sodiumOf(product.nutriments), // mg
        caffeine: inMg(known(product.nutriments.caffeine_100g, 10)), // mg
      },
      allergens: product.allergens_tags || [],
      servingSize: this.getSuggestedServingSize(product),
    };
  }
}

// Common serving sizes
export const SERVING_SIZES = [
  { label: '1 small (50g)', grams: 50 },
  { label: '1 medium (100g)', grams: 100 },
  { label: '1 large (150g)', grams: 150 },
  { label: '1 cup (200g)', grams: 200 },
  { label: '1 slice (30g)', grams: 30 },
  { label: '1 piece (25g)', grams: 25 },
  { label: '1 tablespoon (15g)', grams: 15 },
  { label: '1 teaspoon (5g)', grams: 5 },
];