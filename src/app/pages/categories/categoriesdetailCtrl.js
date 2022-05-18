/**
 * @author v.lugovsky
 * created on 16.12.2015
 */
(function() {
	'use strict';

	angular.module('BlurAdmin.pages.categories')
		.controller('CategoriesdetailCtrl', CategoriesdetailCtrl);
	/** @ngInject */
	function CategoriesdetailCtrl($scope, $filter, $localStorage, CategoriesService, categoriesmodels, FileUploader, $http, Upload, $timeout,$state,cateloguelist) {
		$scope.detail = categoriesmodels.data;
		var auth = $localStorage.auth;
		//catagories image uploader
		var uploader = $scope.uploader = new FileUploader({ //图片上传插件
			url: $localStorage.fileapi,
			alias: 'file',
			headers: {
				'Authorization': auth
			},
			autoUpload: true
		});
		uploader.showtable = false;
		uploader.filters.push({ //图片上传过滤器
			name: 'imageFilter',
			fn: function(item /*{File|FileLikeObject}*/ , options) {
				var type = '|' + item.type.slice(item.type.lastIndexOf('/') + 1) + '|';
				return '|jpg|png|jpeg|bmp|gif|'.indexOf(type) !== -1;
			}
		});

		uploader.onAfterAddingFile = function(fileItem) {
			//console.info('onAfterAddingFile', fileItem);
			uploader.showtable = true;
		};
		uploader.onCompleteItem = function(fileItem, response, status, headers) {
			console.info('onCompleteItem', fileItem, response, status, headers);
			console.log(status);
			if (response.status) {

				$scope.detail.categories_full_image = response.data.url;
				$scope.detail.categories_image = response.data.path;

			} else {
				console.error(response.msg);
				layer.alert(response.msg);
			}
		};
		uploader.onCompleteAll = function() {
			uploader.clearQueue(); //清除上传队列
			uploader.showtable = false;
			console.info('onCompleteAll');
		};
		//catagories app image uploader
		var appimguploader = $scope.appimguploader = new FileUploader({ //图片上传插件
			url: $localStorage.fileapi,
			alias: 'file',
			headers: {
				'Authorization': auth
			},
			autoUpload: true
		});
		appimguploader.showtable = false;
		appimguploader.filters.push({ //图片上传过滤器
			name: 'imageFilter',
			fn: function(item /*{File|FileLikeObject}*/ , options) {
				var type = '|' + item.type.slice(item.type.lastIndexOf('/') + 1) + '|';
				return '|jpg|png|jpeg|bmp|gif|'.indexOf(type) !== -1;
			}
		});

		appimguploader.onAfterAddingFile = function(fileItem) {
			//console.info('onAfterAddingFile', fileItem);
			appimguploader.showtable = true;
		};
		appimguploader.onCompleteItem = function(fileItem, response, status, headers) {
			console.info('onCompleteItem', fileItem, response, status, headers);
			console.log(status);
			if (response.status) {

				$scope.detail.app_full_image = response.data.url;
				$scope.detail.categories_app_image = response.data.path;

			} else {
				console.error(response.msg);
				layer.alert(response.msg);
			}
		};
		
		
		
		
		var b={categories_id:0,categories_name:'Top parent'};
		cateloguelist.data.unshift(b);
		$scope.cateloguelist = cateloguelist.data;
		
		if(!$scope.detail.categories_id){
			console.log("create categories");
			$scope.detail.parent_id=$scope.cateloguelist[0].categories_id;
		}
		appimguploader.onCompleteAll = function() {
			appimguploader.clearQueue(); //清除上传队列
			appimguploader.showtable = false;
			console.info('onCompleteAll');
		};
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
					url: $scope.app.host + "/Categories/save",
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
						$state.go('categories.list');
					} else {
						// if successful, bind success message to message
						layer.alert(data.msg);
					}
				});
		};


	}

})();