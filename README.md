# @gwenjs/sprite

Animated sprites for the [GWEN](https://github.com/gwenjs/gwen) game framework, on any renderer.

Work in progress: nothing is published yet. The plan is in
[issue #1](https://github.com/gwenjs/sprite/issues/1).

| Entry | Names |
|---|---|
| `@gwenjs/sprite` | `box`, `defineSheet`, `image`, `preloadLooks`, `sprite`, `useSprite`, `GwenSpriteError`, `SpriteErrorCodes`; types `BoxStyle`, `ImageStyle`, `Sprite`, `SpriteChange`, `SpriteClip`, `SpriteErrorCode`, `SpriteSheet`, and `AssetRef`, `HexColor`, `Look`, `LookSubject`, `VisualStyle` of `@gwenjs/schema` |
| `@gwenjs/sprite/module` | `default`, the module to list in `gwen.config.ts` |

The module is optional: it only adds the auto-imports, and a game without it imports each function from `@gwenjs/sprite`.

## Work on the package

The framework is not on npm. Install it from the tarballs of a green run of gwenjs/gwen, with the
script that the CI uses. `<gwen>` is a checkout of gwenjs/gwen and `<stack>` an empty directory:

```sh
node <gwen>/scripts/stack/latest-run.mjs --branch v1-alpha   # prints the run id
gh run download <run-id> -R gwenjs/gwen -n stack-tarballs -D <stack>
cd <stack>   # not in the package: its .npmrc would break the script
node <gwen>/scripts/stack/registry.mjs run --out . --satellite <this-directory> --cmd "pnpm build"
```

The script moves the `@gwenjs/*` pins of `package.json` and the lockfile to the version of that run, and
writes a `.npmrc` with the address of a registry that stops with it: delete `.npmrc`, and restore the
two other files if you do not want the new pins. `git grep -n 127.0.0.1 package.json pnpm-lock.yaml` must find nothing.

Then `pnpm lint`, `pnpm format:check`, `pnpm test` and `pnpm test:wasm` (a real engine). `pnpm docs:dev` shows the docs.
The tests read `dist`, so build first.

`pnpm test:e2e` builds the game of `fixtures/hero` with `@gwenjs/renderer-html`, then with
`@gwenjs/renderer-three`, and runs the same tests on both in Chromium. The two renderers are not in the
tarballs: add `--publish https://github.com/gwenjs/renderer-html --publish https://github.com/gwenjs/renderer-three`
to the script above, and run the tests with its `--cmd`, while its registry is up.
