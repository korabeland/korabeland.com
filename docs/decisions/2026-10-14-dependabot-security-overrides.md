# Dependabot security overrides (2026-10-14)

The four overrides added for this alert batch are listed below. They address dependencies whose current parent ranges do not resolve to patched versions. Where an existing parent range allows a patched release, the lockfile selects that release without an override.

| Override | Alert fixed | Why the parent cannot fix it |
| --- | --- | --- |
| `@vercel/routing-utils>path-to-regexp` 6.3.0 | path-to-regexp < 6.3.0 (high) | `@vercel/routing-utils` 6.6.0 (latest) pins 6.1.0 exactly. |
| `storybook>esbuild` 0.28.1 | esbuild < 0.28.1 (low) | Storybook accepts esbuild through 0.27, while other consumers accept 0.28.1. tsx is upgraded to 4.23.15, which accepts esbuild ~0.28.0. |
| `tmp@<0.2.6`, `uuid@^8` | matching alerts | These parents do not currently select a patched compatible release. |

The patched `fflate`, `proxy-addr`, `compression`, `js-yaml` 3, `ip-address`, and `ws` 7 releases are selected through their existing parent ranges. Lighthouse CI's Express and body-parser dependencies resolve to patched releases through their declared ranges, which also allows patched `qs` without an override.

The October alert batch also tracked `sprintf-js` and `extract-zip` as having no patched release at that time.

## Astro/Vercel advisories (2026-12-01)

The `@astrojs/vercel` dependency tree included vulnerable `ws` and `tar` releases. The overrides below select patched releases for GHSA-37g9-w4hg-h9qr and GHSA-25mm-r35j-6hgm. The `tar` override crosses from major version 7 to 8 because the patched line is version 8.

| Override | Patched release selected |
| --- | --- |
| `ws@^8` → `^8.23.0` | `ws` 8.23.1 |
| `tar@^7` → `^8.0.0` | `tar` 8.0.5 |

## Audit exception (2026-11-17)

`GHSA-fc5q-39xc-vjpf` affects `picomatch` through `astro > unstorage > anymatch > picomatch`. As of 2026-11-17, the newest `picomatch` release is 4.0.7, and the advisory covers versions through 4.0.7, so no patched version is available.

This is a build-time dependency of the static site; visitor requests do not reach it. The production audit ignores only this GHSA through `pnpm.auditConfig.ignoreGhsas` in `package.json`. Remove the exception when `picomatch` ships a patched version. Other high-severity production advisories remain blocking.

## Alert batch 2026-12-22 (forced major versions)

The overrides below clear the open Dependabot alerts on `semver`, `qs`, `fast-uri`, `fflate`, `minimatch`, `css-what` and `@vitest/mocker`. `vitest` moves to ^4.1.12 for the mocker fix. The `minimatch` override replaces the earlier `^10.2.6` pin under the same key, since a package can have one override per name.

| Override | Resolved | Forced over | Drop when |
| --- | --- | --- | --- |
| `minimatch` ^11.0.8 (was ^10.2.6) | 11.0.21 | `glob` 7.2.3, which declares `minimatch` ^3.1.1. It reaches the tree through `rimraf` 3 and `chrome-launcher`, under `@lhci/cli`. | `pnpm why glob` lists no 7.x version. `@keystatic/core` 0.6.10 and `glob` 14 already declare ^11.0.8, so only the `glob` 7 path needs the override. |
| `css-what` ^8.1.0 | 8.1.0 | `svgo` 4.1.0, which declares `css-what` ^7.0.0. `astro` pulls it in. | `svgo` declares `css-what` ^8.1.0 itself. |
| `css-select` ^7.0.0 | 7.0.0 | `svgo` 4.1.0, which declares `css-select` ^6.0.0. | `svgo` declares `css-select` ^7.0.0 itself. [svg/svgo#2357](https://github.com/svg/svgo/pull/2357) proposes this and the `css-what` change; it was open on 2026-12-22. |

The `css-select` override fixes `domutils`, not `css-select`. GHSA-42h4-gpjh-8xhf (high) and four moderate `domutils` advisories are fixed only in `domutils` 4.1.0, with no patched 3.x release. `css-select` 6 declares `domutils` ^3.2.2, while `css-select` 7 declares ^4.0.2, so moving the parent keeps both packages on versions made for each other. Overriding `domutils` alone would run `css-select` 6 on a major version it does not declare.

The other overrides stay inside their current major version, so they need no drop condition beyond the parent ranges reaching the patched release. Check them with `pnpm why <name>` when a parent updates.
