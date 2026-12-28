# @gwenjs/sprite

Animated sprites for the [GWEN](https://github.com/gwenjs/gwen) game framework, on any renderer.

Work in progress: nothing is published yet, and the package has no public name yet. The plan is in
[issue #1](https://github.com/gwenjs/sprite/issues/1).

| Entry | What |
|---|---|
| `@gwenjs/sprite` | What a game uses |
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

Then, in this directory: `pnpm lint`, `pnpm format:check` and `pnpm test`. The tests read `dist`, so
build first. Before a push, `git grep -n 127.0.0.1 -- pnpm-lock.yaml` must print nothing.
