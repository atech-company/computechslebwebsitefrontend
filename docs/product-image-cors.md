# Existing product image backgrounds

The storefront displays WordPress photos directly because the Next.js optimizer was disabled after upstream WAF failures. A standard cross-origin image can be displayed but canvas pixel reads can fail. Card cleanup now retries a CORS-enabled image, then a bounded same-origin derivative endpoint. Original images are never changed by the card preview.

If WordPress static uploads do not already permit CORS, add the following in Hostinger File Manager to the WordPress site's `wp-content/uploads/.htaccess` (merge with existing rules; do not replace the file). This grants the storefront read access to public raster images only. Requires Apache/LiteSpeed headers support.

```apache
<IfModule mod_headers.c>
  <FilesMatch "(?i)\.(jpg|jpeg|png|webp|avif)$">
    Header always set Access-Control-Allow-Origin "https://computechsleb.com"
  </FilesMatch>
</IfModule>
```

Clear WordPress/Hostinger CDN cache for images if applicable. Verify a real image response includes the header, and test in the storefront dark theme. If the production storefront uses another origin, configure that exact origin instead. Do not enable CORS for private files or authentication endpoints. Keep the WAF enabled.

If both CORS and the derivative request are blocked, the card retains the original image. Upload-time background removal still works independently; complex backgrounds and white products need visual review.
