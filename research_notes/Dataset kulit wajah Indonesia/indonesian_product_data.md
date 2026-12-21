# Indonesian skincare product, ingredient and review datasets (for Beeuty)

Research date: 18 Dec 2026. Method: Kaggle CLI search (12 queries) and Kaggle metadata API. Hugging Face API search (12 queries). GitHub repository search API (10 queries). I downloaded every serious candidate and inspected it with pandas: row counts, columns, duplicates and value distributions. Figures marked "measured" come from my own inspection of the downloaded file. Download counts and dates are Kaggle/HF/GitHub API values on 18 Dec 2026.

Already known (one line each, not re-researched):
- rama87/indonesian-skincare-sample-dataset: CC0, 91 Sociolla products. The "bpom" search also returns it.
- muhammadrefki/dataset-skincare: synthetic, license unknown. A sibling muhammadrefki/database-skincare also exists (47 downloads).
- wardaadann BlissSkin: synthetic, MIT.
- satudata.pom.go.id dataset 8: cosmetics counts by category, 2020.

## Q1. Credibility-ranked list of Indonesian product / review / ingredient datasets

### Takeaway
No public dataset combines Indonesian products with INCI ingredient lists, BPOM number, price and suitability. The data is split across sources:
- **Best real review data with the reviewer's skin type:** syarahsyafitri Female Daily reviews (92,986 rows) and hafidahmusthaanah Female Daily 2020 (8,646 rows).
- **Best product catalogue:** ibrahimhafizhan Sociolla (7,636 products, IDR price range, ratings). It has no ingredients.
- **Only BPOM-number source:** israhabibi BPOM registry (234,589 rows). Its ingredient field is empty for every cosmetic row.
- **Authoritative ingredient-ban source:** Peraturan BPOM No. 25 Tahun 2025, Lampiran V.

### Cited Findings

Ranking key: A = real scraped data, verified by inspection, usable. B = real but small, old or narrow. C = red flags, avoid.

