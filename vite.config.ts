import { defineConfig, loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';
import { copyFileSync, readFileSync } from 'fs';

// https://vitejs.dev/config/
export default ({ mode }) => {
    if (mode === 'development') {
        process.env = { ...process.env, ...loadEnv(mode, process.cwd()) };
    }

    let key = 'default';
    try {
        const manifestPath = resolve(__dirname, 'manifest.json');
        const manifestContent = readFileSync(manifestPath, 'utf-8');
        const manifest = JSON.parse(manifestContent);
        key = manifest.key || 'default';
    } catch (error) {
        console.warn('Could not read manifest.json, will use `default` for key.');
    }

    const isDevelopment = mode === 'development';
    const buildMode = process.env.VITE_BUILD_MODE || 'simple';
    const globalName = `ChurchToolsExtension_${key}`;

    console.log(`Building in ${buildMode} mode for key: ${key}`);

    const simpleBuildConfig = {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: globalName,
            formats: ['es'],
            fileName: (format) => `extension.${format}.js`,
        },
        rollupOptions: {
            output: {
                inlineDynamicImports: true,
            },
        },
    };

    const advancedBuildConfig = {
        lib: {
            entry: resolve(__dirname, 'src/index.ts'),
            name: globalName,
            formats: ['es'],
            fileName: (format) => `extension.${format}.js`,
        },
        rollupOptions: {
            output: {
                manualChunks: undefined,
            },
        },
        modulePreload: false,
        chunkSizeWarningLimit: 100,
    };

    const copyManifestPlugin = {
        name: 'copy-manifest',
        closeBundle() {
            const manifestSource = resolve(__dirname, 'manifest.json');
            const manifestDest = resolve(__dirname, 'dist/manifest.json');
            try {
                copyFileSync(manifestSource, manifestDest);
                console.log('✓ Copied manifest.json to dist/');
            } catch (error) {
                console.error('Failed to copy manifest.json:', error);
            }
        },
    };

    return defineConfig({
        base: `/extensions/${key}/`,
        build: isDevelopment ? {} : (buildMode === 'advanced' ? advancedBuildConfig : simpleBuildConfig),
        plugins: [
            tailwindcss(),
            ...(!isDevelopment ? [copyManifestPlugin] : []),
        ],
    });
};
