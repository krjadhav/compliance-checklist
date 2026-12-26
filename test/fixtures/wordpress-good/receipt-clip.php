<?php
/**
 * Plugin Name:       Receipt Clip
 * Plugin URI:        https://example.com/receipt-clip
 * Description:       Clip receipt totals into a local export list.
 * Version:           1.2.3
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Example Author
 * License:           GPLv2 or later
 * License URI:       https://www.gnu.org/licenses/gpl-2.0.html
 * Text Domain:       receipt-clip
 */
if ( ! defined( 'ABSPATH' ) ) exit;
add_action( 'init', 'receipt_clip_init' );
function receipt_clip_init() {
    wp_enqueue_script( 'receipt-clip', plugin_dir_url( __FILE__ ) . 'clip.js', array( 'jquery' ), '1.2.3', true );
}
