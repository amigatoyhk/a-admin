'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');

var $ = require('gulp-load-plugins')();

var wiredep = require('wiredep').stream;
var _ = require('lodash');

var browserSync = require('browser-sync');

var injectAlone = function (options) {
  var injectStyles = gulp.src(options.css, { read: false, allowEmpty: true });

  var injectOptions = {
    ignorePath: [conf.paths.src, path.join(conf.paths.tmp, '/serve')],
    addRootSlash: false
  };

  return gulp.src(options.paths, { base: conf.paths.src })
    .pipe($.inject(injectStyles, injectOptions))
    .pipe(wiredep(_.extend({}, conf.wiredep)))
    .pipe(gulp.dest(path.join(conf.paths.tmp, '/serve')));
};

// 移动env.json文件
gulp.task('move_env', function () {
  return gulp.src(path.join(conf.paths.src, '/env.json'), { base: conf.paths.src, allowEmpty: true })
    .pipe(gulp.dest(path.join(conf.paths.tmp, '/serve')));
});

gulp.task('injectjslib', gulp.series('move_env', function () {
  return gulp.src([path.join(conf.paths.src, '/jslib/*'), path.join(conf.paths.src, '/jslib/**/*')], { base: conf.paths.src, allowEmpty: true })
    .pipe(gulp.dest(path.join(conf.paths.tmp, '/serve')));
}));

gulp.task('injectjsAlone', function () {
  return gulp.src(path.join(conf.paths.src, '/alone/*'), { base: conf.paths.src, allowEmpty: true })
    .pipe(gulp.dest(path.join(conf.paths.tmp, '/serve')));
});

gulp.task('injectAuth', gulp.series('stylesAuth', function () {
  var injectStyles = gulp.src([
    path.join(conf.paths.tmp, '/serve/app/auth.css'),
  ], { read: false, allowEmpty: true });
  var injectScripts = gulp.src([
    path.join(conf.paths.src, '/alone/alone.js'),
    path.join(conf.paths.src, '/alone/auth.js'),
  ], { allowEmpty: true });
  var injectOptions = {
    ignorePath: [conf.paths.src, path.join(conf.paths.tmp, '/serve')],
    addRootSlash: false
  };
  return gulp.src(path.join(conf.paths.src, '/auth.html'), { base: conf.paths.src })
    .pipe($.inject(injectScripts, injectOptions))
    .pipe($.inject(injectStyles, injectOptions))
    .pipe(wiredep(_.extend({}, conf.wiredep)))
    .pipe(gulp.dest(path.join(conf.paths.tmp, '/serve')));
}));

gulp.task('inject404', gulp.series('styles404', function () {
  return injectAlone({
    css: [path.join('!' + conf.paths.tmp, '/serve/app/vendor.css'), path.join(conf.paths.tmp, '/serve/app/404.css')],
    paths: path.join(conf.paths.src, '/404.html')
  });
}));

gulp.task('inject', gulp.series(
  gulp.parallel('scripts', 'styles', 'injectAuth', 'inject404', 'copyVendorImages', 'injectjsAlone', 'injectjslib'),
  function () {
    var injectStyles = gulp.src([
      path.join(conf.paths.tmp, '/serve/app/main.css'),
      path.join('!' + conf.paths.tmp, '/serve/app/vendor.css')
    ], { read: false, allowEmpty: true });

    var injectScripts = gulp.src([
      path.join(conf.paths.src, '/assets/js/**/*.js'),
      path.join(conf.paths.src, '/app/**/*.module.js'),
      path.join(conf.paths.src, '/app/**/*.js'),
      path.join('!' + conf.paths.src, '/app/**/*.spec.js'),
      path.join('!' + conf.paths.src, '/app/**/*.mock.js'),
    ], { allowEmpty: true });

    var injectOptions = {
      ignorePath: [conf.paths.src, path.join(conf.paths.tmp, '/serve')],
      addRootSlash: false
    };

    return gulp.src(path.join(conf.paths.src, '/index.html'), { base: conf.paths.src })
      .pipe($.inject(injectStyles, injectOptions))
      .pipe($.inject(injectScripts, injectOptions))
      .pipe(wiredep(_.extend({}, conf.wiredep)))
      .pipe(gulp.dest(path.join(conf.paths.tmp, '/serve')));
  }
));

gulp.task('inject-reload', gulp.series('inject', function (done) {
  browserSync.reload();
  done();
}));
