# Changelog

All notable changes to this specification package will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] - 2026-12-12

### Added

- Acceptance test cases 12 (servings range scaling) and 13 (mandatory
  calorie estimation).

### Changed

- Calorie estimation is now mandatory: when the source gives no calorie
  figure, the draft always carries a per-serving estimate derived from
  the ingredients and servings, with a 「カロリーは概算です」 note in the
  memo. When servings are also unstated, a plausible serving count is
  assumed from the total ingredient volume and filled in as well.

### Fixed

- Servings range scaling: for a range such as 「2〜3人分」, the stepper
  now shifts both ends together (minus → 「1〜2人分」, plus →
  「3〜4人分」) instead of lowering only the bottom end. Ingredient
  amounts scale by the ratio of the range midpoints.

## [1.0.0] - 2026-12-06

### Added

- Initial release of the recipe book specification package.
- `SPEC.md`: full specification of the recipe book Space — chat-first
  registration, two-axis-plus-one classification (role / seasoning /
  main ingredient), data model, list and detail screen layouts, URL
  extraction for recipe pages, YouTube, X (Twitter), and Instagram,
  cook-time and calorie estimation, source-URL duplicate checking with
  URL normalization, the consultation feature with its strict unit rule,
  preview-first AI image generation, internally stored thumbnails, and
  the `ASSISTANT_NAME` single-constant naming rule.
- `reference/`: reference components written against the specification
  (`RecipeList`, `RecipeDetail`, `RecipeForm`, `ConsultPanel`), an
  actions type stub, and `actions-contract.md` defining the server
  action contracts.
- `acceptance-tests/ACCEPTANCE_TESTS.md`: eleven acceptance test cases
  covering unit conversion in consultations, two-line title layout,
  horizontal-scroll prevention, URL duplicate checking, cook-time
  estimation, Instagram and X extraction, servings scaling, the
  image generation flow, and imperial-unit conversion on explicit
  request only (amounts are stored as source text, never normalized).
- Bilingual README (`README.md` in English, `README.ja.md` in Japanese).
- MIT License.
