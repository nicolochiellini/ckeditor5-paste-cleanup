/**
 * @module paste-cleanup/cleaner
 *
 * The cleanup itself: works on the view document fragment of the paste, before it is
 * converted to the model, so General HTML Support never sees what is removed here.
 */

import { UpcastWriter } from '@ckeditor/ckeditor5-engine';

/**
 * The default configuration (`pasteCleanup` in the editor config).
 *
 * Everything not listed is removed: styles, classes and attributes. The defaults keep what
 * the basic editor features can show (bold, italic, underline, alignment, links, images,
 * merged table cells) and drop fonts, sizes, colours, margins and Office leftovers.
 */
export const DEFAULT_CONFIG = Object.freeze( {
	// Where the paste comes from: see sources.js. Content copied inside CKEditor is never cleaned.
	sources: [ 'office', 'googleDocs', 'libreOffice', 'web' ],

	// CSS properties kept on any element.
	allowedStyles: [ 'font-weight', 'font-style', 'text-decoration', 'text-align' ],

	// Style values that mean "nothing" (Google Docs writes font-weight:normal on everything).
	neutralStyleValues: [ 'normal', 'none', 'initial', 'inherit', 'auto', 'start', 'left' ],

	// Classes kept on any element.
	allowedClasses: [],

	// Attributes kept, per element name; "*" applies to every element.
	allowedAttributes: {
		'*': [],
		a: [ 'href', 'target', 'rel', 'title' ],
		img: [ 'src', 'alt', 'width', 'height' ],
		td: [ 'colspan', 'rowspan' ],
		th: [ 'colspan', 'rowspan', 'scope' ],
		ol: [ 'start', 'reversed', 'type' ],
		li: [ 'value' ]
	},

	// Elements removed with their content.
	removeElements: [ 'style', 'script', 'meta', 'link', 'title', 'xml', 'o:p', 'w:sdt', 'v:shapetype' ],

	// Elements replaced by their content once they have no attribute left.
	unwrapElements: [ 'span', 'font' ],

	// Remove paragraphs with only spaces, &nbsp; or <br> (Word's "empty line" paragraphs).
	removeEmptyParagraphs: false
} );

/**
 * Turns the editor config into the sets the cleaner uses, filling what it leaves out
 * from the defaults.
 *
 * @param {Object} [config] The `pasteCleanup` editor config.
 * @returns {Object}
 */
export function normalizeConfig( config = {} ) {
	const merged = { ...DEFAULT_CONFIG, ...config };
	const allowedAttributes = new Map();

	for ( const [ name, keys ] of Object.entries( merged.allowedAttributes ) ) {
		allowedAttributes.set( name.toLowerCase(), new Set( keys.map( key => key.toLowerCase() ) ) );
	}

	return {
		sources: new Set( merged.sources ),
		allowedStyles: new Set( merged.allowedStyles.map( name => name.toLowerCase() ) ),
		neutralStyleValues: new Set( merged.neutralStyleValues.map( value => value.toLowerCase() ) ),
		allowedClasses: new Set( merged.allowedClasses ),
		allowedAttributes,
		removeElements: new Set( merged.removeElements.map( name => name.toLowerCase() ) ),
		unwrapElements: new Set( merged.unwrapElements.map( name => name.toLowerCase() ) ),
		removeEmptyParagraphs: Boolean( merged.removeEmptyParagraphs )
	};
}

/**
 * Cleans a pasted view document fragment in place.
 *
 * @param {module:engine/view/documentfragment~ViewDocumentFragment} fragment
 * @param {module:engine/view/document~ViewDocument} viewDocument
 * @param {Object} options The result of `normalizeConfig()`.
 */
export function cleanFragment( fragment, viewDocument, options ) {
	const writer = new UpcastWriter( viewDocument );
	const elements = [];

	for ( const { item } of writer.createRangeIn( fragment ) ) {
		if ( item.is( 'element' ) ) {
			elements.push( item );
		}
	}

	// The range lists parents before their children: going backwards cleans the children
	// first, so unwrapping or removing an element never moves one still to be cleaned.
	for ( const element of elements.reverse() ) {
		cleanElement( writer, element, options );
	}
}

function cleanElement( writer, element, options ) {
	const name = element.name.toLowerCase();

	if ( options.removeElements.has( name ) ) {
		writer.remove( element );

		return;
	}

	cleanStyles( writer, element, options );
	cleanClasses( writer, element, options );
	cleanAttributes( writer, element, name, options );

	if ( options.unwrapElements.has( name ) && isEmptyIterable( element.getAttributeKeys() ) ) {
		writer.unwrapElement( element );

		return;
	}

	if ( options.removeEmptyParagraphs && name == 'p' && isBlank( writer, element ) ) {
		writer.remove( element );
	}
}

function cleanStyles( writer, element, options ) {
	const toRemove = [];

	for ( const property of element.getStyleNames() ) {
		const value = ( element.getStyle( property ) || '' ).trim().toLowerCase();

		if ( !options.allowedStyles.has( property.toLowerCase() ) || options.neutralStyleValues.has( value ) ) {
			toRemove.push( property );
		}
	}

	if ( toRemove.length ) {
		writer.removeStyle( toRemove, element );
	}
}

function cleanClasses( writer, element, options ) {
	const toRemove = [ ...element.getClassNames() ].filter( className => !options.allowedClasses.has( className ) );

	if ( toRemove.length ) {
		writer.removeClass( toRemove, element );
	}
}

function cleanAttributes( writer, element, name, options ) {
	const forAll = options.allowedAttributes.get( '*' );
	const forElement = options.allowedAttributes.get( name );

	for ( const key of [ ...element.getAttributeKeys() ] ) {
		// Styles and classes are handled above, property by property.
		if ( key == 'style' || key == 'class' ) {
			continue;
		}

		const lowerKey = key.toLowerCase();

		if ( !forAll?.has( lowerKey ) && !forElement?.has( lowerKey ) ) {
			writer.removeAttribute( key, element );
		}
	}
}

// Only whitespace (&nbsp; included) and <br>: Word's way of writing an empty line.
function isBlank( writer, element ) {
	for ( const { item } of writer.createRangeIn( element ) ) {
		if ( item.is( '$textProxy' ) || item.is( '$text' ) ) {
			if ( item.data.replace( /[\s ]/g, '' ) !== '' ) {
				return false;
			}
		} else if ( item.is( 'element' ) && !item.is( 'element', 'br' ) && !isInlineWrapper( item ) ) {
			return false;
		}
	}

	return true;
}

// Inline wrappers that can hold the spaces of an empty line (<p><span>&nbsp;</span></p>).
const INLINE_WRAPPERS = new Set( [ 'span', 'font', 'b', 'strong', 'i', 'em', 'u' ] );

function isInlineWrapper( element ) {
	return INLINE_WRAPPERS.has( element.name );
}

function isEmptyIterable( iterable ) {
	return iterable[ Symbol.iterator ]().next().done;
}
