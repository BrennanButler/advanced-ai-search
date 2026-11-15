/**
 * Editor/admin support entry point.
 *
 * Registers the data stores used by the block editor (for example the plugin
 * integrations and indices stores that the search blocks read from).
 *
 * This script is enqueued on the block editor via `enqueue_block_editor_assets`.
 */
import './stores/store-plugin-integrations';
import './stores/store-indicies';
