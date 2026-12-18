<?php

use App\Modules\Admin\Http\Controllers\{
    AdminAuthController,
    AdminDashboardController,
    AdminOrderController,
    AdminDispatchController,
    AdminMerchantController,
    AdminRiderController,
    AdminFinanceController,
    AdminAnalyticsController,
    AdminAuditController,
    AdminSettingsController,
    AdminHealthController,
};
use App\Modules\Dispatch\Http\Controllers\RiderController;
use App\Modules\Identity\Http\Controllers\AuthController;
use App\Modules\Merchants\Http\Controllers\{
    MerchantAuthController,
    MerchantMenuController,
    MerchantOrderController,
    MerchantStorefrontController,
    MerchantAnalyticsController, 
};
use App\Modules\Notifications\Http\Controllers\PushController;
use App\Modules\Orders\Http\Controllers\{
    CustomerCatalogController,
    CustomerOrderController,
    OrderController,
};
use App\Modules\Payments\Http\Controllers\{
    AdminPayoutController,
    MerchantPayoutController,
    PaymentController,
};
use App\Modules\Promotions\Http\Controllers\{
    AdminPromotionController,
    PromotionController,
};
use App\Modules\Ratings\Http\Controllers\RatingController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTES (no auth)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->group(function () {
    // Health probe
    Route::get('health', fn () => response()->json([
        'status' => 'ok',
        'time'   => now()->toIso8601String(),
    ]));

    // Customer OTP auth
    Route::post('auth/otp',    [AuthController::class, 'requestOtp']);
    Route::post('auth/verify', [AuthController::class, 'verifyOtp']);

    // Public catalog
    Route::get('merchants',                 [CustomerCatalogController::class, 'merchants']);
    Route::get('merchants/{merchant}/menu', [CustomerCatalogController::class, 'menu']);

    // Public reviews
    Route::get('merchants/{merchant}/reviews', [RatingController::class, 'merchantReviews']);
    Route::get('riders/{rider}/reviews',       [RatingController::class, 'riderReviews']);

    // Payment gateway webhooks (signature-verified inside handler)
    // Chapa webhook URL -> https://<your-domain-or-tunnel>/api/v1/payments/callback/chapa
    Route::post('payments/callback/{gateway}', [PaymentController::class, 'callback'])
        ->name('payments.callback');
});

/*
|--------------------------------------------------------------------------
| AUTHENTICATED PROFILE (any logged-in user)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->middleware('auth:sanctum')->group(function () {
    Route::get('auth/profile', [AuthController::class, 'profile']);

    // Push token registration
    Route::post('push/register',   [PushController::class, 'register']);
    Route::post('push/unregister', [PushController::class, 'unregister']);
});

/*
|--------------------------------------------------------------------------
| CUSTOMER (authenticated, token ability = customer)
|--------------------------------------------------------------------------
*/

Route::prefix('v1')->middleware(['auth:sanctum', 'abilities:customer'])->group(function () {
    // Promotions
    Route::get('promotions',          [PromotionController::class, 'index']);
    Route::post('promotions/validate', [PromotionController::class, 'validateCode'])
        ->middleware('throttle:20,1');

    // Orders
    Route::post('orders',                [OrderController::class, 'store']);
    Route::get('orders',                 [CustomerOrderController::class, 'index']);
    Route::get('orders/{order}',         [CustomerOrderController::class, 'show']);
    Route::post('orders/{order}/cancel', [OrderController::class, 'cancel']);

    // Payments
    Route::post('payments/{order}/initiate', [PaymentController::class, 'initiate']);
    Route::get('payments/{payment}/status',  [PaymentController::class, 'status']);

    // Ratings
    Route::post('orders/{order}/rate',      [RatingController::class, 'store']);
    Route::get('orders/{order}/my-ratings', [RatingController::class, 'myRatings']);
});

/*
|--------------------------------------------------------------------------
| ADMIN CONSOLE (PWA)
|--------------------------------------------------------------------------
*/

