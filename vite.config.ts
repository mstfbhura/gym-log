import {defineConfig, type Plugin} from 'vite';
import react from '@vitejs/plugin-react-swc';
import stylex from '@stylexjs/unplugin';

const NODE_MODULES = /[\\/]node_modules[\\/]/;

/**
 * Compile StyleX in this app's own source only.
 *
 * Astryx packages ship prebuilt CSS (astryx.css, theme.css) and must never go
 * through the StyleX compiler (`npx astryx docs styling-overview`). Out of the
 * box, @stylexjs/unplugin compiles any file that imports @stylexjs/stylex,
 * node_modules included, and removes every package that depends on StyleX
 * from Vite's dependency pre-bundling. This wrapper skips node_modules in the
 * transform and drops the pre-bundling change, so Astryx stays prebuilt.
 */
function stylexForAppSource(): Plugin {
  const plugin = stylex.vite() as Plugin;
  const transform = plugin.transform as Function;
  const transformInclude = (plugin as any).transformInclude as
    | ((id: string) => boolean)
    | undefined;
  return {
    ...plugin,
    config: undefined,
    transformInclude: (id: string) =>
      !NODE_MODULES.test(id) && (transformInclude?.(id) ?? true),
    transform(this: unknown, code: string, id: string, ...rest: unknown[]) {
      if (NODE_MODULES.test(id)) return null;
      return transform.call(this, code, id, ...rest);
    },
  } as Plugin;
}

// GitHub Pages serves the site from /gym-log/; the workflow sets VITE_BASE.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [stylexForAppSource(), react()],
});
