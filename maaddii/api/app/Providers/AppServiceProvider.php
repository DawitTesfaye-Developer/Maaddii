<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
public function boot(): void
{
    \Illuminate\Support\Facades\Broadcast::routes(['middleware' => ['auth:sanctum']]);

    // Register payment gateways once
    $paymentService = $this->app->make(\App\Modules\Payments\Services\PaymentService::class);
    $paymentService->register(new \App\Modules\Payments\Gateways\CashGateway());
    $paymentService->register(new \App\Modules\Payments\Gateways\ChapaGateway());
    $paymentService->register(new \App\Modules\Payments\Gateways\TelebirrGateway());
}
}
