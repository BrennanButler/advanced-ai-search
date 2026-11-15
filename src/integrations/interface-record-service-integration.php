<?php
/**
 * Record Service Integration
 *
 * @package AdvancedAISearch\Integrations
 */

namespace AdvancedAISearch\Integrations;

use WP_Post;

interface Record_Service_Integration_Interface {

    public function get_name(): string;

    public function get_slug(): string;

    public function get_description(): string;

    public function get_options(): array;

    public function blueprint_supports(): array;

    public function register_rest_routes() : void;
}

interface Optional_Record_Data_Source_Integration_Interface extends Record_Service_Integration_Interface {

    public function get_data_source_key(): string;

    public function get_data_for_record( WP_Post $post ): array;
}