(function () {
  'use strict';

  angular.module('BlurAdmin.theme')
      .directive('csSelect', csSelect);

      function csSelect(){
      return {
        require: '^stTable',
        template: '<input type="checkbox"/>',
        scope: {
            row: '=csSelect'
        },
        link: function (scope, element, attr, ctrl) {
            var checkbox = element.find('input');

            element.bind('click', function (evt) {
                if (!scope.row || evt.target === checkbox[0]) {
                    return;
                }
                scope.$apply(function () {
                    ctrl.select(scope.row, 'multiple');
                });
            });

            checkbox.bind('change', function () {
                if (!scope.row) {
                    return;
                }
                scope.$apply(function () {
                    var targetSelected = checkbox.prop('checked');
                    if (Boolean(scope.row.isSelected) !== targetSelected) {
                        ctrl.select(scope.row, 'multiple');
                    }
                });
            });

            scope.$watch('row.isSelected', function (newValue) {
                if (newValue === true) {
                    element.parent().addClass('st-selected');
                    checkbox.prop('checked', true);
                } else {
                    element.parent().removeClass('st-selected');
                    checkbox.prop('checked', false);
                }
            });
        }
    };	
      }

})();