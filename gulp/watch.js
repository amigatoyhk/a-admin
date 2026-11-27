'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');

var browserSync = require('browser-sync');

gulp.task('watch', gulp.series('inject', function (done) {
  gulp.watch([path.join(conf.paths.src, '/*.html'), 'bower.json'], gulp.series('inject-reload'));

  gulp.watch([
    path.join(conf.paths.src, '/sass/**/*.css'),
    path.join(conf.paths.src, '/sass/**/*.scss')
  ], gulp.series('styles-reload'));

  gulp.watch([
    path.join(conf.paths.src, '/app/**/*.js'),
    path.join(conf.paths.src, '/alone/*.js')
  ], gulp.series('scripts-reload'));

  gulp.watch(path.join(conf.paths.src, '/app/**/*.html')).on('change', function (file) {
    browserSync.reload(file);
  });

  done();
}));
