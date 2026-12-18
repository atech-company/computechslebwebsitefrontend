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

add_action('rest_api_init', static function (): void {
    register_rest_route('computechs/v1', '/media', [
        'methods' => 'POST',
        'permission_callback' => static function (): bool {
            return current_user_can('upload_files');
        },
        'callback' => static function (WP_REST_Request $request) {
            $body = $request->get_body();
            if ($body === '' || strlen($body) > 8_000_000) {
                return new WP_Error('invalid_media_size', 'Image files must be between 1 byte and 8 MB.', ['status' => 400]);
            }

            $content_type = strtolower(trim((string) $request->get_header('content-type')));
            $allowed_types = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
            if (!in_array($content_type, $allowed_types, true)) {
                return new WP_Error('invalid_media_type', 'Use a JPG, PNG, WebP, or AVIF image.', ['status' => 400]);
            }

            $disposition = (string) $request->get_header('content-disposition');
            preg_match('/filename="?([^";]+)"?/i', $disposition, $matches);
            $filename = sanitize_file_name($matches[1] ?? ('product-' . wp_generate_uuid4() . '.webp'));
            $upload = wp_upload_bits($filename, null, $body);
            if (!empty($upload['error'])) {
                return new WP_Error('media_write_failed', (string) $upload['error'], ['status' => 500]);
            }

            $image_info = @getimagesize($upload['file']);
            if ($image_info === false) {
                wp_delete_file($upload['file']);
                return new WP_Error('invalid_image_data', 'The uploaded file is not a valid image.', ['status' => 400]);
            }

            $attachment_id = wp_insert_attachment([
                'post_mime_type' => $content_type,
                'post_title' => sanitize_text_field(pathinfo($filename, PATHINFO_FILENAME)),
                'post_status' => 'inherit',
            ], $upload['file']);
            if (is_wp_error($attachment_id)) {
                wp_delete_file($upload['file']);
                return $attachment_id;
            }

            $attachment_id = (int) $attachment_id;
            add_action('shutdown', static function () use ($attachment_id, $upload): void {
                if (function_exists('fastcgi_finish_request')) {
                    fastcgi_finish_request();
                }
                require_once ABSPATH . 'wp-admin/includes/image.php';
                $metadata = wp_generate_attachment_metadata($attachment_id, $upload['file']);
                if (is_array($metadata)) {
                    wp_update_attachment_metadata($attachment_id, $metadata);
                }
            }, 0);

            return new WP_REST_Response([
                'id' => $attachment_id,
                'source_url' => $upload['url'],
            ], 201);
        },
    ]);
});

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
