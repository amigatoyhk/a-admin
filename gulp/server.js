'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');

var browserSync = require('browser-sync');
var browserSyncSpa = require('browser-sync-spa');

function browserSyncInit(baseDir, browser) {
  browser = browser === undefined ? 'default' : browser;

  var routes = null;
  if (baseDir === conf.paths.src || (Array.isArray(baseDir) && baseDir.indexOf(conf.paths.src) !== -1)) {
    routes = {
      '/bower_components': 'bower_components'
    };
  }

  var server = {
    baseDir: baseDir,
    routes: routes
  };

  var port = parseInt(process.env.PORT, 10) || 4000;

  browserSync.instance = browserSync.init({
    startPath: '/',
    server: server,
    browser: browser,
    ghostMode: false,
    port: port,
    ui: {
      port: port + 1
    }
  });
}

browserSync.use(browserSyncSpa({
  selector: '[ng-app]'
}));

gulp.task('serve', gulp.series('watch', function () {
  browserSyncInit([path.join(conf.paths.tmp, '/serve'), conf.paths.src]);
}));

gulp.task('serve:dist', gulp.series('build', function () {
  browserSyncInit(conf.paths.dist);
}));

gulp.task('serve:e2e', gulp.series('inject', function () {
  browserSyncInit([path.join(conf.paths.tmp, '/serve'), conf.paths.src], []);
}));

gulp.task('serve:e2e-dist', gulp.series('build', function () {
  browserSyncInit(conf.paths.dist, []);
}));
