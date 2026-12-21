<?php
/**
 * Plugin Name: Bad Plugin
 * Description: xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
 * Version: 2.0.0
 * Requires at least: WP 6.0
 * License: Proprietary
 * Text Domain: something-else
 */
define( 'ALLOW_UNFILTERED_UPLOADS', true );
wp_enqueue_script( 'bad', 'https://cdn.example.com/bad.js' );
