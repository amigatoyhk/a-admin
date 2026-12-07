'use strict';

var path = require('path');
var gulp = require('gulp');
var conf = require('./conf');
var del = require('del');
var mainBowerFiles = require('main-bower-files');

var $ = require('gulp-load-plugins')();

gulp.task('partials', function () {
  return gulp.src([
    path.posix.join(conf.paths.src.replace(/\\/g, '/'), 'app/**/*.html'),
    path.posix.join(conf.paths.tmp.replace(/\\/g, '/'), 'serve/app/**/*.html')
  ], { allowEmpty: true })
    .pipe($.htmlmin({
      collapseWhitespace: true,
      removeComments: true,
      caseSensitive: true
    }))
    .pipe($.angularTemplatecache('templateCacheHtml.js', {
      module: 'BlurAdmin',
      root: 'app'
    }))
    .pipe(gulp.dest(path.join(conf.paths.tmp, '/partials/')));
});

gulp.task('html', gulp.series(
  gulp.parallel('inject', 'partials'),
  function () {
    var partialsInjectFile = gulp.src(path.join(conf.paths.tmp, '/partials/templateCacheHtml.js'), { read: false, allowEmpty: true });
    var partialsInjectOptions = {
      starttag: '<!-- inject:partials -->',
      ignorePath: path.join(conf.paths.tmp, '/partials'),
      addRootSlash: false
    };

    var htmlFilter = $.filter('**/*.html', { restore: true, dot: true });
    var jsFilter = $.filter('**/*.js', { restore: true, dot: true });
    var cssFilter = $.filter('**/*.css', { restore: true, dot: true });
    var notHtmlFilter = $.filter(['**/*', '!**/*.html'], { restore: true });

    return gulp.src(path.join(conf.paths.tmp, '/serve/*.html'), { base: path.join(conf.paths.tmp, 'serve'), allowEmpty: true })
      .pipe($.inject(partialsInjectFile, partialsInjectOptions))
      .pipe($.useref())
      .pipe(jsFilter)
      .pipe($.sourcemaps.init())
      .pipe($.ngAnnotate())
      .pipe($.uglify()).on('error', conf.errorHandler('Uglify'))
      .pipe($.sourcemaps.write('maps'))
      .pipe(jsFilter.restore)
      .pipe(cssFilter)
      .pipe($.sourcemaps.init())
      .pipe($.replace('../../bower_components/bootstrap-sass/assets/fonts/bootstrap/', '../fonts/'))
      .pipe($.cleanCss({ processImport: false }))
      .pipe($.sourcemaps.write('maps'))
      .pipe(cssFilter.restore)
      .pipe(notHtmlFilter)
      .pipe($.rev())
      .pipe(notHtmlFilter.restore)
      .pipe($.revReplace())
      .pipe(htmlFilter)
      .pipe($.htmlmin({
        collapseWhitespace: true,
        removeComments: true,
        caseSensitive: true
      }))
      .pipe(htmlFilter.restore)
      .pipe(gulp.dest(path.join(conf.paths.dist, '/')))
      .pipe($.size({ title: path.join(conf.paths.dist, '/'), showFiles: true }));
  }
));

gulp.task('fonts', function () {
  return gulp.src(mainBowerFiles('**/*.{eot,svg,ttf,woff,woff2}'), { allowEmpty: true })
    .pipe($.flatten())
    .pipe(gulp.dest(path.join(conf.paths.dist, '/fonts/')));
});

gulp.task('authjs', function () {
  return gulp.src(path.join(conf.paths.tmp, 'serve', '/alone/**'), { base: path.join(conf.paths.tmp, 'serve'), allowEmpty: true })
    .pipe(gulp.dest(path.join(conf.paths.dist)));
});

gulp.task('other:src', function () {
  return gulp.src([
    path.join(conf.paths.src, '/**/*'),
    '!' + path.join(conf.paths.src, '/**/*.{html,css,js,scss,md}')
  ], { base: conf.paths.src, allowEmpty: true })
    .pipe($.filter(function (file) { return file.stat.isFile(); }))
    .pipe(gulp.dest(path.join(conf.paths.dist, '/')));
});

gulp.task('other:vendor', function () {
  return gulp.src(
    path.join(conf.paths.tmp, '/serve/assets/img/theme/vendor/**/*'),
    { base: path.join(conf.paths.tmp, 'serve'), allowEmpty: true }
  )
    .pipe($.filter(function (file) { return file.stat.isFile(); }))
    .pipe(gulp.dest(path.join(conf.paths.dist, '/')));
});

gulp.task('other', gulp.series('copyVendorImages', gulp.parallel('other:src', 'other:vendor')));

gulp.task('copyjslib', function () {
  return gulp.src([
    path.join(conf.paths.tmp, 'serve', '/jslib/**')
  ], { base: path.join(conf.paths.tmp, 'serve'), allowEmpty: true })
    .pipe(gulp.dest(path.join(conf.paths.dist)));
});

gulp.task('clean', function () {
  return del([path.join(conf.paths.dist, '/'), path.join(conf.paths.tmp, '/')]);
});

gulp.task('build', gulp.series(
  'clean',
  gulp.parallel('html', 'fonts', 'other'),
  gulp.parallel('authjs', 'copyjslib')
));
