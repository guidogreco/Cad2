

// Questo prende la classe Drawing dal bundle e la espone su window
(function() {
    if (typeof window !== "undefined" && window.Drawing) {
        window.DXFWriter = window.Drawing;
    } else if (typeof require !== "undefined") {
        // caso Node / Browserify
        window.DXFWriter = require("Drawing");
    } else {
        console.error("Impossibile esporre DXFWriter. Assicurati che Drawing sia caricato.");
    }
})();
