'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');
var mainBowerFiles = require('main-bower-files');

var $ = require('gulp-load-plugins')();
var _ = require('lodash');

gulp.task('dev-fonts', function () {
  return gulp.src(mainBowerFiles(), { allowEmpty: true })
      .pipe($.filter('**/*.{eot,svg,ttf,woff,woff2}'))
      .pipe($.flatten())
      .pipe(gulp.dest(path.join(conf.paths.devDist, 'fonts')));
});

gulp.task('dev-copy-lib', function () {
  var assets = require('wiredep')(_.extend({}, conf.wiredep));
  var srcList = [];
  if (assets.js) srcList.push.apply(srcList, assets.js);
  if (assets.css) srcList.push.apply(srcList, assets.css);
  return gulp.src(srcList, { allowEmpty: true })
      .pipe(gulp.dest(path.join(conf.paths.devDist, 'lib')));
});

gulp.task('dev-copy-assets', gulp.series(
  gulp.parallel('inject', 'dev-copy-lib', 'dev-fonts'),
  function () {
    return gulp.src([
      conf.paths.src + '/**/*',
      path.join(conf.paths.tmp, '/serve/**/*')
    ], { allowEmpty: true })
      .pipe(gulp.dest(conf.paths.devDist));
  }
));

gulp.task('dev-css-replace', gulp.series('dev-copy-assets', function() {
  return gulp.src(path.join(conf.paths.devDist, '*.html'), { allowEmpty: true })
      .pipe($.replace(/<link rel="stylesheet" href="\.\.\/bower_components\/.*\/(.*)"\s*?\/>/g, '<link rel="stylesheet" href="lib/$1" >'))
      .pipe(gulp.dest(conf.paths.devDist));
}));

gulp.task('dev-js-replace', gulp.series('dev-copy-assets', function() {
  return gulp.src(path.join(conf.paths.devDist, '*.html'), { allowEmpty: true })
      .pipe($.replace(/<script src="\.\.\/bower_components\/.*\/(.*)"\s*?>/g, '<script src="lib/$1">'))
      .pipe(gulp.dest(conf.paths.devDist));
}));

gulp.task('dev-release', gulp.series(gulp.parallel('dev-css-replace', 'dev-js-replace')));
