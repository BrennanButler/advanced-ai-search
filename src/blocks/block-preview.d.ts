import type { Block, BlockVariation } from '@wordpress/blocks';
import type { HTMLAttributes, ReactElement, ReactNode } from 'react';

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

	export interface BlockVariationPickerProps {
		variations: BlockVariation[];
		onSelect: ( variation?: BlockVariation ) => void;
		icon?: string;
		label?: string;
		instructions?: string;
		allowSkip?: boolean;
	}

	export function __experimentalBlockVariationPicker(
		props: BlockVariationPickerProps
	): ReactElement;
}
