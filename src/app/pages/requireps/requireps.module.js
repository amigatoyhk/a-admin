/**
 * @author v.lugovsky
 * created on 16.12.2015
 */
(function () {
  'use strict';

  angular.module('BlurAdmin.pages.requireps', [
    'angularFileUpload',
    'ngFileUpload'
    ])
      .config(routeConfig);

  /** @ngInject */
  function routeConfig($stateProvider, $urlRouterProvider) {
    $stateProvider
        .state('requireps', {
          url: '/requireps',
          template : '<ui-view  autoscroll="true" autoscroll-body-top></ui-view>',
          abstract: true,
          controller: 'RequirepsCtrl',
          title: 'Require Purchase',
          sidebarMeta: {
            icon: 'fa fa fa-image',
            order: 1,
          },
        }).state('requireps.list', {
          url: '/list',
          templateUrl: 'app/pages/requireps/smart/tables.html',
          title: 'List',
          sidebarMeta: {
            order: 100,
          },
        }).state('requireps.detail', {
          url: '/detail/:id',
          templateUrl: 'app/pages/requireps/widgets/requirepsDetail.html',
          title: 'Detail',
          controller: 'RequirepsdetailCtrl', 
          resolve: {
            rpmodels:function($stateParams,RequirepsService){
              
              return RequirepsService.getdetail($stateParams.id);
            }, 
          }       
        });
         $urlRouterProvider.when('/requireps','/requireps/list');
  }

})();
