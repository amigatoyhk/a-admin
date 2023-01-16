/**
 * @author v.lugovsky
 * created on 16.12.2015
 */
(function() {
	'use strict';

	angular.module('BlurAdmin.pages.requireps')
		.controller('RequirepsdetailCtrl', RequirepsdetailCtrl);
	/** @ngInject */
	function RequirepsdetailCtrl($scope, $filter, $localStorage, RequirepsService, rpmodels, FileUploader, $http, Upload, $timeout,$state) {
		$scope.detail = rpmodels.data;
		// $scope.imageflaglist=imageflag.data;
		

		/**
		 * 提交表单
		 * @Author    Robert      Zeng
		 * @DateTime  2018-06-14
		 * @copyright [copyright]
		 * @license   [license]
		 * @version   [version]
		 * @return    {[type]}    [description]
		 */
		$scope.processForm = function() {
			layer.load(1);
			$http({
					method: 'POST',
					url: $scope.app.host + "/images/save/",
					data: $.param($scope.detail), // pass in data as strings

					headers: {
						'Content-Type': 'application/x-www-form-urlencoded'
					} // set the headers so angular passing info as form data (not request payload)
				})
				.success(function(data) {
					layer.closeAll('loading');


					if (data.status) {
						$scope.detail.id = data.data;
						// if not successful, bind errors to error variables
						layer.alert('Update success');
						$state.go('images.list');
					} else {
						// if successful, bind success message to message
						layer.alert(data.msg);
					}
				});
		};


	}

})();