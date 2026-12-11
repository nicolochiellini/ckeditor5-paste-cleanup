# ckeditor5-paste-cleanup

A [CKEditor 5](https://ckeditor.com/ckeditor-5/) plugin that cleans what is left over when
you paste from **Microsoft Word**, **Google Docs**, **LibreOffice** or a **web page**:
fonts, sizes, colours, margins, `Mso*` classes, `lang` attributes, table widths and the like.

Only the styles, classes and attributes you allow survive. The defaults keep what the basic
editor features show (bold, italic, underline, alignment, links, images, merged table cells).

It works next to the official `PasteFromOffice` plugin, which still does the structural work
(turning Word lists into real lists, unwrapping Google Docs markup). This plugin runs after
it and removes the rest. It matters most when General HTML Support (`htmlSupport`) allows all
styles: without a cleanup, everything Word writes ends up in the saved HTML.

## Install

```sh
npm install ckeditor5-paste-cleanup
```

```js
import { ClassicEditor } from '@ckeditor/ckeditor5-editor-classic';
import { PasteFromOffice } from '@ckeditor/ckeditor5-paste-from-office';
import { PasteCleanup } from 'ckeditor5-paste-cleanup';

ClassicEditor.create( element, {
	plugins: [ /* ... */ PasteFromOffice, PasteCleanup ],
	pasteCleanup: {
		// optional: see Configuration
	}
} );
```

Requires CKEditor 5 v47 or later.

## Configuration

Every key is optional; what you leave out uses the default. Lists replace the default list.

| Key | Default | What it does |
|---|---|---|
| `sources` | `[ 'office', 'googleDocs', 'libreOffice', 'web' ]` | Which pastes are cleaned. Content copied from a CKEditor 5 editor and plain text are never touched. |
| `allowedStyles` | `[ 'font-weight', 'font-style', 'text-decoration', 'text-align' ]` | CSS properties kept. |
| `neutralStyleValues` | `[ 'normal', 'none', 'initial', 'inherit', 'auto', 'start', 'left' ]` | Values removed even from allowed properties (Google Docs writes `font-weight:normal` everywhere). |
| `allowedClasses` | `[]` | Classes kept. |
| `allowedAttributes` | `a`: href, target, rel, title · `img`: src, alt, width, height · `td`/`th`: colspan, rowspan · `ol`: start, reversed, type · `li`: value | Attributes kept, per element; `'*'` applies to all. |
| `removeElements` | `style`, `script`, `meta`, `link`, `title`, `xml`, `o:p`, `w:sdt`, `v:shapetype` | Elements removed with their content. |
| `unwrapElements` | `[ 'span', 'font' ]` | Elements replaced by their content once no attribute is left. |
| `removeEmptyParagraphs` | `false` | Remove paragraphs that hold only spaces, `&nbsp;` or `<br>` (Word's empty lines). |

Example: also keep text colours and a class of yours, and drop Word's empty lines.

```js
pasteCleanup: {
	allowedStyles: [ 'font-weight', 'font-style', 'text-decoration', 'text-align', 'color' ],
	allowedClasses: [ 'highlight' ],
	removeEmptyParagraphs: true
}
```

### With django-ckeditor-5

Add the plugin to the bundle (`static/django_ckeditor_5/src/ckeditor.js`), rebuild it, and set
the options in Django's settings: the config is passed to the editor as it is.

```python
CKEDITOR_5_CONFIGS = {
    "default": {
        # ...
        "pasteCleanup": {"removeEmptyParagraphs": True},
    },
}
```

## How it works

The plugin listens to `ClipboardPipeline#inputTransformation` with priority 500: after
`PasteFromOffice` (`high`) and before the pasted view is converted to the model (`normal`).
It works on the view document fragment, so General HTML Support never sees what was removed.
The functions `cleanFragment()`, `normalizeConfig()` and `detectSource()` are exported too.

## Development

```sh
npm install
npm test
```

## License

MIT
