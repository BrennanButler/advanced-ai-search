import apiFetch from '@wordpress/api-fetch';
import { useEffect, useState } from '@wordpress/element';
import { useSearch } from '@wordpress/route';

interface DataCollection {
	id: number;
	name: string;
	blueprint_slug: string;
	blueprint_name: string;
	blueprint_settings: Record< string, unknown >;
}

export const stage = () => {
	const search = useSearch();
	const collectionId = search.collection_id;
	const [ collection, setCollection ] = useState< DataCollection | null >(
		null
	);
	const [ isLoading, setIsLoading ] = useState( true );

	useEffect( () => {
		let isMounted = true;

		apiFetch< { data?: DataCollection[] } >( {
			path: '/wp-intelligent-data/v1/data-collections/',
		} )
			.then( ( response ) => {
				if ( ! isMounted ) {
					return;
				}
				const found = ( response.data ?? [] ).find(
					( item ) => String( item.id ) === String( collectionId )
				);
				setCollection( found ?? null );
			} )
			.finally( () => {
				if ( isMounted ) {
					setIsLoading( false );
				}
			} );

		return () => {
			isMounted = false;
		};
	}, [ collectionId ] );

	if ( isLoading ) {
		return <p>Loading data collection…</p>;
	}

	if ( ! collection ) {
		return <p>Data collection not found.</p>;
	}

	return (
		<div className="wrap">
			<h1>{ collection.name }</h1>
			<span className="active-blueprint">
				Active blueprint: { collection.blueprint_name }
			</span>
			<pre
				style={ {
					marginTop: '16px',
					whiteSpace: 'pre-wrap',
					overflowWrap: 'anywhere',
				} }
			>
				{ JSON.stringify( collection.blueprint_settings ?? {}, null, 2 ) }
			</pre>
		</div>
	);
};
