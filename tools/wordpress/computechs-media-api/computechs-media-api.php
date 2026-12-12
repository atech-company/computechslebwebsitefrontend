<?php
/**
 * Plugin Name: Computechs Media API
 * Description: Enables WordPress application passwords for authenticated product-media uploads.
 * Version: 1.0.0
 * Author: Computechs
 */

defined('ABSPATH') || exit;

add_filter('wp_is_application_passwords_supported', '__return_true', PHP_INT_MAX);
add_filter('wp_is_application_passwords_available', '__return_true', PHP_INT_MAX);

/**
 * Product images arrive already compressed and capped at 1800px. During API uploads,
 * keep only the sizes used by the storefront instead of making every theme/plugin size.
 */
add_filter('intermediate_image_sizes_advanced', static function (array $sizes): array {
    if (!defined('REST_REQUEST') || !REST_REQUEST) {
        return $sizes;
    }

    $request_uri = isset($_SERVER['REQUEST_URI']) ? (string) $_SERVER['REQUEST_URI'] : '';
    if (strpos($request_uri, '/wp/v2/media') === false) {
        return $sizes;
    }

    $keep = [
        'thumbnail',
        'medium',
        'medium_large',
        'large',
        'woocommerce_thumbnail',
        'woocommerce_single',
        'woocommerce_gallery_thumbnail',
    ];

    return array_intersect_key($sizes, array_flip($keep));
}, PHP_INT_MAX);

add_filter('big_image_size_threshold', static function ($threshold) {
    if (defined('REST_REQUEST') && REST_REQUEST) {
        return false;
    }

    return $threshold;
}, PHP_INT_MAX);
