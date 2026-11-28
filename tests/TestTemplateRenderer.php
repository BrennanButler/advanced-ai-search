<?php
/**
 * Record template renderer tests.
 */

namespace IntelligentSearch\Tests;

class TestTemplateRenderer extends \WP_UnitTestCase {

	public function test_renders_variables_with_escaping() {
		$output = intelligent_search_render_template(
			'<h2>{{post_data_service.post_title}}</h2>',
			array(
				'post_data_service' => array(
					'post_title' => 'Fish & Chips <em>Special</em>',
				),
			)
		);

		$this->assertSame(
			'<h2>Fish &amp; Chips &lt;em&gt;Special&lt;/em&gt;</h2>',
			$output
		);
	}

	public function test_renders_sections_and_inverted_sections() {
		$template = '{{#thumbnail_service.large}}<img src="{{thumbnail_service.large}}" />{{/thumbnail_service.large}}{{^thumbnail_service.large}}No image{{/thumbnail_service.large}}';

		$this->assertSame(
			'<img src="https://example.com/image.jpg" />',
			intelligent_search_render_template(
				$template,
				array(
					'thumbnail_service' => array(
						'large' => 'https://example.com/image.jpg',
					),
				)
			)
		);

		$this->assertSame(
			'No image',
			intelligent_search_render_template(
				$template,
				array(
					'thumbnail_service' => array(
						'large' => '',
					),
				)
			)
		);
	}
}
