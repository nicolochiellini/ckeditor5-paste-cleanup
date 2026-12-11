/**
 * @module paste-cleanup/pastefromclipboardcommand
 */

import { Command } from '@ckeditor/ckeditor5-core';
import { plainTextToHtml } from '@ckeditor/ckeditor5-clipboard';

import { createDataTransfer, readClipboard } from './clipboardreader.js';

/**
 * Reads the clipboard and pastes it as if the user pressed Ctrl+V: the content goes through
 * the `clipboardInput` pipeline, so PasteFromOffice and PasteCleanup still apply.
 *
 * - mode `'html'` (the `pasteFromWord` command): the formatted content, cleaned up;
 * - mode `'text'` (the `pastePlainText` command): only the text, every format dropped.
 */
export default class PasteFromClipboardCommand extends Command {
	/**
	 * @param {module:core/editor/editor~Editor} editor
	 * @param {'html'|'text'} mode
	 * @param {Object} [options]
	 * @param {Clipboard} [options.clipboard] The clipboard to read, for tests.
	 */
	constructor( editor, mode, { clipboard } = {} ) {
		super( editor );

		this.mode = mode;
		this._clipboard = clipboard;
	}

	refresh() {
		const model = this.editor.model;

		this.isEnabled = model.canEditAt( model.document.selection );
	}

	/**
	 * @returns {Promise<boolean>} `false` when the clipboard holds nothing to paste.
	 * @throws {ClipboardReadError} When the clipboard cannot be read.
	 */
	async execute() {
		const options = { html: this.mode == 'html' };

		if ( this._clipboard ) {
			options.clipboard = this._clipboard;
		}

		const { html, text } = await readClipboard( options );

		if ( !html && !text ) {
			return false;
		}

		const dataTransfer = this.mode == 'html' ?
			createDataTransfer( { 'text/html': html, 'text/plain': text } ) :
			createDataTransfer( { 'text/plain': text } );

		// What the browser paste handler would build. CKEditor 49 expects it from the event
		// (an HTML string or a view fragment), 47 builds it when missing: a view fragment works with both.
		const editor = this.editor;
		const contentHtml = this.mode == 'html' && html ? normalizeClipboardData( html ) : plainTextToHtml( text );
		const content = editor.data.htmlProcessor.toView( contentHtml );
		const view = editor.editing.view;

		view.focus();
		view.document.fire( 'clipboardInput', { dataTransfer, content, method: 'paste' } );

		return true;
	}
}

// What ClipboardPipeline does to pasted HTML before parsing it: Safari's space spans become plain
// spaces and comments go. CKEditor 49 made its own helper private, so it is repeated here.
function normalizeClipboardData( html ) {
	return html
		.replace( /<span(?: class="Apple-converted-space"|)>(\s+)<\/span>/g, ( fullMatch, spaces ) => spaces.length == 1 ? ' ' : spaces )
		.replace( /<!--[\s\S]*?-->/g, '' );
}
