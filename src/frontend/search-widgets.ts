export type RegisterSearchWidgetParams = {
	name: string;
	widgetClass: string;
	widgetFunc: CallableFunction;
};

export type Search = {
	addWidgets: ( widgets: any[] ) => void;
};

/**
 * Register a widget descriptor. Each search root attaches its own widgets by
 * scoping discovery to the root element, so two search blocks on one page
 * remain independent.
 */
export const registerSearchWidget = (
	widgetObject: RegisterSearchWidgetParams
) => {
	if ( ! window.advancedSearchWidgets ) {
		window.advancedSearchWidgets = [];
	}

	window.advancedSearchWidgets.push( widgetObject );
};

/**
 * Attach every registered widget that lives inside the given search root.
 */
export const attachWidgets = ( root: Element, search: Search ) => {
	const descriptors = window.advancedSearchWidgets ?? [];

	descriptors.forEach( ( widget ) => {
		const nodes = root.querySelectorAll( widget.widgetClass );

		nodes.forEach( ( node ) => {
			const instance = widget.widgetFunc( node, search );

			// A widget can decline to attach when its block is not configured
			// yet, for example a menu without a facet attribute.
			if ( instance ) {
				search.addWidgets( [ instance ] );
			}
		} );
	} );
};
