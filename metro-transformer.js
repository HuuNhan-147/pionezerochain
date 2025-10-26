const upstreamTransformer = require('@react-native/metro-babel-transformer');

module.exports.transform = async ({ src, filename, options }) => {
  // Replace import.meta with empty object
  if (src.includes('import.meta')) {
    src = src.replace(/import\.meta/g, '({})');
  }

  return upstreamTransformer.transform({ src, filename, options });
};