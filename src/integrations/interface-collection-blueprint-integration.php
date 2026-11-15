<?php
/**
 * Collection Blueprint Integration
 *
 * @package AdvancedAISearch\Integrations
 */

namespace AdvancedAISearch\Integrations;

use AdvancedAISearch\CollectionBlueprint\Collection_Blueprint_Interface;

interface Collection_Blueprint_Integration_Interface {

    public function get_name(): string;

    public function get_slug(): string;

    public function get_description(): string;

    public function get_blueprint(): Collection_Blueprint_Interface;
    
    public function get_blueprint_settings_schema(): array;

    public function get_blueprint_settings(): array;

    public function set_blueprint_settings( array $settings ): void;
}