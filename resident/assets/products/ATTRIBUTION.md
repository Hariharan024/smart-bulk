# Smart Bulk — image attribution and licence record

This file is the image-by-image credit record for the 32 locally bundled
product images in `resident/assets/products/`. It accompanies
`manifest.json` (structured metadata) and `REPORT.md` (verification report).

**Verification:** source records were checked on 16 December 2026 against the
Open Food Facts barcode records, the Wikimedia Commons `imageinfo` API, and
the Openverse/Flickr metadata captured when the files were downloaded.
Rawpixel pages block automated fetches, so their title/creator fields come
from the recorded download metadata. Where a field is not published by the
source it is marked below rather than guessed.

## Licence obligations

- **CC BY 2.0 / CC BY 2.0 de** (3 images): credit the creator, link the licence,
  and indicate that the image was changed. The adapted image may be used
  commercially.
- **CC BY-SA 2.0 / 3.0 / 4.0** (13 images): credit the creator, link the licence,
  indicate the changes, and distribute the adapted image under the **same
  CC BY-SA version**. The whole composited render (cutout, backdrop and shadow)
  is treated as the adaptation and is offered under the source image’s licence.
- **CC0 1.0 / Public domain** (16 images): no attribution is required; credits
  are still recorded here for provenance.

Changes common to every image: square crop, subject isolation and/or resizing,
background replacement with a synthetic studio backdrop, compositing, and WebP
re-encoding. The exact per-image modifications are listed below and in
`manifest.json` (`transformation.modifications`).

Trademarks and trade dress visible in genuine branded packshots belong to the
brand owners. The photos are used to depict the genuine product and do not
imply endorsement.

## Credits by source

### Open Food Facts

#### 1. Whole Wheat Atta — `whole-wheat-atta.webp`

- **Title:** Front product photo: Aashirvaad Whole Wheat Atta (10 kg) [barcode 8901725016869]
- **Creator:** Open Food Facts contributors
- **Source page:** https://world.openfoodfacts.org/product/8901725016869
- **Direct image:** https://images.openfoodfacts.org/images/products/890/172/501/6869/front_en.5.full.jpg
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Open Food Facts contributors / Open Food Facts / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (u2net)
  - Detached top flap carrying the QR code was masked out of the alpha matte
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 2. Sunflower Oil — `sunflower-oil.webp`

- **Title:** Front product photo: Fortune Refined Sunflower Oil (5 L (4.550 kg)) [barcode 8906007280280]
- **Creator:** Open Food Facts contributors
- **Source page:** https://world.openfoodfacts.org/product/8906007280280
- **Direct image:** https://images.openfoodfacts.org/images/products/890/600/728/0280/front_en.3.full.jpg
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Open Food Facts contributors / Open Food Facts / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 3. Basmati Rice — `basmati-rice.webp`

- **Title:** Front product photo: Daawat Biryani Special Basmati Rice (5 kg) [barcode 8901537071025]
- **Creator:** Open Food Facts contributors
- **Source page:** https://world.openfoodfacts.org/product/8901537071025
- **Direct image:** https://images.openfoodfacts.org/images/products/890/153/707/1025/front_en.3.full.jpg
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Open Food Facts contributors / Open Food Facts / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (u2net)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 4. Instant Noodles — `instant-noodles.webp`

- **Title:** Front product photo: Maggi 2-Minute Masala Noodles 12 pack (12 x 70 g) [barcode 8901058026429]
- **Creator:** Open Food Facts contributors
- **Source page:** https://world.openfoodfacts.org/product/8901058026429
- **Direct image:** https://images.openfoodfacts.org/images/products/890/105/802/6429/front_en.3.full.jpg
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Open Food Facts contributors / Open Food Facts / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a square anchored at the left edge to keep the MEGA PACK and Maggi branding in frame
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 5. Toilet Cleaner — `toilet-cleaner.webp`

