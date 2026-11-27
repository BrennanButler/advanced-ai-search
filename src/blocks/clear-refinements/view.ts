import { connectClearRefinements } from 'instantsearch.js/es/connectors';

import { registerSearchWidget } from '../../frontend/search-widgets';
import type { Search } from '../../frontend/search-widgets';

/**
 * Bind the clear-refinements connector to the inner core/button.
 *
 * The stock clearRefinements widget replaces its container with its own
 * markup. Reusing the connector keeps the core/button element, its styles and
 * its registered variations intact.
 */
const clearRefinementsWidget = ( node: HTMLElement, search: Search ) => {
	void search;

	const element = node.querySelector< HTMLElement >(
		'.wp-block-button__link'
	);

	if ( ! element ) {
		return false;
	}

	const clearQuery = '1' === node.dataset.clearQuery;
	let refine: ( () => void ) | null = null;

	const setDisabled = ( isDisabled: boolean ) => {
		if ( element instanceof HTMLButtonElement ) {
			element.disabled = isDisabled;
			return;
		}

		element.setAttribute(
			'aria-disabled',
			isDisabled ? 'true' : 'false'
		);
		element.classList.toggle( 'is-disabled', isDisabled );
		element.tabIndex = isDisabled ? -1 : 0;
	};

	const handleClick = ( event: Event ) => {
		event.preventDefault();

		const isDisabled =
			element instanceof HTMLButtonElement
				? element.disabled
				: 'true' === element.getAttribute( 'aria-disabled' );

		if ( ! isDisabled && refine ) {
			refine();
		}
	};

	element.addEventListener( 'click', handleClick );

	const unmount = () => {
		element.removeEventListener( 'click', handleClick );
	};

	const createWidget = connectClearRefinements(
		( { canRefine, refine: refineRefinements } ) => {
			refine = refineRefinements;
			setDisabled( ! canRefine );
		},
		unmount
	);

	return createWidget( {
		excludedAttributes: clearQuery ? [] : [ 'query' ],
	} );
};

registerSearchWidget( {
	name: 'Clear refinements',
	widgetClass: '.wp-block-intelligent-search-clear-refinements',
	widgetFunc: clearRefinementsWidget,
} );
