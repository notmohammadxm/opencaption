import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: '.',
  outDir: '.output',
  modules: [],
  manifest: ({ browser }) => ({
    name: 'OpenDub — Local Live Dubbing',
    description: 'Translate and dub browser media locally, with user-controlled models.',
    version: '0.1.0',
    ...(browser === 'chrome' ? { minimum_chrome_version: '116' } : {}),
    permissions: browser === 'chrome'
      ? ['storage', 'activeTab', 'scripting', 'tabCapture', 'offscreen']
      : ['storage', 'activeTab', 'scripting'],
    action: { default_title: 'OpenDub' },
    optional_host_permissions: ['https://huggingface.co/*', 'https://*.hf.co/*'],
    ...(browser === 'chrome' ? {
      content_security_policy: {
        extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'; worker-src 'self' blob:;",
      },
    } : {}),
    browser_specific_settings: browser === 'firefox'
      ? { gecko: { id: 'opendub@local-first.org', strict_min_version: '128.0' } }
      : undefined,
  }),
});