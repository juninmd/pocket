// Side-effect CSS imports are bundled by webpack (style-loader/css-loader).
// TypeScript 6 checks side-effect imports (noUncheckedSideEffectImports), so declare them.
declare module '*.css';
