// ================================================================================================
// ARCHIVE PAGE — only runs when .archive-container exists on the page
// This guard prevents the archive code from crashing on boxes.html where
// none of these elements exist
// ================================================================================================
if (document.querySelector(".archive-container")) {

    // grabs every draggable image on the archive page
    const images = document.querySelectorAll(".image-wrapper");

    let topZ = 10;        
    let activeDrag = null; // which image is currently being dragged (null = none)
    let offsetX = 0;       // distance between mouse and image's left edge when drag starts
    let offsetY = 0;       // distance between mouse and image's top edge when drag starts
    let moved = false;     // tracks whether the mouse actually moved during a click
                           // prevents a drag from also triggering a click (expand)


    //////////-------------------  MODAL INFO PANEL -------------------/////////////////////////

    // grab the info panel elements from the DOM
    const modalInfo  = document.getElementById("modalInfo");
    const modalTitle = document.getElementById("modalTitle");
    const modalDate  = document.getElementById("modalDate");
    const modalDesc  = document.getElementById("modalDesc");

    // fills the info panel with data from the clicked image's data- attributes
    // e.g. data-title="My Photo" data-date="2023" data-desc="A description"
    function showModalInfo(wrapper) {
        modalTitle.textContent = wrapper.dataset.title || ""; // || "" means "use empty string if no value"
        modalDate.textContent  = wrapper.dataset.date  || "";
        modalDesc.textContent  = wrapper.dataset.desc  || "";
        modalInfo.classList.add("visible"); // CSS fade-in via opacity transition
    }
     
    // hides the info panel and clears its text after the fade-out finishes
    function hideModalInfo() {
        modalInfo.classList.remove("visible");
        // wait 300ms (matching the CSS transition duration) before clearing text
        // so the text doesn't vanish before the fade animation completes
        setTimeout(() => {
            modalTitle.textContent = "";
            modalDate.textContent  = "";
            modalDesc.textContent  = "";
        }, 300);
    }

    const overlay          = document.getElementById("overlay");          // the dim background
    const archiveContainer = document.querySelector(".archive-container"); // the image canvas
    let movedWrapper        = null; // remembers which image was moved into <body> for the modal
    let originalParent      = null; // remembers where the image came from so we can return it
    let originalNextSibling = null; // remembers its exact position in the DOM


    // loop over every image and attach drag + click behaviour
    images.forEach(wrapper => {

        // MOUSEDOWN — fires the moment the mouse button is pressed on an image
        wrapper.addEventListener("mousedown", function (e) {
            moved = false;               // reset moved flag for this interaction
            topZ++;                      // increment global z counter
            wrapper.style.zIndex = topZ; // bring this image above all others
            activeDrag = wrapper;        // mark this image as the one being dragged
            // record how far the mouse is from the image's top-left corner
            // so the image doesn't jump to center itself on the cursor
            offsetX = e.clientX - wrapper.offsetLeft;
            offsetY = e.clientY - wrapper.offsetTop;
            e.preventDefault(); // stops text selection while dragging
        });

        // CLICK — fires after mousedown + mouseup without significant movement
        wrapper.addEventListener("click", function () {
            if (moved) return; // if the mouse moved during click, it was a drag — ignore

            // collapse any other expanded image before opening this one
            images.forEach(img => {
                if (img !== wrapper) img.classList.remove("expanded");
            });

            // reset position so the expanded modal always opens centered
            wrapper.style.left = "";
            wrapper.style.top  = "";

            // toggle expanded class — adds it if not there, removes if it is
            wrapper.classList.toggle("expanded");

            if (wrapper.classList.contains("expanded")) {
                topZ++;
                wrapper.style.zIndex = topZ;
                overlay.classList.add("active");              // show dim background
                archiveContainer.classList.add("blurred");    // blur the image canvas
                document.body.classList.add("modal-open");    // lock background scroll

                // save where this image lives in the DOM before moving it
                // so we can put it back exactly when the modal closes
                originalParent      = wrapper.parentNode;
                originalNextSibling = wrapper.nextSibling;

                // move the image out of archive-container and into <body>
                // this is necessary because archive-container has a blur filter —
                // if the image stayed inside it, the modal would also be blurred
                document.body.appendChild(wrapper);
                movedWrapper = wrapper;
                showModalInfo(wrapper); // populate and show the info panel

            } else {
                // closing the modal
                overlay.classList.remove("active");
                archiveContainer.classList.remove("blurred");
                document.body.classList.remove("modal-open"); // unlock scroll
                returnWrapper();   // put the image back where it came from
                hideModalInfo();   // fade out and clear the info panel
            }

            activeDrag = null; // clear drag state after click is handled
        });
    });

    // puts the expanded image back in its original position in the DOM
    function returnWrapper() {
        if (movedWrapper && originalParent) {
            // insertBefore(item, null) is the same as appendChild —
            // handles the case where the image was the last child
            originalParent.insertBefore(movedWrapper, originalNextSibling);
        }
        // clear all the saved references
        movedWrapper        = null;
        originalParent      = null;
        originalNextSibling = null;
    }

    // MOUSEMOVE — fires constantly while the mouse moves anywhere on the page
    document.addEventListener("mousemove", function (e) {
        if (!activeDrag) return; // nothing is being dragged — do nothing
        moved = true;            // flag that actual movement happened
        // move the image to follow the cursor, adjusted by the original offset
        // so it moves relative to where you grabbed it, not from its corner
        activeDrag.style.left = (e.clientX - offsetX) + "px";
        activeDrag.style.top  = (e.clientY - offsetY) + "px";
    });

    // MOUSEUP — fires when the mouse button is released anywhere on the page
    document.addEventListener("mouseup", function () {
        activeDrag = null; // stop dragging
    });

    // HOME EYE — clicking the eye icon navigates back to the boxes page
    const resetEye = document.getElementById("resetEye"); 
    resetEye.addEventListener("click", function () {      
        window.location.href = "boxes.html";
    });

    // CLICK OUTSIDE TO CLOSE — listens for any click anywhere on the document
    document.addEventListener("click", function (e) {
        const expanded = document.querySelector(".image-wrapper.expanded");
        if (!expanded) return; // nothing is expanded — do nothing

        // check if the click landed inside the expanded image itself
        const clickedInsideImage = e.target.closest(".image-wrapper");
        if (clickedInsideImage === expanded) return; // clicked inside — keep it open

        // clicked outside — close the modal
        expanded.style.left = expanded.dataset.savedLeft || "";
        expanded.style.top  = expanded.dataset.savedTop  || "";
        expanded.classList.remove("expanded");
        overlay.classList.remove("active");
        archiveContainer.classList.remove("blurred");
        document.body.classList.remove("modal-open");
        returnWrapper();
        hideModalInfo();
    });

    // clicking the dim overlay background also closes the modal
    overlay.addEventListener("click", function () {
        const expanded = document.querySelector(".image-wrapper.expanded");
        if (!expanded) return;
        expanded.classList.remove("expanded");
        overlay.classList.remove("active");
        archiveContainer.classList.remove("blurred");
        document.body.classList.remove("modal-open");
        returnWrapper();
        hideModalInfo();
    });

} // end archive guard


