/**
 * Webpack configuration for the block build (`wp-scripts build`).
 *
 * The default @wordpress/scripts config cleans the entire build/ directory on
 * every run. Since @wordpress/build (wp-build) also emits into build/ (the PHP
 * registration files build/build.php, build/routes.php, build/pages.php, ...),
 * a blocks-only rebuild would otherwise delete that loader and break the
 * plugin bootstrap.
 *
 * This keeps everything except the blocks/ directory, so a blocks rebuild only
 * replaces the block assets it owns and never removes the admin loader.
 */
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

const keepAdminOutput = /^(?!blocks\/)/;

function patchClean( config ) {
	if ( ! config || ! config.output || ! config.output.clean ) {
		return config;
	}

	return {
		...config,
		output: {
			...config.output,
			clean: {
				...config.output.clean,
				keep: keepAdminOutput,
			},
		},
	};
}

module.exports = Array.isArray( defaultConfig )
	? defaultConfig.map( patchClean )
	: patchClean( defaultConfig );
