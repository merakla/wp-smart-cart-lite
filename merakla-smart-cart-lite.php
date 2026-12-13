<?php
/**
 * Plugin Name:       Merakla Smart Slide Cart Lite
 * Plugin URI:        https://merakla.com/products/wp-smart-cart-lite
 * Description:       Ultra-lightweight (<8 KB) vanilla JS AJAX slide-over cart drawer for WooCommerce with zero jQuery dependency and full HPOS support.
 * Version:           1.0.0
 * Requires at least: 6.2
 * Requires PHP:      8.1
 * Author:            Merakla Studio
 * Author URI:        https://merakla.com
 * License:           GPL-2.0-or-later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       merakla-smart-cart-lite
 * WC requires at least: 8.0
 * WC tested up to:   9.5
 */

defined('ABSPATH') || exit;

define('MERAKLA_CART_LITE_VERSION', '1.0.0');
define('MERAKLA_CART_LITE_URL', plugin_dir_url(__FILE__));

// Declare WooCommerce HPOS (High-Performance Order Storage) compatibility.
add_action('before_woocommerce_init', function () {
    if (class_exists(\Automattic\WooCommerce\Utilities\FeaturesUtil::class)) {
        \Automattic\WooCommerce\Utilities\FeaturesUtil::declare_compatibility('custom_order_tables', __FILE__, true);
    }
});

// Enqueue lightweight vanilla JS & CSS only when WooCommerce is active.
add_action('wp_enqueue_scripts', function () {
    if (!class_exists('WooCommerce') || is_admin()) {
        return;
    }

    wp_enqueue_style(
        'merakla-smart-cart-lite',
        MERAKLA_CART_LITE_URL . 'assets/cart-drawer.css',
        [],
        MERAKLA_CART_LITE_VERSION
    );

    wp_enqueue_script(
        'merakla-smart-cart-lite',
        MERAKLA_CART_LITE_URL . 'assets/cart-drawer.js',
        [],
        MERAKLA_CART_LITE_VERSION,
        true
    );

    wp_localize_script('merakla-smart-cart-lite', 'MeraklaCartConfig', [
        'storeApiBase' => esc_url_raw(rest_url('wc/store/v1')),
        'checkoutUrl'  => esc_url_raw(wc_get_checkout_url()),
        'nonce'        => wp_create_nonce('wc_store_api'),
        'currency'     => get_woocommerce_currency_symbol(),
    ]);
});

// Render accessible drawer mount root in footer.
add_action('wp_footer', function () {
    if (!class_exists('WooCommerce') || is_admin()) {
        return;
    }
    echo '<div id="merakla-cart-drawer-root" aria-live="polite"></div>';
});
