/**
 * @module paste-cleanup/pastebuttons
 */

import { Plugin } from '@ckeditor/ckeditor5-core';
import { ClipboardPipeline } from '@ckeditor/ckeditor5-clipboard';
import { ButtonView, Notification } from '@ckeditor/ckeditor5-ui';
import { IconImportWord } from '@ckeditor/ckeditor5-icons';

import PasteFromClipboardCommand from './pastefromclipboardcommand.js';
import { IconPastePlainText } from './icons.js';

// The labels by UI language: the editor's `language` config. English when not listed.
const LABELS = {
	en: {
		pasteFromWord: 'Paste from Word',
		pastePlainText: 'Paste as plain text',
		unsupported: 'This browser cannot read the clipboard from a button (it needs HTTPS). ' +
			'Use Ctrl+V to paste from Word, Ctrl+Shift+V to paste only the text.',
		denied: 'The browser did not allow reading the clipboard. ' +
			'Use Ctrl+V to paste from Word, Ctrl+Shift+V to paste only the text.',
		failed: 'The clipboard could not be read. ' +
			'Use Ctrl+V to paste from Word, Ctrl+Shift+V to paste only the text.',
		empty: 'The clipboard is empty: copy the text first.'
	},
	it: {
		pasteFromWord: 'Incolla da Word',
		pastePlainText: 'Incolla come testo semplice',
		unsupported: 'Questo browser non può leggere gli appunti da un pulsante (serve HTTPS). ' +
			'Usa Ctrl+V per incollare da Word, Ctrl+Maiusc+V per incollare solo il testo.',
		denied: 'Il browser non ha permesso di leggere gli appunti. ' +
			'Usa Ctrl+V per incollare da Word, Ctrl+Maiusc+V per incollare solo il testo.',
		failed: 'Non è stato possibile leggere gli appunti. ' +
			'Usa Ctrl+V per incollare da Word, Ctrl+Maiusc+V per incollare solo il testo.',
		empty: 'Gli appunti sono vuoti: copia prima il testo.'
	}
};

/**
 * Two toolbar buttons that paste from the system clipboard, like CKEditor 4's
 * "Paste from Word" and "Paste as plain text":
 *
 * - `pasteFromWord`: the formatted content, cleaned up by PasteFromOffice and PasteCleanup;
 * - `pastePlainText`: only the text.
 *
 * Each button is backed by a command with the same name.
 */
export default class PasteButtons extends Plugin {
	static get requires() {
		return [ ClipboardPipeline, Notification ];
	}

	static get pluginName() {
		return 'PasteButtons';
	}

	static get isOfficialPlugin() {
		return false;
	}

	init() {
		const editor = this.editor;
		const labels = { ...LABELS.en, ...LABELS[ editor.locale.uiLanguage ] };

		// `pasteButtons.withText: true` shows the label next to the icon, like a CKEditor 4 toolbar.
		editor.config.define( 'pasteButtons', { withText: false } );

		editor.commands.add( 'pasteFromWord', new PasteFromClipboardCommand( editor, 'html' ) );
		editor.commands.add( 'pastePlainText', new PasteFromClipboardCommand( editor, 'text' ) );

		// Editors without a UI (tests, headless) get only the commands.
		if ( !editor.ui ) {
			return;
		}

		this._addButton( 'pasteFromWord', labels.pasteFromWord, IconImportWord, labels );
		this._addButton( 'pastePlainText', labels.pastePlainText, IconPastePlainText, labels );
	}

	_addButton( name, label, icon, labels ) {
		const editor = this.editor;

		editor.ui.componentFactory.add( name, locale => {
			const command = editor.commands.get( name );
			const button = new ButtonView( locale );

			button.set( { label, icon, tooltip: true, withText: Boolean( editor.config.get( 'pasteButtons.withText' ) ) } );
			button.bind( 'isEnabled' ).to( command, 'isEnabled' );

			this.listenTo( button, 'execute', async () => {
				try {
					const pasted = await editor.execute( name );

					if ( pasted === false ) {
						this._warn( labels.empty );
					}
				} catch ( error ) {
					if ( error?.name != 'ClipboardReadError' ) {
						throw error;
					}

					this._warn( labels[ error.reason ] || labels.failed );
				}
			} );

			return button;
		} );
	}

	_warn( message ) {
		this.editor.plugins.get( Notification ).showWarning( message, { namespace: 'pasteButtons' } );
	}
}
