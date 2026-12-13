// Diagnostic: list top Commons search titles for tuning product images.
const queries = [
  "carrots bunch",
  "glass of milk drink",
  "wheat flour bowl",
  "toothpaste",
  "floor cleaner",
  "potatoes raw",
  "namkeen snack",
  "biscuits packet",
  "soap bar",
  "shampoo bottle",
];

for (const query of queries) {
  const params = new URLSearchParams({
    action: "query",
    generator: "search",
    gsrsearch: `filetype:bitmap ${query}`,
    gsrnamespace: "6",
    gsrlimit: "12",
    prop: "imageinfo",
    iiprop: "url|size",
    iiurlwidth: "800",
    format: "json",
  });
  let body = null;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`, {
      headers: { "User-Agent": "SmartBulkDemo/1.0" },
    });
    if (res.status === 429) {
      await new Promise((r) => setTimeout(r, 8000 * (attempt + 1)));
      continue;
    }
    body = await res.json();
    break;
  }
  console.log(`\n== ${query} ==`);
  for (const page of Object.values(body?.query?.pages ?? {})) {
    const info = page.imageinfo?.[0] ?? {};
    const ratio = info.width && info.height ? (info.width / info.height).toFixed(2) : "?";
    console.log(`  ${page.title}  [${info.width}x${info.height} r=${ratio}]`);
  }
  await new Promise((r) => setTimeout(r, 2500));
}
