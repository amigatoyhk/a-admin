'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');

var browserSync = require('browser-sync');
var $ = require('gulp-load-plugins')();

function buildScripts() {
  var stream = gulp.src(path.join(conf.paths.src, '/app/**/*.js'));
  if (typeof $.eslint === 'function') {
    stream = stream.pipe($.eslint()).pipe($.eslint.format());
  }
  return stream.pipe($.size());
}

gulp.task('scripts', function() {
  return buildScripts();
});

gulp.task('scripts-reload', function() {
  return buildScripts()
    .pipe(browserSync.stream());
});
