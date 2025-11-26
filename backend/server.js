/**
 * TheMealDB Explorer - Backend Web Service (Fixed Version)
 */

const express = require('express');
const cors = require('cors');

// Node 18+ already has fetch available globally
// ❌ REMOVE: const fetch = require('node-fetch');

const app = express();
const PORT = 3001;

const MEALDB_API_KEY = '1';
const MEALDB_BASE_URL = `https://www.themealdb.com/api/json/v1/${MEALDB_API_KEY}`;

// Cache
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_SIZE = 50;

// Check if stale
const isCacheStale = (timestamp) =>
    (Date.now() - timestamp) > CACHE_TTL_MS;

// Get cache
const getCache = (key) => {
    const entry = cache.get(key);
    if (!entry) return null;

    if (isCacheStale(entry.timestamp)) {
        cache.delete(key);
        return null;
    }

    entry.timestamp = Date.now();
    return entry.data;
};

// Set cache
const setCache = (key, data) => {
    if (cache.size >= MAX_CACHE_SIZE) {
        const oldestKey = cache.keys().next().value;
        cache.delete(oldestKey);
    }

    cache.set(key, { data, timestamp: Date.now() });
};

// Fetch + Cache
const fetchAndCache = async (endpoint) => {
    const url = `${MEALDB_BASE_URL}/${endpoint}`;

    const cached = getCache(url);
    if (cached) return cached;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`MealDB failed: ${response.statusText}`);
        }

        const data = await response.json();
        setCache(url, data);
        return data;
    } catch (err) {
        console.error("FETCH FAILED:", err);
        throw new Error("Failed to fetch data from external API.");
    }
};

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

// SEARCH
app.get("/api/meals/search", async (req, res) => {
    const name = req.query.name;
    if (!name) return res.status(400).json({ error: "Search term required" });

    try {
        const result = await fetchAndCache(`search.php?s=${encodeURIComponent(name)}`);
        res.json({ meals: result.meals || [] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DETAILS
app.get("/api/meals/details", async (req, res) => {
    const id = req.query.id;
    if (!id) return res.status(400).json({ error: "Meal ID required" });

    try {
        const result = await fetchAndCache(`lookup.php?i=${id}`);
        const meal = result.meals ? result.meals[0] : null;

        if (!meal) return res.status(404).json({ error: "Meal not found" });

        let detailed = {
            id: meal.idMeal,
            name: meal.strMeal,
            category: meal.strCategory,
            area: meal.strArea,
            instructions: meal.strInstructions,
            thumbnail: meal.strMealThumb,
            youtube: meal.strYoutube,
            ingredients: []
        };

        for (let i = 1; i <= 20; i++) {
            const ing = meal[`strIngredient${i}`];
            const meas = meal[`strMeasure${i}`];
            if (ing && ing.trim()) {
                detailed.ingredients.push({ ingredient: ing, measure: meas || "" });
            }
        }

        res.json({ meal: detailed });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// CATEGORY LIST
app.get("/api/meals/categories", async (req, res) => {
    try {
        const result = await fetchAndCache("list.php?c=list");
        const categories = result.meals?.map(c => c.strCategory) || [];
        res.json({ categories });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// FILTER BY CATEGORY
app.get("/api/meals/filter", async (req, res) => {
    const category = req.query.category;
    if (!category) return res.status(400).json({ error: "Category required" });

    try {
        const result = await fetchAndCache(`filter.php?c=${encodeURIComponent(category)}`);
        res.json({ meals: result.meals || [] });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// RANDOM
app.get("/api/meals/random", async (req, res) => {
    try {
        const result = await fetchAndCache("random.php");
        res.json({ meal: result.meals ? result.meals[0] : null });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// FALLBACK
app.use((req, res) => {
    res.status(404).json({
        error: "Not Found",
        message: `Path ${req.path} not found`
    });
});

// START SERVER
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
