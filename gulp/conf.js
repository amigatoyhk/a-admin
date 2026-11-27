/**
 *  This file contains the variables used in other gulp files
 *  which defines tasks
 */

var log = require('fancy-log');
var chalk = require('chalk');

/**
 *  The main paths of your project
 */
exports.paths = {
  src: 'src',
  dist: 'release',
  devDist: 'dev-release',
  tmp: '.tmp',
  e2e: 'e2e'
};

/**
 *  Wiredep config
 */
exports.wiredep = {
  exclude: [/\/bootstrap\.js$/, /\/bootstrap-sass\/.*\.js/, /\/require\.js/],
  directory: 'bower_components'
};

/**
 *  Common implementation for an error handler of a Gulp plugin
 */
exports.errorHandler = function(title) {
  'use strict';

  return function(err) {
    log(chalk.red('[' + title + ']'), err.toString());
    console.error(err);
    this.emit('end');
  };
};