Route::prefix('v1/admin')->group(function () {
    Route::post('auth/login', [AdminAuthController::class, 'login']);

    Route::middleware(['auth:sanctum', 'admin'])->group(function () {
        // Auth
        Route::get('auth/profile', [AdminAuthController::class, 'profile']);
        Route::post('auth/logout', [AdminAuthController::class, 'logout']);

        // Health
        Route::get('health', [AdminHealthController::class, 'show']);

        // Dashboard
        Route::get('dashboard/kpis', [AdminDashboardController::class, 'kpis']);
        Route::get('dashboard/live', [AdminDashboardController::class, 'live']);

        // Orders
        Route::get('orders',                    [AdminOrderController::class, 'index']);
        Route::get('orders/{order}',            [AdminOrderController::class, 'show']);
        Route::patch('orders/{order}/status',   [AdminOrderController::class, 'forceStatus']);
        Route::patch('orders/{order}/reassign', [AdminOrderController::class, 'reassignRider']);

        // Dispatch
        Route::get('dispatch/unassigned',           [AdminDispatchController::class, 'unassigned']);
        Route::post('dispatch/auto-assign/{order}', [AdminDispatchController::class, 'autoAssign']);

        // Merchants
        Route::get('merchants',                     [AdminMerchantController::class, 'index']);
        Route::get('merchants/pending',             [AdminMerchantController::class, 'pending']);
        Route::get('merchants/{merchant}',          [AdminMerchantController::class, 'show']);
        Route::post('merchants/{merchant}/approve', [AdminMerchantController::class, 'approve']);
        Route::post('merchants/{merchant}/suspend', [AdminMerchantController::class, 'suspend']);
        Route::patch('merchants/{merchant}',        [AdminMerchantController::class, 'update']);

        // Riders
        Route::get('riders',                  [AdminRiderController::class, 'index']);
        Route::get('riders/pending',          [AdminRiderController::class, 'pending']);
        Route::get('riders/{rider}',          [AdminRiderController::class, 'show']);
        Route::post('riders/{rider}/approve', [AdminRiderController::class, 'approve']);
        Route::post('riders/{rider}/suspend', [AdminRiderController::class, 'suspend']);
        Route::patch('riders/{rider}',        [AdminRiderController::class, 'update']);

        // Promotions
        Route::get('promotions',               [AdminPromotionController::class, 'index']);
        Route::post('promotions',              [AdminPromotionController::class, 'store']);
        Route::patch('promotions/{promotion}', [AdminPromotionController::class, 'update']);

        // Finance
        Route::get('finance/reconciliation',     [AdminFinanceController::class, 'reconciliation']);
        Route::get('finance/payouts',            [AdminFinanceController::class, 'payouts']);
        Route::post('finance/payouts/generate',  [AdminFinanceController::class, 'generateBatch']);
        Route::post('finance/refunds/{payment}', [AdminFinanceController::class, 'refund']);

        // Payout management (specific paths before wildcard {payout})
        Route::get('payouts',                   [AdminPayoutController::class, 'index']);
        Route::post('payouts/generate',         [AdminPayoutController::class, 'generate']);
        Route::get('payouts/{payout}',          [AdminPayoutController::class, 'show']);
        Route::post('payouts/{payout}/approve', [AdminPayoutController::class, 'approve']);
        Route::post('payouts/{payout}/cancel',  [AdminPayoutController::class, 'cancel']);

        // Analytics
        Route::get('analytics/orders-by-zone',    [AdminAnalyticsController::class, 'ordersByZone']);
        Route::get('analytics/delivery-times',    [AdminAnalyticsController::class, 'deliveryTimes']);
        Route::get('analytics/cancellation-rate', [AdminAnalyticsController::class, 'cancellationRate']);
        Route::get('analytics/rider-utilization', [AdminAnalyticsController::class, 'riderUtilization']);

        // Audit
        Route::get('audit', [AdminAuditController::class, 'index']);

        // Settings
        Route::get('settings',                [AdminSettingsController::class, 'show']);
        Route::patch('settings/zones/{zone}', [AdminSettingsController::class, 'updateZone']);
    });
});