- **Title:** Front product photo: Harpic 10X Toilet Cleaner (1 L) [barcode 8901396173502]
- **Creator:** Open Food Facts contributors
- **Source page:** https://world.openfoodfacts.org/product/8901396173502
- **Direct image:** https://images.openfoodfacts.org/images/products/890/139/617/3502/front_en.3.full.jpg
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Open Food Facts contributors / Open Food Facts / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 6. Shampoo — `shampoo.webp`

- **Title:** Front product photo: Clinic Plus Strong & Long Health Shampoo (650 ml) [barcode 8901030929892]
- **Creator:** Open Food Facts contributors
- **Source page:** https://world.openfoodfacts.org/product/8901030929892
- **Direct image:** https://images.openfoodfacts.org/images/products/890/103/092/9892/front_en.4.full.jpg
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Open Food Facts contributors / Open Food Facts / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

### Wikimedia Commons

#### 7. Toor Dal — `toor-dal.webp`

- **Title:** File:Tur Dal.JPG
- **Creator:** Miansari66
- **Source page:** https://commons.wikimedia.org/wiki/File:Tur_Dal.JPG
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/a/a2/Tur_Dal.JPG
- **Licence:** Public domain — https://commons.wikimedia.org/wiki/File:Tur_Dal.JPG#Licensing
- **Attribution line:** Miansari66 / Wikimedia Commons / Public domain
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Verification note:** Wikimedia Commons records this file as Public domain (PD-self, author release). Commons publishes no licence URL, so the file licensing section is linked.
- **Derived from:** resident/assets/products/toor-dal.webp (previous local asset, re-cut to RGBA and recomposited)

#### 8. Onions — `onions.webp`

- **Title:** File:Three whole red onions.jpg
- **Creator:** Anja
- **Source page:** https://commons.wikimedia.org/wiki/File%3AThree_whole_red_onions.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/9/94/Three_whole_red_onions.jpg
- **Licence:** CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/
- **Attribution line:** Anja / Wikimedia Commons / CC BY-SA 4.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 9. Paneer — `paneer.webp`

- **Title:** File:Panir Paneer Indian cheese fresh.jpg
- **Creator:** Sonja Pauen - Stanhopea
- **Source page:** https://commons.wikimedia.org/wiki/File%3APanir_Paneer_Indian_cheese_fresh.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/3/36/Panir_Paneer_Indian_cheese_fresh.jpg
- **Licence:** CC BY 2.0 de — https://creativecommons.org/licenses/by/2.0/de/deed.en
- **Attribution line:** Sonja Pauen - Stanhopea / Wikimedia Commons / CC BY 2.0 de
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Derived from:** resident/assets/products/paneer.webp (previous local asset, cropped and recomposited as a square photo tile)

#### 10. Eggs — `eggs.webp`

- **Title:** File:Six eggs views from the top on a white background.jpg
- **Creator:** TudorTulok
- **Source page:** https://commons.wikimedia.org/wiki/File:Six_eggs_views_from_the_top_on_a_white_background.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/2/26/Six_eggs_views_from_the_top_on_a_white_background.jpg
- **Licence:** CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/
- **Attribution line:** TudorTulok / Wikimedia Commons / CC BY-SA 4.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Derived from:** resident/assets/products/eggs.webp (previous local asset, cropped and recomposited as a square photo tile)

#### 11. Mixture — `mixture.webp`

- **Title:** File:Mixture (the Indian snack) in Chennai.JPG
- **Creator:** Aravind Sivaraj
- **Source page:** https://commons.wikimedia.org/wiki/File%3AMixture_%28the_Indian_snack%29_in_Chennai.JPG
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/c/cb/Mixture_%28the_Indian_snack%29_in_Chennai.JPG
- **Licence:** CC BY-SA 3.0 — https://creativecommons.org/licenses/by-sa/3.0/
- **Attribution line:** Aravind Sivaraj / Wikimedia Commons / CC BY-SA 3.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 12. Toothpaste — `toothpaste.webp`

