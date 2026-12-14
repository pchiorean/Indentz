# Indentz

A collection of InDesign scripts I use to speed up the repetitive or tedious parts of my DTP workflow. They target short documents of a few pages – not long, text-heavy documents that depend on styles and master pages. Each script runs with as little interaction as possible aside from essential warnings – many are meant to be triggered by a [keyboard shortcut](https://creativepro.com/assigning-keyboard-shortcuts-scripts/). Tested on macOS with Adobe InDesign 2020–2027.

I'm a graphic designer, not a professional programmer – I started writing these scripts at the beginning of the COVID-19 pandemic – so expect the occasional bug or oversight. If you run into one, please open an [issue](https://github.com/pchiorean/Indentz/issues).

## Prerequisites

Most scripts require an open document; some also require a selection.

<span id="tsv">**Data files:**</span> Several scripts read data from TSV files, searching in this order: _local_ files (in the current or parent folder; names beginning with `_` take precedence), then _default_ files (on the desktop, in the script folder, or in the **Indentz** root).

These data files support several non-standard features that confuse Excel and similar spreadsheet applications:

- Blank lines are ignored, as is everything after a `#` (comments);
- Fields may be padded with spaces for visual alignment; the padding is ignored during processing (I use [VS Code](https://code.visualstudio.com) with [Rainbow CSV](https://marketplace.visualstudio.com/items?itemName=mechatroner.rainbow-csv));
- A line that is too long can be split by ending each segment with a backslash (`\`);
- A line can instead be a directive:
  - `@includepath base/path/` – sets the base path for subsequent `@include` directives with relative paths; the path may be absolute or relative to the data file's folder;
  - `@include path/to/another.tsv` – inserts another TSV file at this position; the path may be absolute, relative to the data file's folder, or relative to a base path set earlier;
  - `@defaults` – inserts the _default_ data file (see above).

<details><summary><strong>Sample</strong></summary>

![TSV sample](.img/tsv.png)

</details>

**Visible area** and **Safety area:** Frames that visually mark the visible part of a layout or its safety/type area; several scripts use them as a reference. Create one manually by naming a frame `<visible area>` or `<safety area>`, or let it be generated automatically from the document name or page margins (see below). Some scripts in the [**Export**](#export) section can show or hide these frames.

The scripts are grouped by scope into three categories – document/spread/page-level, object-level, and miscellaneous – to make the collection easier to navigate.

## Document

<sub>_Scripts that operate at the document, spread or page level._</sub>

### Assets

<sub>_Layers, swatches, fonts, links etc._</sub>

#### **AddLayers**

Adds a set of layers defined in a 7-columns [TSV data file](#tsv) named `layers.tsv` ([sample](Samples/layers.tsv)):

| Name              | Color      | Visible | Printable | Locked | Order  | Variants                                           |
|:------------------|:-----------|:--------|:----------|:-------|:-------|:---------------------------------------------------|
| **.visible area** | Yellow     | yes     | yes       | yes    | above  | nicht sicht\*, rahmen, sicht\*, \*vi?ib\*          |
| **dielines**      | Magenta    | yes     | yes       | yes    | above  | cut\*, decoupe, die, die\*cut, stanz\*             |
| **text**          | Green      |         |           |        |        | copy, headline\*, hl, text\*, txt, typ?            |
| **artwork**       | Light Blue | no      | yes       |        | above  | aw, design, element?, layout\*                     |
| **bg**            | Red        |         |           |        | below  | back, \*background\*, bgg, fond, hg, hintergrund\* |
| **.reference**    | Black      | no      | no        | yes    | bottom | refer\*, template, vorlage                         |
| ...               |            |         |           |        |        |                                                    |

**Legend:**

- **Name**: Layer name; a dot prefix lets [**QuickExport**](#quickexport) to optionally hide the layer during document export;
- **Color**: Layer color (defaults to `Light Blue`);
- **Visible**: `yes` or `no` (defaults to `yes`);
- **Printable**: `yes` or `no` (defaults to `yes`);
- **Locked**: `yes` or `no` (defaults to `yes`);
- **Order**: `above` or `below` existing layers, or `top`/`bottom` (defaults to `above`);
- **Variants**: A list of layers separated by commas that will be merged with the base layer. Matching is case-insensitive and accepts two wildcards: `?` matches exactly one character, `*` matches zero or more.

💡 **Tips:**
- You can use [**DumpLayers**](#dumplayers) to save a tab delimited list of swatches from the active document.
- The script will display a report if run while holding down the **Ctrl** key.

#### **AddSwatches**

Adds a set of swatches defined in a 5-columns [TSV data file](#tsv) named `swatches.tsv` ([sample](Samples/swatches.tsv)):

| Name             | Color Model | Color Space | Values       | Variants              |
|:-----------------|:------------|:------------|:-------------|:----------------------|
| **Rich Black**   | process     | cmyk        | 60 40 40 100 |                       |
| **RGB Grey**     | process     | rgb         | 128 128 128  |                       |
| **Cut**          | spot        | cmyk        | 0 100 0 0    | couper, die\*cut      |
| **Visible area** | spot        | rgb         | 255 180 0    | safe\*area, vis\*mark |
| ...              |             |             |              |                       |

**Legend:**

- **Name**: Swatch name;
- **Color Model**: `process` or `spot` (defaults to `process`);
- **Color Space**: `cmyk`, `rgb` or `lab` (defaults to `cmyk`);
- **Values**: a list of numbers separated by space (` `), comma (`,`), pipe (`|`) or slash (`/`):
  - 3 values in 0–255 range for RGB;
  - 4 values in 0–100 range for CMYK;
  - 3 values in 0–100 (L), –128–127 (A and B) range for Lab.
- **Variants**: a list of swatches separated by commas that will be replaced by the base swatch. Matching is case-insensitive and accepts two wildcards: `?` matches exactly one character, `*` matches zero or more.

Every swatch automatically gets three implicit variants: its lowercase name (this also fixes case variations), its Color Value Name ('C= M= Y= K=' or 'R= G= B=' or 'L= a= b=') and its alternative spelling ('cXmXyXkX' or 'rXgXbX' or 'lXaXbX'). So, if you have this line:

|Name|Color Model|Color Space|Values|Variants|
|:-|:-|:-|:-|:-|
|**Rich Black**|process|cmyk|60 40 40 100||

all document swatches named **rich black** (and all case variations), **C=60 M=40 Y=40 K=100**, or **c60m40y40k100** will be merged with **Rich Black**.

💡 **Tips:**
- You can use [**DumpSwatches**](#dumpswatches) to save a tab delimited list of swatches from the active document.
- The script will display a report if run while holding down the **Ctrl** key.

#### **ReplaceFonts**

Replaces document fonts using a 4-columns [TSV data file](#tsv) named `fonts.tsv` ([sample](Samples/fonts.tsv)):

| Old font family | Style   | New font family    | Style   |
|:----------------|:--------|:-------------------|:--------|
| **Arial**       | Regular | **Helvetica Neue** | Regular |
| **Arial**       | Bold    | **Helvetica Neue** | Bold    |
| ...             |         |                    |         |

💡 **Tips:**
- You can use [**ShowFonts**](#showfonts) to get a tab delimited list of document fonts.
- The script will display a report if run while holding down the **Ctrl** key.

#### **ReplaceLinks**

<sub>⌘ _Suggested shortcut:_ ⌥F8</sub>

Replaces document links using a 2-columns [TSV data file](#tsv) named `links.tsv` ([sample](Samples/links.tsv)):

| Relink to                      | Document links               |
|:-------------------------------|:-----------------------------|
| **/absolute/path/to/img1.psd** | img1_lowres.jpg, img1-rgb.\* |
| **img2.psd**                   | img2.\*                      |
| **`@includepath base/path/`**  |                              |
| **img3.psd**                   |                              |
| **subfolder/img4.psd**         |                              |
| ...                            |                              |

**Legend:**

- **Relink to:**
  - An absolute path, such as `/absolute/path/to/img1.psd`;
  - A relative path, resolved against:
    - The document's **`Links`** folder by default (e.g., `img2.psd`);
    - The `base/path/` set by a preceding `@includepath` directive (e.g., `img3.psd` and `subfolder/img4.psd`).

- **Document links:** A comma-separated list of file names. A name on this list that appears in the document is replaced with the target in the first column. Matching is case-insensitive and accepts two wildcards: `?` matches exactly one character, `*` matches zero or more.

  The column can be empty because the script also matches the file name in **Relink to**. In the example, `img4.psd` in the document is relinked to `base/path/subfolder/img4.psd`, because the `@includepath` above it redefines the base path.

⚠️ **Warning:** Enclose a file name in quotes if it contains commas or leading/trailing spaces.

💡 **Tips:**
- You can use [**DumpLinks**](#dumplinks) to save a list of links from the active document.
- The script will display a report if run while holding down the **Ctrl** key.

#### **ReplaceTextSnippets**

<sub>⌘ _Suggested shortcut:_ ⌥F6</sub>

Replaces a list of text snippets using a 5-columns [TSV data file](#tsv) named `snippets.tsv` ([sample](Samples/snippets.tsv)):

| Find what              | Change to                 | Case sensitive | Whole word | Scope |
|:-----------------------|:--------------------------|:---------------|:-----------|:------|
| English instructions   | Deutsche anleitung        | yes            | yes        |       |
| The sample is for free | Das Sample ist kostenlos  | yes            | yes        | _DE?$ |
| The sample is for free | L'échantillon est gratuit | yes            | yes        | _FR?$ |
| 12.06.22               | 13.11.2022                |                |            |       |
| ...                    |                           |                |            |       |

**Legend:**

- **Find what**: Text to be replaced (you can use [special characters](https://helpx.adobe.com/indesign/using/find-change.html#metacharacters_for_searching));
- **Change to**: The replacement text;
- **Case sensitive**: `yes` or `no` (defaults to `yes`);
- **Whole word**: `yes` or `no` (defaults to `yes`);
- **Scope**: Replacement will only be done if the document name matches the [regular expression](https://regex101.com) (case sensitive).

**Example:** 'The sample is for free' will be replaced with 'Das Sample ist kostenlos' in `Document_DE.indd`, and with 'L'échantillon est gratuit' in `Document_FR.indd`.

💡 **Tip:** The script will display a report if run while holding down the **Ctrl** key.

#### **ResetLayers**

Resets the color and visible/printable/locked state of the document layers using the same data file used by [**AddLayers**](#addlayers).

#### **DumpLayers**

Saves a TSV file compatible with [**AddLayers**](#addlayers) containing the names and properties of the active document layers.

#### **DumpLinks**

Saves a TSV file compatible with [**ReplaceLinks**](#replacelinks) containing the links of the active document.

#### **DumpSwatches**

Saves a TSV file compatible with [**AddSwatches**](#addswatches) containing the names and properties of the active document swatches.

---

### Export

<sub>_Document export and related._</sub>

#### **QuickExport**

<sub>⌘ _Suggested shortcut:_ ⌃E</sub>

Batch-exports all open `.indd` documents – or, if no documents are open, all documents in a folder you select – using up to two user-defined PDF presets. It targets workflows that require frequent changes to PDF export settings, reducing the tedious clicking through multiple tabs and options in InDesign's native export dialog.

![Quick export](.img/script-quickexport.png)
![](.img/script-quickexport-legend.svg)

Two workflows are available, with options organized into several categories:

**Source folder:** By default, the script exports all open documents. If no documents are open, you can select a source folder, optionally including its subfolders:

![Source folder](.img/script-quickexport-batch.png)

**Workflow:** Choose which workflow(s) to use – at least one must be selected. The label is only informative.

**Preset options:** Select an Adobe PDF Preset and customize specific settings as needed.

**Document actions:**

- **Update out of date links**: Updates all modified links before export.

- **Skip do-not-print layers:** Excludes layers whose names start with a dot or hyphen (like **.safety area**) and layers from the default _do-not-print_ list (see [**DNPLayersHide**](#dnplayersshow-and-dnplayershide) below). You can modify this list using the **Edit list** button.

- **Run a script**: Runs a JavaScript or AppleScript before export – e.g., one of the other scripts from this section.

**Output options:**

- **Export in a custom folder:** Choose a different output location instead of the default source document folder.

- **Prepend a prefix:** Prepends this text to the exported filenames.

- **Append a suffix:** Appends this text to the exported filenames.

  💡 **Tip:** You can attach a suffix to a preset by including it after the _last_ underscore. For example, selecting preset `X4_350dpi_39L300_HighRes` will automatically set the suffix to `HighRes`.

- **Sort files into subfolder:** Exports files into a subfolder of the selected output location.

  💡 **Tip:** You can use [relative paths](https://web.archive.org/web/20250315113948/https://www.lenovo.com/us/en/glossary/relative-path/) for the subfolder.

  ⚠️ **Warning:** The text following a `+` is ignored (e.g., `HighRes+Diecut` becomes `HighRes`).

- **Sort files by date into**: Exports files into a subfolder named `MM.DD` (month.day). It defaults to the current date.

- **Export as separate pages/spreads**: Creates individual PDF files for each page or spread instead of a single multi-page document.

- **Overwrite existing files:** Overwrites files with matching names if saved to the same location. If unchecked, it will add or increment a numeric index to the exported files – for example, if `Document_LowRes2.pdf` exists anywhere in the export folder or its subfolders, the new file will be named `Document_LowRes3.pdf`.

**Source update:**

- **Save modified documents:** Preserves changes made during export, including any script modifications.

- **Use 'Save as...' to reduce size:** Helps minimize file size, especially for frequently edited documents, as regular saves can accumulate and increase the file size.

**Global options:**

- **Upgrade \[Converted\] documents**: Converts documents from older InDesign versions to the current version.

💡 **Tips:**
- If the document name ends with a separator (space, dot, underscore or hyphen) followed by one character per spread, those characters index the exported files in order: `Document_ABC.indd` with three spreads exports `Document_A_LowRes.pdf`, `Document_B_LowRes.pdf` and `Document_C_LowRes.pdf`.
- Settings are automatically saved each time you run the script. Holding the **Opt/Alt** key while clicking **Start** will prevent settings from updating for the current session.

#### **QuickPackage**

<sub>⌘ _Suggested shortcut:_ ⌃⌥⇧⌘P</sub>

Batch-packages all open `.indd` documents – or, if no documents are open, all documents in a folder you select. Each document is packaged into a folder containing the `.indd`, its assets (linked graphics, available fonts and color profiles), an IDML and a preview PDF. When more than three documents are packaged, the IDMLs and PDFs go into a subfolder of their own.

Fonts and links on hidden layers are included. Documents that have unsaved changes, were converted, or have never been saved are saved before packaging. Open documents with missing assets remain open.

Hold **Opt/Alt** to package the documents directly into the selected destination, where they share their asset folders.

💡 **Tip:** The script will display a report if run while holding down the **Ctrl** key.

#### **PrepareForExport**

Hides every layer whose name begins with a dot or a hyphen, along with a built-in list of _do-not-print_ layers (see below). It also moves all page objects on the **varnish**, **uv**, **foil**, **silver** and **white** layers to separate spreads and applies a label to each of those spreads.

💡 **Tip:** The script is designed to be run with [**QuickExport**](#quickexport).

#### **DNPLayersShow** and **DNPLayersHide**
Shows or hides every layer whose name begins with a dot or a hyphen, along with a built-in list of _do-not-print_ layers:

- **covered area\***
- **visible area, rahmen, sicht\*, \*vi\?ib\***
- **safe\*area, safe\*margins, segmentation**
- **fold, falz**
- **guides, grid, masuratori**

💡 **Tip:** The scripts are designed to be run with [**QuickExport**](#quickexport).

---

### Housekeeping

<sub>_Defaults and clean-up._</sub>

#### **SetDefaultPrefs**

Sets a set of opinionated default preferences for InDesign and for the active document. Customize them to your workflow by editing the script. The preferences are spread across so many parts of the object model that it is impractical to document each one here; [Gregor Fellenz' InDesign API reference](https://www.indesignjs.de/indesignapi/indesign/) will definitely help.

Many scripts in this collection rely on these settings, because they match my environment – for example, a script that tries to scale a locked object or guide may fail on one setup and succeed on the other, depending on whether **Prevent Selection of Locked Objects** is enabled.

<details><summary><strong>Preferences</strong></summary>

**Application:**
> **Export Adobe PDF ‣ General:** View PDF after Exporting: Off\
> **Preferences ‣ Display Performance:** Preserve Object-Level Display Settings\
> **Preferences ‣ File Handling:** Always Save Preview Images with Documents\
> **Preferences ‣ General:** Prevent Selection of Locked Objects\
> **View ‣ Grids & Guides:** Snap to Guides; Smart Guides\
> **View ‣ Screen Mode:** Normal\
> **Windows ‣ Layers:** Ungroup Remembers Layers; Paste Remembers Layers\
> **Windows ‣ Objects & Layout ‣ Transform:** Adjust Stroke Weight when Scaling; Adjust Effects when Scaling\
> **Windows ‣ Objects & Layout ‣ Transform:** Reference Point: Center\
> **Windows ‣ Output ‣ Preflight:** Off

**Document:**
> **Adjust Layout:** Off\
> **Document Intent:** Print\
> **Edit ‣ Transparency Blend Space:** Document CMYK\
> **Preferences ‣ Appereance of Black:** Overprint \[Black\] Swatch at 100%\
> **Preferences ‣ Composition ‣ Highlight:** Show Substituted Fonts; Show Substituted Glyphs\
> **Preferences ‣ Composition ‣ Text Wrap:** Text Wrap Only Affects Text Beneath\
> **Preferences ‣ Grids:** Baseline Grid Color: R=230 G=230 B=230\
> **Preferences ‣ Guides & Pasteboard:** Preview Background Color: Light Gray\
> **Preferences ‣ Type:** Use Typographer's Quotes; Apply Leading to Entire Paragraphs\
> **Preferences ‣ Units & Increments ‣ Keyboard Increments:** Cursor Key: 0.2 mm; Size/Leading: 0.5 pt; Baseline Shift: 0.1 pt; Kerning/Tracking: 5/1000 em\
> **Preferences ‣ Units & Increments ‣ Other Units:** Stroke: Points\
> **Preferences ‣ Units & Increments ‣ Ruler Units:** Origin: Spread; Units: Millimeters\
> **Rulers:** Zero Point: Reset\
> **View:** Show Rulers\
> **View ‣ Extras:** Show Frame Edges; Hide Alt Text Badge\
> **View ‣ Grids & Guides:** Show Guides; Unlock Guides; Snap to Guides\
> **Windows ‣ Color:** Fill: None; Stroke: None\
> **Windows ‣ Effects:** Blending Mode: Normal; Opacity: 100%\
> **Windows ‣ Output ‣ Attributes:** Nonprinting: Off\
> **Windows ‣ Pages:** Allow Document Pages to Shuffle\
> **Windows ‣ Text Wrap:** No text wrap\
> **Windows ‣ Type & Tables ‣ Paragraph:** Shading: Off
</details>

#### **DocDefaults**

<sub>⌘ _Suggested shortcut:_ ⌥F2</sub>

Runs a sequence of actions that prepares the document for editing:

- Sets default preferences by running [**SetDefaultPrefs**](#setdefaultprefs);
- Adds and merges layers by running [**AddLayers**](#addlayers);
- Adds and merges swatches by running [**AddSwatches**](#addswatches);
- Replaces fonts by running [**ReplaceFonts**](#replacefonts);
- Sets the RGB color profile to **sRGB IEC61966-2.1** and the CMYK profile to **ISO Coated v2 (ECI)**, falling back to **Coated FOGRA39 (ISO 12647-2:2004)** if it is unavailable;
- Detects the page dimensions from the filename by running [**PageSizeFromFilename**](#pagesizefromfilename);
- Enlarges the pasteboard size.

The opposite of **DocCleanup**.

#### **DocCleanup**

<sub>⌘ _Suggested shortcut:_ F2</sub>

Runs a sequence of actions that brings the document to an approximately 'clean' state:

- Sets default preferences by running [**SetDefaultPrefs**](#setdefaultprefs);
- Unlocks all objects and resets their scaling to 100%;
- Deletes hidden objects (after confirmation);
- Deletes empty frames (after confirmation);
- Deletes unused swatches, layers, and spreads;
- Converts empty text frames to generic frames;
- Converts empty frames to graphic frames;
- Resets the default transparency effects;
- Resets the remaining layers to their default state by running [**ResetLayers**](#resetlayers);
- Hides 'invisible' characters;
- Turns off automatic URL updating;
- Detects the document units from the filename;
- Compacts the pasteboard size.

The opposite of **DocDefaults**.

#### **OverrideMasterItems**

Overrides master items on all pages and deletes unused masters.

#### **RemoveScriptLabels**

Copied objects sometimes carry their script labels with them, which can cause problems later. The script removes the labels from the selected objects – or from every object in the document if nothing is selected.

#### **RemoveStyles**

Unapplies paragraph/character/object styles from the selected objects, or all objects in the document if nothing is selected.

💡 **Tip:** The script will display a report if run while holding down the **Ctrl** key.

#### **SwatchesCleanup**

<sub>⌘ _Suggested shortcut:_ ⇧F2</sub>

Converts process RGB swatches to CMYK and renames them to 'C= M= Y= K=' format. It also deletes unused swatches and removes duplicates. Spot colors are not changed.

Concocted with code written by Marc Autret, Dave Saunders and others.

---

### Information

<sub>_Page labels and miscellaneous info._</sub>

#### **LabelPage**

![Label Page](.img/labelpage.png)

Adds a custom label on the current page slug, on the **info** layer (Helvetica Regular 6 pt, fill **Registration**, stroke **Paper** 0.4 pt).

#### **LabelPageRatio**

Adds a label on each page's slug showing the page size ratio, _visible area_ ratio (when defined), and margin ratio.

#### **ShowFonts**

Shows all fonts used in the active document.

#### **ShowProfiles**

Shows all color profiles available to InDesign.

#### **ShowProperties**

<sub>⌘ _Suggested shortcut:_ F1</sub>

Shows properties and methods of a selected object for debugging purposes.

Inspired by [**showProps()**](https://github.com/grefel/indesignjs/blob/710e237354a44782d36a0fdd98866abb5845728d/Allgemeine_Skripte/EigenschaftenAnzeigen.jsx#L11) by Gregor Fellenz and [**pub.inspect()**](https://github.com/basiljs/basil.js/blob/23b60f16f3088ae9df624d6d9a52a890114fcae0/src/includes/environment.js#L722) from [**basil.js**](https://basiljs2.netlify.app).

---

### Layout

<sub>_Page geometry, guides and markings._</sub>

#### **GuidesAdd**

With objects selected, adds guides around their bounds.

With nothing selected, adds guides at the page edges and at the margin centers. Running the script again removes them.

💡 **Tip:** If **Opt** is also pressed, it will add spread guides instead of page guides.

#### **GuidesCollect**

Moves all guides to the **.guides** layer.

#### **GuidesDelete**

Deletes all guides from the document.

#### **MarkSafetyArea**

Creates a frame around the page margins to mark the page's _safety area_. It's a stroked frame named **\<safety area\>** on the **.safety area** layer. It reuses the existing **Safety area** swatch, or creates one with R=0, G=180, B=255.

💡 **Tip:** This script is designed to be run with [**QuickExport**](#quickexport).

#### **MarkVisibleArea**

Creates a frame around the page margins to mark the page's _visible area_. It's a stroked frame named **\<visible area\>** on the **.visible area** layer. It reuses the existing **Visible area** swatch, or creates one with R=255, G=180, B=0.

💡 **Tip:** This script is designed to be run with [**QuickExport**](#quickexport).

#### **PageMarginsFromScriptName**

<sub>⌘ _Suggested shortcut:_ ⌥F3</sub>

![Page with 5% margins and 0% HW area](.img/mg5hw0.png)
![Page with 5% margins and 10% HW area](.img/mg5hw10.png)

Sets the page margins and optionally a reserved area on the bottom, getting the values from the script name, in percentages of the _visible area_ or page size.

This template it's designed to be duplicated and renamed using one or two numbers separated by `HW`. The first number sets the page margins, while an optional second number defines the bottom area. `HW` can be omitted (defaults to 0%) or used alone (defaults to 10%).

**Example:**

| Script name     | Margins | Bottom area |
|:----------------|:--------|:------------|
| **MG5.jsx**     | 5%      | –           |
| **MG5HW.jsx**   | 5%      | 10%         |
| **MG5HW10.jsx** | 5%      | 10%         |

#### **PageMarginsFromSelection**

Sets the current page margins from the selected objects.

#### **PageSizeFromFilename**

<sub>⌘ _Suggested shortcut:_ F3</sub>

Sets the page size, margins and bleed from the document name. It also creates a stroked frame named **\<visible area\>** around page margins on the **.visible area** layer. It reuses the existing **Visible area** swatch, or creates one with R=255, G=180, B=0.

It works with filenames structured like this:

    <Name>_<Total size WxH>[_<Visible area WxH>][_<Bleed>].indd

Dimensions use `WxH` format (e.g., `000x000`, where `000` represents one or more digits, optionally followed by a decimal part and an optional `mm` or `cm` unit). The first pair sets the page size, the second (if present) sets the _visible area_, and a trailing one- or two-digit number sets the bleed. Extra spaces and stray characters are tolerated.

⚠️ **Warning:** The units are ignored: dimensions are always in millimeters.

**Example:**

| Filename                                        | Total size | Visible area | Bleed |
|:------------------------------------------------|:-----------|:-------------|:------|
| **Document1\_315x55\.indd**                     | 315×55     | –            | –     |
| **Document2\_1400x400\_700x137mm\.indd**        | 1400×400   | 700×137      | –     |
| **Document3\_597x517\_577x500.5\_3mm V4\.indd** | 597×517    | 577×500.5    | 3     |

#### **PageSizeFromMargins**

Resizes the current page to its margins.

#### **PageSizeFromSelection**

<sub>⌘ _Suggested shortcut:_ ⇧F3</sub>

Resizes the current page to the selected objects.

---

### Pagination

<sub>_Juggling layers and spreads._</sub>

#### **JoinDocs**

<sub>⌘ _Suggested shortcut:_ ⇧⌘F7</sub>

Combines all open documents, sorted alphabetically by name. Also overrides master items on all pages and deletes unused masters.

#### **LayersToSpreads**

Moves each layer of the active document to a separate spread (the document must have a single spread).

#### **SortSpreadsByRatio**

Sorts the spreads of the active document by ratio.

#### **SplitDocBySpreads**

Saves each spread of the active document to a separate file, appending a numeric index to the end of the file name.

💡 **Tip:** To place the index at a different position, insert a `#` into the document name at the position where the index should appear.

#### **SplitSpreadsByOptions** / **ShowOrHideOptions**

<sub>⌘ _Suggested shortcuts:_ ⌥⌘F7 / ⌘F7</sub>

![Split spreads by options](.img/splitspreadsbyoptions.png)

A document can contain several sets of option-specific layers – one per language, for example. **SplitSpreadsByOptions** toggles between two states: a separate spread for each option, and a single spread with all options merged. Run the script repeatedly to switch between them.

Options are detected automatically from layer names. To specify one, append a colon and the option to the layer name, using the format `<layer name>: <option>` – for example, `locale: de-CH`, `locale: fr-CH`, and `locale: it-CH` for the German, French, and Italian variants of a Swiss locale:

![Show/Hide Options](.img/script-showhideoptions.png)

**ShowOrHideOptions** shows or hides the option-specific layers.

---

### Zoom

<sub>_Zooming pages and objects._</sub>

#### **TileAll**

<sub>⌘ _Suggested shortcut:_ ⇧F4</sub>

Invokes **Window ‣ Arrange ‣ Tile All Vertically**, **Tile All Horizontally**, or **Tile**, depending on the current spread orientation.

#### **ZoomTo300Percent**

<sub>⌘ _Suggested shortcut:_ ⌘3</sub>

Zooms current layout window to 300%. It complements the predefined 100% (`⌘1`), 200% (`⌘2`) and 400% (`⌘4`) zoom levels.

#### **ZoomToSelection**

<sub>⌘ _Suggested shortcut:_ F4</sub>

Behaves like **Fit Selection in Window** (`⌥⌘=`), with three differences:

- It zooms in slightly closer;
- If the cursor is inside a text frame, it zooms to the whole frame;
- With nothing selected, it zooms to the current spread.

The script relies on the InDesign window geometry and is designed for **UI Sizing** set to **Small** and **Application Frame** enabled. The internal variables `HC` and `VC` must also be tuned to your workspace. Once configured, it works reliably. ;)

#### **ZoomToSpreads**

<sub>⌘ _Suggested shortcut:_ ⌥F4</sub>

Zooms on the first 3 spreads.

## Objects

<sub>_Scripts that operate at the object level._</sub>

### Align

<sub>_Align objects using the numeric keypad._</sub>

#### **AlignTo\***

<details><summary>⌘ <em>Suggested shortcuts: </em>Num<em> digits</em></summary>

| Left              |  Key | Center           |  Key | Right             |  Key |
|:------------------|-----:|:-----------------|-----:|:------------------|-----:|
| **AlignToTL.jsx** | Num7 | **AlignToT.jsx** | Num8 | **AlignToTR.jsx** | Num9 |
| **AlignToL.jsx**  | Num4 | **AlignToC.jsx** | Num5 | **AlignToR.jsx**  | Num6 |
| **AlignToBL.jsx** | Num1 | **AlignToB.jsx** | Num2 | **AlignToBR.jsx** | Num3 |

</details>

A single keypress on the numeric keypad aligns the selected objects to the **Align To** setting (see below) or to a key object if present.

#### **ToggleAlignTo**

<sub>⌘ _Suggested shortcut:_ Num0</sub>

![Align Panel](.img/alignto.png)

Cycles the **Align To** setting through selection, margins, page and spread; run the script repeatedly to advance through them.

#### **ResetAlignTo**

<sub>⌘ _Suggested shortcut:_ ⌃Num0</sub>

Resets **Align To** to default (**Align to Selection**).

---

### Clip

<sub>_Insert or remove objects from clipping frames._</sub>

#### **Clip**

<sub>⌘ _Suggested shortcut:_ Num\*</sub>

Inserts the selected objects into a _clipping frame_ or, if already clipped, restores them.

⚠️ **Warning:** It uses the clipboard, so make sure you don't lose anything important.

#### **ClipRelease**

<sub>⌘ _Suggested shortcut:_ ⌃Num\*</sub>

Releases one or several objects from their _clipping frames_, trying to restore their original layers. If nothing is selected, it will release all clipped objects from the current spread.

---

### Fit

<sub>_Reframe objects to a target area._</sub>

#### **FitTo\***

<details><summary>⌘ <em>Suggested shortcuts: </em>F11, F12<em> with modifiers</em></summary>

| Page                               |    Key | Spread                               |    Key |
|:-----------------------------------|-------:|:-------------------------------------|-------:|
| **FitToPage.jsx**                  |    F11 | **FitToSpread.jsx**                  |    F12 |
| **FitToPageMargins.jsx**           |   ⌥F11 | **FitToSpreadMargins.jsx**           |   ⌥F12 |
| **FitToPageVisibleArea.jsx**       |  ⌥⇧F11 | **FitToSpreadVisibleArea.jsx**       |  ⌥⇧F12 |
| **FitToPageBleed.jsx**             |   ⇧F11 | **FitToSpreadBleed.jsx**             |   ⇧F12 |
| **FitToPageForced.jsx**            |   ⌘F11 | **FitToSpreadForced.jsx**            |   ⌘F12 |
| **FitToPageMarginsForced.jsx**     |  ⌥⌘F11 | **FitToSpreadMarginsForced.jsx**     |  ⌥⌘F12 |
| **FitToPageVisibleAreaForced.jsx** | ⌥⇧⌘F11 | **FitToSpreadVisibleAreaForced.jsx** | ⌥⇧⌘F12 |
| **FitToPageBleedForced.jsx**       |  ⇧⌘F11 | **FitToSpreadBleedForced.jsx**       |  ⇧⌘F12 |

💡 F11: page • F12: spread • ⌥: margins • ⌥⇧: visible area • ⇧: bleed • ⌘: forced

</details>

![Example](.img/fit.png)

These scripts reframe selected objects to fit the target area specified in the script name (page/spread, margins, bleed, or _visible area_) by:

- _Extending_ edges that touch or come close to a trigger zone (the target area or the _visible area_); by default, the zone is 1% of the visible area[^1].

- _Reducing_ edges that extend past the target area.

Simple rectangles and lines are reframed in place. Rotated objects, ovals, groups, etc. are placed in clipping frames. Extension applies only to clipped objects, straight frames, and lines. Frames with embedded content are never reframed beyond their content bounds.

The **\*Forced** variants simply reframe the objects to the target area.

#### **TextAutosize**

<sub>⌘ _Suggested shortcut:_ F6</sub>

![Text Auto-Size](.img/textautosize.png)

Auto-sizes the selected text frames to their content.

Running it repeatedly increases the auto-sizing levels (from **None** to **Height Only** to **Height and Width**), except for single lines which are always set to **Height and Width**. The reference point is determined by the first paragraph's alignment and the frame's vertical justification:

| <small>Paragraph Alignment →<br>↓ Vertical Justification</small> | ![¶ Align left](.img/paragraphalign-L.png) | ![¶ Align center](.img/paragraphalign-C.png) | ![¶ Align right](.img/paragraphalign-R.png) |
| :-: | :-: | :-: | :-: |
| ![Vertical Justification Top](.img/verticaljustification-T.png) | ![top-left](.img/textautosize-TL.png) | ![top-center](.img/textautosize-TC.png) | ![top-right](.img/textautosize-TR.png) |
| ![Vertical Justification Center](.img/verticaljustification-C.png) | ![center-left](.img/textautosize-CL.png) | ![center](.img/textautosize-C.png) | ![center-right](.img/textautosize-CR.png) |
| ![Vertical Justification Bottom](.img/verticaljustification-B.png) | ![bottom-left](.img/textautosize-BL.png) | ![bottom-center](.img/textautosize-BC.png) | ![bottom-right](.img/textautosize-BR.png) |

💡 **Tip:** Running it again while only changing alignment will maintain the current auto-sizing setting.

---

### Proxy

<sub>_Set the reference point used for transformations._</sub>

#### **SetRefPoint\***

<details><summary>⌘ <em>Suggested shortcuts: </em>⌃Num<em> digits</em></summary>

| Left                  |   Key | Center               |   Key | Right                 |   Key |
|:----------------------|------:|:---------------------|------:|:----------------------|------:|
| **SetRefPointTL.jsx** | ⌃Num7 | **SetRefPointT.jsx** | ⌃Num8 | **SetRefPointTR.jsx** | ⌃Num9 |
| **SetRefPointL.jsx**  | ⌃Num4 | **SetRefPointC.jsx** | ⌃Num5 | **SetRefPointR.jsx**  | ⌃Num6 |
| **SetRefPointBL.jsx** | ⌃Num1 | **SetRefPointB.jsx** | ⌃Num2 | **SetRefPointBR.jsx** | ⌃Num3 |

</details>

Sets the transformation reference point from the numeric keypad, like clicking the proxy squares in the **Control** panel:

![Proxy](.img/proxy.png)

---

### Scale

<sub>_Scale selected objects to a target area._</sub>

#### **ScaleTo\***

<details><summary>⌘ <em>Suggested shortcuts: </em>F5<em> with modifiers</em></summary>

| Page                     | Key | Page margins                |  Key | Spread bleed                |  Key |
|:-------------------------|----:|:----------------------------|-----:|:----------------------------|-----:|
| **ScaleToPageSize.jsx**  |  F5 | **ScaleToPageMargins.jsx**  |  ⌥F5 | **ScaleToSpreadBleed.jsx**  |  ⇧F5 |
| **ScaleToPageSizeH.jsx** | ⌘F5 | **ScaleToPageMarginsH.jsx** | ⌥⌘F5 | **ScaleToSpreadBleedH.jsx** | ⇧⌘F5 |

</details>

Scales all selected objects as a group to match the target area specified in the script name (page size, margins, or spread bleed).

**\*H** and **\*W** variants scale to the height or width of their target.

---

### Other

#### **OffsetPaths**

This is a slightly modified version of [**OffsetPath**](https://creativepro.com/indesign-cad-tool/) by Olav Martin Kvern, which uses a clever method to create paths around selected objects at a custom offset distance:

> When you apply a Contour-type text wrap to an object, you’re creating a path around that object – and you can specify an offset distance. The text wrap path is accessible via scripting. That means that we could apply a text wrap with a given offset, then capture the path and path points of that path, turn off text wrap, and then create a new path from those geometric coordinates.

I fixed some bugs, added a default value, an option to join contours, and undo.

## Other

#### **EAN**

<sub>⌘ _Suggested shortcut:_ F9</sub>

Based on Konstantin Smorodsky's [**EAN Barcode Generator**](https://github.com/smorodsky/ean-barcode-generator), that generates barcodes from a list provided by the user, this script gets a step further by automating the placement, scaling, and rotation of barcodes in a document, eliminating the need for manual adjustments.

It has two operating modes:

- With no selection: creates a new document, placing one barcode per page (like the original script);

- With objects selected: inserts barcodes sequentially into selected objects. If only one barcode is provided, it's used for all selected objects.

Enter either one barcode (8 or 13 digits) or a list of numbers. For add-ons, append a hyphen followed by 2 or 5 additional digits.

#### **QR**

Adds a QR code on each spread of the active document (outside _visible area_, if possible), or to separate PDF files:

|             On document             |             On file              |
|:-----------------------------------:|:--------------------------------:|
| ![QR on document](.img/qr-ondoc.png) | ![QR on file](.img/qr-onfile.png) |

If the document name ends with a separator (space, dot, underscore or hyphen) followed by one character per spread, those characters index the exported files in order: for example, `Document_ABC.indd` with three spreads exports `Document_A_QR.pdf`, `Document_B_QR.pdf`, and `Document_C_QR.pdf`.

💡 **Tip:** The script does a decent job breaking the label into multiple lines, but you can use `|` to insert manual line breaks.

#### **QRBatch**

Does the same thing as **QR** but in a non-interactive way: retrieves a list of codes from a TSV data file named `qr.tsv` ([sample](Samples/qr.tsv)) and adds them to existing documents, or creates separate files (the suffix thingy above applies here as well):

| Filename           | Code   | On doc |
|:-------------------|:-------|:------:|
| **Document 1**     | Code 1 |   +    |
| **Document 2_ABC** | Code 2 |   +    |
| **Document 3_AC**  | Code 3 |        |
| ...                |        |        |

**Legend:**

- **Filename**: document name;
- **Code**: any string;
- **On doc**: any string: on existing document; empty or missing: on separate file.

The TSV file must be saved locally (in the active document folder); files starting with `_` take precedence.\
Blank lines are ignored; everything after a `#` (comments) is ignored.

💡 **Tip:** The script does a decent job of breaking the label into multiple lines, but you can use `|` to insert manual line breaks.

## Install

1. Clone or download from **Code ‣ Download ZIP**.
2. In InDesign open **Window ‣ Utilities ‣ Scripts**.
3. Right-click on folder **User** and select **Reveal in Finder/Explorer**.
4. Copy **Indentz** to this folder, replacing older versions.

⚠️️ **Warning:** Many scripts use dynamically linked functions from `lib/`, so the folder structure should be maintained after downloading the repository. If you instead download a [release](https://github.com/pchiorean/Indentz/releases)[^2] (which is statically linked), you can use each script independently.

💡 **Tip:** You can create a static release by running `node tools/build-release.mjs` from the root folder.

## Acknowledgements

The code in this project would not have been possible without the InDesign ExtendScript API by [Theunis de Jong](https://community.adobe.com/t5/indesign-discussions/theunis-de-jong-1966-2020/td-p/11653669) and [Gregor Fellenz](https://www.indesignjs.de/extendscriptAPI/indesign-latest/), Mozilla's [MDN Web Docs](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/About), and also blog posts, forum posts, tutorials, or code samples by [Marc Autret](https://www.indiscripts.com), [Dave Saunders](http://jsid.blogspot.com), [Peter Kahrel](https://creativepro.com/files/kahrel/indesignscripts.html), [Gregor Fellenz](https://github.com/grefel), [Marijan Tompa](https://indisnip.wordpress.com), [Richard Harrington](https://github.com/richardharrington/indesign-scripts), [Konstantin Smorodsky](https://github.com/smorodsky), [Olav Martin Kvern](https://www.linkedin.com/in/olav-kvern-9827071/) and many others. Some scripts are not originally created by me; where applicable, the original authors are acknowledged.

Special thanks to Adrian Frigioiu and others for bug reports and feedback.

## License

© 2020-2026 Paul Chiorean \<jpeg@basement.ro\>.\
The code is released under the [MIT License](License.txt).

<sub>Last updated: December 14, 2026</sub>

[^1]: The value is configurable by editing the constant `SNAP_PCT` from **fitTo()**.

[^2]: Releases _will_ be old. The latest version is in the [dev](https://github.com/pchiorean/Indentz/tree/dev) branch, which is what I actually use, so it's relatively tested, but… beware. ;)