// ================================================================================================
// BOXES PAGE — only runs when #createBoxBtn exists on the page
// This guard prevents the boxes code from crashing on archive pages where
// none of these elements exist
// ================================================================================================
if (document.getElementById("createBoxBtn")) {

    ///////////////////---- BOX ZOOM -------------------////////////////////////

    const boxes       = document.querySelectorAll('.box');
    const zoomOverlay = document.getElementById('zoomOverlay');

    boxes.forEach(box => {
        box.addEventListener('click', function () {
            const destination = this.dataset.href; // the page to navigate to e.g. "archive-fragments.html"

            // scroll boxes have no data-href — skip the zoom for those
            if (!destination) return;

            // get the box's position and size on screen
            const rect    = this.getBoundingClientRect();
            // calculate the center point of the clicked box
            const centerX = rect.left + rect.width  / 2;
            const centerY = rect.top  + rect.height / 2;

            // set the zoom origin to the box's center so it erupts from that exact spot
            zoomOverlay.style.transformOrigin = `${centerX}px ${centerY}px`;
            zoomOverlay.classList.add('zooming'); // triggers the CSS scale animation

            // wait for the animation to fully finish before navigating
            // { once: true } means this listener removes itself after firing once
            // so it doesn't stack up if you click multiple boxes
            zoomOverlay.addEventListener('animationend', () => {
                window.location.href = destination;
            }, { once: true });
        });
    });

    // scroll boxes — clicking smoothly scrolls down to their content section
    const scrollBoxes = document.querySelectorAll('.box--scroll');
    scrollBoxes.forEach(box => {
        box.addEventListener('click', function () {
            const targetId = this.dataset.target; // e.g. "fragments-section"
            // find the section with that id and scroll to it smoothly
            document.getElementById(targetId).scrollIntoView({ behavior: 'smooth' });
        });
    });

    ///////////////////---- ABOUT PANEL -------------------//////////////////////

    const aboutBtn        = document.getElementById('aboutBtn');
    const aboutPanel      = document.getElementById('aboutPanel');
    const aboutPanelClose = document.getElementById('aboutPanelClose');
    const aboutOverlay    = document.getElementById('aboutOverlay');

    function openPanel() {
        aboutPanel.classList.add('open');    // slides panel in via CSS transform
        aboutOverlay.classList.add('active'); // shows dim background
    }

    function closePanel() {
        aboutPanel.classList.remove('open');
        aboutOverlay.classList.remove('active');
    }

    aboutBtn.addEventListener('click', openPanel);
    aboutPanelClose.addEventListener('click', closePanel);
    aboutOverlay.addEventListener('click', closePanel); // clicking the dim bg also closes

    ///////////////////---- SECTION LABEL -------------------//////////////////////

    const sectionLabel = document.getElementById('sectionLabel');

    if (sectionLabel) {
        // the text to show for each section — keyed by the section's HTML id
        const sectionLabels = {
            'fragments-section': 'Fragments\nYour text here',
            'words-section':     'Words of Affirmation\nYour text here',
            'photos-section':    'Photos\nYour text here'
        };

        const scrollSections = document.querySelectorAll('.scroll-section');

        // IntersectionObserver watches elements and fires a callback whenever they
        // enter or leave the visible area of the screen (the viewport)
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) { // this section has entered the viewport
                    // replace \n with <br> so the text breaks onto a new line in HTML
                    sectionLabel.innerHTML = sectionLabels[entry.target.id].replace(/\n/g, '<br>');
                    sectionLabel.classList.add('visible'); // fade in
                }
            });

            // check if ANY section is still visible on screen
            // [...scrollSections] converts the NodeList to an array so .some() works
            const anyVisible = [...scrollSections].some(s => {
                const rect = s.getBoundingClientRect();
                // a section is visible if its top is above the bottom of the screen
                // AND its bottom is below the top of the screen
                return rect.top < window.innerHeight && rect.bottom > 0;
            });
            if (!anyVisible) sectionLabel.classList.remove('visible'); // fade out

        }, { threshold: 0.1 }); // 0.1 = fires when 10% of the section is visible

        // start watching each section
        scrollSections.forEach(s => sectionObserver.observe(s));
    }

    ///////////////////---- CREATE YOUR OWN BOX -------------------//////////////////////

    const createBoxBtn     = document.getElementById('createBoxBtn');
    const createBoxModal   = document.getElementById('createBoxModal');
    const createBoxOverlay = document.getElementById('createBoxOverlay');
    const createBoxClose   = document.getElementById('createBoxClose');
    const userBoxesGrid    = document.getElementById('userBoxesGrid');
    const userBoxesEmpty   = document.getElementById('userBoxesEmpty');

    let selectedBox  = null; // stores which box drawing was picked ("1", "2", or "3")
    let uploadedImgs = [];   // stores uploaded images as base64 strings


    function openCreateModal() {
        createBoxModal.classList.add('active');   // CSS makes it visible + scales in
        createBoxOverlay.classList.add('active'); // show dim background
        goToStep(1);                              // always start at step 1
    }

    // resets everything so the modal is clean next time it opens
    function closeCreateModal() {
        createBoxModal.classList.remove('active');
        createBoxOverlay.classList.remove('active');
        selectedBox  = null;
        uploadedImgs = [];
        document.getElementById('boxNameInput').value = '';       // clear the name field
        document.getElementById('uploadPreviews').innerHTML = ''; // remove image thumbnails
        document.querySelectorAll('.box-option').forEach(o => o.classList.remove('selected')); // deselect boxes
    }

    createBoxBtn.addEventListener('click', openCreateModal);
    createBoxClose.addEventListener('click', closeCreateModal);
    createBoxOverlay.addEventListener('click', closeCreateModal); // clicking dim bg closes modal

    // hides all steps then shows only the requested one
    // this is how the 3-step flow works — only one panel visible at a time
    function goToStep(n) {
        document.querySelectorAll('.modal-step').forEach(s => s.classList.add('hidden'));
        document.getElementById('step' + n).classList.remove('hidden');
    }

    // STEP 1: user picks a box drawing
    document.querySelectorAll('.box-option').forEach(option => {
        option.addEventListener('click', function () {
            // remove selected state from all options first
            document.querySelectorAll('.box-option').forEach(o => o.classList.remove('selected'));
            this.classList.add('selected');         // highlight the clicked one
            selectedBox = this.dataset.box;         // save which box was chosen
            setTimeout(() => goToStep(2), 300);     // wait 300ms then go to step 2
                                                    // the delay lets the user see their selection
        });
    });

    // STEP 2: user types a name for their box
    document.getElementById('toStep3').addEventListener('click', () => {
        const name = document.getElementById('boxNameInput').value.trim(); // .trim() removes whitespace
        if (!name) {
            document.getElementById('boxNameInput').focus(); // highlight the empty field
            return; // stop here if no name was entered
        }
        goToStep(3);
    });

    // STEP 3: user uploads images
    document.getElementById('imageUpload').addEventListener('change', function () {
        const files = Array.from(this.files);

        files.forEach(file => {
            const reader = new FileReader();

            reader.onload = (e) => {
                uploadedImgs.push(e.target.result); // save image as base64 string

                const thumb = document.createElement('img'); // preview thumbnail
                thumb.src = e.target.result;
                thumb.className = 'memory-thumb';
                document.getElementById('uploadPreviews').appendChild(thumb);
            };

            reader.readAsDataURL(file);
        });
    });

    // SAVE — builds the box object and stores it
    document.getElementById('saveBox').addEventListener('click', () => {
        const name = document.getElementById('boxNameInput').value.trim();
        if (!selectedBox || !name) return; // don't save if either is missing

        const boxData = {
            id:     Date.now(),   // Date.now() returns milliseconds since 1970 — always unique
            box:    selectedBox,  // "1", "2", or "3" — which drawing to use
            name:   name,         // the label the user typed
            images: uploadedImgs  // array of base64 image strings
        };

        // localStorage is a key-value store in the browser that persists across page refreshes
        // we read the existing array, push the new box onto it, then write it back
        const existing = JSON.parse(localStorage.getItem('userBoxes') || '[]');

        // JSON.parse converts the stored text string back into a JS array
        // || '[]' means "use an empty array if nothing is stored yet"
        existing.push(boxData);

        // JSON.stringify converts the JS array back to a text string for storage
        localStorage.setItem('userBoxes', JSON.stringify(existing));

        renderUserBox(boxData); // immediately show the new box on the page
        closeCreateModal();
    });

    // builds and inserts a box card into the "Your Boxes" grid
    function renderUserBox(data) {
        userBoxesEmpty.style.display = 'none'; // hide the "no boxes yet" placeholder

        const box = document.createElement('div'); // create a new <div> in memory
        box.className = 'user-box';

        const previews = data.images.map(img =>
            `<img src="${img}" class="memory-thumb">`
        ).join('');

        // template literal (backtick string) lets us write HTML with variables inside ${}
        box.innerHTML = `
            <div class="user-box-images">
                <img src="boxes/box${data.box}-closed.png" class="user-box-closed" alt="closed">
                <img src="boxes/box${data.box}-open.png"   class="user-box-open"   alt="open">
            </div>

            <div class="user-box-content hidden">
                ${previews}
            </div>

            <span class="user-box-label">${data.name}</span>
        `;

        box.addEventListener('click', function () {
            box.querySelector('.user-box-content').classList.toggle('hidden');
            box.querySelector('.user-box-open').classList.toggle('visible');
        });

        userBoxesGrid.appendChild(box); // add the new element to the page
    }

    // runs on page load — reads localStorage and re-renders any previously saved boxes
    // this is what makes the boxes survive a page refresh
    function loadSavedBoxes() {
        const saved = JSON.parse(localStorage.getItem('userBoxes') || '[]');
        saved.forEach(renderUserBox); // render each saved box
    }

    loadSavedBoxes(); // call immediately when the page loads
  }