/*
|--------------------------------------------------------------------------
| MERCHANT PWA (restaurant dashboard)
|--------------------------------------------------------------------------
*/

Route::prefix('v1/merchant')->group(function () {
    Route::post('auth/login', [MerchantAuthController::class, 'login']);

    Route::middleware(['auth:sanctum', 'abilities:merchant'])->group(function () {
        // Auth
        Route::get('auth/me',      [MerchantAuthController::class, 'me']);
        Route::post('auth/logout', [MerchantAuthController::class, 'logout']);

        // Orders
        Route::get('orders/active',           [MerchantOrderController::class, 'active']);
        Route::get('orders/history',          [MerchantOrderController::class, 'history']);
        Route::patch('orders/{order}/accept', [MerchantOrderController::class, 'accept']);
        Route::patch('orders/{order}/reject', [MerchantOrderController::class, 'reject']);
        Route::patch('orders/{order}/ready',  [MerchantOrderController::class, 'markReady']);

        // Menu categories (reorder before {category})
        Route::post('menu/categories',              [MerchantMenuController::class, 'createCategory']);
        Route::patch('menu/categories/reorder',     [MerchantMenuController::class, 'reorderCategories']);
        Route::patch('menu/categories/{category}',  [MerchantMenuController::class, 'updateCategory']);
        Route::delete('menu/categories/{category}', [MerchantMenuController::class, 'deleteCategory']);

        // Menu items
        Route::post('menu/categories/{category}/items',    [MerchantMenuController::class, 'createItem']);
        Route::patch('menu/categories/{category}/reorder', [MerchantMenuController::class, 'reorderItems']);
        Route::patch('menu/items/{item}',                  [MerchantMenuController::class, 'updateItem']);
        Route::delete('menu/items/{item}',                 [MerchantMenuController::class, 'deleteItem']);
        Route::post('menu/items/{item}/image',             [MerchantMenuController::class, 'uploadImage']);

        // Storefront
        Route::get('storefront',          [MerchantStorefrontController::class, 'show']);
        Route::patch('storefront/status', [MerchantStorefrontController::class, 'toggleOpen']);

        // Payouts (specific paths before wildcard {payout})
        Route::get('payouts/summary',  [MerchantPayoutController::class, 'summary']);
        Route::get('payouts/ledger',   [MerchantPayoutController::class, 'ledger']);
        Route::get('payouts',          [MerchantPayoutController::class, 'index']);
        Route::get('payouts/{payout}', [MerchantPayoutController::class, 'show']);


                // ── Analytics ──
        Route::get('analytics/overview',   [MerchantAnalyticsController::class, 'overview']);
        Route::get('analytics/revenue',    [MerchantAnalyticsController::class, 'revenue']);
        Route::get('analytics/top-items',  [MerchantAnalyticsController::class, 'topItems']);
        Route::get('analytics/peak-hours', [MerchantAnalyticsController::class, 'peakHours']);
        Route::get('analytics/customers',  [MerchantAnalyticsController::class, 'customers']);
    
    });
});

/*
| RIDER (authenticated, token ability = rider)
|--------------------------------------------------------------------------
*/

Route::prefix('v1/rider')->middleware(['auth:sanctum', 'abilities:rider'])->group(function () {
    Route::post('location',      [RiderController::class, 'updateLocation']);
    Route::patch('availability', [RiderController::class, 'setAvailability']);


    Route::get('orders/active',     [RiderController::class, 'activeOrder']);
    Route::post('orders/{order}/accept',    [RiderController::class, 'acceptOrder']);
    Route::post('orders/{order}/decline',   [RiderController::class, 'declineOrder']);
    Route::post('orders/{order}/picked-up', [RiderController::class, 'pickedUp']);
    Route::post('orders/{order}/delivered', [RiderController::class, 'delivered']);

    Route::get('me/earnings',       [RiderController::class, 'earnings']);
    Route::get('me/earnings/today', [RiderController::class, 'earningsToday']);
    Route::get('orders/history',    [RiderController::class, 'history']);
});