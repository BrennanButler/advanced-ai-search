import apiFetch from '@wordpress/api-fetch';
import { DataViews, filterSortAndPaginate } from '@wordpress/dataviews';
import { useEffect, useState } from '@wordpress/element';
import { Link } from '@wordpress/route';
import type { DataViewRenderFieldProps, Field, View } from '@wordpress/dataviews';

interface DataCollection {
	id: number;
	name: string;
	blueprint_slug: string;
	blueprint_name: string;
}

function renderCollectionName( { item }: DataViewRenderFieldProps< DataCollection > ) {
	return <Link to={ `/overview?collection_id=${ item.id }` }>{ item.name }</Link>;
}

const fields: Field< DataCollection >[] = [
	{
		id: 'name',
		label: 'Name',
		type: 'text',
		enableSorting: true,
		enableGlobalSearch: true,
		render: renderCollectionName,
	},
	{
		id: 'blueprint_name',
		label: 'Collection blueprint',
		type: 'text',
		enableSorting: true,
		enableGlobalSearch: true,
	},
];

const initialView: View = {
	type: 'table',
	fields: [ 'name', 'blueprint_name' ],
	page: 1,
	perPage: 10,
	sort: { field: 'name', direction: 'asc' },
};

export const stage = () => {
	const [ collections, setCollections ] = useState< DataCollection[] >( [] );
	const [ isLoading, setIsLoading ] = useState( true );
	const [ errorMessage, setErrorMessage ] = useState( '' );
	const [ view, setView ] = useState< View >( initialView );

	useEffect( () => {
		apiFetch< { data?: DataCollection[] } >( {
			path: '/wp-intelligent-data/v1/data-collections/',
		} )
			.then( ( response ) => setCollections( response.data ?? [] ) )
			.catch( () => setErrorMessage( 'Unable to load data collections.' ) )
			.finally( () => setIsLoading( false ) );
	}, [] );

	const { data, paginationInfo } = filterSortAndPaginate(
		collections,
		view,
		fields
	);

	return (
		<div>
			{ errorMessage && (
				<div className="notice notice-error">
					<p>{ errorMessage }</p>
				</div>
			) }
			<DataViews
				data={ data }
				fields={ fields }
				view={ view }
				onChangeView={ setView }
				getItemId={ ( item ) => String( item.id ) }
				paginationInfo={ paginationInfo }
				defaultLayouts={ { table: { layout: { density: 'balanced' } } } }
				search
				isLoading={ isLoading }
			/>
		</div>
	);
};
