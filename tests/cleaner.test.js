import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// CKEditor's engine needs a DOM: set it up before importing it.
const { window } = new JSDOM( '<!DOCTYPE html><html><body></body></html>', { url: 'http://localhost/' } );

// Every DOM name jsdom has and Node lacks (document, Node, HTMLTemplateElement, ...).
for ( const key of Object.getOwnPropertyNames( window ) ) {
	if ( !( key in globalThis ) ) {
		Object.defineProperty( globalThis, key, { value: window[ key ], configurable: true, writable: true } );
	}
}

globalThis.window = window;

const { HtmlDataProcessor, ViewDocument, StylesProcessor, addFontStylesRules, addMarginStylesRules } = await import( '@ckeditor/ckeditor5-engine' );
const { cleanFragment, normalizeConfig } = await import( '../src/cleaner.js' );
const { detectSource } = await import( '../src/sources.js' );

const stylesProcessor = new StylesProcessor();
// The editor registers these when the font and indent features load; Word pastes rely on them.
addFontStylesRules?.( stylesProcessor );
addMarginStylesRules?.( stylesProcessor );

const viewDocument = new ViewDocument( stylesProcessor );
const processor = new HtmlDataProcessor( viewDocument );

function clean( html, config ) {
	const fragment = processor.toView( html );

	cleanFragment( fragment, viewDocument, normalizeConfig( config ) );

	return processor.toData( fragment );
}

test( 'drops Word classes, fonts, sizes and colours, keeps bold and alignment', () => {
	const html =
		'<p class="MsoNormal" style="margin-bottom:0cm;text-align:justify;line-height:normal">' +
			'<span style="font-family:Calibri;font-size:11pt;color:black;font-weight:bold">Testo</span>' +
		'</p>';

	assert.equal( clean( html ), '<p style="text-align:justify;"><span style="font-weight:bold;">Testo</span></p>' );
} );

test( 'unwraps spans and fonts left without attributes', () => {
	assert.equal(
		clean( '<p><span lang="IT" style="font-size:12pt"><font face="Arial">ciao</font></span></p>' ),
		'<p>ciao</p>'
	);
} );

test( 'keeps links, images and merged cells, drops table sizes', () => {
	assert.equal(
		clean( '<p><a href="https://example.com" class="x" style="color:blue">link</a></p>' ),
		'<p><a href="https://example.com">link</a></p>'
	);
	assert.equal(
		clean( '<table border="1" width="600" cellpadding="0"><tbody><tr><td colspan="2" width="300" valign="top">a</td></tr></tbody></table>' ),
		'<table><tbody><tr><td colspan="2">a</td></tr></tbody></table>'
	);
	assert.equal(
		clean( '<p><img src="a.png" alt="A" v:shapes="x" style="width:10cm"></p>' ),
		'<p><img src="a.png" alt="A"></p>'
	);
} );

test( 'removes Office-only elements with their content', () => {
	assert.equal( clean( '<p>a<o:p>&nbsp;</o:p></p>' ), '<p>a</p>' );
} );

test( 'drops neutral values such as Google Docs font-weight:normal', () => {
	assert.equal( clean( '<p><b style="font-weight:normal">x</b></p>' ), '<p><b>x</b></p>' );
} );

test( 'empty paragraphs are kept by default and removed when asked', () => {
	const html = '<p>a</p><p class="MsoNormal"><span>&nbsp;</span></p><p>b</p>';

	assert.equal( clean( html ), '<p>a</p><p>&nbsp;</p><p>b</p>' );
	assert.equal( clean( html, { removeEmptyParagraphs: true } ), '<p>a</p><p>b</p>' );
} );

test( 'the config can allow more', () => {
	assert.equal(
		clean( '<p class="evidenza" style="color:red;font-size:20px">x</p>', { allowedStyles: [ 'color' ], allowedClasses: [ 'evidenza' ] } ),
		'<p class="evidenza" style="color:red;">x</p>'
	);
} );

test( 'detects the source of the paste', () => {
	assert.equal( detectSource( '<html xmlns:o="urn:schemas-microsoft-com:office:office"><p class=MsoNormal>a</p>' ), 'office' );
	assert.equal( detectSource( '<meta name=Generator content="Microsoft Word 15"><p>a</p>' ), 'office' );
	assert.equal( detectSource( '<b style="font-weight:normal;" id="docs-internal-guid-1234">a</b>' ), 'googleDocs' );
	assert.equal( detectSource( '<meta name="generator" content="LibreOffice 24.2"><p>a</p>' ), 'libreOffice' );
	assert.equal( detectSource( '<p>a</p>' ), 'web' );
} );
