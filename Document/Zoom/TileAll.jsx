/*
	Tile all 26.12.2
	(c) 2020-2026 Paul Chiorean <jpeg@basement.ro>

	Invokes different window tiling options, depending on the current spread orientation.
	Hold Alt to set all layout windows to the smallest fit-to-spread zoom.

	Released under MIT License:
	https://choosealicense.com/licenses/mit/
*/

if (app.documents.length < 2) exit();
if (app.activeWindow.constructor.name !== 'LayoutWindow') exit();

var page, size, R, windows, minZoom, i;
var ADV = ScriptUI.environment.keyboardState.altKey;

page = app.activeWindow.activePage;

size = {
	width:  page.parent.pages.lastItem().bounds[3] - page.parent.pages.firstItem().bounds[1],
	height: page.parent.pages.lastItem().bounds[2] - page.parent.pages.firstItem().bounds[0]
};
R = size.width / size.height;

if (R < 1) app.menuActions.item('$ID/Tile All Vertically').invoke();
else if (R > 1) app.menuActions.item('$ID/Tile All Horizontally').invoke();
else app.menuActions.item('$ID/Tile').invoke();

app.selection = NothingEnum.NOTHING;

// Set windows zoom
app.layoutWindows.everyItem().zoom(ZoomOptions.FIT_SPREAD);
if (ADV) {
	windows = app.layoutWindows.everyItem().getElements();
	minZoom = windows[0].zoomPercentage;
	for (i = 1; i < windows.length; i++)
		if (windows[i].zoomPercentage < minZoom) minZoom = windows[i].zoomPercentage;
	for (i = 0; i < windows.length; i++) windows[i].zoomPercentage = minZoom;
}
