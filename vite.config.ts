import { defineConfig, Plugin } from 'vite';

function inlineJsPlugin(): Plugin {
  return {
    name: 'inline-js-for-itch',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') return;

      let html = htmlAsset.source;
      for (const [fileName, chunk] of Object.entries(bundle)) {
        if (chunk.type === 'chunk' && fileName.endsWith('.js')) {
          const escaped = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const tagRegex = new RegExp(
            `<script[^>]*src=["']\\.?/?${escaped}["'][^>]*>\\s*</script>`,
            'i'
          );
          if (tagRegex.test(html)) {
            html = html.replace(tagRegex, `<script type="module">\n${chunk.code}\n</script>`);
            delete bundle[fileName];
          }
        }
      }
      htmlAsset.source = html;
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [inlineJsPlugin()],
  build: {
    outDir: 'dist',
    assetsInlineLimit: 100000000
  }
});
