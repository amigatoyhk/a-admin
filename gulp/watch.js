'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');
require('./inject');

var browserSync = require('browser-sync');
const { Console } = require('console');

function isOnlyChange(event) {
  return event.type === 'changed';
}

gulp.task('watch', gulp.series('inject', function () {
  console.log("111111111111111111111");
  gulp.watch([path.join(conf.paths.src, '/*.html'), 'bower.json'], gulp.series('inject-reload'));
  console.log("222222222222222222222");
  gulp.watch([
    path.join(conf.paths.src, '/sass/**/*.css'),
    path.join(conf.paths.src, '/sass/**/*.scss')
  ], function(event) {
   
    if(isOnlyChange(event)) {
      gulp.start('styles-reload');
    } else {
      gulp.start('inject-reload');
    }
  });
  console.log("44444444444444444444444");
  gulp.watch([path.join(conf.paths.src, '/app/**/*.js'),path.join(conf.paths.src, '/alone/*.js')], function(event) {
    if(isOnlyChange(event)) {
      gulp.start('scripts-reload');
    } else {
      gulp.start('inject-reload');
    }
  });
  console.log("5555555555555555555");
  gulp.watch(path.join(conf.paths.src, '/app/**/*.html'), function(event) {
    browserSync.reload(event.path);
  });
}));
