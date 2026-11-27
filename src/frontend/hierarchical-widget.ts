import { connectHierarchicalMenu } from 'instantsearch.js/es/connectors';

/**
 * Record hierarchies store category values as `lvl0`, `lvl1`… attributes. A
 * flat menu and a hierarchical menu share the same underlying facet, so both
 * widgets use this renderer and request every level up front. That keeps the
 * tree expanded and keeps refinements in sync between the blocks.
 */
const SEPARATOR = ' > ';
const MAX_LEVELS = 10;

interface FacetNode {
	label: string;
	value: string;
	count: number;
	children: FacetNode[];
	isRefined: boolean;
}

interface RawSearchResults {
	_rawResults?: Array< {
		facets?: Record< string, Record< string, number > >;
	} >;
}

export interface HierarchicalWidgetOptions {
	container: HTMLElement;
	/** Base hierarchy attribute, e.g. `categories_service.hierarchy`. */
	attribute: string;
	limit: number;
	showMore: boolean;
	showMoreLimit: number;
	/** Show child levels (hierarchical menu) or only the root (menu). */
	renderChildren: boolean;
	classPrefix: 'Menu' | 'HierarchicalMenu';
}

const escapeHtml = ( value: string ): string =>
	value.replace(
		/[&<>"']/g,
		( character ) =>
			( {
				'&': '&amp;',
				'<': '&lt;',
				'>': '&gt;',
				'"': '&quot;',
				"'": '&#39;',
			} )[ character ] ?? character
	);

const getAttributes = ( attribute: string ): string[] =>
	Array.from(
		{ length: MAX_LEVELS },
		( _, index ) => `${ attribute }.lvl${ index }`
	);

const buildTree = (
	facets: Record< string, Record< string, number > >,
	refinement: string
): FacetNode[] => {
	const nodes = new Map< string, FacetNode >();
	const roots: FacetNode[] = [];

	const ensureNode = (
		value: string,
		label: string,
		parent: FacetNode | null
	): FacetNode => {
		const existing = nodes.get( value );

		if ( existing ) {
			return existing;
		}

		const node: FacetNode = {
			label,
			value,
			count: 0,
			children: [],
			isRefined: false,
		};

		nodes.set( value, node );

		if ( parent ) {
			parent.children.push( node );
		} else {
			roots.push( node );
		}

		return node;
	};

	// Facet keys are level attributes (`lvl0`, `lvl1`…). Splitting every
	// value into path segments builds the full tree even before the user
	// refines a level.
	Object.keys( facets )
		.sort()
		.forEach( ( levelAttribute ) => {
			const values = facets[ levelAttribute ] ?? {};

			Object.keys( values ).forEach( ( path ) => {
				let parent: FacetNode | null = null;
				let value = '';

				path.split( SEPARATOR ).forEach( ( part ) => {
					value = value ? `${ value }${ SEPARATOR }${ part }` : part;

					const node = ensureNode(
						value,
						part.trim(),
						parent
					);

					if ( value === path ) {
						node.count = values[ path ];
					}

					parent = node;
				} );
			} );
		} );

	const finalize = ( items: FacetNode[] ) => {
		items.forEach( ( node ) => {
			finalize( node.children );

			// A parent without its own level count is the sum of its
			// children, matching what the menu is filtering.
			if ( ! node.count ) {
				node.count = node.children.reduce(
					( total, child ) => total + child.count,
					0
				);
			}

			node.isRefined =
				refinement === node.value ||
				refinement.startsWith( `${ node.value }${ SEPARATOR }` );
		} );

		items.sort(
			( left, right ) =>
				Number( right.isRefined ) - Number( left.isRefined ) ||
				right.count - left.count ||
				left.label.localeCompare( right.label )
		);
	};

	finalize( roots );

	return roots;
};

/**
 * Build a widget that always renders the full hierarchy tree (or only its root
 * level) and requests every level on the first search.
 */
export const createHierarchicalWidget = (
	options: HierarchicalWidgetOptions
) => {
	const {
		container,
		attribute,
		limit,
		showMore,
		showMoreLimit,
		renderChildren,
		classPrefix,
	} = options;
	const attributes = getAttributes( attribute );
	const expandedLevels = new Set< string >();

	let draw = () => {};
	let refineValue: ( ( value: string ) => void ) | null = null;
	let createUrl: ( ( value: string ) => string ) | null = null;

	const handleClick = ( event: Event ) => {
		const target = event.target as HTMLElement | null;

		if ( ! target ) {
			return;
		}

		const more = target.closest( '[data-more-level]' );

		if ( more ) {
			event.preventDefault();
			const level = more.getAttribute( 'data-more-level' ) ?? '';

			if ( expandedLevels.has( level ) ) {
				expandedLevels.delete( level );
			} else {
				expandedLevels.add( level );
			}

			draw();

			return;
		}

		const link = target.closest( '[data-refine]' );

		if ( link ) {
			event.preventDefault();
			const value = link.getAttribute( 'data-refine' );

			if ( value && refineValue ) {
				refineValue( value );
			}
		}
	};

	const rootClass = `ais-${ classPrefix }`;
	const itemClass = `${ rootClass }-item`;
	const linkClass = `${ rootClass }-link`;
	const listClass = `${ rootClass }-list`;

	const bindContainer = () => {
		if ( container.dataset.hierarchyWidgetBound ) {
			return;
		}

		container.dataset.hierarchyWidgetBound = 'true';
		container.addEventListener( 'click', handleClick );
	};

	const unmount = () => {
		container.removeEventListener( 'click', handleClick );
		delete container.dataset.hierarchyWidgetBound;
		container.innerHTML = '';
	};

	const createWidget = connectHierarchicalMenu( ( renderOptions ) => {
		const { instantSearchInstance, createURL, refine } = renderOptions;

		createUrl = createURL;
		refineValue = refine;

		const helper = instantSearchInstance.helper;
		const results = helper?.lastResults as unknown as
			| RawSearchResults
			| null;
		const facets = results?._rawResults?.[ 0 ]?.facets ?? {};
		const refinement =
			( helper?.state.getHierarchicalRefinement( attributes[ 0 ] ) ??
				[] )[ 0 ] ?? '';

		const tree = buildTree( facets, refinement );

		const renderLevel = (
			items: FacetNode[],
			level: number,
			levelKey: string
		): string => {
			const isExpanded = expandedLevels.has( levelKey );
			const visible = isExpanded
				? items.slice( 0, showMoreLimit )
				: items.slice( 0, limit );

			const list = `<ul class="${ listClass }${
				level > 0 ? ` ${ listClass }--child` : ''
			}">${ visible
				.map( ( item ) => {
					const href = createUrl ? createUrl( item.value ) : '#';

					return `<li class="${ itemClass }${
						item.isRefined ? ` ${ itemClass }--selected` : ''
					}"><div><a class="${ linkClass }${
						item.isRefined ? ` ${ linkClass }--selected` : ''
					}" data-refine="${ escapeHtml(
						item.value
					) }" href="${ escapeHtml(
						href
					) }"><span class="${ rootClass }-label">${ escapeHtml(
						item.label
					) }</span><span class="${ rootClass }-count">${
						item.count
					}</span></a></div>${
						renderChildren
							? renderLevel(
									item.children,
									level + 1,
									item.value
							  )
							: ''
					}</li>`;
				} )
				.join( '' ) }</ul>`;

			const more =
				showMore && items.length > limit
					? `<button type="button" class="${ rootClass }-showMore" data-more-level="${ escapeHtml(
							levelKey
					  ) }">${
							isExpanded ? 'Show less' : 'Show more'
					  }</button>`
					: '';

			return list + more;
		};

		draw = () => {
			const content = renderLevel( tree, 0, 'root' );
			const emptyClass = tree.length ? '' : ` ${ rootClass }--noRefinement`;

			container.innerHTML = `<div class="${ rootClass }${ emptyClass }">${ content }</div>`;
		};

		bindContainer();
		draw();
	}, unmount );

	const widget = createWidget( {
		container,
		attributes,
		limit,
		showMore,
		showMoreLimit,
		separator: SEPARATOR,
	} as unknown as Parameters< typeof createWidget >[ 0 ] );

	// The stock connector only asks for the root level until a parent is
	// refined. Request every level so the whole tree is available immediately.
	const originalGetSearchParameters =
		widget.getWidgetSearchParameters?.bind( widget );

	if ( originalGetSearchParameters ) {
		widget.getWidgetSearchParameters = ( state, parameters ) => {
			let next = originalGetSearchParameters( state, parameters );

			next = next
				.removeHierarchicalFacet( attributes[ 0 ] )
				.addHierarchicalFacet( {
					name: attributes[ 0 ],
					attributes,
					separator: SEPARATOR,
				} );

			return next.setQueryParameter( 'facets', [
				...new Set( [
					...( next.facets ?? [] ),
					...attributes.slice( 1 ),
				] ),
			] );
		};
	}

	return widget;
};
