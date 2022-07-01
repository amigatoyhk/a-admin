/**
 * @author v.lugovsky
 * created on 16.12.2015
 */
(function () {
  'use strict';

  angular.module('BlurAdmin.pages.categories')
    .controller('CategoriesCtrl', CategoriesCtrl).component("addModal", {
      template: `<div class="modal-body">
        <form name="addForm">
          <div class="form-group" ng-class="{'has-error': !addForm.newName.$valid}">
            <label for="newName">Название</label>
            <input class="form-control" ng-model="$ctrl.name" name="newName" id="newName" ng-required="true" />
          </div>
          <button class="btn btn-default" ng-click="$ctrl.ok()" ng-disabled="!addForm.$valid">Ok</button>
          <button class="btn btn-default" ng-click="$ctrl.cancel()">Cancel</button>
        </form>
      </div>`,
      bindings: {
        close: "&",
        dismiss: "&"
      },
      controller: function() {
        const $ctrl = this;
        $ctrl.ok = function() {
          $ctrl.close({ $value: $ctrl.name });
        };
        $ctrl.cancel = function() {
          $ctrl.dismiss({ $value: "cancel" });
        };
      }
    })
    .component("treeNodeShow", {
      template: `<div>
        {{$ctrl.node.nodeName}}<br>
        <button class="btn btn-primary" ui-sref="categories.detail({id:$ctrl.node.nodeId})">Edit</button>
      </div>`,
      bindings: {
        node: "<"
      },
      controller: function($uibModal) {
        const $ctrl = this;
        // console.log($ctrl.node)
        $ctrl.$onInit = function() {
          $ctrl.node = angular.copy($ctrl.node);
        };
        
        $ctrl.edit = function() {
          const modal = $uibModal.open({
            component: "treeNodeEditModal",
            resolve: {
              node: () => $ctrl.node
            }
          });
          
          modal.result.then(newName => {
            $ctrl.node.nodeName = newName;
            $ctrl.node.rename(newName);
          }, cancel => {
            console.log("close edit modal");
          });
        }
      }
    })
    .component("treeNodeEditModal", {
      bindings: {
        resolve: "<",
        close: "&",
        dismiss: "&"
      },
      template: `<div class="modal-body">
        <input type="text" ng-model="$ctrl.nodeName" />
        <button ng-click="$ctrl.ok()">Save</button>
      </div>`,
      controller: function() {
        const $ctrl = this;
         
        $ctrl.$onInit = function() {
          const node = $ctrl.resolve.node;
          $ctrl.nodeName = node.nodeName;
        };
        
        $ctrl.ok = function() {
          $ctrl.close({$value: $ctrl.nodeName});
        };
      }
    })
    .component("treeTest", {
      template: `<div class="container-fluid">
       
        <div class="row">
          <div class="col-sm-4">
            <angular-jstree 
              ng-if="$ctrl.treeData.length" 
              data="$ctrl.treeData"
              on-adding-node="$ctrl.handleAdd($event)"
              on-select-node="$ctrl.handleSelect($event)"></angular-jstree>
          </div>
          <div class="col-sm-4">
            <tree-node-show 
              ng-if="$ctrl.selectedNode" 
              node="$ctrl.selectedNode"></tree-node-show>
          </div>
        </div>
      </div>`,
      controller: function($uibModal, CategoriesService) {
        const $ctrl = this;
        $ctrl.treeData = [];
        $ctrl.selectedNode = undefined;
  
        $ctrl.$onInit = function() {
          CategoriesService.getallcatetree().then(res => {
            if(res.status){
              $ctrl.treeData = res.data;
            }
            
          });
        };
  
        $ctrl.handleAdd = function(event) {
          let modalInstance = $uibModal.open({
            component: "addModal"
          });
          modalInstance.result.then(
            newName => {
              event.ok(newName);
            },
            cancel => {
              console.log(cancel);
              //event.cancel("New node 2")
            }
          );
        };
        
        $ctrl.handleSelect = function(event) {
          $ctrl.selectedNode = event;
        };
      }
    })
    .directive("angularJstree", function($timeout) {
      return {
        restrict: "E",
        replace: true,
        scope: {
          data: "=",
          onAddingNode: "&",
          onSelectNode: "&"
        },
        template: "<div></div>",
        link: function($scope, $element) {
          $(function() {
            
            const options = {
              core: {
                data: $scope.data || [],
                check_callback: true,
                multiple: false,
                "strings": {
                  "Loading ...": "Загрузка..."
                }
              },
              plugins: ["contextmenu"],
              contextmenu: {
                items: {
                  create: {
                    label: "Создать",
                    action: createAction
                  }
                }
              }
            };
            
            $($element).jstree(options)
              .on("select_node.jstree", selectAction);
            
            function createAction(data) {
              const inst = $.jstree.reference(data.reference),
                    parent = inst.get_node(data.reference);
              
              $timeout(() => {
                $scope.onAddingNode({
                  $event: {
                    parentId: parent.id,
                    ok(text) {
                      inst.create_node(
                        parent,
                        {
                          text: text
                        },
                        "last",
                        newNode => {
                          inst.activate_node(newNode);
                        }
                      );
                    },
                    cancel() {
                      console.log("cancel");
                    }
                  }
                });
              });
            };
            
            function selectAction(e, data) {
              const treeInstance = data.instance,
                    node = data.node;
              
              $timeout(() => {
                $scope.onSelectNode({
                  $event: {
                    nodeId: node.id,
                    nodeName: node.text,
                    rename(newName) {
                      treeInstance.rename_node(node, newName);
                    }
                  }
                });
              });
            }
          });
        }
      };
    });

  /** @ngInject */
  function CategoriesCtrl($scope, $filter, editableOptions, editableThemes, CategoriesService) {
    // ProductService.getproductlist().then(function(result){
    // //$scope.productlist=result;
    // },function(error){
    // console.log('error');
    // }).then(function(result){

    // });

    var ctrl = this;

    this.displayed = [];

    this.callServer = function callServer(tableState) {

      ctrl.isLoading = true;

      var pagination = tableState.pagination;

      var start = pagination.start || 0; // This is NOT the page number, but the index of item in the list that you want to use to display the table.
      var number = pagination.number || 10; // Number of entries showed per page.

      CategoriesService.getcategorieslist(start, number, tableState).then(function (result) {

        if (result.status) {

          ctrl.displayed = result.data;
          tableState.pagination.numberOfPages = Math.ceil(result.recordsTotal / number); //set the number of pages so the pagination can update
          ctrl.isLoading = false;
          // console.log(ctrl.displayed);
        }
      });
    };
    this.removeitem = function (row) {
      var index = ctrl.displayed.indexOf(row);
      if (index === -1) {
        return;
      }
      layer.load(1);
      CategoriesService.deletecategories(row.id).then(function (result) {
        layer.closeAll('loading');
        if (result.status) {
          layer.msg('delete success');
          ctrl.displayed.splice(index, 1);
        } else {
          layer.alert(result.msg);
        }
      });


    };


  }

})();