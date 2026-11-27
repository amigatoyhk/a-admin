'use strict';

var gulp = require('gulp');

/**
 * Load gulp tasks in dependency order
 */
require('./gulp/conf');
require('./gulp/images');
require('./gulp/styles');
require('./gulp/scripts');
require('./gulp/inject');
require('./gulp/build');
require('./gulp/devRelease');
require('./gulp/watch');
require('./gulp/server');
require('./gulp/docs');
require('./gulp/marketplace');

/**
 * Default task: clean temporaries directories and launch build
 */
gulp.task('default', gulp.series('clean', 'build'));
