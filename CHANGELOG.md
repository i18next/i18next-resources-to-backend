### Unreleased

- fix: a loader that returns a promise of a plain object (`fetch().then((r) => r.json())`, `JSON.parse`) keeps a namespace with a top-level `default` key; since 1.1.2 any object with a `default` was unwrapped, so `{ "default": "…", "notFound": "…" }` became the characters of the string. Only a module from `import()` is unwrapped now, also the namespaces esbuild and Bun build without code splitting and Rollup inlines. Thanks [@adityasinghnx](https://github.com/adityasinghnx) ([#18](https://github.com/i18next/i18next-resources-to-backend/pull/18))

### 1.3.0

- fix: a loader without a callback calls the i18next callback only once. When that callback threw (for example from a `loaded` listener or the callback of `init` or `loadNamespaces`), it was called a second time with that error, so i18next marked the namespace that had just loaded as failed. The error now reaches your app: thrown from the call that started the load for a loader that returns a value, and an unhandled rejection for a loader that returns a promise, which ends a Node.js process unless you handle `unhandledRejection`. Thanks [@SudeepGowda55](https://github.com/SudeepGowda55) ([#17](https://github.com/i18next/i18next-resources-to-backend/pull/17))

### 1.2.4

- fix: i18next 26.7.0 deprecates guessing the calling convention of a backend from the number of parameters of its methods; the backend now declares it with `callbackApi`, so i18next calls `read` and `create` with a callback (and passes `create` its options), and debug mode no longer logs the deprecation notice. Older i18next versions ignore it.

### 1.2.3

- fix: allow empty `language`/`namespace` strings again (e.g. `defaultNS: ''`), rejected since 1.2.2 [#16](https://github.com/i18next/i18next-resources-to-backend/issues/16). An empty string cannot traverse the filesystem or reach `Object.prototype`, so it was never part of the attack surface.

### 1.2.2

- security: validate `language` and `namespace` in `read()` before they are passed to the loader. i18next resolves any string as a language unless `supportedLngs` is set, so these values can carry whatever a language detector picked up from the querystring, path or a cookie. The documented usage pattern is `import(`./locales/${language}/${namespace}.json`)`, and while a bundler compiles that template to a fixed context map, an unbundled ESM runtime (Node SSR) resolves the specifier against the filesystem, where a crafted value escapes the locales directory. Values containing `..`, `\`, control characters, `__proto__` / `constructor` / `prototype`, or longer than 128 characters are now rejected with an error and the loader is never called; `/` is rejected for `language` but allowed for `namespace`, where nested layouts such as `a/b` are legitimate. The same check keeps the static-resources lookup off `Object.prototype`.