**A1. syarahsyafitri/female-daily-dashboard: `female_daily_reviews_final.csv` (GitHub)**
- URL: https://github.com/syarahsyafitri/female-daily-dashboard (file 56,182,286 bytes). Repo description: a scientific-writing project on web scraping and analysis of beauty-product use on Female Daily. Last push 2026-10-20. No license file. README returns 404. — [GitHub API](https://api.github.com/repos/syarahsyafitri/female-daily-dashboard)
- Measured: 92,986 rows × 19 columns, 0 duplicate rows, 90,249 unique review texts (2.9 % text duplication). — [raw file](https://raw.githubusercontent.com/syarahsyafitri/female-daily-dashboard/main/female_daily_reviews_final.csv)
- Columns: username, age, recommend, reviewer_rating, product_rating, product_total, review_date, review_text, usage_period, purchase_point, brand, category, product_name, product_link, **skin_type_clean**, **skin_tone**, **skin_undertone**, purchase_channel, main_category. — same source
- Measured reviewer skin type: Combination 40,724; Oily 21,630; Dry 14,402; Normal 12,381; Unknown 3,849.
- Measured age: 19–24 39,756; 25–29 29,786; 30–34 12,254; 18 and under 6,771.
- Measured scope: 647 products, 210 brands. main_category: Skincare 35,504; Make Up 32,044; Body 25,438. Review dates run 2013-10-04 to 2026-05-28. Each row has a reviews.femaledaily.com product link.
- Missing: ingredients, BPOM number, product price. Usernames are pseudonymised (User_00001 …), one per row, so the same reviewer cannot be linked across rows.
- Spot-checked review texts read as genuine user writing: slang, typos, emoji. I found no sign of synthesis.

**A2. hafidahmusthaanah/skincare-review (Kaggle): Female Daily, scraped 18 Sep 2020**
- URL: https://www.kaggle.com/datasets/hafidahmusthaanah/skincare-review. Owner Hafidah Mustha'anah. License: Unknown. Last update 2020-09-19. 961 downloads, 6 votes. Description: "This Dataset took from Female Daily Review on 18 September 2020 which the review on Indonesian Language". — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/hafidahmusthaanah/skincare-review)
- Measured `00. Review.csv`: 8,646 rows, 191 duplicate rows. 5,281 unique usernames, 802 products. Columns: Product, UserName, **SkinCond_Age** (e.g. "Oily, 25 - 29"), Recommend, PostDate, Review, Rating.
- Measured SkinCond_Age: filled in 8,569 rows. Combination 3,882; Oily 2,235; Dry 1,102; Normal 868. A few rows hold age only.
- Measured `00. InfoProduct.csv`: 861 rows. Columns: Category, Merk, Product, **Price** (e.g. "Rp. 91.000"; some "Rp. 0"), OverallRating, Reviewer. 22 categories with about 40 products each.
- Cross-reference (unverified: from a search snippet only, page returned 403): a 2024 UII thesis used LightGCN collaborative filtering on Female Daily 2020 reviews, "8646 data, 801 produk, 4464 user". The row count matches this dataset. — [dspace.uii.ac.id 52381](https://dspace.uii.ac.id/handle/123456789/52381)

**A3. ibrahimhafizhan/sociolla-all-brands-products-catalog (Kaggle)**
- URL: https://www.kaggle.com/datasets/ibrahimhafizhan/sociolla-all-brands-products-catalog. Owner Hafizhan Ibrahim. License "Other (specified in description)". Last update 2026-11-10. 1,849 downloads, 38 votes, usability 1.0. — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/ibrahimhafizhan/sociolla-all-brands-products-catalog)
- License text: "intended for research and analytical purposes only. Any commercial use must adhere to Sociolla.com's terms and conditions." Collected "by scraping Sociolla.com". — same source
- Scraper code: https://github.com/hafizzzh/scrapping-sociolla (no license). — [GitHub](https://github.com/hafizzzh/scrapping-sociolla)
- Measured files:
  - `products_all_brands.csv`: 7,636 rows, 321 brands, 0 duplicate product_id.
  - `products_all_brands-10112026.csv`: 5,823 rows, 250 brands, a Nov 2026 refresh.
- Columns: brand_name, product_name, product_id, beauty_point_earned, **price_range** (IDR, e.g. "Rp 555.000 - Rp 687.000"), price_by_combinations, url, active_date, default_category, categories, rating_types_str, average_rating, total_reviews, average_rating_by_types, total_recommended_count, total_repurchase_{yes,no,maybe}_count, total_in_wishlist.
- Missing: INCI ingredients, BPOM number, skin type, skin concern.
- It also covers makeup and body products. Top default_category values: Skin Care Set 460, Face Serum 436, Face Cream & Lotion 405, Sheet Mask 342, Face Wash 327, Toner 290, Sunscreen 237.

**A4. ibrahimhafizhan/cosrx-products-catalog-and-reviews (Kaggle): Sociolla reviews**
- URL: https://www.kaggle.com/datasets/ibrahimhafizhan/cosrx-products-catalog-and-reviews. License "Other". The description I fetched has no license wording. Last update 2023-12-08. 189 downloads. — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/ibrahimhafizhan/cosrx-products-catalog-and-reviews)
- Measured: a product file with 94 COSRX rows, plus review files for only 2 products: 5,010 rows (sun cream, 2 duplicate rows) and 3,311 rows (snail cream).
- Review columns include **skin_types**, which combine skin type and concerns, e.g. "Kulit Kombinasi;Jerawat;Pori Besar;Komedo". Others: age_range, is_repurchase, is_recommended, star_effectiveness, star_packaging, star_texture, star_value_for_money, is_verified_purchase, duration_of_used, created_at (2018-05 to 2023-10).
- This is the only dataset found where reviewers' **skin concerns** (jerawat, pori besar, komedo, sensitif) appear. It covers only one brand.

**A5. israhabibi/bpom-indonesia-product-registry (Kaggle)**
- URL: https://www.kaggle.com/datasets/israhabibi/bpom-indonesia-product-registry. Owner Isra Nurul Habibi. License CC0. Last update 2026-08-10. 36 downloads.
- Description: "Cleaned BPOM product registry data from cekbpom.pom.go.id. Contains 234,589 unique products with registration details, manufacturer info, expiry dates, and ingredients." — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/israhabibi/bpom-indonesia-product-registry)
- Measured: 234,589 rows × 18 columns. Columns: product_id, product_register, product_name, product_brands, product_package, product_form, status, product_atc, product_expired, registrar, registrar_add, manufacturer_name, manufacturer_address, ingredients, product_date, product_update, submit_date (2022-01-03 to 2025-06-23), execution_time.
- Measured register prefixes: MD 113,452; NA 53,439; ML 44,836; DK 7,620; NC 5,709; NE 1,828.
- Measured: 61,082 rows match the cosmetic notification pattern `N[A-E]+digit`. **0 of them have ingredients.** All 9,385 non-empty `ingredients` values belong to drug/other prefixes (DK, GK, DT …), e.g. "NEPAFENAC".
- Red flags:
  - Scraped from cekbpom, whose robots.txt (per the brief) disallows AI agents.
  - A CC0 label set by a third party on government registry data is not authoritative.
  - Coverage is partial: only "app_ids 01, 11, 12, 13, 14", and the set of registrations is not complete.
- Use: offline lookup of a BPOM notification number from brand + product name, and checking status. Not usable for ingredients.

**B1. prastyasusanto/indonesia-skincare-from-female-daily-reviews (Kaggle)**
- URL: https://www.kaggle.com/datasets/prastyasusanto/indonesia-skincare-from-female-daily-reviews. Owner Prastya Susanto. License Unknown. Last update 2023-10-04. 827 downloads, 19 votes. Scraped with BeautifulSoup from femaledaily.com. — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/prastyasusanto/indonesia-skincare-from-female-daily-reviews)
- Measured: 7,432 rows (2 duplicates). Columns: Type, Name, Brand, Rating, Total Reviewers, Link.
- Types: Moisturizer Cream 1,928; Facial Wash 1,755; Toner 1,230; Sunscreen 991; Make Up Removal 653; others.
- Product-level aggregates only: no review text, no price, no ingredients.

**B2. Litaa/scraping_and_analyzing_femaledaily_website (GitHub)**
- URL: https://github.com/Litaa/scraping_and_analyzing_femaledaily_website. 6 stars, no license. — [GitHub](https://github.com/Litaa/scraping_and_analyzing_femaledaily_website)
- Measured `dataset_result/Female Daily Skincare Review Final.csv`: 164,244 rows, 8,105 duplicate rows, 3,322 products, 22 categories. Scraped 2020-02-24/25.
- Columns: Reviewer, Recommend, Stars, Date, Product, Category, Date Scrape, Url.
- No review text and no skin type. Usable only for user × product rating matrices (collaborative filtering).

**B3. jalall/sociolla-product (Kaggle)**
- URL: https://www.kaggle.com/datasets/jalall/sociolla-product. Owner Jalaludin Shofa Mufti. License Unknown. Last update 2021-12-25. 200 downloads. Companion repo: https://github.com/JalalSM/Sociolla.
- Measured skincare files: cleanser 463, mask 578, moisturizer 581, suncare 136, treatment 706 rows. Columns: brand, product_name, category, price, rating, number_of_reviews, number_of_recommendations, repurchase_yes/no/maybe, link (web-scraper export).
- Data from 2021. No ingredients.

**B4. alleluia/dataset-skincare-reviews-from-female-daily (Kaggle)**
- URL: https://www.kaggle.com/datasets/alleluia/dataset-skincare-reviews-from-female-daily. License Unknown. Last update 2026-11-09. 14 downloads. Indonesian ABSA dataset: "Initial Dataset Size: 10,329 reviews … After Preprocessing: 10,138". Linked to an unpublished IndoBERT paper. — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/alleluia/dataset-skincare-reviews-from-female-daily)
- Measured: 10,329 rows. Columns: Review Text plus 8 binary labels (Effectiveness / Texture / Packaging / ValueForMoney × Pos/Neg).
- No product id, skin type or rating. Row 1 is a product description, not a review, so some rows are non-review text.

**B5. chlaudiah/Sentiment-Classification-FD-Reviews (GitHub)**
- URL: https://github.com/chlaudiah/Sentiment-Classification-FD-Reviews. 7 stars, no license, last push 2019. 500 face-wash reviews crawled from review.femaledaily.com. — [README](https://github.com/chlaudiah/Sentiment-Classification-FD-Reviews)
- Measured: 500 rows. Columns: ID Data, Nama Produk, **Jenis Kulit** (Oily 143 / Combination 140 / Dry 114 / Normal 103), Review Produk, Rating, Label (sentiment).

**B6. Other small or narrow sets (GitHub, no license)**
- Fake-Review-Detection-Spiill-AI/femaledaily-data: 1,268 rows (username, rate, date, reviews), mostly hair products. — [GitHub](https://github.com/Fake-Review-Detection-Spiill-AI/femaledaily-data)
- dziem/proner-labeled-text: product/brand NER token labels from forum.femaledaily.com, tied to a WiNLP 2020 paper. Not a product table. — [GitHub](https://github.com/dziem/proner-labeled-text)
- B1ass/female-daily-product-scraping: ~6 KB product CSV. — [GitHub](https://github.com/B1ass/female-daily-product-scraping)
- adittiafathah/foundation-data-from-female-daily and adittiafathah/foundattion-data-from-sociolla: foundation (makeup) only, CC BY-NC 4.0, 10 downloads each. — [Kaggle](https://www.kaggle.com/datasets/adittiafathah/foundation-data-from-female-daily)

**C1. yosefppaskah/indonesian-ecommerce-products-2026 (Kaggle): synthetic, avoid**
- Claims "authentic Indonesian customer sentiment reviews", MIT license, 2,500 rows. The description advertises paid Apify Shopee/Tokopedia scrapers. — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/yosefppaskah/indonesian-ecommerce-products-2026)
- Measured: only **19 unique review texts across 2,500 rows**. Each generic courier/seller sentence repeats about 210 times. Product names carry template suffixes ("- Edisi Terbaru 2026", "- Best Seller").
- Prices look implausible, e.g. "Originote Serum Wajah Niacinamide" at Rp 302,000. Strong signs of generated data.

**C2. shobrunjb/skincare-product-review-indo-v1 / v2 (Hugging Face): partly unrelated or generated, avoid**
- No dataset card, no license. Created Aug 2024. 8 and 11 downloads. — [HF API v1](https://huggingface.co/api/datasets/shobrunjb/skincare-product-review-indo-v1)
- Measured duplicate rows: v1 has 2,400 rows with 1,318 duplicates and 55 % duplicated text; v2 has 6,000 rows with 3,591 duplicates and 60 % duplicated text.
- Labels are fake/trusted/non. Many texts are not product reviews, e.g. "Acara gathering keluarga yang biasanya seru…". Some don't match the product: "Tiktok menyediakan berbagai pilihan sunscreen…" is tagged to "Lip Cream LA Girl".

**Not Indonesian but relevant for ingredients:** dataengineered/incidb-skincare-and-cosmetics-inci-formulations. Free sample of 200 products and 1,123 INCI ingredients with EU Annex status. ODbL database, contents © original authors. Built from Open Beauty Facts + CosIng. The full corpus is paid ($79). — [Kaggle API](https://www.kaggle.com/api/v1/datasets/view/dataengineered/incidb-skincare-and-cosmetics-inci-formulations)

**Hugging Face:** the searches for "female daily", "sociolla", "skincare indonesia", "kosmetik", "ulasan skincare", "produk kecantikan" and "indonesian beauty" returned no relevant Indonesian skincare datasets beyond shobrunjb. "bpom" returned only Gabytez/Kapple-BPOM-med-assessment-scraping: 1,597 drug assessment reports from registrasiobat.pom.go.id. Drugs, not cosmetics. — [HF API](https://huggingface.co/api/datasets/Gabytez/Kapple-BPOM-med-assessment-scraping)

### Inferences
- A realistic Beeuty enrichment pipeline:
  1. Take the Sociolla catalogue (A3) for price and category.
  2. Join the Female Daily reviews (A1, A2) on brand + product name to get per-skin-type ratings.
  3. Match against the BPOM registry (A5) to attach a notification number.
  4. Get INCI lists from product labels via Beeuty's own OCR, since no public Indonesian INCI table exists.
- Fuzzy name matching is needed: no shared product IDs exist across sources.
- A1 and A2 have no licenses and come from a site whose terms forbid reuse without permission (see Q2). For a student project, use them for offline analysis or derived statistics (e.g. "% of oily-skin reviewers who recommend"), not for republishing raw review text on beeuty.web.app.

### Gaps
- No public dataset has INCI ingredient lists for Indonesian products. Female Daily and Sociolla catalogues as scraped here lack them, and the BPOM registry dump has none for cosmetics.
- Download counts and last-update dates are not available for GitHub repos (only push dates and stars).
- I did not confirm that the A1 data was scraped by the repo owner rather than copied from elsewhere. The README is missing.
- I found no Shopee or Tokopedia skincare-specific review dataset with skin type. musabiam/tokopedia-product-and-review-dataset (1,563 downloads) and potatokat/tokopedia-reviews appeared in the "beauty indonesia" search. I did not inspect them; they are general e-commerce.

## Q2. Datasets where reviewers state their own skin type, and Female Daily terms-of-use concerns

### Takeaway
Yes. Four verified sets carry reviewer skin type. A1 has 92,986 rows, A2 has 8,569 filled rows, B5 has 500, and A4 has 8,321 Sociolla rows that also list concerns. They support learning "works for oily skin" from real users. Female Daily's terms claim copyright over platform content and forbid copying or publishing it without written permission.

### Cited Findings
- Female Daily review pages expose per-review skin type, tone and undertone filters. Scraped product URLs carry `skin_type=&skin_tone=&skin_undertone=` query parameters. — [prastyasusanto dataset Link column](https://www.kaggle.com/datasets/prastyasusanto/indonesia-skincare-from-female-daily-reviews)
- Female Daily T&C, "Konten dan Hak Milik atas Konten": "Setiap penggunaan hak cipta dan/atau kekayaan intelektual yang terdapat di Platform tanpa izin tertulis dari Female Daily Network di luar ketentuan situs ini dilarang dan dapat dikenai sanksi hukum". Users may not reproduce, copy, publish, distribute, modify or translate (memproduksi ulang; mencetak; menyalin; mempublikasikan; menayangkan; menyebarkan; memodifikasi; menerjemahkan …) content owned by or controlled by FDN. — [femaledaily.com/terms-and-conditions](https://femaledaily.com/terms-and-conditions)
- Female Daily robots.txt (both femaledaily.com and reviews.femaledaily.com): `User-agent: * Allow: /`. It disallows /backend, `/*skin/`, `/*/user/fd/*`, `/*/user/md/*` and user-pic images. Review product pages are not disallowed, but the terms above still apply. — [reviews.femaledaily.com/robots.txt](https://reviews.femaledaily.com/robots.txt)
- Sociolla robots.txt lists only Googlebot rules plus sitemaps. The terms page returned a JS shell (216 characters of text), so I could not read its scraping clause. — [sociolla.com/robots.txt](https://www.sociolla.com/robots.txt)
- Dataset uploaders acknowledge the issue. adittiafathah: content "sepenuhnya tetap menjadi kekayaan intelektual serta hak cipta dari platform masing-masing (Female Daily)… dilarang keras menggunakannya untuk keuntungan komersial". — [Kaggle](https://www.kaggle.com/datasets/adittiafathah/foundation-data-from-female-daily)
- Academic use of Female Daily reviews for recommenders is common in Indonesian theses: UII 2022 content-based filtering, UII 2024 LightGCN. — [dspace.uii.ac.id 39703](https://dspace.uii.ac.id/handle/123456789/39703); [dspace.uii.ac.id 52381](https://dspace.uii.ac.id/handle/123456789/52381) (both via search snippet; direct fetch returned 403)

### Inferences
- Lowest-risk use: train or aggregate offline on A1/A2, then show only derived numbers in Beeuty (per-skin-type recommend rate, average rating). Cite Female Daily as the source. Do not redisplay review text or usernames.
- Reviewer skin type is self-reported and coarse (Normal/Dry/Oily/Combination). In both sets "Combination" dominates (44 % in A1, 45 % in A2), so per-type signals for Normal and Dry are thinner.
- A1 includes Make Up and Body products. Filter on main_category == "Skincare" (35,504 rows).

### Gaps
- No written permission or API from Female Daily exists for this use. Asking FDN is the only clean path.
- No Female Daily dataset with reviewer **skin concerns** (acne, pores) was found. Only Sociolla COSRX (A4) has concerns.

## Q3. Official open data (BPOM / data.go.id) and ingredient bans

### Takeaway
The authoritative machine-readable source for banned cosmetic ingredients is **Peraturan BPOM No. 25 Tahun 2025, Lampiran V**. It is a PDF, so a table must be extracted. BPOM also publishes periodic PDF lists of cosmetics found containing banned or hazardous ingredients. I could not enumerate satudata.pom.go.id beyond dataset 8.

### Cited Findings
- Peraturan BPOM No. 25 Tahun 2025 tentang Persyaratan Teknis Bahan Kosmetik. Ditetapkan 9 September 2025. 352-page PDF. — [peraturan.go.id PDF](https://www.peraturan.go.id/filespengundangan/peraturan-bpom-no-25-tahun-2025.pdf)
- It revokes Peraturan BPOM 23/2019 as amended by 17/2022: "… dicabut dan dinyatakan tidak berlaku". — same PDF (Pasal 16)
- Pasal 5: "(1) Pelaku Usaha dilarang menggunakan bahan yang tidak diizinkan digunakan dalam Kosmetik. (2) … tercantum dalam Lampiran V". — same PDF
- Lampiran V, "Bahan yang tidak diizinkan digunakan dalam Kosmetik", starts on page 242 and runs to the end (page 352). Columns: NO, NOMOR ACD, NAMA BAHAN, NO CAS. First entries: Absorption oils … benzo[a]pyrene; Acenocoumarol (152-72-7); Acetamide (60-35-5); Acetonitrile (75-05-8). — same PDF
- Lampiran I–IV start on pages 9, 197, 205 and 229. Their titles were not extracted; per search summary they are permitted ingredients with restrictions, colourants, preservatives and UV filters. — same PDF
- BPOM publishes PDF lists of cosmetics found with prohibited or hazardous ingredients. Examples: Triwulan III 2026 and Intensifikasi Pengawasan 2026. Frequent findings in Q1 2026: asam retinoat, deksametason, hidrokinon, merkuri, pewarna merah K10, 1,4-dioksan (per search summary). — [pom.go.id Lampiran Triwulan III 2026](https://www.pom.go.id/storage/berkas/Lampiran%20Daftar%20Produk%20Kosmetik%20Mengandung%20Bahan%20Berbahaya%20dan%20atau%20Dilarang%20Hasil%20Intensifikasi%20Pengawasan%20Triwulan%20III%20Tahun%202026.pdf); [siaran pers Triwulan I 2026](https://www.pom.go.id/siaran-pers/bpom-tindak-11-kosmetik-mengandung-bahan-berbahaya-dan-bahan-dilarang-pada-triwulan-pertama-2026)
- satudata.pom.go.id is a JS single-page app. The CKAN routes `/api/3/action/package_search` and `package_list` return "ROUTE_NOT_FOUND". The GraphQL endpoint `/api/graphql` exposes only a `_empty` query field to anonymous introspection. robots.txt allows all (`Disallow:` empty). — [satudata.pom.go.id](https://satudata.pom.go.id/)
- data.go.id CKAN `package_search` returns a Next.js HTML page, not JSON. No dataset list could be retrieved. — [data.go.id](https://data.go.id/)

### Inferences
- Beeuty's ingredient checker can flag any INCI name or CAS number matching Lampiran V. Extracting the table from pages 242–352 (pypdf works; text is selectable) gives an official banned list for Indonesia. It is citable as a regulation, which meets the "official sources" constraint.
- The BPOM periodic "temuan" PDFs can feed a "product warning" blacklist keyed on brand + product name or notification number.

### Gaps
- The exact number of entries in Lampiran V was not counted.
- Other satudata.pom.go.id datasets could not be listed through the API. Browsing the site in a real browser is needed.
- No official machine-readable (CSV/JSON) version of Lampiran V or of the public-warning lists was found.