- **Title:** File:Toothbrush, Toothpaste, Dental Care (571741) (cropped).jpg
- **Creator:** Steve Buissinne, South Africa
- **Source page:** https://commons.wikimedia.org/wiki/File:Toothbrush,_Toothpaste,_Dental_Care_(571741)_(cropped).jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/7/78/Toothbrush%2C_Toothpaste%2C_Dental_Care_%28571741%29_%28cropped%29.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Steve Buissinne, South Africa / Wikimedia Commons / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 13. Chana Dal — `chana-dal.webp`

- **Title:** File:Chana dal.jpg
- **Creator:** Maheshshinde
- **Source page:** https://commons.wikimedia.org/wiki/File:Chana_dal.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/c/c9/Chana_dal.jpg
- **Licence:** CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/
- **Attribution line:** Maheshshinde / Wikimedia Commons / CC BY-SA 4.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Derived from:** resident/assets/products/chana-dal.webp (previous local asset, re-cut to RGBA and recomposited)

#### 14. Maida — `maida.webp`

- **Title:** File:All-Purpose Flour (4107895947).jpg
- **Creator:** Veganbaking.net from USA
- **Source page:** https://commons.wikimedia.org/wiki/File:All-Purpose_Flour_(4107895947).jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/6/64/All-Purpose_Flour_%284107895947%29.jpg
- **Licence:** CC BY-SA 2.0 — https://creativecommons.org/licenses/by-sa/2.0/
- **Attribution line:** Veganbaking.net from USA / Wikimedia Commons / CC BY-SA 2.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Derived from:** resident/assets/products/maida.webp (previous local asset, cropped and recomposited as a square photo tile)

#### 15. Carrots — `carrots.webp`

- **Title:** File:Houston carrots (Unsplash).jpg
- **Creator:** Gabriel Gurrola gabrielgurrola
- **Source page:** https://commons.wikimedia.org/wiki/File:Houston_carrots_(Unsplash).jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/0/0f/Houston_carrots_%28Unsplash%29.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Gabriel Gurrola gabrielgurrola / Wikimedia Commons / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to 940 px wide so the source frame edge at the top of the bunch sits outside the canvas
  - Composited on a synthetic neutral studio backdrop with soft floor shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Derived from:** resident/assets/products/carrots.webp (previous local asset, re-cut to RGBA and recomposited)

#### 16. Butter — `butter.webp`

- **Title:** File:Block of butter 20200928 080201.jpg
- **Creator:** Salicyna
- **Source page:** https://commons.wikimedia.org/wiki/File%3ABlock_of_butter_20200928_080201.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/9/97/Block_of_butter_20200928_080201.jpg
- **Licence:** CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/
- **Attribution line:** Salicyna / Wikimedia Commons / CC BY-SA 4.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 17. Ghee — `ghee.webp`

- **Title:** File:Home made Ghee.jpg
- **Creator:** Neha Sonal
- **Source page:** https://commons.wikimedia.org/wiki/File%3AHome_made_Ghee.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/c/c7/Home_made_Ghee.jpg
- **Licence:** CC BY-SA 4.0 — https://creativecommons.org/licenses/by-sa/4.0/
- **Attribution line:** Neha Sonal / Wikimedia Commons / CC BY-SA 4.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 18. Handwash — `handwash.webp`

- **Title:** File:Blue liquid soap in a plastic dispenser 1.jpg
- **Creator:** Ser Amantio di Nicolao
- **Source page:** https://commons.wikimedia.org/wiki/File:Blue_liquid_soap_in_a_plastic_dispenser_1.jpg
- **Direct image:** https://upload.wikimedia.org/wikipedia/commons/3/35/Blue_liquid_soap_in_a_plastic_dispenser_1.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Ser Amantio di Nicolao / Wikimedia Commons / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

### Rawpixel

#### 19. Sona Masoori Rice — `sona-masoori-rice.webp`

- **Title:** Free uncooked rice grain mat
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5922922/photo-image-public-domain-food-free
- **Direct image:** https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL3B4MTYwMzUyNy1pbWFnZS1rd3Z4cWI0ay5qcGc.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 20. Tomatoes — `tomatoes.webp`

