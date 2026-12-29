import { AdminPanel, AdminShell } from '../../components/admin-shell';

export const stage = () => (
	<AdminShell
		section="dashboard"
		title="Scovello Dashboard"
		description="An overview of your Scovello setup."
	>
		<AdminPanel>
			<div style={ { padding: '32px' } }>
				<h2
					style={ {
						margin: 0,
						fontSize: '20px',
						fontWeight: 600,
					} }
				>
					Scovello Dashboard
				</h2>
				<p
					style={ {
						maxWidth: '640px',
						margin: '12px 0 0',
						fontSize: '14px',
						lineHeight: 1.6,
						color: '#50575e',
					} }
				>
					Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed
					do eiusmod tempor incididunt ut labore et dolore magna
					aliqua. Ut enim ad minim veniam, quis nostrud exercitation
					ullamco laboris nisi ut aliquip ex ea commodo consequat.
					Duis aute irure dolor in reprehenderit in voluptate velit
					esse cillum dolore eu fugiat nulla pariatur. Excepteur sint
					occaecat cupidatat non proident, sunt in culpa qui officia
					deserunt mollit anim id est laborum.
				</p>
			</div>
		</AdminPanel>
	</AdminShell>
);
