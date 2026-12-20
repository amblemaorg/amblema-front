module.exports = {
  // Empty externals forces Webpack to bundle all node_modules into the server bundle.
  // Alias chart.js to its ESM build so `registerables` is exported in Node (ng2-charts 3).
  resolve: {
    alias: {
      'chart.js$': require.resolve('chart.js/dist/chart.esm.js'),
    },
  },
};
