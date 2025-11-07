window.addEventListener("load", () => {
    const canvas = document.getElementById("canvas");
    const ctx = canvas.getContext("2d");


    // Variabile globale per memorizzare il colore selezionato (inizia con il nero)
    let currentStrokeColor = '#000000';

    let shapes = [];
    let quotas = [];
    let currentTool = null;
    let isDrawing = false;
    let startX, startY;
    let selectedShape = null;
    let isDraggingShape = false;
    let offsetX, offsetY;
    let firstPoint = null;

    // VARIABILi PER ARCO A 3 PUNTI
    let arcPoint1 = null;
    let arcPoint2 = null;

    //VARIABILI PER CERCHIO
    let circleCenter = null;

    //variabili per ellisse
    let ellipseCenter = null;
    let ellipseFirstPoint = null;

    let isDashed = false;


    let currentLtype = "CONTINUOUS"; // ⬅️ NUOVA VARIABILE GLOBALE
        

    // --- Riferimenti agli Elementi DOM ---
    const currentColorBtn = document.getElementById('currentColorBtn');
    const dropdownPalette = document.getElementById('dropdown-palette');
    const colorButtons = document.querySelectorAll('#dropdown-palette .color-btn');
    const selectedColorBox = document.getElementById('selectedColorBox'); // Il quadratino colorato

   const lineTypeBtn = document.getElementById('ltypeDropdownToggle'); // ✅ CORRETTO
const linetypeDropdown = document.getElementById('dropdownLtypePalette'); // Dropdown tipi di linea

    // Calcolo Arco da 3 Punti 
    function calculateArcFromPoints(p1, p2, p3) {
        // Calcolo delle mediatrici
        const a = p2.x - p1.x;
        const b = p2.y - p1.y;
        const c = p3.x - p2.x;
        const d = p3.y - p2.y;

        const e = (p2.x ** 2 + p2.y ** 2 - p1.x ** 2 - p1.y ** 2) / 2;
        const f = (p3.x ** 2 + p3.y ** 2 - p2.x ** 2 - p2.y ** 2) / 2;

        const det = a * d - b * c;

        // Gestione Collinearità
        if (Math.abs(det) < 1e-6) {
            return { center: null, radius: Infinity };
        }

        const cx = (e * d - b * f) / det;
        const cy = (a * f - e * c) / det;

        const r = Math.hypot(p1.x - cx, p1.y - cy);

        // Calcolo angoli
        const startAngleRad = Math.atan2(p1.y - cy, p1.x - cx);
        const endAngleRad = Math.atan2(p3.y - cy, p3.x - cx); // Usa p3 come punto finale
        const midAngleRad = Math.atan2(p2.y - cy, p2.x - cx); // Usa p2 come punto intermedio

        // Logica CCW (Anti-orario CAD / Orario Canvas a causa di scale(1,-1))
        const TWO_PI = 2 * Math.PI;
        const normalize = (angle) => (angle % TWO_PI + TWO_PI) % TWO_PI;

        let start = normalize(startAngleRad);
        let end = normalize(endAngleRad);
        let mid = normalize(midAngleRad);

        // Nel nostro sistema con scale(1,-1), ccwFlag=true significa orario (CW)
        // e ccwFlag=false significa anti-orario (CCW). Dobbiamo determinare
        // quale direzione (CW o CCW) copre l'angolo che passa per 'mid'.
        let ccwFlagForCanvas = false; // Default: CCW (Anti-orario)

        const angle_p1_p3_ccw = normalize(end - start); // Angolo da p1 a p3 in senso CCW
        const angle_p1_p2_ccw = normalize(mid - start); // Angolo da p1 a p2 in senso CCW

        if (angle_p1_p2_ccw > angle_p1_p3_ccw) {
            // Se l'angolo per p2 è maggiore dell'angolo per p3 (in CCW),
            // significa che p2 si trova sull'arco "lungo" CCW.
            // Per disegnare l'arco CORTO passando per p2, dobbiamo usare CW.
            ccwFlagForCanvas = true; // CW (Orario) per ctx.arc
        }
        // Altrimenti, p2 è sull'arco corto CCW, quindi usiamo CCW (false).

        return {
            center: { x: cx, y: cy },
            radius: r,
            startAngleRad: startAngleRad, // Angolo di inizio originale
            endAngleRad: endAngleRad,     // Angolo di fine originale
            ccwFlag: ccwFlagForCanvas     // Flag per ctx.arc (true=CW, false=CCW)
        };
    }
    // =================================================================

    drawAll();

    const toolButtons = document.querySelectorAll(".tool-btn");
    toolButtons.forEach(btn => {
        // SOSTITUISCI IL TUO BLOCCO "toolButtons" CON QUESTO:

        const toolButtons = document.querySelectorAll(".tool-btn");
        toolButtons.forEach(btn => {
            btn.addEventListener("click", () => {

                // ** 1. GESTIONE SPECIALE PER TRATTEGGIATO **
                // Questa logica controlla se il bottone è "dashedBtn" e si ferma qui.
                if (btn.id === "dashedBtn") {
                    isDashed = !isDashed; // toggle on/off
                    btn.classList.toggle("active", isDashed);

                    // se hai una forma selezionata, aggiorna subito il suo tratto
                    if (selectedShape) {
                        selectedShape.isDashed = isDashed;
                        drawAll();
                    }
                    return; // <-- CRITICO: esci e non eseguire la logica degli strumenti
                }

                // ** 2. GESTIONE NORMALE DEGLI ALTRI STRUMENTI **
                // (Questa parte viene eseguita SOLO se NON hai cliccato "dashedBtn")
                const tool = btn.dataset.tool;

                if (currentTool === tool) {
                    // Logica di deselezione (il tuo codice originale)
                    currentTool = null;
                    btn.classList.remove("active");
                    firstPoint = null;
                    arcPoint1 = null;
                    arcPoint2 = null;
                    circleCenter = null;
                    ellipseCenter = null;
                    ellipseFirstPoint = null;
                    drawAll();
                } else {
                    // Logica di selezione (il tuo codice originale)
                    firstPoint = null;
                    arcPoint1 = null;
                    arcPoint2 = null;
                    circleCenter = null;
                    ellipseCenter = null;
                    ellipseFirstPoint = null;
                    drawAll();
                    currentTool = tool;

                    // Disattiva tutti gli altri tranne "Tratteggiato"
                    toolButtons.forEach(b => {
                        if (b.id !== "dashedBtn") b.classList.remove("active");
                    });

                    btn.classList.add("active");
                }
            });
        });
    });


    // ESPORTAZIONE JSON

    document.getElementById("exportJSONBtn").addEventListener("click", () => {
        const shapesData = shapes.map(s => {
            if (s.type === "rectangle") {
                const x1 = s.x;
                const y1 = s.y;
                const x2 = s.x + s.width;
                const y2 = s.y + s.height;
                return {
                    type: "rectangle",
                    corners_mm: {
                        topLeft: { x: pxToMm(x1), y: pxToMm(y1) },
                        topRight: { x: pxToMm(x2), y: pxToMm(y1) },
                        bottomLeft: { x: pxToMm(x1), y: pxToMm(y2) },
                        bottomRight: { x: pxToMm(x2), y: pxToMm(y2) }

                    },

                    width_mm: pxToMm(s.width),
                    height_mm: pxToMm(s.height),
                    color: currentStrokeColor,
                    isDashed: s.isDashed || false, // <-- Aggiunta proprietà tratteggio
                    ltype: s.ltype || "CONTINUOUS" // <-- Aggiunta proprietà tipo linea
                };
            } else if (s.type === "line") {
                // ... (Logica linea invariata) ...
                return {
                    type: "line",
                    start_mm: { x: pxToMm(s.x1), y: pxToMm(s.y1) },
                    end_mm: { x: pxToMm(s.x2), y: pxToMm(s.y2) },
                    length_mm: pxToMm(Math.hypot(s.x2 - s.x1, s.y2 - s.y1)),
                    color: currentStrokeColor,
                    isDashed: s.isDashed || false, // <-- Aggiunta proprietà tratteggio
                    ltype: s.ltype || "CONTINUOUS" // <-- Aggiunta proprietà tipo linea
                };
            } else if (s.type === "arc") { // <-- MODIFICA SOLO PER L'ARCO
                // Verifica se è il nuovo arco (ha ccwFlag) o il vecchio
                if (s.ccwFlag !== undefined) {
                    // Nuovo arco a 3 punti
                    const startAngleDeg = s.startAngle * 180 / Math.PI;
                    const endAngleDeg = s.endAngle * 180 / Math.PI;
                    let sweep = (endAngleDeg - startAngleDeg) % 360;
                    if (sweep < 0) sweep += 360;
                    if (s.ccwFlag) sweep = 360 - sweep; // Se CW, l'angolo sweep è 360 - angolo_corto

                    return {
                        type: "arc_3pt", // Identificativo diverso
                        center_mm: { x: pxToMm(s.cx), y: pxToMm(s.cy) },
                        radius_mm: pxToMm(s.r),
                        startAngle_rad: s.startAngle,
                        endAngle_rad: s.endAngle,
                        startAngle_deg: startAngleDeg,
                        endAngle_deg: endAngleDeg,
                        sweep_deg: sweep,
                        ccw: s.ccwFlag, // true = CW in canvas, false = CCW
                        color: currentStrokeColor,
                        isDashed: s.isDashed || false, // <-- Aggiunta proprietà tratteggio
                        ltype: s.ltype || "CONTINUOUS" // <-- Aggiunta proprietà tipo linea
                    };
                } //else {
                //     // Vecchio arco (centro-raggio) - Mantenuto per compatibilità
                //     return {
                //         type: "arc_legacy",
                //         center_mm: { x: pxToMm(s.cx), y: pxToMm(s.cy) },
                //         radius_mm: pxToMm(s.r),
                //         // Nota: gli angoli del vecchio arco erano già in gradi?
                //         startAngle_deg: s.startAngle,
                //         endAngle_deg: s.endAngle
                //     };

            } else if (s.type === "circle") {
                return {
                    type: "circle",
                    center_mm: { x: pxToMm(s.cx), y: pxToMm(s.cy) },
                    radius_mm: pxToMm(s.r),
                    diameter_mm: pxToMm(s.r * 2),
                    color: currentStrokeColor,
                    isDashed: s.isDashed || false, // <-- Aggiunta proprietà tratteggio
                    ltype: s.ltype || "CONTINUOUS" // <-- Aggiunta proprietà tipo linea
                };
            } else if (s.type === "ellipse") {
                return {
                    type: "ellipse",
                    center_mm: { x: pxToMm(s.cx), y: pxToMm(s.cy) },
                    radiusX_mm: pxToMm(s.radiusX),
                    radiusY_mm: pxToMm(s.radiusY),
                    rotation_rad: s.rotation,
                    rotation_deg: s.rotation * 180 / Math.PI,
                    color: currentStrokeColor,
                    isDashed: s.isDashed || false, // <-- Aggiunta proprietà tratteggio
                    ltype: s.ltype || "CONTINUOUS" // <-- Aggiunta proprietà tipo linea
                }
            }
        });

        // ... (Logica quote JSON invariata) ...
        const quotaData = quotas.map(q => {
            return {
                type: "dimension",
                start_mm: { x: pxToMm(q.x1), y: pxToMm(q.y1) },
                end_mm: { x: pxToMm(q.x2), y: pxToMm(q.y2) },
                value_mm: q.distMm
            };
        });

        const exportData = [...shapesData, ...quotaData];
        document.getElementById("output").textContent = JSON.stringify(exportData, null, 2);
    });

    
// ⬇️ SOSTITUISCI LA TUA FUNZIONE setUpLineTypeDropdown CON QUESTA ⬇️

function setUpLineTypeDropdown() {
    const linetypeDropdown = document.getElementById('dropdownLtypePalette');
    const toggleBtn = document.getElementById('ltypeDropdownToggle');
    const ltypeButtons = linetypeDropdown.querySelectorAll('.ltype-option');
    const selectedText = document.getElementById('selectedLtypeText');
    const dashedBtn = document.getElementById('dashedBtn'); // se presente nel toolbar

    if (!toggleBtn || !linetypeDropdown || !ltypeButtons || !selectedText) return;

    // Apri/chiudi tendina (stop propagation per non farla chiudere dal document click)
    toggleBtn.addEventListener('click', (e) => {
        linetypeDropdown.classList.toggle('hidden');
        e.stopPropagation();
    });

    // Click su opzioni
    ltypeButtons.forEach(btn => {
        btn.addEventListener('click', (event) => {
            const chosenLtype = btn.getAttribute('data-ltype') || btn.dataset.ltype;
            // aggiorna testo toggle
            selectedText.textContent = btn.textContent.trim();

            // aggiorna stato globale (per nuove figure)
            currentLtype = chosenLtype;

            // evidenziazione (solo un active dentro la palette)
            ltypeButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // sincronizza il bottone #dashedBtn se esiste (manteniamo compatibilità con il tuo toggle esistente)
            if (dashedBtn) {
                dashedBtn.classList.toggle('active', chosenLtype === "DASHED");
                // anche aggiorna la variabile globale isDashed per coerenza
                isDashed = (chosenLtype === "DASHED");
            } else {
                // se non c'è dashedBtn, aggiorniamo comunque isDashed
                isDashed = (chosenLtype === "DASHED");
            }

            // Applica alla forma selezionata (se c'è)
            if (selectedShape) {
                // salva il tipo esplicito
                selectedShape.ltype = chosenLtype;
                // retrocompatibilità: isDashed per codice che la usa ancora
                selectedShape.isDashed = (chosenLtype === "DASHED");
                drawAll();
            }

            // chiudi tendina
            linetypeDropdown.classList.add('hidden');
        });
    });

    // click generico chiude menu
    document.addEventListener('click', (e) => {
        // se clicchi fuori dal contenitore, chiudi
        const container = document.getElementById('ltype-selector');
        if (!container) {
            linetypeDropdown.classList.add('hidden');
            return;
        }
        if (!container.contains(e.target)) {
            linetypeDropdown.classList.add('hidden');
        }
    });

    // ===== Inizializzazione UI: seleziona il pulsante corrispondente a currentLtype se presente =====
    // (utile se currentLtype è impostato prima di chiamare la funzione)
    setTimeout(() => {
        let initBtn = Array.from(ltypeButtons).find(b => (b.getAttribute('data-ltype') || b.dataset.ltype) === currentLtype);
        if (initBtn) {
            ltypeButtons.forEach(b => b.classList.remove('active'));
            initBtn.classList.add('active');
            selectedText.textContent = initBtn.textContent.trim();
            if (dashedBtn) dashedBtn.classList.toggle('active', currentLtype === "DASHED");
            isDashed = (currentLtype === "DASHED");
        }
    }, 0);
}



    // MOUSE DOWN 

    canvas.addEventListener("mousedown", (e) => {
        const { x, y } = getMousePos(e);
        const padding = 20;
        const newX = x - padding;
        const newY = -(y - (canvas.height - padding));

       

        if (currentTool === "arc") {
            isDrawing = false; // L'arco a 3 punti non usa il drag

            if (!arcPoint1) {
                // Primo click (Inizio)
                arcPoint1 = { x: newX, y: newY };
            } else if (!arcPoint2) {
                // Secondo click (Intermedio)
                arcPoint2 = { x: newX, y: newY };
            } else {
                // Terzo click (Fine)
                const p1 = arcPoint1;
                const p2 = arcPoint2;
                const p3 = { x: newX, y: newY };

                const arcParams = calculateArcFromPoints(p1, p2, p3);

                // Aggiungi l'arco se valido (raggio < 10000 e > 5)
                if (arcParams.center && arcParams.radius < 10000 && arcParams.radius > 5) {
                    shapes.push({
                        type: "arc", // Manteniamo "arc" come tipo
                        cx: arcParams.center.x,
                        cy: arcParams.center.y,
                        r: arcParams.radius,
                        startAngle: arcParams.startAngleRad, // Salva i radianti
                        endAngle: arcParams.endAngleRad,     // Salva i radianti
                        ccwFlag: arcParams.ccwFlag,           // Salva la direzione per ctx.arc
                        color: currentStrokeColor,
                        isDashed: isDashed,
                        ltype: currentLtype

                    });
                } else {
                    console.warn("Arco ignorato: Punti collineari o raggio non valido.");
                }

                // Resetta lo stato arco
                arcPoint1 = null;
                arcPoint2 = null;
            }
            drawAll();
            return;
        }
        // --- FINE NUOVA LOGICA ARCO ---

        // --- TOOL QUOTA (Logica vecchia invariata) ---
        if (currentTool === "quota") {
            if (!firstPoint) {
                firstPoint = { x: newX, y: newY };
                drawAll();
                ctx.save();
                ctx.translate(padding, canvas.height - padding);
                ctx.scale(1, -1);
                ctx.fillStyle = "green";
                ctx.beginPath();
                ctx.arc(firstPoint.x, firstPoint.y, 3, 0, 2 * Math.PI);
                ctx.fill();
                ctx.restore();
            } else {
                const dx = newX - firstPoint.x;
                const dy = newY - firstPoint.y;
                const distPx = Math.hypot(dx, dy);
                const distMm = pxToMm(distPx);
                quotas.push({ x1: firstPoint.x, y1: firstPoint.y, x2: newX, y2: newY, distMm });
                firstPoint = null;
                drawAll();
            }
            return;
        }

        if (currentTool === "circle") {
            isDrawing = false; // Il cerchio non usa il drag
            if (!circleCenter) {
                // Primo click: centro del cerchio
                circleCenter = { x: newX, y: newY };
                drawAll();

            } else {
                // Secondo click: raggio del cerchio
                const r = Math.hypot(newX - circleCenter.x, newY - circleCenter.y);
                if (r > 0) {
                    shapes.push({
                        type: "circle",
                        cx: circleCenter.x,
                        cy: circleCenter.y,
                        r: r,
                        color: currentStrokeColor,
                        isDashed: isDashed,
                        ltype: currentLtype
                    });
                }
                circleCenter = null;// Resetta stato cerchio
                drawAll();

                return;
            }
        }

        // --- Selezione o inizio disegno normale (Modificato per arco) ---
        selectedShape = shapes.find(s => isInside(s, newX, newY));
        if (selectedShape) {
            isDraggingShape = true; // 👈 adesso sappiamo che stai cliccando su una forma

            // Calcola offset per spostamento
            if (selectedShape.type === "arc" || selectedShape.type === "circle" || selectedShape.type === "ellipse") {
                // Arco e Cerchio usano il CENTRO (cx, cy)
                offsetX = newX - selectedShape.cx;
                offsetY = newY - selectedShape.cy;
            } else if (selectedShape.type === "line") {
                // La Linea usa il PUNTO DI INIZIO (x1, y1)
                offsetX = newX - selectedShape.x1;
                offsetY = newY - selectedShape.y1;
            } else if (selectedShape.type === "rectangle") {
                // Il Rettangolo usa l'angolo (x, y)
                offsetX = newX - selectedShape.x;
                offsetY = newY - selectedShape.y;
            }
            drawAll();
            return;
        }
        // per deselezionare all interno del canvas
        if (!selectedShape) {
            selectedShape = null;
            drawAll();
        }

        if (currentTool === "ellipse") {
            isDrawing = false; // L'ellisse non usa il drag

            if (!ellipseCenter) {
                // Primo click: centro dell'ellisse
                ellipseCenter = { x: newX, y: newY };
                drawAll();
            } else if (!ellipseFirstPoint) {
                // Secondo click: primo punto sull'ellisse
                ellipseFirstPoint = { x: newX, y: newY };
                drawAll();
            } else {
                // Terzo click: secondo punto sull'ellisse
                const center = ellipseCenter;
                const firstPoint = ellipseFirstPoint;
                const secondPoint = { x: newX, y: newY };

                // Calcolo 1° raggio e angolo

                const r1 = Math.hypot(firstPoint.x - center.x, firstPoint.y - center.y);
                const rotation = Math.atan2(firstPoint.y - center.y, firstPoint.x - center.x); // Angolo del raggio 1

                // Calcolo 2° raggio proiettando il secondo punto sull'asse perpendicolare al primo raggio
                const dx2 = secondPoint.x - center.x;
                const dy2 = secondPoint.y - center.y;

                //vettore perpendicolare al primo raggio
                const perpX = -Math.sin(rotation);
                const perpY = Math.cos(rotation);

                const r2 = Math.abs(dx2 * perpX + dy2 * perpY);

                if (r1 > 0 && r2 > 0) {
                    shapes.push({
                        type: "ellipse",
                        cx: center.x,
                        cy: center.y,
                        radiusX: r1,
                        radiusY: r2,
                        rotation: rotation,
                        color: currentStrokeColor,
                        isDashed: isDashed,
                        ltype: currentLtype
                    });
                }
                ellipseCenter = null; // Resetta stato ellisse
                ellipseFirstPoint = null; // Resetta stato ellisse
            }
            drawAll();
            return;
        }

        // Inizio disegno rettangolo/linea (logica vecchia invariata)
        if (currentTool === "rectangle" || currentTool === "line") {
            isDrawing = true;
            startX = newX;
            startY = newY;
        }
    });

    // =================================================================
    // MOUSE UP (Rimossa logica arco vecchia)
    // =================================================================
    canvas.addEventListener("mouseup", (e) => {
        // Se stiamo disegnando un arco a 3 punti, il mouseup non fa nulla
        if (currentTool === "arc") {
            isDrawing = false; // Assicura che isDrawing sia false dopo l'arco
            // Non resettare arcPoint1/2 qui, avviene al 3° click
            return;
        }

        const { x, y } = getMousePos(e);
        const padding = 20;
        const newX = x - padding;
        const newY = -(y - (canvas.height - padding));

        if (isDrawing) { // Solo per rettangolo e linea
            if (currentTool === "rectangle") {
                shapes.push({
                    type: "rectangle",
                    x: Math.min(startX, newX),
                    y: Math.min(startY, newY),
                    width: Math.abs(newX - startX),
                    height: Math.abs(newY - startY),
                    color: currentStrokeColor,
                    isDashed: isDashed, // <-- Salva lo stato tratteggio
                    ltype: currentLtype
                });
                
            } else if (currentTool === "line") {
                shapes.push({
                    type: "line",
                    x1: startX,
                    y1: startY,
                    x2: newX,
                    y2: newY,
                    color: currentStrokeColor,
                    isDashed: isDashed, // <-- Salva lo stato tratteggio
                    ltype: currentLtype
                });
            }
            // RIMOSSA LA VECCHIA LOGICA else if (currentTool === "arc" ...)
            drawAll();
        }

        isDrawing = false;
        if (!selectedShape) {
    selectedShape = null;
}
isDraggingShape = false;

    });

    // =================================================================
    // MOUSE MOVE (Aggiunta anteprima arco a 3 punti, rimossa vecchia, aggiunto spostamento arco)
    // =================================================================
    canvas.addEventListener("mousemove", (e) => {
        const { x, y } = getMousePos(e);
        const padding = 20;
        const newX = x - padding;
        const newY = -(y - (canvas.height - padding));

        //ANTEPRIMA CERCHIO
        if (currentTool === "circle" && circleCenter) {
            drawAll();
            ctx.save();
            ctx.translate(padding, canvas.height - padding);
            ctx.scale(1, -1);

            // Disegna centro
            ctx.fillStyle = "blue";
            ctx.beginPath(); ctx.arc(circleCenter.x, circleCenter.y, 4, 0, 2 * Math.PI); ctx.fill();

            // Disegna anteprima cerchio
            const r = Math.hypot(newX - circleCenter.x, newY - circleCenter.y);
            ctx.strokeStyle = currentStrokeColor;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            ctx.arc(circleCenter.x, circleCenter.y, r, 0, 2 * Math.PI);
            ctx.stroke();
            ctx.setLineDash([]);

            // linea raggio anteprima
            ctx.beginPath();
            ctx.moveTo(circleCenter.x, circleCenter.y);
            ctx.lineTo(newX, newY);
            ctx.stroke();
            ctx.restore();
            return;
        }


        if (currentTool === "ellipse" && ellipseCenter) {
            drawAll();
            ctx.save();
            ctx.translate(padding, canvas.height - padding);
            ctx.scale(1, -1);

            ctx.setLineDash([3, 3]);
            ctx.lineWidth = 1;

            // Disegna centro
            ctx.fillStyle = "blue";
            ctx.beginPath(); ctx.arc(ellipseCenter.x, ellipseCenter.y, 4, 0, 2 * Math.PI); ctx.fill();

            if (!ellipseFirstPoint) {
                const r1 = Math.hypot(newX - ellipseCenter.x, newY - ellipseCenter.y);
                ctx.beginPath();
                ctx.arc(ellipseCenter.x, ellipseCenter.y, r1, 0, 2 * Math.PI);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(ellipseCenter.x, ellipseCenter.y);
                ctx.lineTo(newX, newY);
                ctx.stroke();
            } else {
                const center = ellipseCenter;
                const firstPoint = ellipseFirstPoint;

                const r1 = Math.hypot(firstPoint.x - center.x, firstPoint.y - center.y);
                const rotation = Math.atan2(firstPoint.y - center.y, firstPoint.x - center.x);

                const dx2 = newX - center.x;
                const dy2 = newY - center.y;
                const perpX = -Math.sin(rotation);
                const perpY = Math.cos(rotation);
                const r2 = Math.abs(dx2 * perpX + dy2 * perpY);

                ctx.fillStyle = "darkred";
                ctx.beginPath(); ctx.arc(firstPoint.x, firstPoint.y, 4, 0, 2 * Math.PI); ctx.fill();

                ctx.beginPath();
                ctx.ellipse(center.x, center.y, r1, r2, rotation, 0, 2 * Math.PI);
                ctx.stroke();
            }
            ctx.setLineDash([]);
            ctx.restore();
            return;
        }


        // --- NUOVA ANTEPRIMA ARCO A 3 PUNTI ---
        if (currentTool === "arc") {
            drawAll();
            ctx.save();
            ctx.translate(padding, canvas.height - padding);
            ctx.scale(1, -1);
            ctx.lineWidth = 1;

            if (arcPoint1) { // Disegna punto 1
                ctx.fillStyle = "darkred";
                ctx.beginPath(); ctx.arc(arcPoint1.x, arcPoint1.y, 4, 0, 2 * Math.PI); ctx.fill();
            }
            if (arcPoint2) { // Disegna punto 2 e anteprima arco
                ctx.fillStyle = "darkgreen";
                ctx.beginPath(); ctx.arc(arcPoint2.x, arcPoint2.y, 4, 0, 2 * Math.PI); ctx.fill();

                // Linea tratteggiata p2 -> mouse
                ctx.strokeStyle = "rgba(0, 0, 0, 0.5)"; ctx.setLineDash([3, 3]); ctx.beginPath();
                ctx.moveTo(arcPoint2.x, arcPoint2.y); ctx.lineTo(newX, newY); ctx.stroke(); ctx.setLineDash([]);

                // Calcola e disegna arco di anteprima
                const p1 = arcPoint1; const p2 = arcPoint2; const p3 = { x: newX, y: newY };
                const arcParams = calculateArcFromPoints(p1, p2, p3);

                if (arcParams.center && arcParams.radius < 10000 && arcParams.radius > 5) {
                    ctx.strokeStyle = currentStrokeColor; ctx.lineWidth = 1; ctx.beginPath();
                    ctx.arc(arcParams.center.x, arcParams.center.y, arcParams.radius, arcParams.startAngleRad, arcParams.endAngleRad, arcParams.ccwFlag);
                    ctx.stroke();
                    ctx.fillStyle = "blue"; ctx.beginPath(); ctx.arc(arcParams.center.x, arcParams.center.y, 2, 0, 2 * Math.PI); ctx.fill(); // Centro
                } else { // Feedback collineare/enorme
                    ctx.strokeStyle = "red"; ctx.setLineDash([5, 5]); ctx.beginPath();
                    ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.stroke(); ctx.setLineDash([]);
                    ctx.save(); ctx.scale(1, -1); ctx.fillStyle = "red"; ctx.font = "14px Arial";
                    const warningText = arcParams.center === null ? "Punti collineari!" : "Arco Enorme/Troppo Piccolo!";
                    ctx.fillText(warningText, newX + 10, -newY); ctx.restore();
                }
            } else if (arcPoint1) { // Anteprima linea p1 -> mouse
                ctx.strokeStyle = currentStrokeColor; ctx.setLineDash([3, 3]); ctx.beginPath();
                ctx.moveTo(arcPoint1.x, arcPoint1.y); ctx.lineTo(newX, newY); ctx.stroke(); ctx.setLineDash([]);
            }
            // Pallino sul mouse
            ctx.fillStyle = "blue"; ctx.beginPath(); ctx.arc(newX, newY, 3, 0, 2 * Math.PI); ctx.fill();

            ctx.restore();
            return;
        }
        // --- FINE NUOVA ANTEPRIMA ARCO ---

        // Anteprima disegno per rettangolo/linea (Logica vecchia invariata)
        if (isDrawing && (currentTool === "rectangle" || currentTool === "line")) {
            drawAll();
            ctx.save();
            ctx.translate(padding, canvas.height - padding);
            ctx.scale(1, -1);
            ctx.strokeStyle = currentStrokeColor;
            if (currentTool === "rectangle") {
                ctx.strokeRect(startX, startY, newX - startX, newY - startY);
            } else if (currentTool === "line") {
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(newX, newY);
                ctx.stroke();
            }
            // RIMOSSA LA VECCHIA ANTEPRIMA ARCO (else if currentTool === 'arc'...)
            ctx.restore();
            return;
        }

        // Spostamento di shape selezionata (Logica vecchia + aggiunta arco)
if (isDraggingShape && selectedShape && !isDrawing) {
            const dx = newX - offsetX;
            const dy = newY - offsetY;
            if (selectedShape.type === "rectangle") {
                selectedShape.x = dx;
                selectedShape.y = dy;
            } else if (selectedShape.type === "line") {
                const w = selectedShape.x2 - selectedShape.x1;
                const h = selectedShape.y2 - selectedShape.y1;
                selectedShape.x1 = dx;
                selectedShape.y1 = dy;
                selectedShape.x2 = dx + w;
                selectedShape.y2 = dy + h;
            } else if (selectedShape.type === "arc") { // <-- AGGIUNTO SPOSTAMENTO ARCO
                selectedShape.cx = newX - offsetX;
                selectedShape.cy = newY - offsetY;
            } else if (selectedShape.type === "circle") {
                selectedShape.cx = newX - offsetX;
                selectedShape.cy = newY - offsetY;
            } else if (selectedShape.type === "ellipse") {
                selectedShape.cx = newX - offsetX;
                selectedShape.cy = newY - offsetY;
            }
            drawAll();
        }
    });

    // =================================================================
    // FUNZIONI AUSILIARIE (Modificata drawAll e isInside per arco)
    // =================================================================
  // =================================================================
// FUNZIONI AUSILIARIE 
// =================================================================
document.addEventListener("mousedown", (e) => {
    const canvas = document.getElementById("canvas");
    const toolbar = document.getElementById("toolbar"); // 👈 Nuova variabile per la toolbar
    
    // ⬇️ LOGICA CRITICA MODIFICATA ⬇️
    // La forma selezionata si deseleziona se il click:
    // 1. Non è sul canvas.
    // 2. E non è sulla toolbar (che include i menu a tendina).
    if (!canvas.contains(e.target) && !toolbar.contains(e.target)) {
        selectedShape = null;
        drawAll();
    }

    // Logica di chiusura per la palette COLORI (funziona ancora)
    const colorSelectorDiv = document.getElementById('color-selector');
    if (colorSelectorDiv && dropdownPalette && !colorSelectorDiv.contains(e.target)) {
        dropdownPalette.classList.add('hidden');
    }

    // Logica di chiusura per la tendina TIPO LINEA (funziona ancora)
    const ltypeSelectorDiv = document.getElementById('ltype-selector'); // Il contenitore del selettore
    if (ltypeSelectorDiv && linetypeDropdown && !ltypeSelectorDiv.contains(e.target)) {
        linetypeDropdown.classList.add('hidden');
    }
});

    function getMousePos(e) {
        const rect = canvas.getBoundingClientRect();
        return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    // =================================================================
    // FUNZIONE drawAll() - VERSIONE PULITA
    // =================================================================
    // =================================================================
    // FUNZIONE drawAll() - VERSIONE PULITA (TUA ORIGINALE + TRATTEGGIO)
    // =================================================================
    function drawAll() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        const padding = 20;
        ctx.translate(padding, canvas.height - padding);
        ctx.scale(1, -1);

        // 1. Assicuriamo che gli assi siano PIENI (non tratteggiati)
        ctx.setLineDash([]);
        drawAxesWithArrows(ctx, canvas.width - 2 * padding, canvas.height - 2 * padding);

        shapes.forEach(s => {
            ctx.beginPath();

            // Selezionata = rossa, altrimenti usa il colore salvato o nero di default
            const shapeStroke = (s === selectedShape) ? "red" : (s.color || "black");
            ctx.strokeStyle = shapeStroke;
            ctx.lineWidth = (s === selectedShape) ? 2 : 1;

          const ltypeToUse = s.ltype || (s.isDashed ? "DASHED" : "CONTINUOUS");

switch (ltypeToUse) {
    case "DASHED":
        ctx.setLineDash([6, 4]); // tratteggiato
        break;
    case "DASHDOT":
        ctx.setLineDash([6, 3, 1, 3]); // tratto-punto (pattern: tratto, gap, punto, gap)
        break;
    default: // "CONTINUOUS" o non definito
        ctx.setLineDash([]); // linea continua
}
            // *******************************************************

            if (s.type === "rectangle") {
                ctx.strokeRect(s.x, s.y, s.width, s.height);
            } else if (s.type === "line") {
                ctx.moveTo(s.x1, s.y1);
                ctx.lineTo(s.x2, s.y2);
                ctx.stroke();
            } else if (s.type === "arc") {
                ctx.beginPath();
                ctx.arc(s.cx, s.cy, s.r, s.startAngle, s.endAngle, s.ccwFlag);
                ctx.stroke();

                if (s === selectedShape) {
                    // ... (logica selezione)
                }
            } else if (s.type === "circle") {
                ctx.beginPath();
                ctx.arc(s.cx, s.cy, s.r, 0, 2 * Math.PI);
                ctx.stroke();

                if (s === selectedShape) {
                    // ... (logica selezione)
                }
            } else if (s.type === "ellipse") {
                ctx.beginPath();
                ctx.ellipse(s.cx, s.cy, s.radiusX, s.radiusY, s.rotation, 0, 2 * Math.PI);
                ctx.stroke();

                if (s === selectedShape) {
                    // ... (logica selezione)
                }
            }
        });

        // ** 3. FONDAMENTALE: Resetta il tratto a PIENO prima di disegnare le quote **
        ctx.setLineDash([]);

        // Disegno quote (Ora sono al sicuro e non verranno mai tratteggiate)
        quotas.forEach(q => {
            ctx.beginPath();
            ctx.strokeStyle = "green";
            ctx.lineWidth = 1;
            ctx.moveTo(q.x1, q.y1);
            ctx.lineTo(q.x2, q.y2);
            ctx.stroke();

            ctx.save();
            ctx.scale(1, -1);
            ctx.fillStyle = "green";
            ctx.font = "12px Arial";
            ctx.fillText(q.distMm.toFixed(2) + " mm", (q.x1 + q.x2) / 2, -(q.y1 + q.y2) / 2);
            ctx.restore();
        });

        ctx.restore();
    }


    function isInside(shape, x, y) {
        const tolerance = 4;
        if (shape.type === "rectangle") {
            const left = shape.x; const right = shape.x + shape.width;
            const bottom = shape.y; const top = shape.y + shape.height;
            const nearLeft = Math.abs(x - left) < tolerance && y >= bottom - tolerance && y <= top + tolerance;
            const nearRight = Math.abs(x - right) < tolerance && y >= bottom - tolerance && y <= top + tolerance;
            const nearTop = Math.abs(y - top) < tolerance && x >= left && x <= right;
            const nearBottom = Math.abs(y - bottom) < tolerance && x >= left && x <= right;
            return nearLeft || nearRight || nearTop || nearBottom;
        } else if (shape.type === "line") {
            const dist = Math.abs((shape.y2 - shape.y1) * x - (shape.x2 - shape.x1) * y + shape.x2 * shape.y1 - shape.y2 * shape.x1) / Math.hypot(shape.y2 - shape.y1, shape.x2 - shape.x1);
            // Verifica anche che il punto sia entro i limiti del segmento
            const dotProduct = (x - shape.x1) * (shape.x2 - shape.x1) + (y - shape.y1) * (shape.y2 - shape.y1);
            if (dotProduct < 0) return false;
            const squaredLength = (shape.x2 - shape.x1) ** 2 + (shape.y2 - shape.y1) ** 2;
            if (dotProduct > squaredLength) return false;
            return dist < tolerance;
        } else if (shape.type === "arc") { // <-- NUOVA LOGICA PER ARCO
            const dist = Math.hypot(x - shape.cx, y - shape.cy);
            return Math.abs(dist - shape.r) < tolerance;
        } else if (shape.type === "circle") {
            const dist = Math.hypot(x - shape.cx, y - shape.cy);
            return Math.abs(dist - shape.r) < tolerance;
        } else if (shape.type === "ellipse") {
            const dist = Math.hypot(x - shape.cx, y - shape.cy);
            return dist < Math.max(shape.radiusX, shape.radiusY) + tolerance && dist > Math.min(shape.radiusX, shape.radiusY) - tolerance;

        }
        return false;
    }

    // --- FUNZIONE DI ESPORTAZIONE DXF (VECCHIA, INVARIATA E NON ESPORTA NUOVI ARCHI) ---
    document.getElementById("exportDXFBtn").addEventListener("click", () => {
        if (!window.DXFWriter) {
            alert("Errore: La libreria DXFWriter non è caricata.");
            return;
        }

        const d = new DXFWriter();
        const QUOTA_LAYER = "DIMENSIONS";
        const baseEntities = [];
        const layerEntities = [];
        const textHeight = pxToMm(12);

        // Aggiungi layer quote
        try {
            d.addLayer(QUOTA_LAYER, 3, "CONTINUOUS");
            d.addLayer("0", 7, "CONTINUOUS");
            if (typeof d.addLtype === 'function') {
                // Nome: "DASHED", Descrizione: "Tratto e Spazio", Segmenti: 1, Lunghezza tratto: 5, Lunghezza spazio: -5
                d.addLtype("DASHED", "Tratto-Spazio (5, -5)", 1, 5.0, -5.0);
            } else {
                console.warn("Funzione d.addLtype non trovata. Impossibile definire LTYPE DASHED.");
            }
            if (d.tables && d.tables.addAppId) {
                d.tables.addAppId("DXFMEASURE");
            }
        } catch (e) {
            console.warn("Impossibile creare layer o AppID:", e);
        }

        // Entità di base (NON include gli archi nuovi!)
        // Entità di base (NON include gli archi nuovi!)
        // Entità di base (CON LOGICA currentLtype applicata a TUTTE le entità)
shapes.forEach(s => {
    // 1. LA VARIABILE currentLtype È QUI E FUNZIONA!
    const currentLtype = s.isDashed ? "DASHED" : "CONTINUOUS";

    // Verifica che le funzioni DXF esistano sul prototipo
    const getLineDxfExists = typeof d._getLineDxf === 'function';
    const getArcDxfExists = typeof d._getArcDxf === 'function'; 
    const getEllipseDxfExists = typeof d._getEllipseDxf === 'function'; 
    const getCircleDxfExists = typeof d._getCircleDxf === 'function';
    
    // 2.1 RETTANGOLO: 4 Linee, ORA CON currentLtype
if (s.type === "rectangle") {
        if (typeof d._getPolylineDxf === 'function') { // Verifica l'esistenza della funzione
            const x1 = pxToMm(s.x); 
            const y1 = pxToMm(s.y);
            const x2 = pxToMm(s.x + s.width); 
            const y2 = pxToMm(s.y + s.height);
            
            // Definisce i 4 vertici del rettangolo
            const vertices = [
                { x: x1, y: y1 },
                { x: x2, y: y1 },
                { x: x2, y: y2 },
                { x: x1, y: y2 },
            ];
            
            baseEntities.push(
                // Usa la singola chiamata _getPolylineDxf, passando tutti i vertici e ltype
                d._getPolylineDxf(vertices, s.color, currentLtype) 
            );
        } else if (getLineDxfExists) {
            // Logica di fallback se la funzione Polilinea non esiste (facoltativa)
            console.warn("Funzione _getPolylineDxf non trovata, esporto il rettangolo come 4 LINEE.");
            const x1 = pxToMm(s.x); const y1 = pxToMm(s.y);
            const x2 = pxToMm(s.x + s.width); const y2 = pxToMm(s.y + s.height);
            baseEntities.push(
                d._getLineDxf(x1, y1, x2, y1, s.color, currentLtype), 
                d._getLineDxf(x2, y1, x2, y2, s.color, currentLtype), 
                d._getLineDxf(x2, y2, x1, y2, s.color, currentLtype), 
                d._getLineDxf(x1, y2, x1, y1, s.color, currentLtype)  
            );
        }
    }
    
    // 2.2 LINEA: Ora con currentLtype
    else if (s.type === "line") {
        if (getLineDxfExists) {
            baseEntities.push(
                d._getLineDxf(pxToMm(s.x1), pxToMm(s.y1), pxToMm(s.x2), pxToMm(s.y2), s.color, currentLtype) 
            );
        }
    } 
    
    // 2.3 ARCO: Ora con currentLtype
    else if (s.type === "arc" && getArcDxfExists) { 
        // Se è un arco (nuovo o vecchio), lo esportiamo
        const cx_mm = pxToMm(s.cx);
        const cy_mm = pxToMm(s.cy);
        const r_mm = pxToMm(s.r);
        let startA_rad = s.startAngle;
        let endA_rad = s.endAngle;
        if (s.ccwFlag === undefined) {
            startA_rad = -s.startAngle * Math.PI / 180;
            endA_rad = -s.endAngle * Math.PI / 180;
        }

        let startA_deg = startA_rad * 180 / Math.PI;
        let endA_deg = endA_rad * 180 / Math.PI;

        const normalizeAngle = (angle) => (angle % 360 + 360) % 360;
        startA_deg = normalizeAngle(startA_deg);
        endA_deg = normalizeAngle(endA_deg);

        if (s.ccwFlag) {
            [startA_deg, endA_deg] = [endA_deg, startA_deg];
        }

        baseEntities.push(
            d._getArcDxf(cx_mm, cy_mm, r_mm, startA_deg, endA_deg, s.color, currentLtype) 
        );
    } 
    
    // 2.4 CERCHIO: Ora con currentLtype
    else if (s.type === "circle" && getCircleDxfExists) {
        const cx_mm = pxToMm(s.cx);
        const cy_mm = pxToMm(s.cy);
        const r_mm = pxToMm(s.r);

        baseEntities.push(
            d._getCircleDxf(cx_mm, cy_mm, r_mm, s.color, currentLtype) 
        );
    } 
    
    // 2.5 ELLISSE: Ora con currentLtype
    else if (s.type === "ellipse" && getEllipseDxfExists) { 
        const cx_mm = pxToMm(s.cx);
        const cy_mm = pxToMm(s.cy);
        const r1_px = s.radiusX;
        const r2_px = s.radiusY;

        let majorRadius_mm;
        let ratio;
        let rotation_rad;

        if (r1_px >= r2_px) {
            majorRadius_mm = pxToMm(r1_px);
            ratio = r2_px / r1_px;
            rotation_rad = s.rotation;
        } else {
            majorRadius_mm = pxToMm(r2_px);
            ratio = r1_px / r2_px;
            rotation_rad = s.rotation + Math.PI / 2;
        }

        baseEntities.push(
            d._getEllipseDxf(cx_mm, cy_mm, majorRadius_mm, ratio, rotation_rad, s.color, currentLtype) 
        );
    }
});
        // Quote con addDistance (Logica vecchia invariata)
        quotas.forEach(q => {
            const addDistanceExists = typeof d.addDistance === 'function';
            if (addDistanceExists) {
                const x1mm = pxToMm(q.x1); const y1mm = pxToMm(q.y1);
                const x2mm = pxToMm(q.x2); const y2mm = pxToMm(q.y2);
                const distValue = q.distMm.toFixed(2);
                const dx = x2mm - x1mm; const dy = y2mm - y1mm;
                const len = Math.hypot(dx, dy);
                if (len === 0) return; // Salta quote di lunghezza zero
                const textX = (x1mm + x2mm) / 2; const textY = (y1mm + y2mm) / 2;
                const offset = 3;
                const ux = dx / len; const uy = dy / len; const px = -uy; const py = ux;
                const textXmm = textX + px * offset; const textYmm = textY + py * offset;
                layerEntities.push(d.addDistance(x1mm, y1mm, x2mm, y2mm, distValue, textXmm, textYmm, textHeight));
            } else {
                console.warn("Funzione d.addDistance non trovata, quote ignorate.");
            }
        });

        // Unione entità e download (Logica vecchia invariata)
        try {
            let dxf = d.toDxfString();
            const entitiesEndCode = "0\nENDSEC\n0\nEOF";
            const footerStartIndex = dxf.lastIndexOf(entitiesEndCode);
            const header = dxf.substring(0, footerStartIndex);
            const footer = dxf.substring(footerStartIndex);
            const entitiesEndIndex = header.lastIndexOf("0\nENDSEC");
            // Gestione robusta: se non trova ENDSEC, prende tutto prima di EOF
            const modifiedHeader = entitiesEndIndex !== -1 ? header.substring(0, entitiesEndIndex) : header;

            const allEntitiesDxf = baseEntities.join("") + layerEntities.join("");
            // Aggiunge la sezione ENTITIES solo se ci sono entità
            const entitiesSection = allEntitiesDxf ? `0\nSECTION\n2\nENTITIES\n${allEntitiesDxf}0\nENDSEC\n` : '';

            // Ricostruisce la stringa in modo più sicuro
            const dxfString = modifiedHeader + entitiesSection + footer;

            const blob = new Blob([dxfString], { type: "application/dxf" });
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = "disegno_con_quote.dxf";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch (error) {
            console.error("Errore nella generazione DXF:", error);
            alert("Errore: file DXF corrotto o incompleto.");
        }
    });

    const PX_TO_MM = 25.4 / 96; // Mantenuta come esempio
    function pxToMm(px) {
        if (typeof px !== 'number' || isNaN(px)) {
            console.warn(`Valore non valido passato a pxToMm: ${px}`);
            return 0;
        }
        return +(px * PX_TO_MM).toFixed(2);
    }

    function drawAxesWithArrows(ctx, width, height) { // La tua funzione originale
        const arrowHeadSize = 10;
        ctx.strokeStyle = "black";
        ctx.lineWidth = 1;
        ctx.font = "12px Arial";
        ctx.fillStyle = "black";

        function drawArrowHead(x, y, angle) {
            ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(-arrowHeadSize, -arrowHeadSize / 2); ctx.lineTo(-arrowHeadSize, arrowHeadSize / 2);
            ctx.closePath(); ctx.fill(); ctx.restore();
        }

        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(width, 0); ctx.moveTo(0, 0); ctx.lineTo(0, height); ctx.stroke();
        drawArrowHead(width, 0, 0); drawArrowHead(0, height, Math.PI / 2);
        ctx.save(); ctx.scale(1, -1);
        ctx.fillText("Y", 5, -(height - 10)); ctx.fillText("X", width - 10, -5); ctx.fillText("(0,0)", 5, -15);
        ctx.restore();
    }

 function setupColorsDropdown() {
        if (!currentColorBtn || !dropdownPalette || !selectedColorBox) return;

        // Evento per aprire/chiudere la tendina
        currentColorBtn.addEventListener("click", (e) => {
            dropdownPalette.classList.toggle("hidden");
            e.stopPropagation();
        });

        // Evento per quando clicchi su un colore nella palette
        colorButtons.forEach(button => {
            button.addEventListener("click", (Event) => {
                // Usa .dataset.color che è più moderno, con fallback
                const newColor = Event.target.dataset.color || Event.target.getAttribute('data-color');
                
                // 1. Aggiorna lo stato globale (per i nuovi disegni)
                currentStrokeColor = newColor;
                
                // 2. Aggiorna l'interfaccia (il quadratino nel bottone)
                selectedColorBox.style.backgroundColor = newColor;
                
                // --- ⬇️ ECCO LA MODIFICA CHE HAI CHIESTO ⬇️ ---
                
                // 3. Applica alla forma selezionata (se esiste)
                if (selectedShape) {
                    // Imposta la proprietà 'color' della forma
                    selectedShape.color = newColor;
                    // Ridisegna tutto per mostrare l'aggiornamento
                    drawAll(); 
                }
                // --- ⬆️ FINE MODIFICA ⬆️ ---

                // 4. Chiudi la tendina
                dropdownPalette.classList.add("hidden");
            })
        })
    }
    setupColorsDropdown();
    setUpLineTypeDropdown();
}); // Fine window.addEventListener("load")


// =================================================================
// FUNZIONI DI SUPPORTO DXF (VECCHIE, INVARIATE)
// =================================================================
if (window.DXFWriter) {

    // 🔹 Utility per convertire #RRGGBB in valore RGB decimale DXF
    function colorHexToDXF420(hex) {
        if (!hex || typeof hex !== "string" || !hex.startsWith("#")) return "";
        const r = parseInt(hex.slice(1, 3), 16);
        const g = parseInt(hex.slice(3, 5), 16);
        const b = parseInt(hex.slice(5, 7), 16);
        return (r << 16) + (g << 8) + b; // RGB integer (0–16777215)
    }

    // 🔹 LINE
// 🔹 LINE 
    window.DXFWriter.prototype._getLineDxf = function (x1, y1, x2, y2, color = "#000000", ltype = "CONTINUOUS", layer = "0") {
        const rgb = colorHexToDXF420(color);
        const ltypeCode = `6\n${ltype}\n`; // Codice DXF 6 per il Tipo di Linea
        return (
            `0\nLINE\n8\n${layer}\n` +
            ltypeCode +
            `62\n256\n420\n${rgb}\n` + // colore RGB personalizzato
            `10\n${x1}\n20\n${y1}\n11\n${x2}\n21\n${y2}\n`
        );
    };

    // 🔹 ARC
   // 🔹 ARC (MODIFICATA: AGGIUNTO LTYPE)
    window.DXFWriter.prototype._getArcDxf = function (cx, cy, r, startA, endA, color = "#000000",ltype = "CONTINUOUS", layer = "0") {
        const rgb = colorHexToDXF420(color);
        const ltypeCode = `6\n${ltype}\n`; // Codice DXF 6 per il Tipo di Linea

        return (
            `0\nARC\n8\n${layer}\n` +
            ltypeCode +
            `62\n256\n420\n${rgb}\n` +
            `10\n${cx}\n20\n${cy}\n40\n${r}\n50\n${startA}\n51\n${endA}\n`
        );
    };

    // 🔹 CIRCLE
   // 🔹 CIRCLE (MODIFICATA: AGGIUNTO LTYPE)
    window.DXFWriter.prototype._getCircleDxf = function (cx, cy, r, color = "#000000",ltype = "CONTINUOUS", layer = "0") {
        const rgb = colorHexToDXF420(color);
        const ltypeCode = `6\n${ltype}\n`; // Codice DXF 6 per il Tipo di Linea

        return (
            `0\nCIRCLE\n8\n${layer}\n` +
            ltypeCode +
            `62\n256\n420\n${rgb}\n` +
            `10\n${cx}\n20\n${cy}\n40\n${r}\n`
        );
    };

    // 🔹 ELLIPSE
 // 🔹 ELLIPSE (MODIFICATA: AGGIUNTO LTYPE)
    window.DXFWriter.prototype._getEllipseDxf = function (cx, cy, rX_mm, rY_ratio, rotation_rad, color = "#000000",ltype = "CONTINUOUS", layer = "0") {
        const rgb = colorHexToDXF420(color);
        const majorVecX = rX_mm * Math.cos(rotation_rad);
        const majorVecY = rX_mm * Math.sin(rotation_rad);
        const ltypeCode = `6\n${ltype}\n`; // Codice DXF 6 per il Tipo di Linea

        return (
            `0\nELLIPSE\n8\n${layer}\n` +
            ltypeCode +
            `62\n256\n420\n${rgb}\n` +
            `10\n${cx}\n20\n${cy}\n` +
            `11\n${majorVecX}\n21\n${majorVecY}\n` +
            `40\n${rY_ratio}\n41\n0.0\n42\n6.2831853\n`
        );
    };

    // 🔹 TEXT (per le quote)
    window.DXFWriter.prototype._getTextDxf = function (x, y, h, t, color = "#00FF00", layer = "DIMENSIONS") {
        const rgb = colorHexToDXF420(color);
        return (
            `0\nTEXT\n8\n${layer}\n` +
            `62\n256\n420\n${rgb}\n` +
            `10\n${x}\n20\n${y}\n40\n${h}\n1\n${t}\n`
        );
    };
}

// 🔹 POLYLINE (NUOVA FUNZIONE: per il rettangolo e le future polilinee)
    window.DXFWriter.prototype._getPolylineDxf = function (vertices, color = "#000000", ltype = "CONTINUOUS", layer = "0") {
        // Se non hai già definito colorHexToDXF420, assicurati che sia presente.
        const rgb = colorHexToDXF420(color);
        const ltypeCode = `6\n${ltype}\n`;
        
        // Iniziamo l'entità LWPOLYLINE
        let dxfString = 
            `0\nLWPOLYLINE\n8\n${layer}\n` +
            ltypeCode +
            `62\n256\n420\n${rgb}\n` +
            `90\n${vertices.length}\n` + // Codice 90: Numero di vertici
            `70\n1\n`; // Codice 70, Flag 1: Indica che la polilinea è chiusa (essenziale per un rettangolo)

        // Aggiungiamo tutti i vertici (coordinate 10/20)
        vertices.forEach(v => {
            dxfString += `10\n${v.x}\n20\n${v.y}\n`;
        });
        return dxfString;
    };
