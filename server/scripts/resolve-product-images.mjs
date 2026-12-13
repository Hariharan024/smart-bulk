/**
 * Picks one topical Commons photo per product and writes
 * scripts/product-images.generated.json for the seed/backfill scripts.
 *
 * Strategy: Commons full-text search (relevance ranked), then prefer the first
 * result whose title contains the expected keyword(s), is reasonably sized and
 * has a card-friendly aspect ratio. Every chosen thumb is HEAD-checked.
 */

const PRODUCTS = [
  { name: "Apples", query: "red apples fruit", tokens: [["apple"]] },
  { name: "Bananas", query: "bananas bunch", tokens: [["banana"]] },
  { name: "Basmati Rice", query: "basmati rice grains", tokens: [["basmati"], ["rice"]] },
  { name: "Bath Soap", query: "soap bars", tokens: [["soap"]] },
  { name: "Biscuits Family Pack", query: "biscuits cookies", tokens: [["biscuit"], ["cookie"]] },
  { name: "Butter", query: "block of butter", tokens: [["butter"]] },
  { name: "Carrots", query: "carrots bunch vegetable", tokens: [["carrot"]] },
  { name: "Chana Dal", query: "chana dal", tokens: [["chana"], ["dal"]] },
  { name: "Curd", query: "yogurt bowl", tokens: [["yogurt"], ["yoghurt"], ["curd"]] },
  { name: "Detergent Powder", query: "laundry detergent powder", tokens: [["detergent"]] },
  { name: "Dishwash Liquid", query: "dishwashing liquid", tokens: [["dishwash"], ["dish"]] },
  { name: "Eggs", query: "chicken eggs", tokens: [["egg"]] },
  { name: "Floor Cleaner", query: "floor cleaner bottle", tokens: [["floor", "cleaner"], ["floor"]] },
  { name: "Ghee", query: "ghee", tokens: [["ghee"]] },
  { name: "Green Chillies", query: "green chillies", tokens: [["chilli"], ["chili"]] },
  { name: "Groundnut Oil", query: "groundnut oil", tokens: [["groundnut"], ["peanut", "oil"], ["oil"]] },
  { name: "Handwash", query: "liquid hand soap dispenser", tokens: [["hand", "soap"], ["soap"]] },
  { name: "Instant Noodles", query: "instant noodles", tokens: [["noodle"]] },
  { name: "Maida", query: "white wheat flour", tokens: [["flour"]] },
  { name: "Milk", query: "glass of milk", tokens: [["milk"]] },
  { name: "Mixture", query: "namkeen mixture snack", tokens: [["mixture"], ["namkeen"]] },
  { name: "Onions", query: "onions", tokens: [["onion"]] },
  { name: "Paneer", query: "paneer cottage cheese", tokens: [["paneer"]] },
  { name: "Potatoes", query: "potatoes", tokens: [["potato"]] },
  { name: "Shampoo", query: "shampoo bottles", tokens: [["shampoo"]] },
  { name: "Sona Masoori Rice", query: "white rice grains", tokens: [["rice"]] },
  { name: "Sunflower Oil", query: "sunflower oil bottle", tokens: [["sunflower"], ["oil"]] },
  { name: "Toilet Cleaner", query: "toilet cleaner bottle", tokens: [["toilet", "cleaner"], ["cleaner"]] },
  { name: "Tomatoes", query: "tomatoes", tokens: [["tomato"]] },
  { name: "Toor Dal", query: "toor dal pigeon peas", tokens: [["toor"], ["dal"]] },
  { name: "Toothpaste", query: "toothpaste tube", tokens: [["toothpaste"]] },
  { name: "Whole Wheat Atta", query: "whole wheat flour", tokens: [["wheat", "flour"], ["wheat"]] },
];

const BAD_TITLE = [
  "diagram", "chart", "logo", "map", "stamp", "coin", "book", "poster",
  "painting", "drawing", "cartoon", "illustration", "museum", "statue",
  "bubble", "advertisement", "label",
];

