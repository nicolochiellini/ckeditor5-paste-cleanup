/**
 * @module paste-cleanup/pastecleanup
 */

import { Plugin } from '@ckeditor/ckeditor5-core';
import { ClipboardPipeline } from '@ckeditor/ckeditor5-clipboard';

import { DEFAULT_CONFIG, cleanFragment, normalizeConfig } from './cleaner.js';
import { detectSource } from './sources.js';

// After PasteFromOffice ("high", 1000), which turns Word lists and Google Docs markup into
// plain HTML, and before ClipboardPipeline converts the content to the model ("normal", 0).
const PRIORITY = 500;

/**
 * Cleans content pasted from Word, Google Docs, LibreOffice or web pages: only the styles,
 * classes and attributes allowed in the `pasteCleanup` config survive.
 *
 * Load it together with `PasteFromOffice`, which still does the structural work (lists,
 * Google Docs wrappers): this plugin only removes what is left over.
 */
export default class PasteCleanup extends Plugin {
	static get requires() {
		return [ ClipboardPipeline ];
	}

	static get pluginName() {
		return 'PasteCleanup';
	}

	static get isOfficialPlugin() {
		return false;
	}

	init() {
		const editor = this.editor;

		editor.config.define( 'pasteCleanup', { ...DEFAULT_CONFIG } );

		const options = normalizeConfig( editor.config.get( 'pasteCleanup' ) );
		const clipboardPipeline = editor.plugins.get( 'ClipboardPipeline' );

		this.listenTo( clipboardPipeline, 'inputTransformation', ( _evt, data ) => {
			// Content copied from a CKEditor 5 editor is already clean.
			if ( data.sourceEditorId ) {
				return;
			}

			// Plain text: nothing to clean.
			const html = data.dataTransfer.getData( 'text/html' );

			if ( !html ) {
				return;
			}

			if ( !options.sources.has( detectSource( html ) ) ) {
				return;
			}

			cleanFragment( data.content, editor.editing.view.document, options );
		}, { priority: PRIORITY } );
	}
}
