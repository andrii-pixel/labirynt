document.addEventListener("DOMContentLoaded", () => {

    // =========================================================
    // ELEMENTS
    // =========================================================

    const body = document.body;

    const btn = document.getElementById("startButton");
    const btntwo = document.getElementById("playFriendbtn");
    const wallbutton = document.getElementById("wallbutton");
    const deleteButton = document.getElementById("deleteButton");
    const switchModeButton = document.getElementById("switchModeButton");
    const wallTopInput = document.getElementById("wallTop");
    const wallLeftInput = document.getElementById("wallLeft");
    const wallHeightInput = document.getElementById("wallHeight");
    const wallWidthInput = document.getElementById("wallWidth");

    const lightSbtn = document.getElementById("lightSwitch");

    const startbackground = document.getElementById("start_background");

    const settingsButton = document.getElementById("settingsButton");

    const labirynth = document.getElementById("labyrinth");
    const cucumber = document.getElementById("cucumber");
    const mainmenu = document.getElementById("mainMenu");
    const mainmenuarea = document.getElementById("mainMenuArea");

    // =========================================================
    // GAME VARIABLES
    // =========================================================

    let containers = [];
    let keys = {};
    let stumbleguys = [];
    let labyrinths = [];
    let playerNickname = "";
    const playerNicknameLabel = document.createElement("div");
    playerNicknameLabel.className = "player-nickname";
    playerNicknameLabel.hidden = true;
    body.appendChild(playerNicknameLabel);

    function positionPlayerNickname() {
        if (!stumbleguy.isConnected || !playerNickname) {
            return;
        }

        playerNicknameLabel.style.left =
            `${stumbleguy.offsetLeft + PLAYER_SIZE / 2}px`;
        playerNicknameLabel.style.top =
            `${stumbleguy.offsetTop}px`;
    }

    window.addEventListener("playernicknamechange", (event) => {
        playerNickname = event.detail;
        playerNicknameLabel.textContent = playerNickname;
        playerNicknameLabel.hidden = !stumbleguy.isConnected;
        positionPlayerNickname();
    });

    // Switch mode / edit mode
    let isEditMode = false;

    // Currently selected wall
    let selectedWall = null;

    // Light status
    let lightStatus = 1;


    // =========================================================
    // LABYRINTH / GAME AREA
    // =========================================================

    labirynth.style.position = "absolute";
    labirynth.style.top = "0px";
    labirynth.style.left = "0px";
    labirynth.style.width = "100%";
    labirynth.style.height = "100%";

    labirynth.style.background = `
        radial-gradient(
            circle 120px at 200px 200px,
            transparent 0%,
            rgba(255, 255, 255, 0) 100%
        )
    `;

    labirynth.style.pointerEvents = "none";
    labirynth.style.zIndex = "100";


    // =========================================================
    // LIGHT
    // =========================================================

    lightSbtn.addEventListener("click", () => {

        if (lightStatus === 0) {
            lightStatus = 1;
        } else {
            lightStatus = 0;
        }

    });


    // =========================================================
    // SETTINGS BUTTON
    // =========================================================

    settingsButton.addEventListener("click", () => {

        const settingsDiv = document.getElementById("settings");

        if (
            settingsDiv.style.display === "none" ||
            settingsDiv.style.display === ""
        ) {
            settingsDiv.style.display = "block";
        } else {
            settingsDiv.style.display = "none";
        }

    });


    // =========================================================
    // DRAG AND DROP WALLS
    // ===================================
    // 
    // =========================================================
    // PLAYERS (shared setup + movement)
    // =========================================================

    const PLAYER_SIZE = 30;
    const BASE_SPEED = 5;           // pixels per frame at 60 FPS

    const stumbleguy = document.createElement("img");   // player 1
    const companion  = document.createElement("img");   // player 2

    // Keys are matched by physical key (e.code), so WASD keeps working
    // on any keyboard layout (Ukrainian, Russian, ...).
    const CONTROLS_GUY = {
        up: "KeyW", down: "KeyS", left: "KeyA", right: "KeyD"
    };

    const CONTROLS_COMPANION = {
        up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight"
    };

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    // Would a player standing at (x, y) overlap any wall?
    function hitsWall(x, y) {
        return labyrinths.some((wall) => {
            const wx = wall.el.offsetLeft;
            const wy = wall.el.offsetTop;
            const ww = wall.el.offsetWidth;
            const wh = wall.el.offsetHeight;

            return (
                x < wx + ww &&
                x + PLAYER_SIZE > wx &&
                y < wy + wh &&
                y + PLAYER_SIZE > wy
            );
        });
    }

    function movement(character, frameScale) {

        const c = character.controls;

        let dx = 0;
        let dy = 0;

        if (keys[c.up])    dy -= 1;
        if (keys[c.down])  dy += 1;
        if (keys[c.left])  dx -= 1;
        if (keys[c.right]) dx += 1;

        if (dx === 0 && dy === 0) {
            return;
        }

        // Same speed on diagonals
        if (dx !== 0 && dy !== 0) {
            dx *= Math.SQRT1_2;
            dy *= Math.SQRT1_2;
        }

        const step = character.speed * frameScale;

        // If a wall was dropped on top of the player, let them walk out
        const stuck = hitsWall(character.x, character.y);

        // X and Y are tested separately so you slide along walls
        const nextX = clamp(
            character.x + dx * step,
            0,
            window.innerWidth - PLAYER_SIZE
        );


        if (stuck || !hitsWall(nextX, character.y)) {
            character.x = nextX;
        }

        const nextY = clamp(
            character.y + dy * step,
            0,
            window.innerHeight - PLAYER_SIZE
        );

        if (stuck || !hitsWall(character.x, nextY)) {
            character.y = nextY;
        }
    }




    function makeDraggable(element) {

        let isDragging = false;

        let offsetX = 0;
        let offsetY = 0;


        element.style.position = "absolute";
        element.style.cursor = isEditMode ? "grab" : "default";


        // -----------------------------------------------------
        // MOUSE DOWN
        // -----------------------------------------------------

        element.addEventListener("mousedown", (e) => {

            // Only allow dragging in Switch mode
            if (!isEditMode) {
                return;
            }

            // Left mouse button only
            if (e.button !== 0) {
                return;
            }

            isDragging = true;

            element.style.cursor = "grabbing";

            offsetX = e.clientX - element.offsetLeft;
            offsetY = e.clientY - element.offsetTop;

        });


        // -----------------------------------------------------
        // MOUSE MOVE
        // -----------------------------------------------------

        document.addEventListener("mousemove", (e) => {

            if (!isDragging || !isEditMode) {
                return;
            }

            element.style.left =
                `${e.clientX - offsetX}px`;

            element.style.top =
                `${e.clientY - offsetY}px`;

        });


        // -----------------------------------------------------
        // MOUSE UP
        // -----------------------------------------------------

        document.addEventListener("mouseup", () => {

            if (!isDragging) {
                return;
            }

            isDragging = false;

            element.style.cursor =
                isEditMode ? "grab" : "default";


            // Find wall in labyrinths array
            const foundWall =
                labyrinths.find(wall => wall.el === element);


            // Update its coordinates
            if (foundWall) {

                foundWall.x =
                    parseInt(element.style.left, 10) || 0;

                foundWall.y =
                    parseInt(element.style.top, 10) || 0;

            }

        });

    }


    // =========================================================
    // FLOOR
    // =========================================================

  


    // =========================================================
    // CREATE PLAYERS
    // =========================================================

    function spawnPlayer(el, x, y, controls) {

        // Already on screen -> don't add a second copy
        if (el.isConnected) {
            return;
        }

        el.src = "./Gemini_Generated_Image_lp9w08lp9w08lp9w-removebg-preview.png";
        el.draggable = false;

        el.style.width = PLAYER_SIZE + "px";
        el.style.height = PLAYER_SIZE + "px";

        el.style.position = "absolute";
        el.style.left = x + "px";
        el.style.top = y + "px";
        el.style.zIndex = "99999";

        body.appendChild(el);

        if (el === stumbleguy && playerNickname) {
            playerNicknameLabel.hidden = false;
        }

        stumbleguys.push({
            el: el,
            x: x,
            y: y,
            speed: BASE_SPEED,
            controls: controls
        });
    }

    function createGuy() {
        spawnPlayer(stumbleguy, 100, 100, CONTROLS_GUY);
        btn.style.display = "none";
       
        setInterval(() => {
            positionPlayerNickname();
            console.log(stumbleguy.x, stumbleguy.y);

        }, 1000);
        
    }

console.log(stumbleguy.x, stumbleguy.y);



    function createCompanion() {
        spawnPlayer(companion, 200, 100, CONTROLS_COMPANION);

        // Same sprite for both players, so tint player 2
        companion.style.filter = "hue-rotate(150deg)";

        btn.style.display = "none";
    }


    // =========================================================
    // CREATE CONTAINER
    // =========================================================

    const container =
        document.createElement("div");


    function createContainer() {

        container.style.display = "inline";

        container.style.width = "100px";
        container.style.height = "50px";

        container.style.backgroundColor =
            "rgb(253, 72, 0)";

        container.style.position = "absolute";

        container.style.right = "250px";
        container.style.top = "100px";

        container.style.zIndex = "1";


        body.appendChild(container);


        containers.push({

            el: container,

            x: 400,

            y: 400,

            width: 100,

            height: 50

        });

    }


    // =========================================================
    // CREATE WALL
    // =========================================================

    function createLabyrinthFloor(
        top,
        left,
        height,
        width
    ) {

        const labyrinthWall =
            document.createElement("div");


        // Wall dimensions
        labyrinthWall.style.width =
            width + "px";

        labyrinthWall.style.height =
            height + "px";


        // Wall appearance
        labyrinthWall.style.backgroundImage =
            "url('./Gemini_Generated_Image_x2fcwox2fcwox2fc.jpg')";


        // Wall position
        labyrinthWall.style.position =
            "absolute";

        labyrinthWall.style.left =
            left + "px";

        labyrinthWall.style.top =
            top + "px";


        labyrinthWall.className =
            "wall";


        // Cursor
        labyrinthWall.style.cursor =
            isEditMode ? "grab" : "default";


        // Add to page
        body.appendChild(labyrinthWall);


        // Create wall object
        const wallObject = {

            el: labyrinthWall,

            x: left,

            y: top,

            width: width,

            height: height

        };


        // Save wall
        labyrinths.push(wallObject);


        // Enable dragging
        makeDraggable(labyrinthWall);


        // =====================================================
        // SELECT WALL
        // =====================================================

        labyrinthWall.addEventListener("click", (e) => {

            // Only selectable in Switch mode
            if (!isEditMode) {
                return;
            }


            e.stopPropagation();


            // Remove previous selection
            if (
                selectedWall &&
                selectedWall.el
            ) {

                selectedWall.el.style.outline =
                    "";

            }


            // Select this wall
            selectedWall =
                wallObject;


            // Highlight selected wall
            labyrinthWall.style.outline =
                "3px solid red";


            console.log(
                "Selected wall:",
                selectedWall
            );

        });


        // =====================================================
        // RIGHT CLICK DELETE
        // =====================================================

        labyrinthWall.addEventListener(
            "contextmenu",
            (e) => {

                // Only allow deleting in Switch mode
                if (!isEditMode) {
                    return;
                }


                e.preventDefault();

                e.stopPropagation();


                // If another wall was selected,
                // remove its outline
                if (
                    selectedWall &&
                    selectedWall.el
                ) {

                    selectedWall.el.style.outline =
                        "";

                }


                // Select this wall
                selectedWall =
                    wallObject;


                labyrinthWall.style.outline =
                    "3px solid red";


                console.log(
                    "Wall selected with right click."
                );

            }
        );

    }


    // =========================================================
    // SHOW / HIDE SETTINGS
    // =========================================================

    function VANISHMAGIC(displayValue) {

        console.log(
            "VANISHMAGIC:",
            displayValue
        );


        wallTopInput.style.display =
            displayValue;

        wallLeftInput.style.display =
            displayValue;

        wallHeightInput.style.display =
            displayValue;

        wallWidthInput.style.display =
            displayValue;

        wallbutton.style.display =
            displayValue;

        deleteButton.style.display =
            displayValue;

        container.style.display =
            displayValue;

        lightSbtn.style.display =
            displayValue;

    }


    // Hide controls initially
    VANISHMAGIC("none");


    // =========================================================
    // COLLISION DETECTION
    // =========================================================

    function isColliding(
        stumbleguy,
        labyrinthWall
    ) {

        const stumbleRect =
            stumbleguy.el.getBoundingClientRect();

        const labyrinthWallRect =
            labyrinthWall.el.getBoundingClientRect();


        return !(
            stumbleRect.right <
                labyrinthWallRect.left ||

            stumbleRect.left >
                labyrinthWallRect.right ||

            stumbleRect.bottom <
                labyrinthWallRect.top ||

            stumbleRect.top >
                labyrinthWallRect.bottom
        );

    }


    // =========================================================
    // KEYBOARD INPUT
    // =========================================================

    const GAME_KEYS = [
        "KeyW", "KeyA", "KeyS", "KeyD",
        "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"
    ];

    document.addEventListener("keydown", (e) => {

        // Don't steer while typing in the wall inputs
        if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
            return;
        }

        if (GAME_KEYS.includes(e.code)) {
            e.preventDefault();      // stop arrow keys scrolling the page
            keys[e.code] = true;
        }

    });

    document.addEventListener("keyup", (e) => {
        keys[e.code] = false;
    });

    // Releasing a key while the tab/window isn't focused would leave
    // it "stuck" down, so clear everything when focus is lost.
    window.addEventListener("blur", () => {
        keys = {};
    });


    // =========================================================
    // START GAME
    // =========================================================

    let wallsCreated = false;

    function createStartingWalls() {

        if (wallsCreated) {
            return;
        }

        wallsCreated = true;

        createLabyrinthFloor(200, 210, 10, 100);
        createLabyrinthFloor(140, 210, 10, 150);
        createLabyrinthFloor(140, 360, 120, 10);

    }

    // One player
    btn.addEventListener("click", () => {

        createStartingWalls();
        createGuy();
        settingsButton.style.display = "inline";
        btn.style.display = "none";
        cucumber.style.display = "none";
        mainmenuarea.style.display = "inline";
        // btntwo.style.display = "none";

    });

    // Two players
    btntwo.addEventListener("click", () => {

        createStartingWalls();
        createGuy();
        createCompanion();

        btn.style.display = "none";
        btntwo.style.display = "none";

    });

    // =========================================================
    // SWITCH MODE
    // =========================================================

    switchModeButton.addEventListener(
        "click",
        () => {

            // Toggle mode
            isEditMode =
                !isEditMode;


            // =================================================
            // EDIT MODE ON
            // =================================================

            if (isEditMode) {

                console.log(
                    "SWITCH MODE: ON"
                );


                // Show editor controls
                VANISHMAGIC(
                    "inline"
                );


                // Hide background
                if (cobblestonebricks) {

                    cobblestonebricks.style.display =
                        "none";

                }


                if (startbackground) {

                    startbackground.style.display =
                        "none";

                }


                // Enable wall editing
                labyrinths.forEach(
                    (wall) => {

                        wall.el.style.cursor =
                            "grab";

                    }
                );


                // Change button text
                switchModeButton.textContent =
                    "Exit edit mode";


            }

            // =================================================
            // EDIT MODE OFF
            // =================================================

            else {

                console.log(
                    "SWITCH MODE: OFF"
                );


                // Hide editor controls
                VANISHMAGIC(
                    "none"
                );


                // Hide background
                if (cobblestonebricks) {

                    cobblestonebricks.style.display =
                        "none";

                }


                if (startbackground) {

                    startbackground.style.display =
                        "none";

                }


                // Remove selected wall
                if (selectedWall) {

                    selectedWall.el.style.outline =
                        "";

                    selectedWall =
                        null;

                }


                // Disable wall editing
                labyrinths.forEach(
                    (wall) => {

                        wall.el.style.cursor =
                            "default";

                    }
                );


                // Correct variable name
                lightStatus = 0;


                // Change button text
                switchModeButton.textContent =
                    "Switch mode";

            }

        }
    );


    // =========================================================
    // CREATE WALL BUTTON
    // =========================================================

    wallbutton.addEventListener(
        "click",
        () => {

            const wallTop =
                parseInt(
                    wallTopInput.value,
                    10
                ) || 0;


            const wallLeft =
                parseInt(
                    wallLeftInput.value,
                    10
                ) || 0;


            const wallHeight =
                parseInt(
                    wallHeightInput.value,
                    10
                ) || 20;


            const wallWidth =
                parseInt(
                    wallWidthInput.value,
                    10
                ) || 100;


            createLabyrinthFloor(
                wallTop,
                wallLeft,
                wallHeight,
                wallWidth
            );

        }
    );


    // =========================================================
    // DELETE SELECTED WALL
    // =========================================================

    function deleteSelectedWall() {

        // -----------------------------------------------------
        // Must be in Switch mode
        // -----------------------------------------------------

        if (!isEditMode) {

            console.log(
                "You must be in Switch mode to delete walls."
            );

            return;

        }


        // -----------------------------------------------------
        // No selected wall
        // -----------------------------------------------------

        if (!selectedWall) {

            console.log(
                "No wall selected."
            );

            return;

        }


        // -----------------------------------------------------
        // Remove wall from DOM
        // -----------------------------------------------------

        if (selectedWall.el) {

            selectedWall.el.remove();

        }


        // -----------------------------------------------------
        // Remove wall from array
        // -----------------------------------------------------

        labyrinths =
            labyrinths.filter(
                (wall) =>
                    wall !== selectedWall
            );


        console.log(
            "Wall deleted successfully."
        );


        // -----------------------------------------------------
        // Clear selection
        // -----------------------------------------------------

        selectedWall =
            null;

    }


    // =========================================================
    // DELETE BUTTON
    // =========================================================

    deleteButton.addEventListener(
        "click",
        () => {

            deleteSelectedWall();

        }
    );


    // =========================================================
    // CLICK EMPTY SPACE = DESELECT WALL
    // =========================================================

    document.addEventListener(
        "click",
        (e) => {

            if (!isEditMode) {
                return;
            }


            // Don't deselect when clicking controls
            if (
                e.target === deleteButton ||
                e.target === wallbutton ||
                e.target === switchModeButton ||
                e.target === settingsButton
            ) {
                return;
            }


            // Don't deselect when clicking a wall
            if (
                e.target.classList &&
                e.target.classList.contains("wall")
            ) {
                return;
            }


            // Remove selection
            if (
                selectedWall &&
                selectedWall.el
            ) {

                selectedWall.el.style.outline =
                    "";

            }


            selectedWall =
                null;

        }
    );


    // =========================================================
    // GAME ENGINE
    // =========================================================

    // Darkness with one "light hole" per player
    function updateLight() {

        if (lightStatus === 1 || stumbleguys.length === 0) {

            labirynth.style.background = "transparent";
            labirynth.style.webkitMaskImage = "none";
            labirynth.style.maskImage = "none";

            return;
        }

        const rect = labirynth.getBoundingClientRect();

        const holes = stumbleguys.map((player) => {

            const cx = player.x - rect.left + PLAYER_SIZE / 2;
            const cy = player.y - rect.top + PLAYER_SIZE / 2;

            return `radial-gradient(circle 120px at ${cx}px ${cy}px, transparent 0%, #000 100%)`;

        }).join(",");

        labirynth.style.background = "rgb(0, 0, 0)";

        // intersect = the dark layer only remains where EVERY mask is
        // opaque, i.e. outside all of the holes
        labirynth.style.webkitMaskComposite = "source-in";
        labirynth.style.maskComposite = "intersect";
        labirynth.style.webkitMaskImage = holes;
        labirynth.style.maskImage = holes;
    }

    let lastTime = null;

    function update(now) {

        // Keep speed the same on 60 Hz / 144 Hz screens
        const frameScale = lastTime === null
            ? 1
            : Math.min((now - lastTime) / (1000 / 60), 3);

        lastTime = now;

        stumbleguys.forEach((player) => {

            movement(player, frameScale);

            player.el.style.left = player.x + "px";
            player.el.style.top = player.y + "px";

            if (player.el === stumbleguy) {
                positionPlayerNickname();
            }

        });

        updateLight();

        requestAnimationFrame(update);

    }


    // =========================================================
    // START GAME LOOP
    // =========================================================

    requestAnimationFrame(
        update
    );
});