function cleanThumb(url) {
  if (!url) return null;
  return url.split("?")[0];
}

async function headOk(url) {
  try {
    const res = await fetch(url, { method: "GET", headers: { Range: "bytes=0-0", "User-Agent": "SmartBulkDemo/1.0" } });
    const type = String(res.headers.get("content-type") || "");
    return (res.ok || res.status === 206) && type.startsWith("image/");
  } catch {
    return false;
  }
}

async function candidates(query) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: "6",
    gsrlimit: "20",
    prop: "imageinfo",
    iiprop: "url|size|extmetadata",
    iiurlwidth: "800",
    format: "json",
  });
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": "SmartBulkDemo/1.0 (demo project)" },
    });
    if (res.status === 429) {
      const wait = 6000 * (attempt + 1);
      console.error(`  rate limited, waiting ${wait}ms…`);
      await new Promise((resolve) => setTimeout(resolve, wait));
      continue;
    }
    if (!res.ok) throw new Error(`commons ${res.status}`);
    const body = await res.json();
    const pages = Object.values(body.query?.pages ?? {});
    return pages
      .map((page) => {
        const info = page.imageinfo?.[0] ?? {};
        return {
          title: page.title,
          thumb: cleanThumb(info.thumburl || info.url),
          original: info.url,
          width: info.width || 0,
          height: info.height || 0,
          description: info.extmetadata?.ImageDescription?.value || "",
        };
      })
      .filter((row) => row.thumb && row.width >= 800 && row.height >= 500);
  }
  throw new Error("commons 429");
}

const fs = await import("node:fs/promises");
const OUTPUT = "scripts/product-images.generated.json";

let pick = {};
try {
  pick = JSON.parse(await fs.readFile(OUTPUT, "utf8"));
} catch {
  pick = {};
}

const used = new Set(Object.values(pick).map((row) => row.title));

for (const product of PRODUCTS) {
  if (pick[product.name]) {
    console.log(`${product.name.padEnd(22)} cached  ${pick[product.name].title}`);
    continue;
  }
  await new Promise((resolve) => setTimeout(resolve, 1600));

  let rows = [];
  try {
    rows = await candidates(product.query);
  } catch (error) {
    console.error(`[image] ${product.name}: ${error.message}`);
    continue;
  }

  const usable = rows.filter((row) => {
    const title = row.title.toLowerCase();
    if (BAD_TITLE.some((bad) => title.includes(bad))) return false;
    const ratio = row.width / row.height;
    return ratio >= 0.75 && ratio <= 2.1;
  });

  const matchesTokenGroup = (row) => {
    const title = row.title.toLowerCase();
    return product.tokens.some((group) => group.every((token) => title.includes(token)));
  };

  const ordered = [
    ...usable.filter(matchesTokenGroup),
    ...usable.filter((row) => !matchesTokenGroup(row)),
  ].filter((row) => !used.has(row.title));

  let chosen = null;
  for (const row of ordered) {
    if (await headOk(row.thumb)) {
      chosen = row;
      break;
    }
  }

  if (!chosen) {
    console.error(`[image] ${product.name}: no verified candidate`);
    continue;
  }

  used.add(chosen.title);
  pick[product.name] = {
    url: chosen.thumb,
    title: chosen.title,
    matched: matchesTokenGroup(chosen),
    width: chosen.width,
    height: chosen.height,
  };
  console.log(
    `${product.name.padEnd(22)} ${chosen.matched ? "MATCH " : "FALLBK"} ${chosen.title}`
  );
}

const fs2 = fs;
await fs2.writeFile(
  OUTPUT,
  JSON.stringify(pick, null, 2) + "\n",
  "utf8"
);
console.log(`\nwrote ${Object.keys(pick).length}/${PRODUCTS.length} images`);
