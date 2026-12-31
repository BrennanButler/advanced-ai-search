#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { readdirSync, statSync, utimesSync } from 'node:fs';
import path from 'node:path';
import chokidar from 'chokidar';

const root = process.cwd();

const routeTriggerFiles = readdirSync( path.join( root, 'routes' ), {
	withFileTypes: true,
} )
	.filter( ( entry ) => entry.isDirectory() )
	.map( ( entry ) => {
		const routeDir = path.join( root, 'routes', entry.name );

		for ( const filename of [ 'stage.tsx', 'route.tsx' ] ) {
			const file = path.join( routeDir, filename );

			try {
				if ( statSync( file ).isFile() ) {
					return file;
				}
			} catch {
				// Try the next candidate.
			}
		}

		return null;
	} )
	.filter( Boolean );

const children = [];
let shuttingDown = false;
let rebuildTimer = null;

function triggerRouteRebuild( file ) {
	clearTimeout( rebuildTimer );

	rebuildTimer = setTimeout( () => {
		const now = new Date();

		for ( const routeFile of routeTriggerFiles ) {
			try {
				utimesSync( routeFile, now, now );
			} catch {
				// The route may have been removed while the watcher was running.
			}
		}

		console.log(
			`↻ ${ path.relative( root, file ) } changed — rebuilding admin routes`
		);
	}, 200 );
}

const commands = [
	{ label: 'admin', args: [ 'run', 'start' ] },
	{ label: 'blocks', args: [ 'run', 'start:blocks' ] },
	{
		label: 'wizard',
		args: [ 'run', 'dev', '--workspace', 'wordpress-wizard' ],
	},
];

for ( const { label, args } of commands ) {
	const child = spawn( 'npm', args, {
		cwd: root,
		stdio: 'inherit',
		shell: process.platform === 'win32',
		detached: process.platform !== 'win32',
	} );

	children.push( { label, child } );

	child.on( 'error', ( error ) => {
		console.error( `[${ label }] ${ error.message }` );
	} );

	child.on( 'exit', ( code, signal ) => {
		if ( shuttingDown ) {
			return;
		}

		if ( code && code !== 0 ) {
			console.error(
				`[${ label }] exited with code ${ code }${
					signal ? ` (${ signal })` : ''
				}`
			);
		}
	} );
}

const watcher = chokidar.watch(
	[ 'components', 'packages/wordpress-wizard/dist' ],
	{
		cwd: root,
		ignoreInitial: true,
		awaitWriteFinish: { stabilityThreshold: 100, pollInterval: 50 },
	}
);

watcher
	.on( 'change', triggerRouteRebuild )
	.on( 'add', triggerRouteRebuild )
	.on( 'unlink', triggerRouteRebuild )
	.on( 'error', ( error ) => {
		console.error( `[watcher] ${ error.message }` );
	} );

console.log(
	'Watching routes, components, blocks, and the wordpress-wizard package.'
);

async function shutdown( code = 0 ) {
	if ( shuttingDown ) {
		return;
	}

	shuttingDown = true;
	clearTimeout( rebuildTimer );

	await watcher.close();

	for ( const { child } of children ) {
		if ( ! child.pid || child.killed ) {
			continue;
		}

		try {
			if ( process.platform === 'win32' ) {
				child.kill();
			} else {
				process.kill( -child.pid, 'SIGTERM' );
			}
		} catch {
			// The process may already have exited.
		}
	}

	process.exit( code );
}

process.on( 'SIGINT', () => {
	void shutdown( 0 );
} );

process.on( 'SIGTERM', () => {
	void shutdown( 0 );
} );
