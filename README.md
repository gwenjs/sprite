# @gwenjs/sprite

Animated sprites for the [GWEN](https://github.com/gwenjs/gwen) game framework, on any renderer.

Work in progress: nothing is published yet, and nothing is drawn yet. The plan is in
[issue #1](https://github.com/gwenjs/sprite/issues/1). Docs: <https://gwenjs.github.io/sprite/>.

| Entry | Names |
|---|---|
| `@gwenjs/sprite` | `defineSheet`; types `SpriteClip`, `SpriteSheet` |
| `@gwenjs/sprite/module` | `default`, the module to list in `gwen.config.ts` |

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
two other files if you do not want the new pins. `git grep -n 127.0.0.1` must find it in this README only.

Then `pnpm lint`, `pnpm format:check` and `pnpm test`. `pnpm docs:dev` shows the docs. The tests read `dist`, so build first.
