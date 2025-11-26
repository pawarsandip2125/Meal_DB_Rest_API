import React, { useState, useEffect, useCallback } from 'react';
import { Search, Loader2, Zap, Utensils, X, LayoutList } from 'lucide-react';

// NOTE: This component assumes the backend Node.js server is running on localhost:3001
const API_BASE_URL = 'http://localhost:3001/api/meals';

// Helper function for API calls with built-in error handling
const fetchApi = async (url) => {
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (error) {
        console.error("Fetch API error:", error);
        return { error: `Failed to load data: ${error.message}` };
    }
};

// --- Modal Component for Recipe Details ---

const DetailModal = ({ meal, onClose }) => {
    if (!meal) return null;

    // Helper to format YouTube link for embedding
    const getEmbedUrl = (url) => {
        if (!url) return null;
        try {
            const videoId = url.split('v=')[1];
            if (videoId) {
                return `https://www.youtube.com/embed/${videoId.split('&')[0]}`;
            }
        } catch (e) {
            return null;
        }
        return null;
    };

    const embedUrl = getEmbedUrl(meal.youtube);

    return (
        <div className="fixed inset-0 z-50 bg-gray-900 bg-opacity-80 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto transform transition-all duration-300">
                
                {/* Modal Header */}
                <div className="sticky top-0 p-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex justify-between items-center z-10">
                    <h2 className="text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">{meal.name}</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-full text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition duration-200 hover:bg-gray-100 dark:hover:bg-gray-700"
                        aria-label="Close"
                    >
                        <X size={24} />
                    </button>
                </div>

                {/* Modal Content */}
                <div className="p-6 space-y-8">
                    {/* Image and Meta */}
                    <div className="flex flex-col md:flex-row gap-6">
                        <div className="flex-shrink-0 w-full md:w-1/3">
                            <img
                                src={meal.thumbnail}
                                alt={meal.name}
                                className="w-full h-auto object-cover rounded-lg shadow-lg"
                                onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = "https://placehold.co/400x300/e0e0e0/333333?text=Image+Unavailable";
                                }}
                            />
                            <div className="mt-4 p-4 bg-indigo-50 dark:bg-gray-700 rounded-lg text-sm text-gray-700 dark:text-gray-300">
                                <p className="font-semibold">Category: <span className="font-normal">{meal.category}</span></p>
                                <p className="font-semibold">Cuisine: <span className="font-normal">{meal.area}</span></p>
                            </div>
                        </div>

                        {/* Ingredients List */}
                        <div className="w-full md:w-2/3">
                            <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white border-b pb-2">Ingredients</h3>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-gray-700 dark:text-gray-300">
                                {meal.ingredients.map((item, index) => (
                                    <li key={index} className="flex items-start">
                                        <Utensils size={16} className="text-indigo-500 mr-2 mt-1 flex-shrink-0" />
                                        <span className="text-sm">
                                            <span className="font-semibold">{item.measure}</span> {item.ingredient}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Instructions */}
                    <div>
                        <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white border-b pb-2">Instructions</h3>
                        <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed">
                            {meal.instructions}
                        </p>
                    </div>

                    {/* Video Embed */}
                    {embedUrl && (
                        <div>
                            <h3 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white border-b pb-2">Watch the Recipe</h3>
                            <div className="relative" style={{ paddingBottom: '56.25%' }}>
                                <iframe
                                    className="absolute top-0 left-0 w-full h-full rounded-lg shadow-xl"
                                    src={embedUrl}
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    title={`YouTube video for ${meal.name}`}
                                ></iframe>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


// --- Main App Component ---

const App = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [meals, setMeals] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [categories, setCategories] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('');
    const [selectedMeal, setSelectedMeal] = useState(null); // Meal for the detail modal
    const [loadingDetails, setLoadingDetails] = useState(false);

    // 1. Fetch Categories on Initial Load
    useEffect(() => {
        const fetchCategories = async () => {
            const result = await fetchApi(`${API_BASE_URL}/categories`);
            if (result.categories) {
                setCategories(result.categories);
            }
        };
        fetchCategories();
    }, []);

    // 2. Search/Filter Logic
    const performSearch = useCallback(async (term, category) => {
        setLoading(true);
        setError(null);
        setMeals([]);

        let url = '';
        if (term) {
            url = `${API_BASE_URL}/search?name=${encodeURIComponent(term)}`;
        } else if (category) {
            url = `${API_BASE_URL}/filter?category=${encodeURIComponent(category)}`;
        } else {
            setLoading(false);
            return;
        }

        const result = await fetchApi(url);
        setLoading(false);

        if (result.error) {
            setError(result.error);
        } else if (result.meals) {
            setMeals(result.meals);
            setError(result.meals.length === 0 ? "No recipes found matching your criteria." : null);
        }
    }, []);

    // 3. Effect for category filtering
    useEffect(() => {
        if (selectedCategory) {
            performSearch('', selectedCategory);
        }
    }, [selectedCategory, performSearch]);

    // 4. Handle Search Form Submission
    const handleSearchSubmit = (e) => {
        e.preventDefault();
        setSelectedCategory('');
        performSearch(searchTerm, '');
    };

    // 5. Handle Random Meal Request
    const handleRandomMeal = async () => {
        setLoading(true);
        setError(null);
        setMeals([]);
        setSearchTerm('');
        setSelectedCategory('');

        const result = await fetchApi(`${API_BASE_URL}/random`);
        setLoading(false);

        if (result.error) {
            setError(result.error);
        } else if (result.meal) {
            setMeals([result.meal]);
        } else {
            setError("Could not fetch a random meal. Please try again.");
        }
    };

    // 6. Fetch and Display Meal Details
    const showDetails = async (mealId) => {
        setLoadingDetails(true);
        const result = await fetchApi(`${API_BASE_URL}/details?id=${mealId}`);
        setLoadingDetails(false);

        if (result.error) {
            setError(result.error); // Display error on the main page
        } else if (result.meal) {
            setSelectedMeal(result.meal);
        }
    };

    // --- Utility Components ---

    const MealCard = ({ meal }) => (
        <div 
            className="bg-white dark:bg-gray-800 rounded-xl shadow-lg hover:shadow-2xl transition duration-300 transform hover:-translate-y-1 overflow-hidden cursor-pointer"
            onClick={() => showDetails(meal.idMeal || meal.id)} // Use idMeal from search/filter, or id from random
        >
            <div className="relative w-full h-40">
                <img
                    src={meal.strMealThumb}
                    alt={meal.strMeal}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                        e.target.onerror = null;
                        e.target.src = "https://placehold.co/400x160/e0e0e0/333333?text=No+Image";
                    }}
                />
            </div>
            <div className="p-4">
                <h3 className="text-xl font-semibold text-gray-800 dark:text-white truncate">
                    {meal.strMeal}
                </h3>
                {meal.strCategory && (
                    <p className="text-sm text-indigo-600 dark:text-indigo-400 mt-1">
                        {meal.strCategory}
                    </p>
                )}
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 font-sans text-gray-800 dark:text-gray-200">
            <header className="bg-white dark:bg-gray-800 shadow-md sticky top-0 z-20">
                <div className="max-w-7xl mx-auto p-4 flex flex-col sm:flex-row justify-between items-center gap-4">
                    <h1 className="text-3xl font-bold text-indigo-600 dark:text-indigo-400 flex items-center">
                        <Utensils className="mr-2" size={28} />
                        TheMealDB Explorer
                    </h1>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                        Powered by a Node.js Caching Proxy
                    </span>
                </div>
            </header>

            <main className="max-w-7xl mx-auto p-4 sm:p-8">
                
                {/* Search & Action Bar */}
                <div className="bg-white dark:bg-gray-800 p-6 rounded-2xl shadow-xl mb-8 space-y-4">
                    
                    {/* Search Form */}
                    <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-3">
                        <div className="relative flex-grow">
                            <input
                                type="text"
                                placeholder="Search meal by name (e.g., Chicken)"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full p-3 pl-10 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white"
                            />
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                        </div>
                        <button
                            type="submit"
                            className="w-full sm:w-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-md transition duration-200 disabled:opacity-50"
                            disabled={loading}
                        >
                            {loading ? <Loader2 className="animate-spin" size={20} /> : 'Search'}
                        </button>
                    </form>

                    {/* Category and Random Action */}
                    <div className="flex flex-col md:flex-row gap-3 pt-4 border-t border-gray-100 dark:border-gray-700">
                        {/* Category Dropdown */}
                        <div className="flex-grow flex items-center gap-3">
                            <LayoutList className="text-indigo-500 flex-shrink-0" size={24} />
                            <select
                                value={selectedCategory}
                                onChange={(e) => {
                                    setSelectedCategory(e.target.value);
                                    setSearchTerm(''); // Clear search on category change
                                }}
                                className="w-full p-3 border border-gray-300 dark:border-gray-700 rounded-xl focus:ring-indigo-500 focus:border-indigo-500 dark:bg-gray-700 dark:text-white appearance-none"
                            >
                                <option value="">Browse by Category</option>
                                {categories.map(cat => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </select>
                        </div>
                        
                        {/* Random Meal Button */}
                        <button
                            onClick={handleRandomMeal}
                            className="w-full md:w-auto flex items-center justify-center px-6 py-3 bg-amber-500 hover:bg-amber-600 text-white font-semibold rounded-xl shadow-md transition duration-200 disabled:opacity-50"
                            disabled={loading}
                        >
                            <Zap className="mr-2" size={20} />
                            I'm Feeling Hungry (Random Meal)
                        </button>
                    </div>

                </div>

                {/* Loading and Error States */}
                {(loading || loadingDetails) && (
                    <div className="flex justify-center items-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
                        <span className="ml-3 text-lg font-medium">
                            {loadingDetails ? 'Fetching recipe details...' : 'Searching for recipes...'}
                        </span>
                    </div>
                )}

                {error && !loading && (
                    <div className="p-4 bg-red-100 dark:bg-red-900 border border-red-400 text-red-700 dark:text-red-300 rounded-lg shadow-md text-center font-medium">
                        {error}
                    </div>
                )}

                {/* Meal Results Grid */}
                {!loading && meals.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                        {meals.map(meal => (
                            <MealCard key={meal.idMeal || meal.id} meal={meal} />
                        ))}
                    </div>
                )}
            </main>

            {/* Recipe Detail Modal */}
            <DetailModal meal={selectedMeal} onClose={() => setSelectedMeal(null)} />
        </div>
    );
};

export default App;