- **Title:** Closeup red tomatoes white background
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/6030680/photo-image-background-public-domain-red
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvZnJ0b21hdG9fcmVkX3Jvc2FfdmVnZXRhYmxlLWltYWdlLWt5YmNpaWZxLmpwZw.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 21. Potatoes — `potatoes.webp`

- **Title:** Free potatoes white background photo
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5911865/image-background-public-domain-white
- **Direct image:** https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIyLTA1L3B4MTMzNDQ1My1pbWFnZS1rd3Z3MGp0OC5qcGc.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 22. Bananas — `bananas.webp`

- **Title:** Free bunch banana white background
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5902390/photo-image-public-domain-plant-fruit
- **Direct image:** https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL3N2MTIwNDIwLWltYWdlLWt3dnVqM2xvLmpwZw.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 23. Milk — `milk.webp`

- **Title:** Picture milk jug glasses
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/3338178/free-photo-image-milk-dairy-appliance
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvd2s2NzQ3NjA0Mi1pbWFnZS1rcDZidDB0bC5qcGc.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 24. Curd — `curd.webp`

- **Title:** Yogurt Dip made 1/4 cup
- **Creator:** U.S. Department of Agriculture
- **Source page:** https://www.rawpixel.com/image/8735059/photo-image-public-domain-food
- **Direct image:** https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9sci9pbWFnZXMvd2Vic2l0ZS8yMDIzLTAzL2ZsNTE0MzA3MDUxNzYtaW1hZ2UuanBn.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** U.S. Department of Agriculture / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 25. Biscuits Family Pack — `biscuits-family-pack.webp`

- **Title:** Free shortbread biscuit plate image
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5925298/photo-image-background-public-domain-food
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHgxMDkzMDczLWltYWdlLWt3dnk1emdtLmpwZw.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 26. Detergent Powder — `detergent-powder.webp`

- **Title:** Detergent powder
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/6016480/detergent-powder-free-public-domain-cc0-photo
- **Direct image:** https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL2Zyd2FzaGluZ19wb3dkZXJfZGV0ZXJnZW50XzE1MDAwNTgtaW1hZ2Uta3liYWF5aWIuanBn.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 27. Floor Cleaner — `floor-cleaner.webp`

- **Title:** Free mop public domain CC0
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5903631/free-mop-public-domain-cc0-photo
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHg5ODc4NjgtaW1hZ2Uta3d2dXBwdzUuanBn.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 28. Bath Soap — `bath-soap.webp`

- **Title:** Not published by source
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5947458/free-public-domain-cc0-photo
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHg2NjI2OTUtaW1hZ2Uta3d5b3c0cmcuanBn.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)
- **Verification note:** The Rawpixel source page does not publish an image title or description. Artist/credit and the CC0 1.0 dedication were recorded; no title or description was invented.

#### 29. Green Chillies — `green-chillies.webp`

- **Title:** Free long green chilies image
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/5915275/image-light-public-domain-green
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvcHUyMzMzNDkxLWltYWdlLWt3dndqbjBrLmpwZw.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 30. Apples — `apples.webp`

- **Title:** Closeup red apple white background
- **Creator:** Rawpixel
- **Source page:** https://www.rawpixel.com/image/6041944/photo-image-background-public-domain-fruit
- **Direct image:** https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvZnJhcHBldGl0ZV9hcHBsZV9jYWxvcmllc19jYXRlcmluZ18xMS1pbWFnZS1reWJlY2pvYS5qcGc.jpg
- **Licence:** CC0 1.0 — https://creativecommons.org/publicdomain/zero/1.0/
- **Attribution line:** Rawpixel / Rawpixel / CC0 1.0
- **Modified:** yes
- **Modifications:**
  - Cropped to the subject bounding box
  - Background removed with rembg (isnet-general-use)
  - Scaled to fit a 720x660 subject box, centred at x=512 with the base at y=812
  - Composited on a synthetic neutral studio backdrop with soft and contact elliptical shadows
  - Resized to 1024x1024 and encoded as WebP (quality 86)

