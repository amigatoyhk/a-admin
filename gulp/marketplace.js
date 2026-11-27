'use strict';

var path = require('path');
var gulp = require('gulp');
var zip = require('gulp-zip');
var rename = require('gulp-rename');

gulp.task('marketplace-release', gulp.series(
  'build',
  'dev-release',
  function (done) {
    var nameAndVersion = 'blur-admin-release';
    return gulp
      .src(['src/**', 'release/**', 'dev-release/**', 'gulp/**', 'bower.json', 'gulpfile.js', 'package.json', 'README.md', '.gitignore'], { base: ".", allowEmpty: true })
      .pipe(rename(function (path) {
        path.dirname = nameAndVersion + '/' + path.dirname;
      }))
      .pipe(zip(nameAndVersion + '.zip'))
      .pipe(gulp.dest('.'));
  }
));
