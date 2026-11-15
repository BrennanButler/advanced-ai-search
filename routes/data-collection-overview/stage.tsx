import apiFetch from '@wordpress/api-fetch';
import { useEffect, useState } from '@wordpress/element';

interface Collection {
	id: number;
	name: string;
	type_id: string;
	type_label: string;
	settings: Record< string, unknown >;
}

export const stage = () => {
	// The wp-build router stores the route in the `p` query param, e.g.
	// `p=/overview?collection_id=5`. Parse the search out of it.
	const path = new URLSearchParams( window.location.search ).get( 'p' ) ?? '';
	const [ , pathSearch = '' ] = path.split( '?' );
	const collectionId = new URLSearchParams( pathSearch ).get( 'collection_id' );
	const [ collection, setCollection ] = useState< Collection | null >(
		null
	);
	const [ isLoading, setIsLoading ] = useState( true );

	useEffect( () => {
		let isMounted = true;

		apiFetch< { data?: Collection[] } >( {
			path: '/advanced-ai-search/v1/collections/',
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
			<span className="active-type">
				Collection type: { collection.type_label }
			</span>
			<pre
				style={ {
					marginTop: '16px',
					whiteSpace: 'pre-wrap',
					overflowWrap: 'anywhere',
				} }
			>
				{ JSON.stringify( collection.settings ?? {}, null, 2 ) }
			</pre>
		</div>
	);
};
