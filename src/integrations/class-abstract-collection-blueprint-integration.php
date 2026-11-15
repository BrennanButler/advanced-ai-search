<?php
/**
 * Abstract integration
 */


namespace AdvancedAISearch\Integrations;

use Override;
use WP_REST_Request;
use AdvancedAISearch\CollectionBlueprint\Collection_Blueprint_Interface;


/**
 * Undocumented class
 */
abstract class Abstract_Collection_Blueprint_Integration implements Collection_Blueprint_Integration_Interface {

	protected string $slug;

	protected string $description;

	protected string $name;

	protected array $options = array();

	protected array $blueprint_supports = array();

	protected string $blueprint_class;

	protected array $blueprint_settings = array();

	protected array $data_sources = array();

	
	public function __construct(  string $slug, string $name, string $description, string $blueprint_class, $blueprint_settings = array(), array $data_sources = array() )
	{
		$this->slug = $slug;
		$this->name = $name;
		$this->description = $description;
		$this->blueprint_class = $blueprint_class;
		$this->blueprint_settings = $blueprint_settings;
		$this->data_sources = $data_sources;
	}

	public function get_slug(): string
	{
		return $this->slug;
	}

	public function get_name() : string {
		return $this->name;
	}

	public function get_description(): string
	{
		return $this->description;
	}

	public function get_blueprint_settings(): array {
		return $this->blueprint_settings;
	}

	public function set_blueprint_settings(array $settings): void {
		$this->blueprint_settings = $settings;
	}


	public function get_blueprint(): Collection_Blueprint_Interface{
		$instance = $this->blueprint_class;
		return new $instance( $this->get_blueprint_settings() );
	}

	public function get_data_sources(): array {
		$sources = array();
		foreach ( $this->data_sources as $slug => $name ) {
			$sources[] = array(
				'slug' => (string) $slug,
				'name' => (string) $name,
			);
		}

		return $sources;
	}

	public function register_rest_routes(): void
	{

		add_action( "index_type_integration_register_rest_routes_" . $this->slug, array($this, "register_fetch_records_route") );
	}
	
	protected function register_fetch_records_route() {
		register_rest_route(
			'woo-search/v1',
			'/integration/index/' . $this->slug . '/records/(?P<page>\d+)/(?P<per_page>\d+)',
			array(
				'methods' => 'GET',
				'callback' => array($this, '_fetch_records_route'),
				'permission_callback' => static function () {
					return current_user_can( 'manage_options' );
				},
			)
		);
	}

	protected function _fetch_records_route( WP_REST_Request $request ) {

		$page = $request->get_param('page');
		$per_page = $request->get_param('per_page');

		$blueprint = new $this->blueprint_class();

		return $blueprint->fetch_records( intval($page), intval($per_page) );
	}

	public function __toString()
	{
		return $this->slug;
	}
}