### Flickr (via Openverse)

#### 31. Groundnut Oil — `groundnut-oil.webp`

- **Title:** Cottonseed Oil
- **Creator:** cottonseedoil
- **Source page:** https://www.flickr.com/photos/54609815@N08/5052424228
- **Direct image:** https://live.staticflickr.com/4110/5052424228_37d87f83b3_b.jpg
- **Licence:** CC BY 2.0 — https://creativecommons.org/licenses/by/2.0/
- **Attribution line:** cottonseedoil / Flickr / CC BY 2.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

#### 32. Dishwash Liquid — `dishwash-liquid.webp`

- **Title:** Washing the dishes with soap
- **Creator:** peapod labs
- **Source page:** https://www.flickr.com/photos/79418529@N02/6963931014
- **Direct image:** https://live.staticflickr.com/5340/6963931014_8e9cfb8cae_b.jpg
- **Licence:** CC BY 2.0 — https://creativecommons.org/licenses/by/2.0/
- **Attribution line:** peapod labs / Flickr / CC BY 2.0
- **Modified:** yes
- **Modifications:**
  - Cropped to a centred square
  - Resized to a 700x700 tile with 42 px rounded corners and a soft drop shadow
  - Composited on a synthetic neutral studio backdrop
  - Resized to 1024x1024 and encoded as WebP (quality 86)

## Records with incomplete source metadata

- **Bath Soap** — the Rawpixel page does not publish a title or description;
  creator/credit are the Rawpixel site account and the CC0 1.0 dedication was
  read from the page. No title or description was invented.
- **Toor Dal** — Wikimedia Commons marks the file Public domain (PD-self) and
  publishes no separate licence URL, so the file’s licensing section is linked.
- **Flickr creators** — “cottonseedoil” and “peapod labs” are the Flickr account
  names returned by Openverse; no separate real-name credit was published.
- **Rawpixel creator** — Rawpixel publishes the site as the creator for its CC0
  studio images; no individual photographer is credited.
- **Butter** — the previous local asset recorded “Butter and Knive.jpg” as its
  source, but the image is the Wikimedia Commons file “Block of butter
  20200928 080201.jpg” (Salicyna, CC BY-SA 4.0). The record was corrected to
  that verified file instead of carrying the old attribution forward.

## Derived from previous local assets

Six images were re-cut or re-cropped from the previous local asset for the
same product. Their original source, creator and licence were carried forward
and re-verified against the source record:

- **Toor Dal** — toor-dal.webp; source: https://commons.wikimedia.org/wiki/File:Tur_Dal.JPG; creator: Miansari66; licence: Public domain.
- **Paneer** — paneer.webp; source: https://commons.wikimedia.org/wiki/File%3APanir_Paneer_Indian_cheese_fresh.jpg; creator: Sonja Pauen - Stanhopea; licence: CC BY 2.0 de.
- **Eggs** — eggs.webp; source: https://commons.wikimedia.org/wiki/File:Six_eggs_views_from_the_top_on_a_white_background.jpg; creator: TudorTulok; licence: CC BY-SA 4.0.
- **Chana Dal** — chana-dal.webp; source: https://commons.wikimedia.org/wiki/File:Chana_dal.jpg; creator: Maheshshinde; licence: CC BY-SA 4.0.
- **Maida** — maida.webp; source: https://commons.wikimedia.org/wiki/File:All-Purpose_Flour_(4107895947).jpg; creator: Veganbaking.net from USA; licence: CC BY-SA 2.0.
- **Carrots** — carrots.webp; source: https://commons.wikimedia.org/wiki/File:Houston_carrots_(Unsplash).jpg; creator: Gabriel Gurrola gabrielgurrola; licence: CC0 1.0.

## Unbranded representations

26 of the 32 products show a brand-free representation because an exact,
lawfully reusable packshot for the seeded brand and variant could not be
verified. No logo, label or packaging was fabricated. The six genuine
branded packshots are the Open Food Facts images above; their packaging
designs remain the property of the respective brand owners.
