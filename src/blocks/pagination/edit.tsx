import {
	InspectorControls,
	useBlockProps,
} from '@wordpress/block-editor';

import {
	PanelBody,
	RangeControl,
	ToggleControl,
} from '@wordpress/components';

import { useState } from '@wordpress/element';

import type { BlockEditProps } from '@wordpress/blocks';

import './index.scss';

interface Attributes extends Record< string, unknown > {
	showFirst?: boolean;
	showLast?: boolean;
	showPrevious?: boolean;
	showNext?: boolean;
	padding?: number;
	scrollToTop?: boolean;
}

type PaginationEditProps = BlockEditProps< Attributes >;

const PREVIEW_TOTAL_PAGES = 10;

const PaginationItem = ( {
	label,
	page,
	currentPage,
	onSelect,
	disabled,
	ariaLabel,
	className,
	selected = false,
}: {
	label: string;
	page: number;
	currentPage: number;
	onSelect: ( page: number ) => void;
	disabled: boolean;
	ariaLabel: string;
	className: string;
	selected?: boolean;
} ) => {
	const itemClassName = `ais-Pagination-item ${ className }${
		disabled ? ' ais-Pagination-item--disabled' : ''
	}${ selected ? ' ais-Pagination-item--selected' : '' }`;

	if ( disabled ) {
		return (
			<li className={ itemClassName }>
				<span className="ais-Pagination-link" aria-label={ ariaLabel }>
					{ label }
				</span>
			</li>
		);
	}

	return (
		<li className={ itemClassName }>
			<a
				className="ais-Pagination-link"
				href="#pagination-preview"
				aria-label={ ariaLabel }
				aria-current={ page === currentPage ? 'page' : undefined }
				onClick={ ( event ) => {
					event.preventDefault();
					onSelect( page );
				} }
			>
				{ label }
			</a>
		</li>
	);
};

const Edit = ( {
	attributes: {
		showFirst,
		showLast,
		showPrevious,
		showNext,
		padding,
		scrollToTop,
	},
	setAttributes,
}: PaginationEditProps ) => {
	const [ currentPage, setCurrentPage ] = useState( 2 );

	const visiblePadding = Math.max(
		1,
		Math.min( 10, Number( padding ) || 3 )
	);
	const startPage = Math.max(
		1,
		currentPage - visiblePadding
	);
	const endPage = Math.min(
		PREVIEW_TOTAL_PAGES,
		currentPage + visiblePadding
	);
	const pages = Array.from(
		{ length: endPage - startPage + 1 },
		( _, index ) => startPage + index
	);

	const blockProps = useBlockProps();

	return (
		<>
			<InspectorControls>
				<PanelBody title="Pagination settings">
					<ToggleControl
						label="Show first page"
						checked={ showFirst ?? true }
						onChange={ ( value ) =>
							setAttributes( { showFirst: value } )
						}
					/>
					<ToggleControl
						label="Show previous page"
						checked={ showPrevious ?? true }
						onChange={ ( value ) =>
							setAttributes( { showPrevious: value } )
						}
					/>
					<ToggleControl
						label="Show next page"
						checked={ showNext ?? true }
						onChange={ ( value ) =>
							setAttributes( { showNext: value } )
						}
					/>
					<ToggleControl
						label="Show last page"
						checked={ showLast ?? true }
						onChange={ ( value ) =>
							setAttributes( { showLast: value } )
						}
					/>
					<RangeControl
						label="Pages either side of the current page"
						value={ visiblePadding }
						min={ 1 }
						max={ 10 }
						onChange={ ( value ) =>
							setAttributes( { padding: value } )
						}
					/>
					<ToggleControl
						label="Scroll to top after changing page"
						checked={ scrollToTop ?? true }
						onChange={ ( value ) =>
							setAttributes( { scrollToTop: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>

			<div { ...blockProps }>
				<div className="ais-Pagination">
					<ul className="ais-Pagination-list">
						{ ( showFirst ?? true ) && (
							<PaginationItem
								label="«"
								page={ 1 }
								currentPage={ currentPage }
								onSelect={ setCurrentPage }
								disabled={ 1 === currentPage }
								ariaLabel="First page"
								className="ais-Pagination-item--firstPage"
							/>
						) }
						{ ( showPrevious ?? true ) && (
							<PaginationItem
								label="‹"
								page={ currentPage - 1 }
								currentPage={ currentPage }
								onSelect={ setCurrentPage }
								disabled={ 1 === currentPage }
								ariaLabel="Previous page"
								className="ais-Pagination-item--previousPage"
							/>
						) }

						{ pages.map( ( page ) => (
							<PaginationItem
								key={ page }
								label={ String( page ) }
								page={ page }
								currentPage={ currentPage }
								onSelect={ setCurrentPage }
								disabled={ false }
								ariaLabel={ `Page ${ page }` }
								className="ais-Pagination-item--page"
								selected={ page === currentPage }
							/>
						) ) }

						{ ( showNext ?? true ) && (
							<PaginationItem
								label="›"
								page={ currentPage + 1 }
								currentPage={ currentPage }
								onSelect={ setCurrentPage }
								disabled={
									currentPage === PREVIEW_TOTAL_PAGES
								}
								ariaLabel="Next page"
								className="ais-Pagination-item--nextPage"
							/>
						) }
						{ ( showLast ?? true ) && (
							<PaginationItem
								label="»"
								page={ PREVIEW_TOTAL_PAGES }
								currentPage={ currentPage }
								onSelect={ setCurrentPage }
								disabled={
									currentPage === PREVIEW_TOTAL_PAGES
								}
								ariaLabel="Last page"
								className="ais-Pagination-item--lastPage"
							/>
						) }
					</ul>
				</div>
				<p className="wp-block-intelligent-search-pagination__preview-note">
					Example pagination — page links update real results on the
					frontend.
				</p>
			</div>
		</>
	);
};

export default Edit;
