<?php

use App\Http\Controllers\Admin\LabelController;
use App\Http\Controllers\Admin\PriorityController;
use App\Http\Controllers\Admin\SlaStatusController;
use App\Http\Controllers\Admin\SourceController;
use App\Http\Controllers\Admin\TicketCategoryController;
use App\Http\Controllers\Admin\TicketStatusController;
use App\Http\Controllers\Admin\TicketTypeController;
use App\Http\Controllers\AssetController;
use App\Http\Controllers\AssetLabelController;
use App\Http\Controllers\AssetManagementController;
use App\Http\Controllers\AssetRequestController;
use App\Http\Controllers\AssetTransactionController;
use App\Http\Controllers\AssetTransferController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\PasswordResetController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\BackupController;
use App\Http\Controllers\CalendarController;
use App\Http\Controllers\ComponentController;
use App\Http\Controllers\ConsumableController;
use App\Http\Controllers\ConsumableRequestController;
use App\Http\Controllers\ConsumableTransactionController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FinanceDashboardController;
use App\Http\Controllers\GaAssetCategoryController;
use App\Http\Controllers\GaAssetController;
use App\Http\Controllers\GaAssetSubcategoryController;
use App\Http\Controllers\GaDashboardController;
use App\Http\Controllers\ImportController;
use App\Http\Controllers\KbController;
use App\Http\Controllers\KitController;
use App\Http\Controllers\LicenseController;
use App\Http\Controllers\Master\BrandController;
use App\Http\Controllers\Master\CategoryController;
use App\Http\Controllers\Master\CompanyController;
use App\Http\Controllers\Master\DepartmentController;
use App\Http\Controllers\Master\DepreciationController;
use App\Http\Controllers\Master\GroupController;
use App\Http\Controllers\Master\LocationController;
use App\Http\Controllers\Master\MaintenanceTypeController;
use App\Http\Controllers\Master\MasterCategoryController;
use App\Http\Controllers\Master\OperatingSystemController;
use App\Http\Controllers\Master\PositionController;
use App\Http\Controllers\Master\ProductController;
use App\Http\Controllers\Master\StatusController;
use App\Http\Controllers\Master\VendorController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\RenewalController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\SettingController;
use App\Http\Controllers\SlaPolicyController;
use App\Http\Controllers\StockCountController;
use App\Http\Controllers\TicketController;
use App\Http\Controllers\TicketDashboardController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest')->group(function () {
    Route::get('signin', [LoginController::class, 'showLoginForm'])->name('login');
    Route::post('signin', [LoginController::class, 'login'])->middleware('throttle:5,1');

    Route::get('signup', [RegisterController::class, 'showRegistrationForm'])->name('register');
    Route::post('signup', [RegisterController::class, 'register'])->middleware('throttle:3,1');

    Route::get('forgot-password', [PasswordResetController::class, 'showForgotForm'])->name('password.request');
    Route::post('forgot-password', [PasswordResetController::class, 'sendResetLink'])->middleware('throttle:5,1')->name('password.email');
    Route::get('reset-password/{token}', [PasswordResetController::class, 'showResetForm'])->name('password.reset');
    Route::post('reset-password', [PasswordResetController::class, 'reset'])->middleware('throttle:5,1')->name('password.update');
});

Route::get('scan/asset/{asset}', [AssetController::class, 'publicScan'])->name('assets.public-scan');

// New route for public asset view (canonical URL)
Route::get('asset/{asset}', [AssetController::class, 'publicScan'])->name('assets.public-view');

