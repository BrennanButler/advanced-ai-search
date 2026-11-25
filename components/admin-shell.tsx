import { useNavigate } from '@wordpress/route';
import { useState } from '@wordpress/element';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';

import { PreviewIcon } from './preview-icons';
import type { PreviewIconName } from './preview-icons';

export type AdminSection = 'dashboard' | 'collections' | 'settings' | 'new';

export const ADMIN_SIDEBAR_BG = '#1e1e1e';
export const ADMIN_SIDEBAR_TEXT = '#f0f0f0';
export const ADMIN_SIDEBAR_MUTED = '#b4b4b4';
export const ADMIN_SIDEBAR_DIVIDER = '#333333';

export const adminSidebarNavItemStyle = (
	isActive: boolean
): CSSProperties => ( {
	display: 'flex',
	alignItems: 'center',
	gap: '8px',
	width: '100%',
	minHeight: '42px',
	boxSizing: 'border-box',
	padding: '8px 12px',
	border: 0,
	borderRadius: '2px',
	background: isActive ? '#2f2f2f' : 'transparent',
	color: isActive ? ADMIN_SIDEBAR_TEXT : ADMIN_SIDEBAR_MUTED,
	cursor: 'pointer',
	fontSize: '13px',
	textAlign: 'left',
	textDecoration: 'none',
} );

export const adminSidebarIconStyle = ( isActive: boolean ): CSSProperties => ( {
	color: isActive ? ADMIN_SIDEBAR_TEXT : ADMIN_SIDEBAR_MUTED,
	flexShrink: 0,
} );

interface PrimaryNavItem {
	label: string;
	to: string;
	icon: PreviewIconName;
	section: AdminSection;
}

const PRIMARY_NAV: PrimaryNavItem[] = [
	{ label: 'Dashboard', to: '/', icon: 'chart', section: 'dashboard' },
	{
		label: 'Collections',
		to: '/collections',
		icon: 'folder',
		section: 'collections',
	},
	{ label: 'Settings', to: '/settings', icon: 'settings', section: 'settings' },
];

interface AdminShellProps {
	section: AdminSection;
	title: string;
	description: string;
	children: ReactNode;
	secondaryNav?: ReactNode;
	footerAction?: ReactNode;
	footer?: ReactNode;
}

/**
 * Shared full-height admin shell inspired by the site editor.
 *
 * The WordPress admin bar stays visible and the admin menu is hidden, so the
 * shell owns the sidebar and the inset white content panels.
 */
