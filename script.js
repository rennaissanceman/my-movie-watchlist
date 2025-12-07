// === KONFIGURACJA LOCALSTORAGE ===
const STORAGE_KEY = "myMovieDbMovies";

// === DANE STARTOWE (fallback, gdy localStorage puste) ===
const initialMovies = [
    { title: "The Matrix", year: 1999, actors: "Keanu Reeves, Laurence Fishburne" },
    { title: "Indiana Jones", year: 1989, actors: "Harrison Ford, Sean Connery" },
    { title: "Casino Royal", year: 2006, actors: "Daniel Craig, Eva Green" }
];

let movies = [];
let editingIndex = null;  // null => tryb dodawania; number => edycja konkretnego filmu

// === DOM ELEMENTY ===
const movieListEl      = document.getElementById("movieList");
const deleteSelectedBtn = document.getElementById("deleteSelectedBtn");

const addMovieForm     = document.getElementById("addMovieForm");
const titleInput       = document.getElementById("titleInput");
const yearInput        = document.getElementById("yearInput");
const actorsInput      = document.getElementById("actorsInput");

const submitBtn        = document.getElementById("submitBtn");
const cancelEditBtn    = document.getElementById("cancelEditBtn");
const formTitleEl      = document.getElementById("formTitle");
const editBadgeEl      = document.getElementById("editBadge");

// === LOCALSTORAGE – POMOCNICZE ===
function loadMoviesFromStorage() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            movies = [...initialMovies];
            return;
        }
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            movies = parsed;
        } else {
            movies = [...initialMovies];
        }
    } catch (err) {
        console.error("Failed to load movies from storage:", err);
        movies = [...initialMovies];
    }
}

function saveMoviesToStorage() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(movies));
    } catch (err) {
        console.error("Failed to save movies:", err);
    }
}

// === RENDEROWANIE LISTY FILMÓW ===
function renderMovies() {
    movieListEl.innerHTML = "";

    movies.forEach((movie, index) => {
        const li = document.createElement("li");
        li.className = "movie-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "movie-select";
        checkbox.dataset.index = index;

        const infoDiv = document.createElement("div");
        infoDiv.className = "movie-info";

        const titleRow = document.createElement("div");
        titleRow.className = "movie-title-row";

        const titleSpan = document.createElement("span");
        titleSpan.className = "movie-title";
        titleSpan.textContent = movie.title;

        const yearSpan = document.createElement("span");
        yearSpan.className = "movie-year";
        yearSpan.textContent = movie.year || "—";

        titleRow.appendChild(titleSpan);
        titleRow.appendChild(yearSpan);

        const actorsDiv = document.createElement("div");
        actorsDiv.className = "movie-actors";
        actorsDiv.textContent = movie.actors || "";

        infoDiv.appendChild(titleRow);
        infoDiv.appendChild(actorsDiv);

        const actionsDiv = document.createElement("div");
        actionsDiv.className = "movie-actions";

        const editBtn = document.createElement("button");
        editBtn.className = "icon-btn edit";
        editBtn.dataset.index = index;
        editBtn.dataset.role = "edit";
        editBtn.title = "Edit movie";
        editBtn.textContent = "✏️";

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "icon-btn delete";
        deleteBtn.dataset.index = index;
        deleteBtn.dataset.role = "delete";
        deleteBtn.title = "Delete movie";
        deleteBtn.textContent = "🗑️";

        actionsDiv.appendChild(editBtn);
        actionsDiv.appendChild(deleteBtn);

        li.appendChild(checkbox);
        li.appendChild(infoDiv);
        li.appendChild(actionsDiv);

        movieListEl.appendChild(li);
    });
}

// === TRYB DODAWANIA / EDYCJI ===
function enterAddMode() {
    editingIndex = null;
    formTitleEl.textContent = "Add movie";
    submitBtn.value = "Add movie";
    cancelEditBtn.style.display = "none";
    editBadgeEl.style.display = "none";

    titleInput.value = "";
    yearInput.value = "";
    actorsInput.value = "";
}

function enterEditMode(index) {
    editingIndex = index;
    const movie = movies[index];
    if (!movie) return;

    formTitleEl.textContent = "Edit movie";
    submitBtn.value = "Save changes";
    cancelEditBtn.style.display = "inline-block";
    editBadgeEl.style.display = "inline";

    titleInput.value = movie.title || "";
    yearInput.value = movie.year || "";
    actorsInput.value = movie.actors || "";

    titleInput.focus();
}

// === ZDARZENIA: LISTA FILMÓW (delegacja) ===
movieListEl.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const role = target.dataset.role;
    const index = target.dataset.index;
    if (index === undefined) return;

    const idx = Number(index);

    if (role === "delete") {
        // Usuń pojedynczy film (ikona kosza)
        const movieTitle = movies[idx]?.title ?? "movie";
        if (confirm(`Delete "${movieTitle}"?`)) {
            movies.splice(idx, 1);
            saveMoviesToStorage();
            renderMovies();

            // Jeśli usuwaliśmy film właśnie edytowany – wyjdź z trybu edycji
            if (editingIndex === idx) {
                enterAddMode();
            }
        }
    } else if (role === "edit") {
        // Wejście w tryb edycji
        enterEditMode(idx);
    }
});

// === ZDARZENIE: USUWANIE ZAZNACZONYCH ===
deleteSelectedBtn.addEventListener("click", () => {
    const checkboxes = movieListEl.querySelectorAll("input.movie-select");
    const toDeleteIndexes = [];

    checkboxes.forEach(cb => {
        if (cb.checked) {
            toDeleteIndexes.push(Number(cb.dataset.index));
        }
    });

    if (toDeleteIndexes.length === 0) {
        alert("No movies selected.");
        return;
    }

    if (!confirm(`Delete ${toDeleteIndexes.length} selected movie(s)?`)) {
        return;
    }

    // Usuwamy filmy o tych indeksach
    movies = movies.filter((_, idx) => !toDeleteIndexes.includes(idx));
    saveMoviesToStorage();
    renderMovies();

    // Wyjście z trybu edycji, jeśli dotyczył usuniętego filmu
    if (editingIndex !== null && toDeleteIndexes.includes(editingIndex)) {
        enterAddMode();
    }
});

// === ZDARZENIE: SUBMIT FORMULARZA (DODAJ / ZAPISZ EDYCJĘ) ===
addMovieForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const year = yearInput.value.trim();
    const actors = actorsInput.value.trim();

    if (title === "") {
        alert("Title cannot be empty.");
        titleInput.focus();
        return;
    }

    const payload = {
        title,
        year: year || "—",
        actors: actors || ""
    };

    if (editingIndex === null) {
        // Tryb dodawania
        movies.push(payload);
        alert(`Movie added: ${title}`);
    } else {
        // Tryb edycji
        movies[editingIndex] = payload;
        alert(`Movie updated: ${title}`);
    }

    saveMoviesToStorage();
    renderMovies();
    enterAddMode();
});

// === ZDARZENIE: ANULUJ EDYCJĘ ===
cancelEditBtn.addEventListener("click", () => {
    enterAddMode();
});

// === START APLIKACJI ===
loadMoviesFromStorage();
renderMovies();
enterAddMode();
