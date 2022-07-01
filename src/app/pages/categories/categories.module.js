/**
 * @author v.lugovsky
 * created on 16.12.2015
 */
(function () {
  'use strict';

  angular.module('BlurAdmin.pages.categories', [])
      .config(routeConfig);

  /** @ngInject */
  function routeConfig($stateProvider, $urlRouterProvider) {
    $stateProvider
        .state('categories', {
          url: '/categories',
          template : '<ui-view  autoscroll="true" autoscroll-body-top></ui-view>',
          abstract: true,
          controller: 'CategoriesCtrl',
          title: 'Categories Manager',
          sidebarMeta: {
            icon: 'fa fa fa-image',
            order: 1,
          },
        }).state('categories.list', {
          url: '/list',
          templateUrl: 'app/pages/categories/widgets/categoriesTree.html',
          title: 'List',
          sidebarMeta: {
            order: 100,
          },
        }).state('categories.detail', {
          url: '/detail/:id',
          templateUrl: 'app/pages/categories/widgets/categoriesDetail.html',
          title: 'Detail',
          controller: 'CategoriesdetailCtrl', 
          resolve: {
            categoriesmodels:function($stateParams,CategoriesService){
              
              return CategoriesService.getcategories($stateParams.id);
            },
            cateloguelist:function(ProductService){
              return ProductService.getcateloguelist();
            }
          }       
        }).state('categories.create',{
          url: '/create/', 
          templateUrl: 'app/pages/categories/widgets/categoriesDetail.html',
          title: 'Create categories',
            sidebarMeta: {
            order: 110,
          },
          controller: 'CategoriesdetailCtrl',
          resolve: {
            categoriesmodels:function($stateParams,CategoriesService){
             return CategoriesService.getcategoriesmodel();
            },
            cateloguelist:function(ProductService){
              return ProductService.getcateloguelist();
            }
          } 
        });
         $urlRouterProvider.when('/categories','/categories/list');
  }

})();