Route::middleware('auth')->group(function () {
    Route::get('/', [DashboardController::class, 'index'])->name('dashboard');
    Route::get('finance-dashboard', [FinanceDashboardController::class, 'index'])->name('finance-dashboard');
    Route::get('ga-dashboard', [GaDashboardController::class, 'index'])->name('ga-dashboard');
    Route::get('ticket-dashboard', [TicketDashboardController::class, 'index'])->name('ticket-dashboard');
    Route::get('tickets/export', [TicketController::class, 'export'])->name('tickets.export');
    Route::post('tickets/{ticket}/comment', [TicketController::class, 'comment'])->name('tickets.comment');
    Route::post('tickets/{ticket}/update-status', [TicketController::class, 'updateStatus'])->name('tickets.update-status');
    Route::post('tickets/{ticket}/take', [TicketController::class, 'takeTicket'])->name('tickets.take');
    Route::post('tickets/bulk-delete', [TicketController::class, 'bulkDestroy'])->name('tickets.bulk-delete');
    Route::resource('tickets', TicketController::class);

    // Master Data Routes
    Route::middleware('role:super_admin|group_admin|it_admin|ga_admin')->group(function () {
        Route::post('groups/bulk-delete', [GroupController::class, 'bulkDestroy'])->name('groups.bulk-delete');
        Route::resource('groups', GroupController::class);

        Route::post('companies/bulk-delete', [CompanyController::class, 'bulkDestroy'])->name('companies.bulk-delete');
        Route::post('departments/bulk-delete', [DepartmentController::class, 'bulkDestroy'])->name('departments.bulk-delete');
        Route::post('positions/bulk-delete', [PositionController::class, 'bulkDestroy'])->name('positions.bulk-delete');
        Route::post('locations/bulk-delete', [LocationController::class, 'bulkDestroy'])->name('locations.bulk-delete');
        Route::post('brands/bulk-delete', [BrandController::class, 'bulkDestroy'])->name('brands.bulk-delete');
        Route::post('master-categories/bulk-delete', [MasterCategoryController::class, 'bulkDestroy'])->name('master-categories.bulk-delete');
        Route::post('categories/bulk-delete', [CategoryController::class, 'bulkDestroy'])->name('categories.bulk-delete');
        Route::post('statuses/bulk-delete', [StatusController::class, 'bulkDestroy'])->name('statuses.bulk-delete');
        Route::post('statuses/bulk-edit', [StatusController::class, 'bulkEdit'])->name('statuses.bulk-edit');
        Route::post('vendors/bulk-delete', [VendorController::class, 'bulkDestroy'])->name('vendors.bulk-delete');
        Route::post('operating-systems/bulk-delete', [OperatingSystemController::class, 'bulkDestroy'])->name('operating-systems.bulk-delete');
        Route::post('products/bulk-delete', [ProductController::class, 'bulkDestroy'])->name('products.bulk-delete');
        Route::post('depreciations/bulk-delete', [DepreciationController::class, 'bulkDestroy'])->name('depreciations.bulk-delete');
        Route::post('maintenance-types/bulk-delete', [MaintenanceTypeController::class, 'bulkDestroy'])->name('maintenance-types.bulk-delete');

        Route::resource('companies', CompanyController::class);
        Route::resource('departments', DepartmentController::class);
        Route::resource('positions', PositionController::class);
        Route::resource('locations', LocationController::class);
        Route::resource('brands', BrandController::class);
        Route::resource('master-categories', MasterCategoryController::class);
        Route::resource('categories', CategoryController::class);
        Route::resource('statuses', StatusController::class);
        Route::resource('vendors', VendorController::class);
        Route::resource('operating-systems', OperatingSystemController::class);
        Route::resource('products', ProductController::class);
        Route::resource('depreciations', DepreciationController::class);
        Route::resource('maintenance-types', MaintenanceTypeController::class);
    });

    // Consumable, Component, License & Kit Management
    Route::middleware('role:super_admin|it_admin')->group(function () {
        Route::get('consumables/opname-template', [ConsumableController::class, 'downloadOpnameTemplate'])->name('consumables.opname-template');
        Route::get('consumables/bulk-checkout', [ConsumableController::class, 'bulkCheckoutForm'])->name('consumables.bulk-checkout');
        Route::post('consumables/bulk-checkout', [ConsumableController::class, 'processBulkCheckout'])->name('consumables.process-bulk-checkout');
        Route::post('consumables/bulk-delete', [ConsumableController::class, 'bulkDestroy'])->name('consumables.bulk-delete');
        Route::resource('consumables', ConsumableController::class);
        Route::get('consumables/{consumable}/restock', [ConsumableController::class, 'restock'])->name('consumables.restock');
        Route::post('consumables/{consumable}/restock', [ConsumableController::class, 'processRestock']);
        Route::get('consumables/{consumable}/checkout', [ConsumableController::class, 'checkout'])->name('consumables.checkout');
        Route::post('consumables/{consumable}/checkout', [ConsumableController::class, 'processCheckout']);

        Route::post('consumable-requests/{consumable_request}/process', [ConsumableRequestController::class, 'process'])->name('consumable-requests.process');
        Route::get('consumable-transactions/export', [ConsumableTransactionController::class, 'export'])->name('consumable-transactions.export');
        Route::get('consumable-transactions', [ConsumableTransactionController::class, 'index'])->name('consumable-transactions.index');

        // Component Management
        Route::post('components/bulk-delete', [ComponentController::class, 'bulkDestroy'])->name('components.bulk-delete');
        Route::resource('components', ComponentController::class);
        Route::post('components/{component}/checkout', [ComponentController::class, 'checkout'])->name('components.checkout');
        Route::post('components/{component}/checkin', [ComponentController::class, 'checkin'])->name('components.checkin');

        // License Management
        Route::post('licenses/bulk-delete', [LicenseController::class, 'bulkDestroy'])->name('licenses.bulk-delete');
        Route::resource('licenses', LicenseController::class);
        Route::post('licenses/{license}/checkout', [LicenseController::class, 'checkout'])->name('licenses.checkout');
        Route::post('licenses/{license}/checkin/{seat}', [LicenseController::class, 'checkin'])->name('licenses.checkin');

        // Kit Management
        Route::post('kits/bulk-delete', [KitController::class, 'bulkDestroy'])->name('kits.bulk-delete');
        Route::resource('kits', KitController::class);
        Route::get('kits/{kit}/checkout-form', [KitController::class, 'checkoutForm'])->name('kits.checkout-form');
        Route::post('kits/{kit}/checkout', [KitController::class, 'checkout'])->name('kits.checkout');

        // Stock Count / Audit
        Route::post('stock-counts/bulk-delete', [StockCountController::class, 'bulkDestroy'])->name('stock-counts.bulk-delete');
        Route::resource('stock-counts', StockCountController::class);
        Route::get('stock-counts/{stockCount}/add-assets', [StockCountController::class, 'addAssets'])->name('stock-counts.add-assets');
        Route::post('stock-counts/{stockCount}/add-assets', [StockCountController::class, 'processAddAssets'])->name('stock-counts.process-add-assets');
        Route::post('stock-counts/{stockCount}/complete', [StockCountController::class, 'markComplete'])->name('stock-counts.complete');
        Route::post('stock-counts/{stockCount}/items/{item}/verify', [StockCountController::class, 'verifyItem'])->name('stock-counts.items.verify');
    });

    Route::resource('consumable-requests', ConsumableRequestController::class);

    // IT Asset Management
    Route::middleware('role:super_admin|group_admin|it_admin')->group(function () {
        Route::get('asset-transfers', [AssetTransferController::class, 'index'])->name('asset-transfers.index');
        Route::get('asset-transfers/create', [AssetTransferController::class, 'create'])->name('asset-transfers.create');
        Route::post('asset-transfers', [AssetTransferController::class, 'store'])->name('asset-transfers.store');
        Route::post('asset-transfers/{transfer}/approve', [AssetTransferController::class, 'approve'])->name('asset-transfers.approve');
        Route::post('asset-transfers/{transfer}/reject', [AssetTransferController::class, 'reject'])->name('asset-transfers.reject');

        Route::match(['get', 'post'], 'assets/export', [AssetController::class, 'export'])->name('assets.export');
        Route::get('assets/replacements', [AssetController::class, 'replacements'])->name('assets.replacements');
        Route::get('assets/replacements/export', [AssetController::class, 'exportReplacements'])->name('assets.replacements.export');
        Route::post('assets/bulk-delete', [AssetController::class, 'bulkDestroy'])->name('assets.bulk-delete');
        Route::post('assets/bulk-edit', [AssetController::class, 'bulkEdit'])->name('assets.bulk-edit');
        Route::get('assets/bulk-checkout', [AssetController::class, 'bulkCheckoutForm'])->name('assets.bulk-checkout');
        Route::post('assets/bulk-checkout', [AssetController::class, 'bulkCheckout'])->name('assets.bulk-checkout.process');
        Route::get('assets/loan-form/download', [AssetManagementController::class, 'downloadLoanForm'])->name('assets.loan-form.download');
        Route::post('labels/generate', [AssetLabelController::class, 'generate'])->name('labels.generate');
        Route::get('labels/{asset}/print', [AssetLabelController::class, 'generateSingle'])->name('labels.print-single');
        Route::get('assets/{asset}/print-label', [AssetController::class, 'printLabel'])->name('assets.print-label');
        Route::get('assets/{asset}/clone', [AssetController::class, 'clone'])->name('assets.clone');

        Route::get('assets/create', [AssetController::class, 'create'])->name('assets.create');
        Route::post('assets', [AssetController::class, 'store'])->name('assets.store');
        Route::get('assets/{asset}/edit', [AssetController::class, 'edit'])->name('assets.edit');
        Route::put('assets/{asset}', [AssetController::class, 'update'])->name('assets.update');
        Route::delete('assets/{asset}', [AssetController::class, 'destroy'])->name('assets.destroy');

        Route::get('asset-transactions/export', [AssetTransactionController::class, 'export'])->name('asset-transactions.export');
        Route::get('asset-transactions', [AssetTransactionController::class, 'index'])->name('asset-transactions.index');

        Route::prefix('assets/{asset}')->group(function () {
            Route::get('checkout', [AssetManagementController::class, 'showCheckout'])->name('assets.checkout');
            Route::post('checkout', [AssetManagementController::class, 'processCheckout'])->name('assets.checkout.process');
            Route::get('checkin', [AssetManagementController::class, 'showCheckin'])->name('assets.checkin');
            Route::post('checkin', [AssetManagementController::class, 'processCheckin'])->name('assets.checkin.process');
            Route::get('bast/{checkout}/edit', [AssetManagementController::class, 'editBAST'])->name('assets.bast.edit');
            Route::put('bast/{checkout}', [AssetManagementController::class, 'updateBAST'])->name('assets.bast.update');
            Route::get('bast/{checkout}/{filename?}', [AssetManagementController::class, 'showBAST'])->where('filename', '[A-Za-z0-9._-]+\.pdf')->name('assets.bast');
            Route::get('loan-form/{checkout}/{filename?}', [AssetManagementController::class, 'downloadCheckoutLoanForm'])->where('filename', '[A-Za-z0-9._-]+\.pdf')->name('assets.loan-form.checkout');
            Route::get('maintenance', [AssetManagementController::class, 'showMaintenance'])->name('assets.maintenance');
            Route::post('maintenance', [AssetManagementController::class, 'processMaintenance'])->name('assets.maintenance.process');
            Route::get('maintenance/{maintenance}/complete', [AssetManagementController::class, 'showCompleteMaintenance'])->name('assets.maintenance.complete');
            Route::post('maintenance/{maintenance}/complete', [AssetManagementController::class, 'processCompleteMaintenance'])->name('assets.maintenance.complete.process');
            Route::post('retire', [AssetManagementController::class, 'processRetire'])->name('assets.retire.process');
            Route::post('broken', [AssetManagementController::class, 'processBroken'])->name('assets.broken.process');
            Route::post('replace', [AssetManagementController::class, 'processReplacement'])->name('assets.replace');
        });

        // Import
        Route::get('import', [ImportController::class, 'index'])->name('import.index');
        Route::post('import/preview', [ImportController::class, 'preview'])->name('import.preview');
        Route::post('import/process', [ImportController::class, 'process'])->name('import.process');
        Route::get('import/template/{type}', [ImportController::class, 'downloadTemplate'])->name('import.template');

        Route::post('asset-requests/{assetRequest}/process', [AssetRequestController::class, 'process'])->name('asset-requests.process');
    });

    Route::get('assets', [AssetController::class, 'index'])->name('assets.index');
    Route::get('assets/{asset}', [AssetController::class, 'show'])->name('assets.show');
    Route::get('my-assets', [AssetController::class, 'myAssets'])->name('assets.my-assets');

    // Self-Service Requests
    Route::get('requestable-assets', [AssetRequestController::class, 'catalog'])->name('requestable-assets.catalog');
    Route::post('requestable-assets', [AssetRequestController::class, 'store'])->name('asset-requests.store');
    Route::get('asset-requests', [AssetRequestController::class, 'index'])->name('asset-requests.index');

    // Profile Routes
    Route::get('profile', [ProfileController::class, 'index'])->name('profile.index');
    Route::put('profile', [ProfileController::class, 'update'])->name('profile.update');

    // Notification Routes
    Route::post('notifications/{id}/read', [NotificationController::class, 'markAsRead'])->name('notifications.read');
    Route::post('notifications/read-all', [NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');

    // GA Asset Management Routes
    Route::middleware('role:super_admin|ga_admin')->group(function () {
        Route::resource('ga-categories', GaAssetCategoryController::class);
        Route::resource('ga-subcategories', GaAssetSubcategoryController::class);
        Route::get('ga-assets/subcategories-ajax', [GaAssetController::class, 'getSubcategoriesAjax'])->name('ga-assets.subcategories-ajax');
        Route::post('ga-assets/bulk-delete', [GaAssetController::class, 'bulkDestroy'])->name('ga-assets.bulk-delete');
        Route::resource('ga-assets', GaAssetController::class);
        Route::get('ga-assets/{asset}/bast/{assignment}', [GaAssetController::class, 'showBAST'])->name('ga-assets.bast');
        Route::post('ga-assets/{asset}/renew-tax', [GaAssetController::class, 'renewVehicleTax'])->name('ga-assets.renew-tax');
        Route::post('ga-assets/{asset}/checkout', [GaAssetController::class, 'checkout'])->name('ga-assets.checkout');
        Route::post('ga-assets/{asset}/checkin', [GaAssetController::class, 'checkin'])->name('ga-assets.checkin');
        Route::post('ga-assets/{asset}/maintenance', [GaAssetController::class, 'maintenance'])->name('ga-assets.maintenance');
    });

    // User & Role Management
    Route::middleware('role:super_admin')->group(function () {
        Route::resource('roles', RoleController::class);

        // Backup Management Routes
        Route::get('backups', [BackupController::class, 'index'])->name('backups.index');
        Route::post('backups/create', [BackupController::class, 'create'])->name('backups.create');
        Route::get('backups/download/{fileName}', [BackupController::class, 'download'])->name('backups.download');
        Route::delete('backups/{fileName}', [BackupController::class, 'destroy'])->name('backups.destroy');
        Route::post('backups/settings', [BackupController::class, 'updateSettings'])->name('backups.settings');
    });

    Route::middleware('role:super_admin|it_admin')->group(function () {
        Route::post('users/bulk-delete', [UserController::class, 'bulkDestroy'])->name('users.bulk-delete');
        Route::post('users/bulk-status', [UserController::class, 'bulkStatus'])->name('users.bulk-status');
        Route::resource('users', UserController::class);

        // System Settings Routes
        Route::get('settings', [SettingController::class, 'index'])->name('settings.index');
        Route::post('settings', [SettingController::class, 'update'])->name('settings.update');
        Route::post('settings/ldap/test', [SettingController::class, 'testLdap'])->name('settings.ldap.test');
        Route::post('settings/ldap/sync-users', [SettingController::class, 'syncLdapUsers'])->name('settings.ldap.sync-users');
        Route::post('settings/ldap/sync-devices', [SettingController::class, 'syncLdapDevices'])->name('settings.ldap.sync-devices');

        // Admin Bulk Delete Routes (must be before resource routes)
        Route::post('admin/priorities/bulk-delete', [PriorityController::class, 'bulkDestroy'])->name('admin.priorities.bulk-delete');
        Route::post('admin/priorities/bulk-edit', [PriorityController::class, 'bulkEdit'])->name('admin.priorities.bulk-edit');
        Route::post('admin/labels/bulk-delete', [LabelController::class, 'bulkDestroy'])->name('admin.labels.bulk-delete');
        Route::post('admin/labels/bulk-edit', [LabelController::class, 'bulkEdit'])->name('admin.labels.bulk-edit');
        Route::post('admin/sources/bulk-delete', [SourceController::class, 'bulkDestroy'])->name('admin.sources.bulk-delete');
        Route::post('admin/sources/bulk-edit', [SourceController::class, 'bulkEdit'])->name('admin.sources.bulk-edit');
        Route::post('admin/ticket-types/bulk-delete', [TicketTypeController::class, 'bulkDestroy'])->name('admin.ticket-types.bulk-delete');
        Route::post('admin/ticket-types/bulk-edit', [TicketTypeController::class, 'bulkEdit'])->name('admin.ticket-types.bulk-edit');
        Route::post('admin/ticket-statuses/bulk-delete', [TicketStatusController::class, 'bulkDestroy'])->name('admin.ticket-statuses.bulk-delete');
        Route::post('admin/ticket-statuses/bulk-edit', [TicketStatusController::class, 'bulkEdit'])->name('admin.ticket-statuses.bulk-edit');
        Route::post('admin/sla-statuses/bulk-delete', [SlaStatusController::class, 'bulkDestroy'])->name('admin.sla-statuses.bulk-delete');
        Route::post('admin/sla-statuses/bulk-edit', [SlaStatusController::class, 'bulkEdit'])->name('admin.sla-statuses.bulk-edit');

        // Admin CRUD Routes (Ticketing)
        Route::post('admin/ticket-categories/bulk-delete', [TicketCategoryController::class, 'bulkDelete'])->name('admin.ticket-categories.bulk-delete');
        Route::resource('admin/ticket-categories', TicketCategoryController::class, ['names' => 'admin.ticket-categories']);

        Route::resource('admin/priorities', PriorityController::class, ['names' => 'admin.priorities']);
        Route::resource('admin/labels', LabelController::class, ['names' => 'admin.labels']);
        Route::resource('admin/sources', SourceController::class, ['names' => 'admin.sources']);
        Route::resource('admin/ticket-types', TicketTypeController::class, ['names' => 'admin.ticket-types']);
        Route::resource('admin/ticket-statuses', TicketStatusController::class, ['names' => 'admin.ticket-statuses']);
        Route::resource('admin/sla-statuses', SlaStatusController::class, ['names' => 'admin.sla-statuses']);
    });

    // Calendar Page
    Route::get('calendar', [CalendarController::class, 'index'])->name('calendar.index');
    Route::get('api/calendar/events', [CalendarController::class, 'events'])->name('api.calendar.events');
    Route::post('api/calendar/events', [CalendarController::class, 'store'])->name('api.calendar.store');
    Route::put('api/calendar/events/{id}', [CalendarController::class, 'update'])->name('api.calendar.update');
    Route::delete('api/calendar/events/{id}', [CalendarController::class, 'destroy'])->name('api.calendar.destroy');
    Route::get('kb/suggestions', [KbController::class, 'suggestions'])->name('kb.suggestions');
    Route::get('kb', [KbController::class, 'index'])->name('kb.index');
    Route::get('kb/{kb}', [KbController::class, 'show'])->name('kb.show');

    Route::middleware('role:super_admin|it_admin')->group(function () {
        Route::post('kb/bulk-delete', [KbController::class, 'bulkDestroy'])->name('kb.bulk-delete');
        Route::get('kb/create', [KbController::class, 'create'])->name('kb.create');
        Route::post('kb', [KbController::class, 'store'])->name('kb.store');
        Route::get('kb/{kb}/edit', [KbController::class, 'edit'])->name('kb.edit');
        Route::put('kb/{kb}', [KbController::class, 'update'])->name('kb.update');
        Route::delete('kb/{kb}', [KbController::class, 'destroy'])->name('kb.destroy');

        Route::resource('sla-policies', SlaPolicyController::class)->only(['index', 'store']);
    });

    // Projects & Operations
    Route::middleware('role:super_admin|group_admin|it_admin|ga_admin')->group(function () {
        Route::post('projects/bulk-delete', [ProjectController::class, 'bulkDestroy'])->name('projects.bulk-delete');
        Route::resource('projects', ProjectController::class);
        Route::post('projects/{project}/tasks', [ProjectController::class, 'storeTask'])->name('projects.store-task');
        Route::put('project-tasks/{task}', [ProjectController::class, 'updateTask'])->name('projects.update-task');
        Route::patch('project-tasks/{task}/status', [ProjectController::class, 'updateTaskStatus'])->name('projects.update-task-status');
        Route::delete('project-tasks/{task}', [ProjectController::class, 'destroyTask'])->name('projects.destroy-task');
        Route::post('projects/{project}/create-ticket', [ProjectController::class, 'createProjectTicket'])->name('projects.create-ticket');
        Route::post('projects/{project}/tasks/bulk-create-tickets', [ProjectController::class, 'bulkCreateTaskTickets'])->name('projects.bulk-create-task-tickets');
        Route::post('project-tasks/{task}/create-ticket', [ProjectController::class, 'createTaskTicket'])->name('projects.create-task-ticket');

        Route::resource('renewals', RenewalController::class);
    });

    Route::post('logout', [LoginController::class, 'logout'])->name('logout');
});
