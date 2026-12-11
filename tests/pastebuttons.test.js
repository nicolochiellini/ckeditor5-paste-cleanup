import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// CKEditor needs a DOM: set it up before importing it.
const { window } = new JSDOM( '<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' } );

for ( const key of Object.getOwnPropertyNames( window ) ) {
	if ( !( key in globalThis ) ) {
		Object.defineProperty( globalThis, key, { value: window[ key ], configurable: true, writable: true } );
	}
}

globalThis.window = window;

// jsdom has no layout: CKEditor measures the selection to scroll to it after a paste.
window.Range.prototype.getClientRects = () => [];
window.Range.prototype.getBoundingClientRect = () => ( { top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0 } );

const { Editor } = await import( '@ckeditor/ckeditor5-core' );
const { Paragraph } = await import( '@ckeditor/ckeditor5-paragraph' );
const { BoldEditing } = await import( '@ckeditor/ckeditor5-basic-styles' );
const { PasteFromOffice } = await import( '@ckeditor/ckeditor5-paste-from-office' );
const { PasteCleanup, PasteButtons, PasteFromClipboardCommand, readClipboard, ClipboardReadError } = await import( '../src/index.js' );

// A fake async clipboard holding the given flavours.
function fakeClipboard( data, { deny = false } = {} ) {
	const refuse = () => Promise.reject( Object.assign( new Error( 'denied' ), { name: 'NotAllowedError' } ) );

	return {
		readText: deny ? refuse : async () => data[ 'text/plain' ] || '',
		read: deny ? refuse : async () => [ {
			types: Object.keys( data ),
			getType: async type => new Blob( [ data[ type ] ], { type } )
		} ]
	};
}

// An editor without UI: the model, the editing view on a plain <div> and the clipboard pipeline.
class HeadlessEditor extends Editor {
	static async create( config ) {
		const editor = new this( config );

		editor.model.document.createRoot();
		await editor.initPlugins();

		// A real editable element: the paste pipeline focuses it and scrolls to the selection.
		const domRoot = document.createElement( 'div' );

		document.body.appendChild( domRoot );
		editor.editing.view.attachDomRoot( domRoot );
		editor.data.init( '<p></p>' );
		editor.fire( 'ready' );

		return editor;
	}
}

async function createEditor() {
	const editor = await HeadlessEditor.create( { licenseKey: 'GPL', plugins: [ Paragraph, BoldEditing, PasteFromOffice, PasteCleanup, PasteButtons ] } );

	editor.model.change( writer => writer.setSelection( editor.model.document.getRoot().getChild( 0 ), 0 ) );

	return editor;
}

async function pasteWith( mode, data ) {
	const editor = await createEditor();
	const command = new PasteFromClipboardCommand( editor, mode, { clipboard: fakeClipboard( data ) } );

	command.refresh();
	const result = await command.execute();
	const html = editor.getData();

	await editor.destroy();

	return { result, html };
}

const WORD = {
	'text/html': '<html xmlns:o="urn:schemas-microsoft-com:office:office"><body>' +
		'<p class="MsoNormal"><b><span style="font-family:Calibri;font-size:14pt;color:red">Ciao</span></b>' +
		'<span style="font-family:Calibri"> mondo</span></p></body></html>',
	'text/plain': 'Ciao mondo'
};

test( 'readClipboard returns both flavours', async () => {
	assert.deepEqual( await readClipboard( { html: true, clipboard: fakeClipboard( WORD ) } ), { html: WORD[ 'text/html' ], text: 'Ciao mondo' } );
	assert.deepEqual( await readClipboard( { html: false, clipboard: fakeClipboard( WORD ) } ), { html: '', text: 'Ciao mondo' } );
} );

test( 'readClipboard reports a missing API and a refusal', async () => {
	await assert.rejects( readClipboard( { html: true, clipboard: null } ), error => error instanceof ClipboardReadError && error.reason == 'unsupported' );
	await assert.rejects(
		readClipboard( { html: true, clipboard: fakeClipboard( WORD, { deny: true } ) } ),
		error => error instanceof ClipboardReadError && error.reason == 'denied'
	);
} );

test( 'the Word command pastes the formatting the cleanup keeps', async () => {
	const { result, html } = await pasteWith( 'html', WORD );

	assert.equal( result, true );
	assert.equal( html, '<p><strong>Ciao</strong> mondo</p>' );
} );

test( 'the plain text command pastes only the text', async () => {
	const { result, html } = await pasteWith( 'text', WORD );

	assert.equal( result, true );
	assert.equal( html, '<p>Ciao mondo</p>' );
} );

test( 'an empty clipboard pastes nothing', async () => {
	const { result, html } = await pasteWith( 'text', {} );

	assert.equal( result, false );
	assert.equal( html, '' );
} );

test( 'the plugin registers both commands', async () => {
	const editor = await createEditor();

	assert.ok( editor.commands.get( 'pasteFromWord' ) instanceof PasteFromClipboardCommand );
	assert.equal( editor.commands.get( 'pastePlainText' ).mode, 'text' );
	assert.equal( editor.commands.get( 'pasteFromWord' ).isEnabled, true );

	await editor.destroy();
} );
