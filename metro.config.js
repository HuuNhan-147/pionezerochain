const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const defaultConfig = getDefaultConfig(__dirname);

const config = {
  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
    babelTransformerPath: require.resolve('./metro-transformer.js'),
  },
  resolver: {
    blockList: [
      /node_modules\/.*\/android\/build\/.*/,
      /node_modules\/.*\/ios\/build\/.*/,
    ],
    sourceExts: [...defaultConfig.resolver.sourceExts, 'cjs', 'mjs'],
  },
  watchFolders: [__dirname],
};

module.exports = mergeConfig(defaultConfig, config);