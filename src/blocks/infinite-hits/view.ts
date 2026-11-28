import { infiniteHits } from 'instantsearch.js/es/widgets';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

const setupAutoLoad = ( node: HTMLElement, sentinel: HTMLElement ) => {
	if (
		! ( 'IntersectionObserver' in window ) ||
		'1' === node.dataset.autoLoadBound
	) {
		return;
	}

	node.dataset.autoLoadBound = '1';

	let isSentinelVisible = false;
	let isLoading = false;
	let retryTimer: number | undefined;

	const tryLoad = () => {
		if ( ! isSentinelVisible || isLoading ) {
			return;
		}

		const button = node.querySelector< HTMLButtonElement >(
			'.ais-InfiniteHits-loadMore'
		);

		if ( ! button || button.disabled ) {
			return;
		}

		isLoading = true;
		button.click();

		retryTimer = window.setTimeout( () => {
			isLoading = false;
			tryLoad();
		}, 300 );
	};

	const intersectionObserver = new IntersectionObserver(
		( entries ) => {
			isSentinelVisible = entries.some(
				( entry ) => entry.isIntersecting
			);
			tryLoad();
		},
		{ rootMargin: '200px 0px' }
	);

	const mutationObserver = new MutationObserver( tryLoad );

	mutationObserver.observe( node, { childList: true, subtree: true } );
	intersectionObserver.observe( sentinel );

	window.addEventListener( 'pagehide', () => {
		if ( retryTimer ) {
			window.clearTimeout( retryTimer );
		}

		mutationObserver.disconnect();
		intersectionObserver.disconnect();
	} );
};

/**
 * Bind the editable core/button to InstantSearch's internal load-more action.
 *
 * The built-in button stays in the DOM but is hidden; keeping it preserves the
 * widget's pagination state and disabled/last-page behaviour.
 */
const bindLoadMoreButton = (
	node: HTMLElement,
	button: HTMLButtonElement
) => {
	let isLoading = false;

	const getInternalButton = () =>
		node.querySelector< HTMLButtonElement >(
			'.ais-InfiniteHits-loadMore'
		);

	const syncDisabledState = () => {
		const internalButton = getInternalButton();

		button.disabled =
			isLoading || ! internalButton || internalButton.disabled;
	};

	const handleClick = ( event: Event ) => {
		event.preventDefault();

		if ( isLoading || button.disabled ) {
			return;
		}

		const internalButton = getInternalButton();

		if ( ! internalButton || internalButton.disabled ) {
			return;
		}

		isLoading = true;
		syncDisabledState();
		internalButton.click();

		// Re-sync after the widget has rendered the next page.
		window.setTimeout( () => {
			isLoading = false;
			syncDisabledState();
		}, 300 );
	};

	button.addEventListener( 'click', handleClick );

	const mutationObserver = new MutationObserver( syncDisabledState );
	mutationObserver.observe( node, { childList: true, subtree: true } );
	syncDisabledState();

	window.addEventListener( 'pagehide', () => {
		button.removeEventListener( 'click', handleClick );
		mutationObserver.disconnect();
	} );
};

const infiniteHitsWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const template = node.querySelector( '.hit-template' );

	if ( ! template ) {
		return false;
	}

	const itemTemplate = template.innerHTML;

	// Remove the server-rendered fallback before InstantSearch renders into the
	// same container, otherwise both lists remain in the DOM.
	template.remove();
	node.querySelectorAll( '[data-seo-results]' ).forEach( ( element ) =>
		element.remove()
	);

	const widget = infiniteHits( {
		container: node,
		templates: {
			item: itemTemplate,
		},
	} );

	const block = node.closest( '.wp-block-intelligent-search-infinite-hits' );
	const loadMoreButton =
		block?.querySelector< HTMLButtonElement >(
			'.is-load-more-button button.wp-block-button__link'
		) ??
		block?.querySelector< HTMLButtonElement >(
			'.wp-block-intelligent-search-infinite-hits__load-more button.wp-block-button__link'
		);

	if ( loadMoreButton ) {
		bindLoadMoreButton( node, loadMoreButton );
	} else {
		const sentinel = block?.querySelector< HTMLElement >(
			'.wp-block-intelligent-search-infinite-hits__sentinel'
		);

		if ( sentinel ) {
			setupAutoLoad( node, sentinel );
		}
	}

	return widget;
};

registerSearchWidget( {
	name: 'Infinite hits',
	widgetClass: '.wp-block-intelligent-search-infinite-hits__results',
	widgetFunc: infiniteHitsWidget,
} );
