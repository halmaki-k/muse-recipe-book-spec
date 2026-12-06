# muse-recipe-book-spec

A specification package for building a **personal recipe book** as a Muse Space
(a full-stack web app): share a recipe URL in chat, and your assistant turns it
into a structured, searchable recipe collection.

> 日本語版はこちら: [README.ja.md](README.ja.md)

## What this is

This repository is **not** a runnable clone of an app. It is a distribution
package containing:

- A detailed **specification** ([SPEC.md](SPEC.md)) of the recipe book's data
  model, screens, and behaviors.
- **Reference components** ([reference/](reference/)) written against that
  specification. They are reading material for an implementer (human or AI),
  not a drop-in application.
- **Acceptance tests** ([acceptance-tests/ACCEPTANCE_TESTS.md](acceptance-tests/ACCEPTANCE_TESTS.md))
  that pin down the behaviors most likely to drift during re-implementation,
  so the implementer can converge on the intended result.

The intended workflow: hand this repository to your own Muse, and let it
build an equivalent recipe book Space in your environment.

## What the recipe book does

- **Chat-first registration.** You share a video or article URL in chat; the
  assistant extracts the recipe (title, servings, cook time, ingredients,
  steps, source thumbnail) and registers it. The recommended configuration
  has *no* registration UI inside the app itself — the app is for browsing,
  searching, editing, consulting, and image generation.
- **Two-axis-plus-one classification.** Every recipe has a role
  (main / side / staple / soup / other) and, for main dishes, exactly one
  seasoning (soy sauce / miso / salt / sweet-savory / curry / tomato /
  cream / other), plus an optional main ingredient.
- **URL extraction that follows links.** Recipe pages, YouTube descriptions
  (with follow-up links to blogs when the steps live there), X (Twitter)
  posts (including links in the author's replies), and Instagram reels
  (via the embed page, since the normal page sits behind a login wall).
- **Estimated cook times.** When a source does not state a cook time, the
  draft carries an estimate derived from the steps, flagged as an estimate
  in the memo.
- **Duplicate protection.** Registration is rejected when either the title
  or the normalized source URL already exists.
- **Consultation with a strict unit rule.** Ask the assistant to change
  ingredients or steps in free text; it proposes a full replacement that is
  only saved when you press "apply". Units are never changed unless you
  explicitly ask for a conversion, and conversions always state their basis.
- **AI image generation with preview.** Generate → preview → adopt. The
  original thumbnail is kept until you adopt, and can be restored after.

## How to use this package

1. Clone or download this repository.
2. In your Muse chat, share the repository (or its files) and ask Muse to
   build a recipe book Space following `SPEC.md`.
3. Point Muse at `reference/` for component-level guidance and at
   `reference/actions-contract.md` for the server action contracts.
4. After the build, walk through `acceptance-tests/ACCEPTANCE_TESTS.md` and
   verify each case. If a case fails, show Muse the case and ask for a fix.
5. Customize: the assistant's display name is a single constant,
   `ASSISTANT_NAME`, referenced everywhere the UI mentions the assistant.
   Change that one constant to rename the assistant throughout the app.

## Repository layout

| Path | Contents |
| --- | --- |
| `README.md` | This file (English). |
| `README.ja.md` | Japanese version of this README. |
| `SPEC.md` | The full specification (Japanese). |
| `reference/README.md` | How to read the reference components. |
| `reference/RecipeList.tsx` | Reference implementation of the list screen. |
| `reference/RecipeDetail.tsx` | Reference implementation of the detail screen. |
| `reference/RecipeForm.tsx` | Reference implementation of the edit form. |
| `reference/ConsultPanel.tsx` | Reference implementation of the consultation panel. |
| `reference/actions-contract.md` | Server action contracts (inputs, outputs, behavior). |
| `acceptance-tests/ACCEPTANCE_TESTS.md` | Acceptance test cases. |
| `CHANGELOG.md` | Release history (Keep a Changelog format). |
| `LICENSE` | MIT License. |

## Notes

- The package ships **no recipe data**. It is an empty vessel: your own
  collection is built by your assistant in your environment.
- Thumbnails are stored inside the Space; the design intentionally avoids
  depending on external CDNs that may disappear.
- Prices/costs are never displayed anywhere in the app.

## License

MIT License. See [LICENSE](LICENSE).
