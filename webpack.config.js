const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');
const HtmlWebpackPlugin = require('html-webpack-plugin');

module.exports = {
  entry: {
    devtools: './src/devtools.ts',
    panel: './src/panel/index.tsx',
    background: './src/background.ts'
  },
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: '[name].js',
    clean: true
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: [/node_modules/, /\.test\.tsx?$/, /test-setup\.ts$/]
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader']
      }
    ]
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.js']
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        { from: 'manifest.json', to: 'manifest.json' },
        { from: 'src/styles/cirus-ui.css', to: 'styles/cirus-ui.css' }
      ]
    }),
    new HtmlWebpackPlugin({
      template: './src/devtools.html',
      filename: 'devtools.html',
      chunks: ['devtools']
    }),
    new HtmlWebpackPlugin({
      template: './src/panel/panel.html',
      filename: 'panel.html',
      chunks: ['panel']
    })
  ],
  optimization: {
    splitChunks: {
      chunks: 'all'
    }
  }
};
