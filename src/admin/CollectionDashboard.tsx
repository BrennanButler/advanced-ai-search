import apiFetch from '@wordpress/api-fetch';
import { DataViews, filterSortAndPaginate } from '@wordpress/dataviews';
import { createRoot, useEffect, useState } from '@wordpress/element';
import type { DataViewRenderFieldProps, Field, View } from '@wordpress/dataviews';

interface DataCollection {
	id: number;
	name: string;
	blueprint_slug: string;
	blueprint_name: string;
}

function renderCollectionName({ item }: DataViewRenderFieldProps<DataCollection>) {
	const overviewUrl = (window as any).advancedAiSearchAdmin?.overviewUrl ?? '/wp-admin/admin.php?page=woo-search-data-collection-overview';
	const url = new URL(overviewUrl, window.location.origin);
	url.searchParams.set('collection_id', String(item.id));

	return <a href={url.toString()}>{item.name}</a>;
}

const fields: Field<DataCollection>[] = [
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
	fields: ['name', 'blueprint_name'],
	page: 1,
	perPage: 10,
	sort: { field: 'name', direction: 'asc' },
};

function CollectionDashboard() {
	const [collections, setCollections] = useState<DataCollection[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [errorMessage, setErrorMessage] = useState('');
	const [view, setView] = useState<View>(initialView);

	useEffect(() => {
		apiFetch<{ data?: DataCollection[] }>({ path: '/wp-intelligent-data/v1/data-collections/' })
			.then((response: { data?: DataCollection[] }) => setCollections(response.data ?? []))
			.catch(() => setErrorMessage('Unable to load data collections.'))
			.finally(() => setIsLoading(false));
	}, []);

	const { data, paginationInfo } = filterSortAndPaginate(collections, view, fields);

	return (
		<div>
			{errorMessage && (
				<div className="notice notice-error">
					<p>{errorMessage}</p>
				</div>
			)}
			<DataViews
				data={data}
				fields={fields}
				view={view}
				onChangeView={setView}
				getItemId={(item) => String(item.id)}
				paginationInfo={paginationInfo}
				defaultLayouts={{ table: { layout: { density: 'balanced' } } }}
				search
				isLoading={isLoading}
			/>
		</div>
	);
}

const mountNode = document.getElementById('woo-search-dashboard-app');

if (mountNode) {
	createRoot(mountNode).render(<CollectionDashboard />);
}