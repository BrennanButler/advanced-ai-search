<?php
$wrapper_attributes = get_block_wrapper_attributes();
$collectionId = $block->context['intelligent-search/collection-id'];
?>
<div <?php echo $wrapper_attributes; ?> data-collection-id="<?php echo esc_attr( $collectionId ); ?>"></div>