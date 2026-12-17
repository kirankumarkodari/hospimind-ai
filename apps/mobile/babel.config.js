/** NativeWind needs its own JSX functions, so that `className` works on React Native components. */
module.exports = (api) => {
  api.cache(true);
  return { presets: [['babel-preset-expo', { jsxImportSource: 'nativewind' }], 'nativewind/babel'] };
};
