<?php
/**
 * Record Service Integration
 *
 * @package IntelligentSearch\Integrations
 */

namespace IntelligentSearch\Integrations;

use WP_Post;

interface Field_Provider_Integration_Interface {

    public function get_name(): string;

    public function get_slug(): string;

    public function get_description(): string;

    public function get_options(): array;

    public function type_supports(): array;

    public function register_rest_routes() : void;
}

interface Optional_Field_Provider_Integration_Interface extends Field_Provider_Integration_Interface {

    public function get_data_source_key(): string;

    public function get_data_for_record( WP_Post $post ): array;
}