// Roman Explorer export: builds the layered stack from the TIFFs beside this script.
// In Photoshop: File > Scripts > Browse..., then pick this file. ExtendScript (ES3): var, no arrows.
// The TIFFs carry sRGB, so no profile is assigned here. Template: photoshopScript.ts fills the two tokens.
(function () {
    var COMPOSITE = __COMPOSITE_FILE__;
    var LAYERS = __LAYERS__; // bottom to top: { file, name, rgb: [r, g, b] 0-255 }

    var folder = File($.fileName).parent;
    var dialogs = app.displayDialogs;
    app.displayDialogs = DialogModes.NO;

    // A solid-colour fill layer above the active layer; the DOM has no call for one.
    function addFill(rgb) {
        var make = new ActionDescriptor();
        var target = new ActionReference();
        target.putClass(stringIDToTypeID('contentLayer'));
        make.putReference(charIDToTypeID('null'), target);
        var colour = new ActionDescriptor();
        colour.putDouble(charIDToTypeID('Rd  '), rgb[0]);
        colour.putDouble(charIDToTypeID('Grn '), rgb[1]);
        colour.putDouble(charIDToTypeID('Bl  '), rgb[2]);
        var solid = new ActionDescriptor();
        solid.putObject(charIDToTypeID('Clr '), charIDToTypeID('RGBC'), colour);
        var layer = new ActionDescriptor();
        layer.putObject(charIDToTypeID('Type'), stringIDToTypeID('solidColorLayer'), solid);
        make.putObject(charIDToTypeID('Usng'), stringIDToTypeID('contentLayer'), layer);
        executeAction(charIDToTypeID('Mk  '), make, DialogModes.NO);
        return app.activeDocument.activeLayer;
    }

    // Restored whatever happens, so a failed run leaves Photoshop's dialogs as they were.
    try {
        var doc = app.open(new File(folder + '/' + COMPOSITE));
        var composite = doc.activeLayer;
        composite.isBackgroundLayer = false;
        composite.name = 'composite';

        for (var i = 0; i < LAYERS.length; i++) {
            var source = app.open(new File(folder + '/' + LAYERS[i].file));
            var grey = source.activeLayer.duplicate(doc, ElementPlacement.PLACEATBEGINNING);
            source.close(SaveOptions.DONOTSAVECHANGES);
            app.activeDocument = doc;
            grey.name = LAYERS[i].name;
            grey.blendMode = BlendMode.SCREEN;
            doc.activeLayer = grey;
            var fill = addFill(LAYERS[i].rgb);
            fill.name = LAYERS[i].name + ' hue';
            fill.blendMode = BlendMode.MULTIPLY;
            fill.grouped = true;
        }

        // With every filter skipped the composite is the picture, so it stays as it is.
        if (LAYERS.length > 0) {
            composite.move(doc.layers[0], ElementPlacement.PLACEBEFORE);
            composite.visible = false;
        }
    } finally {
        app.displayDialogs = dialogs;
    }
})();
