import type { Block } from '@wordpress/blocks';
import type { HTMLAttributes, ReactNode } from 'react';

declare module '@wordpress/block-editor' {
	export interface UseBlockPreviewOptions {
		blocks: Block | Block[];
		props?: HTMLAttributes< HTMLElement >;
		layout?: Record< string, unknown >;
	}

	export interface BlockPreviewProps extends HTMLAttributes< HTMLElement > {
		children?: ReactNode;
	}

	export function __experimentalUseBlockPreview(
		options: UseBlockPreviewOptions
	): BlockPreviewProps;
}
