(function () {
  'use strict';
angular
  .module('BlurAdmin.theme')
  .directive('rowSelectAll', rowSelectAll)  

function rowSelectAll() {

  return {
    require: '^stTable',
    template: '<input type="checkbox">',
    scope: {
      all: '=rowSelectAll',
      selected: '='
    },
    link: function (scope, element) {
      var checkbox = element.find('input');

      function updateHeaderState() {
        var s = angular.isArray(scope.selected) ? scope.selected.length : 0;
        var a = angular.isArray(scope.all) ? scope.all.length : 0;

        if (s === a && s > 0 && a > 0) {
          checkbox.prop('checked', true);
          scope.isAllSelected = false;
        } else {
          checkbox.prop('checked', false);
          scope.isAllSelected = true;
        }
      }

      scope.isAllSelected = true;

      element.bind('click', function () {
        scope.$apply(function () {
          if (!angular.isArray(scope.all) || scope.all.length === 0) {
            checkbox.prop('checked', false);
            scope.isAllSelected = true;
            return;
          }
          angular.forEach(scope.all, function (val) {
            val.isSelected = scope.isAllSelected;
          });
        });
      });

      scope.$watchCollection('selected', updateHeaderState);
      scope.$watch('all.length', updateHeaderState);
    }
  };
}


})();