export const AdminShell = ( {
	section,
	title,
	description,
	children,
	secondaryNav,
	footerAction,
	footer,
}: AdminShellProps ) => {
	const activeSection = 'new' === section ? 'collections' : section;
	const [ isCollectionsMenuOpen, setCollectionsMenuOpen ] = useState(
		'collections' === section
	);
	const navigate = useNavigate();

	const hrefFor = ( to: string ) => {
		if ( 'undefined' === typeof window ) {
			return to;
		}

		const url = new URL( window.location.href );
		url.searchParams.set( 'p', to );
		return url.toString();
	};

	const handleNavClick = (
		event: MouseEvent< HTMLAnchorElement >,
		to: string,
		onNavigate?: () => void
	) => {
		if (
			event.metaKey ||
			event.ctrlKey ||
			event.shiftKey ||
			event.altKey ||
			0 !== event.button
		) {
			return;
		}

		event.preventDefault();
		onNavigate?.();
		navigate( { to } );
	};

	return (
		<div
			style={ {
				display: 'flex',
				height: '100%',
				minHeight: '100%',
				background: ADMIN_SIDEBAR_BG,
			} }
		>
			<aside
				style={ {
					display: 'flex',
					flexDirection: 'column',
					width: '300px',
					flexShrink: 0,
					boxSizing: 'border-box',
					padding: '0 12px',
					background: ADMIN_SIDEBAR_BG,
					color: ADMIN_SIDEBAR_TEXT,
				} }
			>
				<div
					style={ {
						display: 'flex',
						flexDirection: 'column',
						flex: 1,
						minHeight: 0,
						padding: '0 16px',
					} }
				>
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: '4px',
							padding: '32px 0 8px',
							marginBottom: '8px',
						} }
					>
						{ isCollectionsMenuOpen ? (
							<button
								type="button"
								onClick={ () =>
									setCollectionsMenuOpen( false )
								}
								aria-label="Back to menu"
								title="Back to menu"
								style={ {
									display: 'inline-flex',
									alignItems: 'center',
									background: 'none',
									border: 0,
									padding: 0,
									color: ADMIN_SIDEBAR_TEXT,
									cursor: 'pointer',
								} }
							>
								<PreviewIcon
									name="chevronLeft"
									size={ 24 }
									style={ { color: ADMIN_SIDEBAR_TEXT } }
								/>
							</button>
						) : (
							<a
								href="index.php"
								aria-label="Back to dashboard"
								title="Back to dashboard"
								style={ {
									display: 'inline-flex',
									alignItems: 'center',
									color: ADMIN_SIDEBAR_TEXT,
									textDecoration: 'none',
								} }
							>
								<PreviewIcon
									name="chevronLeft"
									size={ 24 }
									style={ { color: ADMIN_SIDEBAR_TEXT } }
								/>
							</a>
						) }
						<h1
							style={ {
								margin: 0,
								color: ADMIN_SIDEBAR_TEXT,
								fontSize: '20px',
								fontWeight: 600,
								lineHeight: '32px',
							} }
						>
							{ title }
						</h1>
					</div>

					<p
						style={ {
							margin: '0 0 32px',
							fontSize: '13px',
							lineHeight: 1.4,
							color: ADMIN_SIDEBAR_TEXT,
						} }
					>
						{ description }
					</p>

					<nav
						aria-label="Intelligent Search"
						style={ {
							display: 'flex',
							flexDirection: 'column',
							flex: 1,
							margin: '0 -16px',
							overflowY: 'auto',
						} }
					>
						{ isCollectionsMenuOpen
							? secondaryNav
							: PRIMARY_NAV.map( ( item ) => {
									const isActive =
										activeSection === item.section;

									return (
										<a
											key={ item.to }
											href={ hrefFor( item.to ) }
											aria-current={
												isActive ? 'page' : undefined
											}
											onClick={ ( event ) =>
												handleNavClick(
													event,
													item.to,
													() => {
														if (
															'collections' ===
															item.section
														) {
															setCollectionsMenuOpen(
																true
															);
														}
													}
												)
											}
											style={ adminSidebarNavItemStyle(
												isActive
											) }
										>
											<PreviewIcon
												name={ item.icon }
												size={ 24 }
												style={ adminSidebarIconStyle(
													isActive
												) }
											/>
											<span style={ { flex: 1 } }>
												{ item.label }
											</span>
											{ 'collections' ===
												item.section && (
												<PreviewIcon
													name="chevronRight"
													size={ 24 }
													style={ adminSidebarIconStyle(
														isActive
													) }
												/>
											) }
										</a>
									);
							  } ) }
					</nav>

					{ isCollectionsMenuOpen && footerAction && (
						<div style={ { margin: '0 -16px' } }>
							{ footerAction }
						</div>
					) }
				</div>

				{ isCollectionsMenuOpen && footer && (
					<div
						style={ {
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							margin: '0 -12px',
							padding: '16px 28px',
							borderTop: `1px solid ${ ADMIN_SIDEBAR_DIVIDER }`,
							color: ADMIN_SIDEBAR_MUTED,
							fontSize: '13px',
						} }
					>
						{ footer }
					</div>
				) }
			</aside>

			<div
				style={ {
					display: 'flex',
					flex: 1,
					minWidth: 0,
					padding: '16px',
				} }
			>
				{ children }
			</div>
		</div>
	);
};

/** Shared inset white panel used by every view. */
export const AdminPanel = ( {
	children,
	style,
}: {
	children: ReactNode;
	style?: CSSProperties;
} ) => (
	<div
		style={ {
			display: 'flex',
			flexDirection: 'column',
			flex: 1,
			minWidth: 0,
			background: '#fff',
			borderRadius: '12px',
			overflow: 'hidden',
			...style,
		} }
	>
		{ children }
	</div>
);
