
const { useState, useEffect, useCallback, useMemo, useRef } = React;
class AppErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: '' };
    }
    static getDerivedStateFromError(error) {
        return { hasError: true, errorMessage: error?.message || 'Unexpected UI error' };
    }
    componentDidCatch(error, info) {
        console.error('BJainRx ErrorBoundary caught:', error, info);
    }
    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-100 p-6 text-center">
                    <div className="max-w-md bg-white p-6 rounded-2xl shadow border border-slate-200 space-y-3">
                        <h2 className="text-base font-extrabold text-slate-900">Something went wrong</h2>
                        <p className="text-xs text-slate-600">{this.state.errorMessage}</p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 rounded-lg bg-[#00A884] text-white text-xs font-bold cursor-pointer">
                            Reload Page
                        </button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}

// ============================================================================
// ULTRA-SMOOTH 60FPS PHYSICS SCROLL & 3D ENGINE (BROWSER-INDEPENDENT)
// ============================================================================
window.smoothScrollToY = function (targetY, duration = 750) {
    const startY = window.pageYOffset || document.documentElement.scrollTop || 0;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) return;

    let startTime = null;

    // Ease-in-out cubic curve (silky acceleration & deceleration)
    const easeInOutCubic = (t) => t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;

    function animationStep(currentTime) {
        if (!startTime) startTime = currentTime;
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeInOutCubic(progress);

        window.scrollTo(0, startY + distance * eased);

        if (elapsed < duration) {
            requestAnimationFrame(animationStep);
        }
    }

    requestAnimationFrame(animationStep);
};

(function injectSmoothAnd3DEngine() {
    if (document.getElementById('bjain-3d-smooth-styles')) return;
    const style = document.createElement('style');
    style.id = 'bjain-3d-smooth-styles';
    style.innerHTML = `
        html {
            scroll-padding-top: 88px;
        }
        body {
            -webkit-font-smoothing: antialiased;
            overscroll-behavior-y: none;
        }
        /* 3D Perspective & Realistic Hardcover Book Model */
        .perspective-1200 {
            perspective: 1200px;
        }
        .book-3d-stage {
            transform-style: preserve-3d;
            transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
            will-change: transform;
        }
        .book-3d-spine {
            position: absolute;
            top: 2px;
            bottom: 2px;
            left: -14px;
            width: 16px;
            background: linear-gradient(90deg, #06101e 0%, #1e3a5f 50%, #0d233a 100%);
            transform: rotateY(-80deg);
            transform-origin: right center;
            border-radius: 3px 0 0 3px;
            box-shadow: inset 0 0 6px rgba(0,0,0,0.8);
        }
        .book-3d-pages {
            position: absolute;
            top: 4px;
            bottom: 4px;
            right: -10px;
            width: 12px;
            background: repeating-linear-gradient(
                90deg,
                #f8fafc 0px,
                #e2e8f0 1px,
                #ffffff 2px
            );
            transform: rotateY(75deg);
            transform-origin: left center;
            border-radius: 0 2px 2px 0;
            box-shadow: 2px 0 8px rgba(0,0,0,0.35);
        }
        @keyframes float3dSlow {
            0%, 100% { transform: translateY(0px) rotateY(-12deg) rotateX(4deg); }
            50% { transform: translateY(-10px) rotateY(-6deg) rotateX(2deg); }
        }
        .animate-book-3d-float {
            animation: float3dSlow 5s ease-in-out infinite;
        }
        .card-3d-hover {
            transition: transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease;
            transform-style: preserve-3d;
            will-change: transform;
        }
        .card-3d-hover:hover {
            transform: translateY(-8px) rotateX(2deg) rotateY(-2deg);
            box-shadow: 0 22px 40px -12px rgba(11, 19, 37, 0.22);
        }

        /* ================================================================
           UNIQUE 3D HERO BANNER CAROUSEL & DEPTH ENGINE (10 BANNERS)
           ================================================================ */
        .hero-3d-stage {
            perspective: 1600px;
            transform-style: preserve-3d;
        }
        .hero-banner-3d-card {
            transform-style: preserve-3d;
            transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
            will-change: transform, opacity;
        }
        .hero-3d-layer-back {
            transform: translateZ(-35px) scale(0.96);
        }
        .hero-3d-layer-mid {
            transform: translateZ(18px);
        }
        .hero-3d-layer-front {
            transform: translateZ(42px);
        }
        @keyframes bannerProgressFill {
            from { width: 0%; }
            to { width: 100%; }
        }
        .banner-progress-bar {
            animation: bannerProgressFill 4.5s linear forwards;
        }
        .banner-progress-paused {
            animation-play-state: paused !important;
        }
       /* ================================================================
   BALANCED HOMEOPATHY BOOK LIBRARY THEME & 10-BANNER AUTO CAROUSEL
   ================================================================ */
.homeo-lib-shell {
    background-color: #FAF7F2;
    color: #1E293B;
}
.homeo-lib-surface {
    background-color: #FFFFFF;
    border-color: #E5DEC9;
}
.homeo-lib-accent-btn {
    background-color: #1B5E4B;
    color: #FFFFFF;
}
.homeo-lib-accent-btn:hover {
    background-color: #144839;
}
.homeo-lib-gold-badge {
    background-color: #FDF6E7;
    color: #9A6518;
    border-color: #E8CFA0;
}
@keyframes homeoBannerFill {
    from { width: 0%; }
    to { width: 100%; }
}
.homeo-banner-progress {
    animation: homeoBannerFill 4.2s linear forwards;
}
.homeo-banner-paused {
    animation-play-state: paused !important;
}
.no-scrollbar {
    -ms-overflow-style: none;      /* IE & Edge */
    scrollbar-width: none;         /* Firefox */
}
.no-scrollbar::-webkit-scrollbar {
    display: none;                 /* Chrome, Safari, Edge */
    width: 0;
    height: 0;
}
    `;
    document.head.appendChild(style);
})();

// ============================================================================
// 1. INDUSTRY-STANDARD API CLIENT & GLOBAL FETCH INTERCEPTOR (LOCAL + SERVER)
// ============================================================================
(function () {
    const originalFetch = window.fetch;
    const apiCache = new Map();
    const inFlightRequests = new Map();
    const CACHE_TTL_MS = 60 * 1000; 

    
    const getBaseUrl = () => {
        if (window.__APP_BASE_URL__) return window.__APP_BASE_URL__.replace(/\/$/, '');
        return window.location.origin;
    };

    const resolveApiUrl = (inputUrl) => {
        if (typeof inputUrl !== 'string') return inputUrl;
        if (/^https?:\/\//i.test(inputUrl)) return inputUrl;
        const cleanPath = inputUrl.startsWith('/') ? inputUrl : `/${inputUrl}`;
        return `${getBaseUrl()}${cleanPath}`;
    };

    
    window.safeJsonParse = async function (response) {
        if (!response) return {};
        const text = await response.text();
        if (!text || !text.trim()) return {};
        try {
            return JSON.parse(text);
        } catch (e) {
            return { message: `Server Error (${response.status}): ${response.statusText || 'Invalid Response'}` };
        }
    };

    
    window.clearApiCache = function (prefix = '') {
        if (!prefix) {
            apiCache.clear();
            return;
        }
        for (const key of apiCache.keys()) {
            if (key.includes(prefix)) apiCache.delete(key);
        }
    };

    window.fetch = async function (resource, init = {}) {
        const url = typeof resource === 'string' ? resolveApiUrl(resource) : resource;
        const method = (init.method || 'GET').toUpperCase();
        const isApiCall = typeof url === 'string' && (url.includes('/api/') || url.includes('/Reader/api/'));

        const headers = new Headers(init.headers || {});
        if (!headers.has('Accept')) {
            headers.set('Accept', 'application/json, text/plain, */*');
        }
        headers.set('X-Requested-With', 'XMLHttpRequest');

        const token = localStorage.getItem('sessionToken');
        if (token && !headers.has('Authorization')) {
            headers.set('Authorization', `Bearer ${token}`);
        }

        const finalInit = {
            ...init,
            method,
            headers,
            credentials: init.credentials || 'include'
        };

        
        const isBinary = headers.get('Accept')?.includes('application/pdf');
        const cacheKey = `${method}:${url}`;

        if (isApiCall && method === 'GET' && !isBinary && !init.noCache) {
            const cached = apiCache.get(cacheKey);
            if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
                return new Response(cached.body, {
                    status: cached.status,
                    statusText: cached.statusText,
                    headers: cached.headers
                });
            }

            if (inFlightRequests.has(cacheKey)) {
                const sharedRes = await inFlightRequests.get(cacheKey);
                return sharedRes.clone();
            }
        }

        
        if (isApiCall && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(method)) {
            window.clearApiCache();
        }

        
        const controller = new AbortController();
        const timeoutMs = isBinary ? 120000 : 25000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
        if (!finalInit.signal) {
            finalInit.signal = controller.signal;
        }

        const fetchPromise = (async () => {
            try {
                const response = await originalFetch(url, finalInit);
                clearTimeout(timeoutId);

                if (response.status === 401 && isApiCall) {
                    const clone = response.clone();
                    try {
                        const data = await window.safeJsonParse(clone);
                        if (data && data.error === "SessionExpired") {
                            alert(data.message || "Your Account is Logged in on Another Device.");
                            localStorage.removeItem('isExplicitLogin');
                            localStorage.removeItem('sessionToken');
                            window.location.reload();
                        }
                    } catch (e) { }
                }

               
                if (isApiCall && method === 'GET' && response.ok && !isBinary) {
                    const cloneForCache = response.clone();
                    const textBody = await cloneForCache.text();
                    apiCache.set(cacheKey, {
                        body: textBody,
                        status: response.status,
                        statusText: response.statusText,
                        headers: response.headers,
                        timestamp: Date.now()
                    });
                }

                return response;
            } catch (error) {
                clearTimeout(timeoutId);
                if (error.name === 'AbortError') {
                    throw new Error('Server request timed out. Please check network/server load.');
                }
                throw error;
            } finally {
                inFlightRequests.delete(cacheKey);
            }
        })();

        if (isApiCall && method === 'GET' && !isBinary && !init.noCache) {
            inFlightRequests.set(cacheKey, fetchPromise);
        }

        const res = await fetchPromise;
        return isApiCall && method === 'GET' && !isBinary ? res.clone() : res;
    };
})();


function InternalEditAuthorForm({ editingAuthor, onSuccess, onCancel }) {
    const [editAuthorName, setEditAuthorName] = useState(
        editingAuthor ? (editingAuthor.authorName || editingAuthor.AuthorName || editingAuthor.name || '') : ''
    );
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (editingAuthor) {
            setEditAuthorName(editingAuthor.authorName || editingAuthor.AuthorName || editingAuthor.name || '');
        }
    }, [editingAuthor]);

    const handleSaveUpdateAuthor = async (e) => {
        e.preventDefault();
        if (!editAuthorName || !editAuthorName.trim()) return;

        setIsUpdating(true);
        try {
            const authorId = editingAuthor.id || editingAuthor.Id;
            const res = await fetch(`/api/authors/update/${authorId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ authorName: editAuthorName.trim() })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                onSuccess("Author details updated successfully!");
            } else {
                alert(data.message || "Failed to update author.");
            }
        } catch (err) {
            alert("Connection error: " + err.message);
        } finally {
            setIsUpdating(false);
        }
    };

    return (
        <div className="w-full bg-white p-6 rounded-lg shadow-sm border border-slate-200 space-y-6">
            <div className="flex items-center gap-4 border-b pb-3">
                <button
                    type="button"
                    onClick={onCancel}
                    title="Back to Master List"
                    className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer flex items-center justify-center transition shadow-sm">
                    <i className="fa-solid fa-arrow-left"></i>
                </button>
                <h3 className="text-xl font-bold text-[#0d233a] flex items-center gap-2">
                    <i className="fa-solid fa-pen-to-square text-blue-600"></i> Edit Author Master Page
                </h3>
            </div>

            <form onSubmit={handleSaveUpdateAuthor} className="space-y-6 text-xs max-w-2xl">
                <div>
                    <label className="font-bold block mb-1 text-slate-700">Author Full Name *</label>
                    <input
                        type="text"
                        required
                        value={editAuthorName}
                        onChange={e => setEditAuthorName(e.target.value)}
                        placeholder="e.g. Dr. William Boericke"
                        className="w-full border border-gray-300 rounded px-3 py-2.5 font-bold outline-none focus:border-blue-600"
                    />
                </div>

                <div className="flex items-center gap-3 pt-4 border-t">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-6 py-2.5 rounded text-xs cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isUpdating}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2.5 rounded text-xs shadow cursor-pointer flex items-center gap-2">
                        <i className="fa-solid fa-check"></i>
                        {isUpdating ? 'Updating Author...' : 'Update Author Master'}
                    </button>
                </div>
            </form>
        </div>
    );
}




const DRM_BUFFER_CACHE = new Map();

async function fetchCompletePdfBytes(realId, book) {
    const cacheKey = String(realId || book?.streamUrl || '');
    if (book?.prefetchedArrayBuffer && book.prefetchedArrayBuffer.byteLength > 0) {
        const copy = book.prefetchedArrayBuffer.slice(0);
        if (cacheKey) DRM_BUFFER_CACHE.set(cacheKey, copy);
        return new Uint8Array(copy.slice(0));
    }
    if (cacheKey && DRM_BUFFER_CACHE.has(cacheKey)) {
        return new Uint8Array(DRM_BUFFER_CACHE.get(cacheKey).slice(0));
    }

    const url = book?.streamUrl || `/api/author/Book/complete-pdf/${encodeURIComponent(realId)}`;
    const res = await fetch(url, {
        credentials: 'include',
        headers: { Accept: 'application/pdf' }
    });
    if (!res.ok) throw new Error(`PDF load failed (${res.status}).`);

    const ab = await res.arrayBuffer();
    if (!ab || ab.byteLength === 0) throw new Error('Empty PDF response.');
    if (cacheKey) DRM_BUFFER_CACHE.set(cacheKey, ab.slice(0));
    return new Uint8Array(ab);
}

const PDF_WORKER_SRC = '/js/pdf.worker.min.js';

function ensurePdfWorker() {
    const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
    if (!lib) throw new Error('pdfjsLib not loaded');
    if (lib.GlobalWorkerOptions && lib.GlobalWorkerOptions.workerSrc !== PDF_WORKER_SRC) {
        lib.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
    }
    return lib;
}

const NON_REMEDY_WORDS = new Set([
    'contents', 'table of contents', 'index', 'repertorial index', 'remedies',
    'preface', 'foreword', 'introduction', 'editor', 'editors', 'note', 'notes',
    'author', 'publisher', 'publishers', 'jain publishers', 'bjain', 'b jain',
    'noida', 'delhi', 'new delhi', 'mumbai', 'kolkata', 'india', 'isbn', 'issn',
    'copyright', 'all rights reserved', 'edition', 'volume', 'vol', 'chapter',
    'part', 'section', 'appendix', 'bibliography', 'references', 'keynotes',
    'keynotes rearranged and classified', 'leading remedies', 'materia medica',
    'bowel nosodes', 'abbreviations', 'glossary', 'how to use', 'acknowledgements',
    'acknowledgments', 'dedication', 'title page', 'cover', 'advertisement',
    'constitution', 'mental', 'physical', 'modalities', 'relations', 'relationship',
    'antidotes', 'complementary', 'inimical', 'dose', 'potency', 'generals',
    'particulars', 'head', 'eyes', 'ears', 'nose', 'face', 'mouth', 'throat',
    'stomach', 'abdomen', 'stool', 'rectum', 'urine', 'male', 'female',
    'respiratory', 'heart', 'chest', 'back', 'extremities', 'sleep', 'fever', 'skin',
    'vertigo', 'vision', 'hearing', 'teeth', 'larynx', 'cough', 'sputum', 'chill',
    'heat', 'sweat', 'limbs', 'upper', 'lower', 'food', 'drink', 'food & drink',
    'external throat', 'concordant reference', 'complete classic materia medica',
    'symptom categories', 'extension and revision', 'source identity',
    'classic materia medicas included', 'categories in rubrics', 'codes used',
    'gradations', 'uses', 'caution'
]);

const KNOWN_REMEDY_HINTS = new Set([
    'abies', 'abrotanum', 'abrus', 'absinthium', 'acalypha', 'acetanilidum',
    'aceticum', 'achyranthes', 'aconitinum', 'aconitum', 'aconite', 'actaea',
    'adelheid', 'adonidinum', 'adonis', 'adrenalinum', 'aesculus', 'aethiops',
    'aethusa', 'agaricinum', 'agaricus', 'agave', 'agnus', 'agraphis', 'agrimonia',
    'agrostemma', 'ailanthus', 'aletris', 'alfalfa', 'allium', 'alnus', 'aloe',
    'alstonia', 'alumen', 'alumina', 'aluminium', 'ambra', 'ambrosia', 'ammonium',
    'ampelopsis', 'amphisbaena', 'amygdala', 'amygdalus', 'amylenum', 'anacardium',
    'anagallis', 'anatherum', 'anemopsis', 'angophora', 'angustura', 'anhalonium',
    'anilinum', 'anisum', 'anthemis', 'anthracinum', 'anthracokali', 'antimonium',
    'antipyrinum', 'apis', 'apium', 'apocynum', 'apomorphinum', 'aqua', 'aquilegia',
    'aragallus', 'aralia', 'aranea', 'arbutinum', 'arbutus', 'areca', 'argemone',
    'argentum', 'aristolochia', 'arnica', 'arsenicum', 'arsenic', 'artemisia',
    'arum', 'arundo', 'asafoetida', 'asarum', 'asclepias', 'asimina', 'asparagus',
    'astacus', 'asterias', 'astragalus', 'athamanta', 'atriplex', 'atropinum',
    'aurum', 'avena', 'azadirachta', 'bacillinum', 'badiaga', 'balsamum', 'baptisia',
    'barosma', 'baryta', 'belladonna', 'bellis', 'benzenum', 'benzinum', 'benzoicum',
    'berberis', 'beta', 'betonica', 'bismuthum', 'blatta', 'boldo', 'boletus',
    'bombyx', 'borax', 'boricum', 'bothrops', 'botulinum', 'bovista', 'brachyglottis',
    'bromium', 'brucea', 'bryonia', 'bufo', 'butyricum', 'cactus', 'cadmium',
    'cahinca', 'cajuputum', 'caladium', 'calcarea', 'calculus', 'calendula',
    'calotropis', 'caltha', 'camphora', 'canchalagua', 'cannabis', 'cantharis',
    'capsicum', 'carbo', 'carbolicum', 'carboneum', 'carcinosinum', 'carduus',
    'carlsbad', 'cascara', 'cascarilla', 'castanea', 'castor', 'castoreum',
    'cataria', 'caulophyllum', 'causticum', 'ceanothus', 'cedron', 'cenchris',
    'centaurea', 'cereus', 'cerium', 'cetraria', 'chamomilla', 'chaparro',
    'chelidonium', 'chelone', 'chenopodium', 'chimaphila', 'china', 'chininum',
    'chionanthus', 'chloralum', 'chloroformum', 'chlorum', 'cholesterinum',
    'chromicum', 'chrysanthemum', 'chrysarobinum', 'cicuta', 'cimex', 'cimicifuga',
    'cina', 'cineraria', 'cinnabaris', 'cinnamomum', 'cistus', 'citricum', 'citrus',
    'clematis', 'cobaltum', 'coca', 'cocainum', 'coccinella', 'cocculus', 'coccus',
    'cochlearia', 'codeinum', 'coffea', 'coffeinum', 'colchicum', 'collinsonia',
    'colocynthis', 'comocladia', 'conchiolinum', 'conium', 'convallaria', 'copaiva',
    'corallium', 'corallorhiza', 'cornus', 'corydalis', 'cotyledon', 'crataegus',
    'crocus', 'crotalus', 'croton', 'cubeba', 'cucurbita', 'culex', 'cundurango',
    'cuphea', 'cuprum', 'curare', 'cyclamen', 'cypripedium', 'daphne', 'datura',
    'derris', 'dictamnus', 'digitalis', 'dioscorea', 'diosma', 'diphtherinum',
    'dipodium', 'dirca', 'dolichos', 'doryphora', 'drosera', 'duboisia', 'dulcamara',
    'echinacea', 'elaeis', 'elaps', 'elaterium', 'electricitas', 'eosinum',
    'epigaea', 'epiphegus', 'equisetum', 'eranthis', 'erechtites', 'erigeron',
    'eriodictyon', 'eryngium', 'eschscholzia', 'ether', 'eucalyptus', 'eugenia',
    'euonymus', 'eupatorium', 'euphorbia', 'euphorbium', 'euphrasia', 'eupionum',
    'fabiana', 'fagopyrum', 'fel', 'ferrum', 'ficus', 'filix', 'fluoricum',
    'formalinum', 'formica', 'formicum', 'franciscea', 'fraxinus', 'fuchsinum',
    'fucus', 'fuligo', 'gadus', 'galanthus', 'galega', 'galium', 'gallicum',
    'gambogia', 'gastein', 'gaultheria', 'gelsemium', 'genista', 'gentiana',
    'geranium', 'gettysburg', 'geum', 'ginseng', 'glechoma', 'glonoinum',
    'glycerinum', 'gnaphalium', 'gossypium', 'granatum', 'graphites', 'gratiola',
    'grindelia', 'guaco', 'guaiacum', 'guano', 'guarana', 'guarea', 'gunpowder',
    'gymnocladus', 'haemotoxylum', 'hamamelis', 'hecla', 'hedeoma', 'hedera',
    'helianthus', 'heliotropium', 'helleborus', 'heloderma', 'helonias', 'hepar',
    'hepatica', 'heracleum', 'hippomanes', 'hippozaeninum', 'hippuricum',
    'hoang', 'hoitzia', 'homarus', 'hura', 'hydrangea', 'hydrastinum', 'hydrastis',
    'hydrobromicum', 'hydrocotyle', 'hydrocyanicum', 'hydrophyllum', 'hyoscyaminum',
    'hyoscyamus', 'hypericum', 'iberis', 'ichthyolum', 'ictodes', 'ignatia',
    'ilex', 'indigo', 'indium', 'indolum', 'ingluvinum', 'insulinum', 'inula',
    'iodoformum', 'iodum', 'ipecacuanha', 'ipomoea', 'iridium', 'iris', 'jaborandi',
    'jacaranda', 'jalapa', 'jatropha', 'jonesia', 'juglans', 'juncus', 'juniperus',
    'justicia', 'kalium', 'kalmia', 'kaolinum', 'karaka', 'kreosotum', 'laburnum',
    'lac', 'lachesis', 'lachnanthes', 'lacticum', 'lactuca', 'lamium', 'lapis',
    'lappa', 'lathyrus', 'latrodectus', 'laurocerasus', 'lecithinum', 'ledum',
    'lemna', 'leonurus', 'lepidium', 'leptandra', 'levico', 'liatris', 'lilium',
    'limulus', 'linaria', 'linum', 'lithium', 'lobelia', 'lolium', 'lonicera',
    'lupulus', 'lycopersicon', 'lycopodium', 'lycopus', 'lyssinum', 'macrozamia',
    'magnesium', 'magnetis', 'magnolia', 'malandrinum', 'malaria', 'mancinella',
    'manganum', 'mangifera', 'marrubium', 'medorrhinum', 'medusa', 'mel',
    'melilotus', 'menispermum', 'mentha', 'mentholum', 'menyanthes', 'mephitis',
    'mercurialis', 'mercurius', 'methanol', 'methylenum', 'mezereum', 'micromeria',
    'millefolium', 'mitchella', 'momordica', 'morphinum', 'moschus', 'murex',
    'muriaticum', 'muscarinum', 'mygale', 'myosotis', 'myrica', 'myristica',
    'myrtus', 'nabalus', 'naja', 'naphthalinum', 'narcissus', 'natrium', 'niccolum',
    'nicotinum', 'nitri', 'nitricum', 'nitromuriaticum', 'nuphar', 'nux',
    'nyctanthes', 'nymphaea', 'ocimum', 'oenanthe', 'oleander', 'oleum', 'oniscus',
    'onosmodium', 'oophorinum', 'operculina', 'opium', 'opuntia', 'oreodaphne',
    'origanum', 'ornithogalum', 'osmium', 'ostrya', 'ovi', 'oxalicum', 'oxydendrum',
    'oxytropis', 'paeonia', 'palladium', 'papaya', 'paraffinum', 'pareira',
    'paris', 'parthenium', 'passiflora', 'pecten', 'pediculus', 'penthorum',
    'pertussinum', 'petroleum', 'petroselinum', 'phaseolus', 'phellandrium',
    'phosphoricum', 'phosphorus', 'physalis', 'physostigma', 'phytolacca',
    'picricum', 'pimpinella', 'pinus', 'piper', 'piscidia', 'pituitaria', 'pix',
    'plantago', 'platanus', 'platinum', 'plumbum', 'podophyllum', 'polygonum',
    'polymnia', 'polyporus', 'populus', 'primula', 'propylaminum', 'prunus',
    'psorinum', 'ptelea', 'pulex', 'pulmo', 'pulsatilla', 'pyrogenium', 'pyrus',
    'quassia', 'quebracho', 'quercus', 'quillaja', 'radium', 'ranunculus',
    'raphanus', 'ratanhia', 'rhamnus', 'rheum', 'rhodium', 'rhododendron', 'rhus',
    'ricinus', 'robinia', 'rosa', 'rosmarinus', 'rumex', 'ruta', 'sabadilla',
    'sabal', 'sabina', 'saccharum', 'salicylicum', 'salix', 'salolum', 'salvia',
    'sambucus', 'sanguinaria', 'sanguinarinum', 'sanguisorba', 'sanicula',
    'santoninum', 'saponaria', 'saponinum', 'sarcolacticum', 'sarothamnus',
    'sarracenia', 'sarsaparilla', 'saxonitum', 'scolopendra', 'scopolaminum',
    'scrophularia', 'scutellaria', 'secale', 'sedum', 'selenium', 'sempervivum',
    'senecio', 'senega', 'senna', 'sepia', 'serum', 'silica', 'silphium',
    'sinapis', 'skatolum', 'skookum', 'slag', 'solanum', 'solidago', 'spigelia',
    'spiraea', 'spiranthes', 'spongia', 'squilla', 'stannum', 'staphisagria',
    'staphylococcinum', 'stellaria', 'sterculia', 'sticta', 'stigmata', 'stillingia',
    'stramonium', 'strontium', 'strophanthus', 'strychninum', 'strychnos',
    'succinicum', 'succinum', 'sulfonalum', 'sulphur', 'sulphuricum',
    'sulphurosum', 'sumbul', 'symphoricarpus', 'symphytum', 'syphilinum',
    'syzygium', 'tabacum', 'tanacetum', 'tannicum', 'taraxacum', 'tarentula',
    'tartaricum', 'taxus', 'tela', 'tellurium', 'terebinthina', 'tetradymitum',
    'teucrium', 'thallium', 'thea', 'theridion', 'thiosinaminum', 'thlaspi',
    'thuja', 'thymolum', 'thymus', 'thyreoidinum', 'tilia', 'titanium', 'tongo',
    'torula', 'toxicophis', 'trachinus', 'triatoma', 'tribulus', 'trifolium',
    'trillium', 'trinitrotoluenum', 'trional', 'triosteum', 'triticum',
    'trombidium', 'tuberculinum', 'turnera', 'tussilago', 'ulmus', 'upas',
    'uranium', 'urea', 'uricum', 'urinum', 'urtica', 'usnea', 'ustilago', 'uva',
    'vaccininum', 'valeriana', 'vanadium', 'vanilla', 'variolinum', 'veratrum',
    'verbascum', 'verbena', 'vesicaria', 'vespa', 'viburnum', 'vinca', 'viola',
    'vipera', 'viscum', 'vitex', 'vitrum', 'weisbaden', 'wyethia', 'x-ray',
    'xanthorrhiza', 'xanthorrhoea', 'xanthoxylum', 'xerophyllum', 'yohimbinum',
    'yucca', 'zea', 'zincum', 'zingiber', 'zizia'
]);

function stripRunningNumbers(rawTitle) {
    return String(rawTitle || '')
        .replace(/[\u0400-\u04FF]/g, (ch) => {
            const map = { 'а': 'a', 'о': 'o', 'е': 'e', 'р': 'p', 'с': 'c', 'х': 'x', 'і': 'i' };
            return map[ch] || '';
        })
        .replace(/\s+/g, ' ')
        .replace(/^\s*\d{1,4}[\s\.\-\:\)]+/g, '')
        .replace(/[\s\.\-\:\(]+\d{1,4}\s*$/g, '')
        .replace(/\s+\d{1,4}(?=\s|$)/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeRemedyKey(title) {
    return stripRunningNumbers(title)
        .toLowerCase()
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/[\(\)\[\],.;:\/\-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function toTitleCase(str) {
    return stripRunningNumbers(str)
        .replace(/\[[^\]]*\]/g, '')
        .replace(/\s+/g, ' ')
        .toLowerCase()
        .replace(/\b([a-z])/g, (_, c) => c.toUpperCase())
        .trim();
}

function escapeRegExp(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isLikelyRemedyTitle(rawTitle) {
    const cleaned = stripRunningNumbers(rawTitle)
        .replace(/\[[^\]]*\]/g, '')
        .replace(/^[\.\-\)\(·…|]+|[\.\-\)\(·…|]+$/g, '')
        .trim();

    if (cleaned.length < 3 || cleaned.length > 68) return false;
    if (!/[A-Za-z]{3,}/.test(cleaned)) return false;
    if (/\d/.test(cleaned)) return false;
    if (/https?:\/\/|www\.|@|fax:|tel:|email:|isbn/i.test(cleaned)) return false;

    const lower = cleaned.toLowerCase();
    if (NON_REMEDY_WORDS.has(lower)) return false;

    for (const bad of NON_REMEDY_WORDS) {
        if (bad.includes(' ') && lower.includes(bad)) return false;
    }

    const words = cleaned.split(/\s+/).filter(Boolean);
    if (words.length > 5) return false;

    const firstWord = words[0].toLowerCase().replace(/[^a-z-]/g, '');
    if (KNOWN_REMEDY_HINTS.has(firstWord)) return true;

    const isLatinEnding = /(um|a|is|us|inum|ica|ia|ium|ena|ora|as|es|os|ax|ix|ox|ux|ex|ans|ens|itis|oid)$/.test(firstWord);
    const allWordsAlpha = words.every(w => /^[A-Za-z\-\.'()]+$/.test(w));
    return allWordsAlpha && isLatinEnding && words.length <= 4;
}

function buildStructuredLinesFromItems(items) {
    if (!Array.isArray(items) || !items.length) return [];

    const validItems = items
        .map(it => ({
            str: (it.str || '').trim(),
            x: Array.isArray(it.transform) ? Number(it.transform[4] || 0) : 0,
            y: Array.isArray(it.transform) ? Number(it.transform[5] || 0) : 0,
            h: Array.isArray(it.transform) ? Math.abs(it.transform[3] || it.height || 0) : 0
        }))
        .filter(it => it.str.length > 0);

    if (!validItems.length) return [];

    const xs = validItems.map(i => i.x);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const spanX = maxX - minX;

    const midX = minX + spanX * 0.5;
    const hasLeft = validItems.some(i => i.x < midX - 40);
    const hasRight = validItems.some(i => i.x > midX + 40);
    const hasCenterGap = !validItems.some(i => Math.abs(i.x - midX) < 16);
    const isTwoColumn = spanX > 340 && hasLeft && hasRight && hasCenterGap;

    const columns = isTwoColumn
        ? [validItems.filter(i => i.x <= midX), validItems.filter(i => i.x > midX)]
        : [validItems];

    const allLines = [];

    for (const colItems of columns) {
        const rows = [];
        for (const it of colItems) {
            const yBucket = Math.round(it.y / 4) * 4;
            let row = rows.find(r => Math.abs(r.y - yBucket) <= 4);
            if (!row) {
                row = { y: yBucket, maxH: it.h, parts: [] };
                rows.push(row);
            } else if (it.h > row.maxH) {
                row.maxH = it.h;
            }
            row.parts.push({ x: it.x, str: it.str });
        }

        rows.sort((a, b) => b.y - a.y);

        for (const row of rows) {
            row.parts.sort((a, b) => a.x - b.x);
            const text = row.parts.map(p => p.str).join(' ').replace(/\s+/g, ' ').trim();
            if (text.length > 0) {
                allLines.push({ text, maxH: row.maxH });
            }
        }
    }

    return allLines;
}

function classifyLineType(line, maxH, remedyTitle) {
    const trimmed = line.trim();
    const isAllCaps = trimmed === trimmed.toUpperCase() && /[A-Z]{3,}/.test(trimmed) && trimmed.length <= 75;
    const isRemedyMatch = remedyTitle && normalizeRemedyKey(trimmed) === normalizeRemedyKey(remedyTitle);
    const isHeadingColon = /^[A-Za-z][A-Za-z\s\-]{1,40}:$/.test(trimmed);
    const isSubSection = NON_REMEDY_WORDS.has(trimmed.toLowerCase()) || (maxH >= 13 && trimmed.length <= 80);

    if (isRemedyMatch) return 'remedy-title';
    if (isAllCaps || isSubSection || isHeadingColon) return 'heading';
    return 'paragraph';
}

function SecurePdfViewerModal({ book, onClose }) {
    const readerScrollRef = useRef(null);
    const pdfContainerRef = useRef(null);
    const cardRefs = useRef({});
    const canvasRefs = useRef({});
    const canvasElMapRef = useRef({});
    const renderTasksRef = useRef({});
    const renderedKeyRef = useRef({});
    const renderSeqRef = useRef({});
    const pdfDocRef = useRef(null);
    const pageNumberRef = useRef(1);
    const isProgrammaticScrollRef = useRef(false);
    const jumpLockTimerRef = useRef(null);
    const pendingScrollPageRef = useRef(null);
    const scrollRafRef = useRef(null);
    const zoomCommitTimerRef = useRef(null);
    const zoomRef = useRef(1.0);
    const containerWidthRef = useRef(920);
    const searchDebounceRef = useRef(null);
    const searchAbortRef = useRef({ cancelled: false });
    const scanAbortRef = useRef({ cancelled: false });
    const pageLinesCacheRef = useRef(new Map());
    const textCacheRef = useRef(new Map());
    const tocCacheRef = useRef(new Map());
    const remedyContentCacheRef = useRef(new Map());

    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState('');
    const [numPages, setNumPages] = useState(0);
    const [pageNumber, setPageNumber] = useState(1);
    const [pageInput, setPageInput] = useState('1');
    const [anchorPage, setAnchorPage] = useState(1);
    const [jumpSeq, setJumpSeq] = useState(0);
    const [pageAspect, setPageAspect] = useState(1.38);
    const [containerWidth, setContainerWidth] = useState(920);
    const [readyPages, setReadyPages] = useState({});
    const [pageOffset, setPageOffset] = useState(0);

    const [viewMode, setViewMode] = useState('text');

    const [remedies, setRemedies] = useState([]);
    const [selectedRemedyIndex, setSelectedRemedyIndex] = useState(0);
    const [tocSource, setTocSource] = useState('none');
    const [selectedLetter, setSelectedLetter] = useState('ALL');
    const [sidebarTab, setSidebarTab] = useState('remedies');
    const [mappingProgress, setMappingProgress] = useState(0);
    const [scannedPagesCount, setScannedPagesCount] = useState(0);

    const [remedyBlocks, setRemedyBlocks] = useState([]);
    const [loadingRemedyText, setLoadingRemedyText] = useState(false);

    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchProgress, setSearchProgress] = useState(0);
    const [searchResults, setSearchResults] = useState([]);
    const [activeResultIdx, setActiveResultIdx] = useState(-1);
    const [showSearchDropdown, setShowSearchDropdown] = useState(false);
    const [searchStatus, setSearchStatus] = useState('');

    const MIN_ZOOM = 0.5;
    const MAX_ZOOM = 2.5;
    const ZOOM_STEP = 0.15;
    const [zoomLevel, setZoomLevel] = useState(1.0);
    const [committedZoom, setCommittedZoom] = useState(1.0);
    const [fontSizePx, setFontSizePx] = useState(18);

    const [readingMode, setReadingMode] = useState('normal');
    const [showSidebar, setShowSidebar] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth >= 768 : true
    );
    const [showMobileControls, setShowMobileControls] = useState(false);

    const resetReaderScrollTop = useCallback(() => {
        const el = readerScrollRef.current;
        if (!el) return;
        el.scrollTop = 0;
        try { el.scrollTo({ top: 0, left: 0, behavior: 'auto' }); } catch (_) { }
        requestAnimationFrame(() => {
            if (readerScrollRef.current) readerScrollRef.current.scrollTop = 0;
        });
        setTimeout(() => {
            if (readerScrollRef.current) readerScrollRef.current.scrollTop = 0;
        }, 40);
    }, []);

    const realId = typeof book === 'object' && book !== null
        ? (book.id || book.Id || book.itemNo || book.ItemNo || book.bookId || book.streamUrl || book.title)
        : book;

    const bookmarkStorageKey = useMemo(
        () => `drm_text_bookmarks_${String(realId || 'default')}`,
        [realId]
    );

    const [bookmarks, setBookmarks] = useState(() => {
        try {
            const raw = localStorage.getItem(bookmarkStorageKey);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    });

    useEffect(() => {
        try {
            const raw = localStorage.getItem(bookmarkStorageKey);
            const parsed = raw ? JSON.parse(raw) : [];
            setBookmarks(Array.isArray(parsed) ? parsed : []);
        } catch (_) {
            setBookmarks([]);
        }
    }, [bookmarkStorageKey]);

    useEffect(() => {
        try {
            localStorage.setItem(bookmarkStorageKey, JSON.stringify(bookmarks));
        } catch (_) { }
    }, [bookmarkStorageKey, bookmarks]);

    const bookTitle = book?.itemName || book?.ItemName || book?.title || 'Book View';
    const bookAuthor = book?.authorName || book?.AuthorName || book?.author || 'Publisher';
    const coverUrl = book?.coverUrl || book?.coverImage || book?.thumbnail || book?.imageUrl || book?.image || '';
    const alphabet = useMemo(() => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''), []);

    useEffect(() => { pageNumberRef.current = pageNumber; }, [pageNumber]);
    useEffect(() => { zoomRef.current = zoomLevel; }, [zoomLevel]);
    useEffect(() => { try { ensurePdfWorker(); } catch (_) { } }, []);

    useEffect(() => {
        return () => {
            searchAbortRef.current.cancelled = true;
            scanAbortRef.current.cancelled = true;
            if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
            if (zoomCommitTimerRef.current) clearTimeout(zoomCommitTimerRef.current);
            if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
            if (jumpLockTimerRef.current) clearTimeout(jumpLockTimerRef.current);
        };
    }, []);

    useEffect(() => {
        const el = pdfContainerRef.current;
        if (!el) return;
        const updateW = () => {
            const w = Math.max(280, el.clientWidth - 24);
            containerWidthRef.current = w;
            setContainerWidth(w);
        };
        updateW();

        let ro = null;
        if (typeof ResizeObserver !== 'undefined') {
            ro = new ResizeObserver(() => updateW());
            ro.observe(el);
        } else {
            window.addEventListener('resize', updateW);
        }
        return () => {
            if (ro) ro.disconnect();
            else window.removeEventListener('resize', updateW);
        };
    }, [viewMode]);

    const modeStyles = useMemo(() => {
        if (readingMode === 'dark') {
            return {
                stageBg: 'bg-[#111821] text-[#e6edf3]',
                paperBg: 'bg-[#18222f] border-[#29384d] text-[#e6edf3]',
                barBg: 'bg-[#0f1722] border-[#233246] text-slate-100',
                chipBg: 'bg-[#1f2d3d] text-slate-100 hover:bg-[#2a3d52]',
                headingColor: 'text-amber-300 border-[#2c3f57]',
                canvasFilter: 'invert(0.91) hue-rotate(185deg) saturate(0.75) contrast(0.96)'
            };
        }
        if (readingMode === 'brown') {
            return {
                stageBg: 'bg-[#f3eee3] text-[#2b241c]',
                paperBg: 'bg-[#fbf8f1] border-[#e2d8c3] text-[#2b241c]',
                barBg: 'bg-[#efe9da] border-[#ddd2bc] text-[#2b241c]',
                chipBg: 'bg-[#e6decb] text-[#2b241c] hover:bg-[#dbd0b7]',
                headingColor: 'text-[#6b1d36] border-[#e2d8c3]',
                canvasFilter: 'sepia(0.28) brightness(0.97) contrast(0.98)'
            };
        }
        return {
            stageBg: 'bg-slate-100 text-slate-900',
            paperBg: 'bg-white border-slate-200 text-slate-900',
            barBg: 'bg-white border-slate-200 text-slate-800',
            chipBg: 'bg-slate-100 text-slate-800 hover:bg-slate-200',
            headingColor: 'text-[#7a1c3b] border-slate-200',
            canvasFilter: 'none'
        };
    }, [readingMode]);

    const applyZoom = useCallback((nextZoom) => {
        const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(Number(nextZoom).toFixed(2))));
        const currentPage = pageNumberRef.current || 1;
        pendingScrollPageRef.current = currentPage;
        zoomRef.current = clamped;
        setZoomLevel(clamped);

        if (zoomCommitTimerRef.current) clearTimeout(zoomCommitTimerRef.current);
        zoomCommitTimerRef.current = setTimeout(() => {
            setCommittedZoom(clamped);
        }, 180);
    }, []);

    const getPageLines = useCallback(async (pg) => {
        if (pageLinesCacheRef.current.has(pg)) return pageLinesCacheRef.current.get(pg);
        const pdf = pdfDocRef.current;
        if (!pdf) return [];
        try {
            const page = await pdf.getPage(pg);
            const tc = await page.getTextContent();
            const lines = buildStructuredLinesFromItems(tc.items || []);
            pageLinesCacheRef.current.set(pg, lines);
            textCacheRef.current.set(pg, lines.map(l => l.text).join(' '));
            try { page.cleanup(); } catch (_) { }
            return lines;
        } catch (_) {
            return [];
        }
    }, []);

    const getPageNormalizedText = useCallback(async (pg) => {
        if (textCacheRef.current.has(pg)) return textCacheRef.current.get(pg);
        const lines = await getPageLines(pg);
        const joined = lines.map(l => l.text).join(' ');
        textCacheRef.current.set(pg, joined);
        return joined;
    }, [getPageLines]);

    const extractOutlineRemedies = useCallback(async (pdf) => {
        try {
            const outline = await pdf.getOutline();
            if (!Array.isArray(outline) || !outline.length) return [];

            const results = [];
            const seen = new Set();

            const walk = async (nodes) => {
                for (const node of nodes) {
                    const rawTitle = String(node?.title || '').replace(/\s+/g, ' ').trim();
                    let systemPage = null;

                    if (rawTitle && node?.dest) {
                        try {
                            const dest = typeof node.dest === 'string'
                                ? await pdf.getDestination(node.dest)
                                : node.dest;
                            if (Array.isArray(dest) && dest[0]) {
                                const pageIndex = await pdf.getPageIndex(dest[0]);
                                systemPage = pageIndex + 1;
                            }
                        } catch (_) { }
                    }

                    if (isLikelyRemedyTitle(rawTitle) && Number.isFinite(systemPage) && systemPage >= 1 && systemPage <= pdf.numPages) {
                        const title = toTitleCase(rawTitle);
                        const key = normalizeRemedyKey(title);
                        if (key && !seen.has(key)) {
                            seen.add(key);
                            results.push({
                                title,
                                printedPage: systemPage,
                                systemPage,
                                initial: title.charAt(0).toUpperCase(),
                                verified: true
                            });
                        }
                    }

                    if (Array.isArray(node?.items) && node.items.length) {
                        await walk(node.items);
                    }
                }
            };

            await walk(outline);
            return results;
        } catch (_) {
            return [];
        }
    }, []);

    const parseRemediesFromItems = useCallback((pagesItems) => {
        const list = [];
        const seen = new Set();

        for (const { items } of pagesItems) {
            const lines = buildStructuredLinesFromItems(items);
            for (let i = 0; i < lines.length; i++) {
                const line = lines[i].text.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
                if (!line || /^contents$/i.test(line) || /^[ivxlcdm]+$/i.test(line)) continue;

                // Skip cross-reference only entries like "[in Acon.]"
                if (/^\[in\s+/i.test(line)) continue;

                // Match "Abies canadensis ...... 1" or "Abies canadensis 1"
                let title = '';
                let printedPage = NaN;

                const mEnd = line.match(/^(.*?)\s*(?:[\.·…\-–—]{1,}|\s{2,})\s*(\d{1,4})\s*$/);
                const mStart = line.match(/^(\d{1,4})\s+([A-Za-z][A-Za-z\s\-\.\(\)\[\]']+)$/);

                if (mEnd) {
                    title = mEnd[1].trim();
                    printedPage = parseInt(mEnd[2], 10);
                } else if (mStart) {
                    printedPage = parseInt(mStart[1], 10);
                    title = mStart[2].trim();
                } else {
                    // Handle multi-line Contents entries where page number is on next line
                    const nextLine = lines[i + 1]?.text?.trim() || '';
                    if (/^\d{1,4}$/.test(nextLine) && isLikelyRemedyTitle(line)) {
                        title = line;
                        printedPage = parseInt(nextLine, 10);
                    }
                }

                if (!title || !Number.isFinite(printedPage) || printedPage < 1) continue;

                // Clean trailing abbreviations/dots/brackets
                title = title
                    .replace(/\[[^\]]*\]/g, '')
                    .replace(/[\.·…\-–—]+$/g, '')
                    .replace(/\s+/g, ' ')
                    .trim();

                if (!isLikelyRemedyTitle(title)) continue;

                const formatted = toTitleCase(title);
                const key = normalizeRemedyKey(formatted);
                if (!key || seen.has(key)) continue;
                seen.add(key);

                list.push({ title: formatted, printedPage });
            }
        }
        return list;
    }, []);

    const mapRemediesWithVerification = useCallback(async (pdf, rawList, scanStartPage, isCancelled) => {
        if (!pdf || !rawList.length) return { mapped: [], offset: 0 };
        const total = pdf.numPages;
        const startPg = Math.max(1, Math.min(total, scanStartPage));

        const offsetVotes = new Map();
        const samples = rawList.filter((_, idx) => idx % Math.max(1, Math.floor(rawList.length / 24)) === 0).slice(0, 24);

        for (const item of samples) {
            if (isCancelled()) return { mapped: [], offset: 0 };
            const tokens = normalizeRemedyKey(item.title).split(/\s+/).filter(t => t.length >= 4);
            const targetToken = tokens[0] || '';
            if (!targetToken) continue;

            const expectedMin = Math.max(startPg, item.printedPage);
            const scanEnd = Math.min(total, expectedMin + 450);

            for (let pg = expectedMin; pg <= scanEnd; pg++) {
                const txt = (await getPageNormalizedText(pg)).toLowerCase();
                if (txt && new RegExp(`\\b${escapeRegExp(targetToken)}\\b`, 'i').test(txt)) {
                    const diff = pg - item.printedPage;
                    if (diff >= -5 && diff <= 500) {
                        offsetVotes.set(diff, (offsetVotes.get(diff) || 0) + 1);
                    }
                    break;
                }
            }
        }

        let bestOffset = 0;
        let bestVotes = 0;
        for (const [diff, count] of offsetVotes.entries()) {
            if (count > bestVotes || (count === bestVotes && Math.abs(diff) < Math.abs(bestOffset))) {
                bestVotes = count;
                bestOffset = diff;
            }
        }

        const mapped = rawList.map(r => {
            const systemPage = Math.max(1, Math.min(total, r.printedPage + bestOffset));
            return {
                title: r.title,
                printedPage: r.printedPage,
                systemPage,
                initial: r.title.charAt(0).toUpperCase(),
                verified: bestVotes > 0
            };
        });

        return { mapped, offset: bestOffset };
    }, [getPageNormalizedText]);

    const scanAllRemediesFullBook = useCallback(async (pdf, seedRemedies, token, onBatchUpdate) => {
        const total = pdf.numPages;
        const merged = [];
        const seenKeys = new Set();

        for (const r of seedRemedies) {
            const title = toTitleCase(r.title);
            const key = normalizeRemedyKey(title);
            if (!key || seenKeys.has(key)) continue;
            seenKeys.add(key);
            merged.push({ ...r, title });
        }

        const batchSize = 50;
        for (let start = 1; start <= total; start += batchSize) {
            if (token.cancelled) break;
            const end = Math.min(total, start + batchSize - 1);
            let addedInBatch = false;

            for (let pg = start; pg <= end; pg++) {
                if (token.cancelled) break;
                const lines = await getPageLines(pg);

                const candidateLimit = Math.min(lines.length, 14);
                for (let i = 0; i < candidateLimit; i++) {
                    const { text: line, maxH } = lines[i];
                    if (!line || line.length > 72) continue;
                    if (/^contents$/i.test(line.trim())) continue;

                    const cleanedLine = stripRunningNumbers(line);
                    const isAllCaps = cleanedLine === cleanedLine.toUpperCase() && /[A-Z]{3,}/.test(cleanedLine);
                    const isLargeHeading = maxH >= 12.5;
                    const firstWord = cleanedLine.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z-]/g, '') || '';
                    const isKnownHint = KNOWN_REMEDY_HINTS.has(firstWord) && i < 6;

                    if ((isAllCaps || isLargeHeading || isKnownHint) && isLikelyRemedyTitle(cleanedLine)) {
                        const title = toTitleCase(cleanedLine);
                        const key = normalizeRemedyKey(title);
                        if (key && !seenKeys.has(key)) {
                            seenKeys.add(key);
                            merged.push({
                                title,
                                printedPage: pg,
                                systemPage: pg,
                                initial: title.charAt(0).toUpperCase(),
                                verified: false
                            });
                            addedInBatch = true;
                        }
                    }
                }
            }

            const sorted = [...merged].sort((a, b) => Number(a.systemPage) - Number(b.systemPage));
            const pct = Math.min(100, Math.round((end / total) * 100));
            onBatchUpdate(sorted, pct, end, addedInBatch);
            await new Promise(r => setTimeout(r, 0));
        }

        return [...merged].sort((a, b) => Number(a.systemPage) - Number(b.systemPage));
    }, [getPageLines]);

    const loadRemedyTextContent = useCallback(async (remedyObj, allRemedies, totalPages) => {
        if (!pdfDocRef.current || !remedyObj || !totalPages) return;

        resetReaderScrollTop();

        const cleanTitle = toTitleCase(remedyObj.title);
        const cacheKey = `${normalizeRemedyKey(cleanTitle)}_${remedyObj.systemPage}`;
        if (remedyContentCacheRef.current.has(cacheKey)) {
            setRemedyBlocks(remedyContentCacheRef.current.get(cacheKey));
            resetReaderScrollTop();
            return;
        }

        setLoadingRemedyText(true);
        try {
            const ordered = [...allRemedies].sort((a, b) => Number(a.systemPage) - Number(b.systemPage));
            const startPage = Math.max(1, Number(remedyObj.systemPage) || 1);
            const nextRemedy = ordered.find(r => Number(r.systemPage) > startPage && normalizeRemedyKey(r.title) !== normalizeRemedyKey(cleanTitle));
            const endPage = nextRemedy
                ? Math.min(totalPages, Math.max(startPage, Number(nextRemedy.systemPage)))
                : Math.min(totalPages, startPage + 20);

            const blocks = [];
            let started = false;

            for (let pg = startPage; pg <= endPage; pg++) {
                const lines = await getPageLines(pg);
                for (let i = 0; i < lines.length; i++) {
                    const { text, maxH } = lines[i];
                    const normText = normalizeRemedyKey(text);
                    const normTarget = normalizeRemedyKey(cleanTitle);

                    if (!started) {
                        if (pg > startPage || (normTarget && normText.includes(normTarget)) || i < 6) {
                            started = true;
                        } else {
                            continue;
                        }
                    }

                    if (pg > startPage && nextRemedy && normText === normalizeRemedyKey(nextRemedy.title)) {
                        pg = endPage + 1;
                        break;
                    }

                    const kind = classifyLineType(text, maxH, cleanTitle);
                    const lastBlock = blocks[blocks.length - 1];

                    if (
                        kind === 'paragraph' &&
                        lastBlock &&
                        lastBlock.type === 'paragraph' &&
                        !lastBlock.text.endsWith('.') &&
                        !lastBlock.text.endsWith(':') &&
                        !lastBlock.text.endsWith(';') &&
                        text.length > 0 &&
                        !/^[A-Z][a-z]+(\s+[A-Z][a-z]+)*:/.test(text)
                    ) {
                        if (lastBlock.text.endsWith('-')) {
                            lastBlock.text = lastBlock.text.slice(0, -1) + text;
                        } else {
                            lastBlock.text = `${lastBlock.text} ${text}`;
                        }
                    } else {
                        blocks.push({ id: `blk_${blocks.length}`, type: kind, text });
                    }
                }
            }

            if (blocks.length === 0) {
                blocks.push({
                    id: 'empty_fallback',
                    type: 'paragraph',
                    text: `${cleanTitle} — No embedded text layer found on these pages. Switch to Full PDF to view scanned pages.`
                });
            }

            remedyContentCacheRef.current.set(cacheKey, blocks);
            setRemedyBlocks(blocks);
            resetReaderScrollTop();
        } finally {
            setLoadingRemedyText(false);
            resetReaderScrollTop();
        }
    }, [getPageLines, resetReaderScrollTop]);

    const goToPdfPage = useCallback((targetPg, force = true) => {
        if (!numPages) return;
        const parsed = parseInt(String(targetPg).replace(/[^\d]/g, ''), 10);
        const clamped = Math.max(1, Math.min(numPages, Number.isFinite(parsed) ? parsed : 1));

        isProgrammaticScrollRef.current = true;
        if (jumpLockTimerRef.current) clearTimeout(jumpLockTimerRef.current);
        jumpLockTimerRef.current = setTimeout(() => { isProgrammaticScrollRef.current = false; }, 450);

        Object.values(renderTasksRef.current).forEach(t => { try { t.cancel(); } catch (_) { } });
        renderTasksRef.current = {};

        if (force) {
            renderedKeyRef.current = {};
            canvasElMapRef.current = {};
            setReadyPages({});
        }

        pageNumberRef.current = clamped;
        setPageNumber(clamped);
        setPageInput(String(clamped));
        setAnchorPage(clamped);
        pendingScrollPageRef.current = clamped;
        setJumpSeq(s => s + 1);
    }, [numPages]);

    useEffect(() => {
        let active = true;
        searchAbortRef.current.cancelled = true;
        scanAbortRef.current.cancelled = true;
        pageLinesCacheRef.current.clear();
        textCacheRef.current.clear();
        remedyContentCacheRef.current.clear();

        const scanToken = { cancelled: false };
        scanAbortRef.current = scanToken;

        setLoading(true);
        setErrorMsg('');
        setReadyPages({});
        setRemedies([]);
        setSelectedRemedyIndex(0);
        setRemedyBlocks([]);
        setTocSource('none');
        setPageOffset(0);
        setSelectedLetter('ALL');
        setMappingProgress(0);
        setScannedPagesCount(0);
        setSearchResults([]);
        setActiveResultIdx(-1);
        setSearchStatus('');
        setShowSearchDropdown(false);
        renderedKeyRef.current = {};
        canvasElMapRef.current = {};
        renderSeqRef.current = {};

        (async () => {
            try {
                if (!realId && !book?.streamUrl) throw new Error('Invalid book id.');
                const pdfBytes = await fetchCompletePdfBytes(realId, book);
                const pdfjsLib = ensurePdfWorker();
                const pdf = await pdfjsLib.getDocument({
                    data: pdfBytes,
                    disableAutoFetch: false,
                    disableStream: false
                }).promise;
                if (!active) return;

                pdfDocRef.current = pdf;
                setNumPages(pdf.numPages);
                setPageNumber(1);
                setPageInput('1');
                setAnchorPage(1);
                setJumpSeq(s => s + 1);
                setLoading(false);

                const cacheKey = String(realId);
                if (tocCacheRef.current.has(cacheKey)) {
                    const cached = tocCacheRef.current.get(cacheKey);
                    setRemedies(cached.remedies);
                    setTocSource(cached.source);
                    setPageOffset(cached.offset);
                    setMappingProgress(100);
                    setScannedPagesCount(pdf.numPages);
                    if (cached.remedies.length > 0) {
                        await loadRemedyTextContent(cached.remedies[0], cached.remedies, pdf.numPages);
                    }
                    return;
                }

                const outlineList = await extractOutlineRemedies(pdf);
                if (!active || scanToken.cancelled) return;

                let seedRemedies = outlineList;
                let source = outlineList.length >= 10 ? 'outline' : 'remedies-scan';
                let offset = 0;

                const contentsPagesItems = [];
                const scanLimit = Math.min(pdf.numPages, 120);
                let foundContents = false;

                for (let p = 1; p <= scanLimit; p++) {
                    if (!active || scanToken.cancelled) return;
                    const page = await pdf.getPage(p);
                    const tc = await page.getTextContent();
                    const items = tc.items || [];
                    const pageText = items.map(it => it.str || '').join(' ');
                    const hasTocSignals = /(\.{1,}|…|–|—)\s*\d+/.test(pageText);

                    if (/\bcontents\b/i.test(pageText) || (foundContents && hasTocSignals)) {
                        foundContents = true;
                        contentsPagesItems.push({ page: p, items });
                    } else if (foundContents && contentsPagesItems.length > 0 && !/introduction|preface/i.test(pageText)) {
                        try { page.cleanup(); } catch (_) { }
                        break;
                    }
                    try { page.cleanup(); } catch (_) { }
                }

                const rawContentsRemedies = parseRemediesFromItems(contentsPagesItems);
                if (rawContentsRemedies.length > seedRemedies.length) {
                    const maxContentsPage = contentsPagesItems[contentsPagesItems.length - 1]?.page || 1;
                    const { mapped, offset: detectedOffset } = await mapRemediesWithVerification(
                        pdf,
                        rawContentsRemedies,
                        maxContentsPage + 1,
                        () => !active || scanToken.cancelled
                    );
                    if (!active || scanToken.cancelled) return;
                    seedRemedies = mapped;
                    source = 'contents';
                    offset = detectedOffset;
                }

                setTocSource(source);
                setPageOffset(offset);
                setRemedies(seedRemedies);
                if (seedRemedies.length > 0) {
                    await loadRemedyTextContent(seedRemedies[0], seedRemedies, pdf.numPages);
                }

                const fullRemedies = await scanAllRemediesFullBook(
                    pdf,
                    seedRemedies,
                    scanToken,
                    (updatedList, pct, scannedPg, changed) => {
                        if (!active || scanToken.cancelled) return;
                        setMappingProgress(pct);
                        setScannedPagesCount(scannedPg);
                        if (changed || pct === 100) {
                            setRemedies([...updatedList]);
                        }
                    }
                );

                if (!active || scanToken.cancelled) return;
                setRemedies(fullRemedies);
                setMappingProgress(100);
                if (fullRemedies.length > 0) {
                    await loadRemedyTextContent(fullRemedies[0], fullRemedies, pdf.numPages);
                }
                tocCacheRef.current.set(cacheKey, {
                    remedies: fullRemedies,
                    source: fullRemedies.length ? source : 'none',
                    offset
                });
            } catch (err) {
                if (active) {
                    setErrorMsg(err?.message || 'Book load failed.');
                    setLoading(false);
                }
            }
        })();

        return () => {
            active = false;
            scanToken.cancelled = true;
            Object.values(renderTasksRef.current).forEach(t => { try { t.cancel(); } catch (_) { } });
            renderTasksRef.current = {};
            try { pdfDocRef.current?.destroy?.(); } catch (_) { }
        };
    }, [realId, book, extractOutlineRemedies, parseRemediesFromItems, mapRemediesWithVerification, scanAllRemediesFullBook, loadRemedyTextContent]);

    const selectRemedy = useCallback(async (remedyObj) => {
        if (!remedyObj) return;
        const globalIdx = remedies.findIndex(
            r => normalizeRemedyKey(r.title) === normalizeRemedyKey(remedyObj.title) && Number(r.systemPage) === Number(remedyObj.systemPage)
        );
        if (globalIdx !== -1) setSelectedRemedyIndex(globalIdx);

        const targetPg = Number(remedyObj.systemPage) || 1;
        setPageNumber(targetPg);
        setPageInput(String(targetPg));

        if (viewMode === 'pdf') {
            if (pdfContainerRef.current) pdfContainerRef.current.scrollTop = 0;
            goToPdfPage(targetPg, true);
        } else {
            resetReaderScrollTop();
            await loadRemedyTextContent(remedyObj, remedies, numPages);
        }
    }, [remedies, numPages, viewMode, goToPdfPage, loadRemedyTextContent, resetReaderScrollTop]);

    const visiblePages = useMemo(() => {
        if (!numPages) return [];
        const start = Math.max(1, Math.min(numPages, anchorPage - 2));
        const end = Math.min(numPages, start + 6);
        const arr = [];
        for (let p = start; p <= end; p++) arr.push(p);
        return arr;
    }, [numPages, anchorPage]);

    const renderKey = `${committedZoom.toFixed(2)}_${readingMode}_${jumpSeq}`;
    const renderKeyRef = useRef(renderKey);
    useEffect(() => { renderKeyRef.current = renderKey; }, [renderKey]);

    const renderPageCanvas = useCallback(async (pg, key, force = false) => {
        const pdf = pdfDocRef.current;
        const canvas = canvasRefs.current[pg];
        if (!pdf || !canvas) return;

        const seq = (renderSeqRef.current[pg] || 0) + 1;
        renderSeqRef.current[pg] = seq;

        const sameDomCanvas = canvasElMapRef.current[pg] === canvas;
        if (!force && sameDomCanvas && renderedKeyRef.current[pg] === key && canvas.width > 0) {
            setReadyPages(prev => (prev[pg] ? prev : { ...prev, [pg]: true }));
            return;
        }

        if (renderTasksRef.current[pg]) {
            try { renderTasksRef.current[pg].cancel(); } catch (_) { }
            delete renderTasksRef.current[pg];
        }

        const page = await pdf.getPage(pg);
        if (renderSeqRef.current[pg] !== seq) {
            try { page.cleanup(); } catch (_) { }
            return;
        }

        const rotation = Number(page.rotate || 0);
        const baseVp = page.getViewport({ scale: 1, rotation });
        if (baseVp.width > 0 && baseVp.height > 0) {
            const ratio = baseVp.height / baseVp.width;
            setPageAspect(prev => (Math.abs(prev - ratio) > 0.02 ? ratio : prev));
        }

        const availW = Math.max(240, (containerWidthRef.current || 920) - 16);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const fitScale = Math.max(0.45, availW / Math.max(1, baseVp.width));
        const renderScale = Math.min(3.5, fitScale * dpr * committedZoom);
        const viewport = page.getViewport({ scale: renderScale, rotation });

        const ctx = canvas.getContext('2d', { alpha: false });
        canvas.width = Math.max(1, Math.floor(viewport.width));
        canvas.height = Math.max(1, Math.floor(viewport.height));

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        const task = page.render({ canvasContext: ctx, viewport });
        renderTasksRef.current[pg] = task;

        try {
            await task.promise;
            if (renderSeqRef.current[pg] !== seq) return;
            canvasElMapRef.current[pg] = canvas;
            renderedKeyRef.current[pg] = key;
            setReadyPages(prev => (prev[pg] ? prev : { ...prev, [pg]: true }));
        } catch (err) {
            if (err?.name !== 'RenderingCancelledException') console.error(`Page ${pg} render error:`, err);
        } finally {
            try { page.cleanup(); } catch (_) { }
            if (renderTasksRef.current[pg] === task) delete renderTasksRef.current[pg];
        }
    }, [committedZoom]);

    useEffect(() => {
        if (viewMode !== 'pdf' || loading || !visiblePages.length) return;
        let cancelled = false;
        const anchor = pendingScrollPageRef.current || anchorPage || pageNumberRef.current;
        const ordered = [...visiblePages].sort((a, b) => Math.abs(a - anchor) - Math.abs(b - anchor));

        (async () => {
            for (const pg of ordered) {
                if (cancelled) break;
                await renderPageCanvas(pg, renderKeyRef.current, true);
            }
        })();

        return () => { cancelled = true; };
    }, [viewMode, loading, visiblePages, renderKey, jumpSeq, anchorPage, renderPageCanvas]);

    const scrollToCard = useCallback((pg) => {
        const root = pdfContainerRef.current;
        const card = cardRefs.current[pg];
        if (!root || !card) return false;
        isProgrammaticScrollRef.current = true;
        if (jumpLockTimerRef.current) clearTimeout(jumpLockTimerRef.current);
        root.scrollTop = Math.max(0, root.scrollTop + (card.getBoundingClientRect().top - root.getBoundingClientRect().top) - 10);
        jumpLockTimerRef.current = setTimeout(() => { isProgrammaticScrollRef.current = false; }, 350);
        return true;
    }, []);

    useEffect(() => {
        if (viewMode !== 'pdf') return;
        const target = pendingScrollPageRef.current;
        if (!target || !visiblePages.includes(target)) return;
        requestAnimationFrame(() => {
            if (scrollToCard(target)) pendingScrollPageRef.current = null;
        });
    }, [viewMode, visiblePages, jumpSeq, scrollToCard]);

    const handlePdfScroll = useCallback(() => {
        if (isProgrammaticScrollRef.current || !visiblePages.length) return;
        if (scrollRafRef.current) cancelAnimationFrame(scrollRafRef.current);
        scrollRafRef.current = requestAnimationFrame(() => {
            const root = pdfContainerRef.current;
            if (!root) return;
            const focusY = root.getBoundingClientRect().top + root.clientHeight * 0.35;
            let bestPg = pageNumberRef.current;
            let bestDist = Infinity;

            for (const pg of visiblePages) {
                const el = cardRefs.current[pg];
                if (!el) continue;
                const r = el.getBoundingClientRect();
                const dist = Math.abs((r.top + r.height / 2) - focusY);
                if (dist < bestDist) { bestDist = dist; bestPg = pg; }
            }

            if (bestPg !== pageNumberRef.current) {
                pageNumberRef.current = bestPg;
                setPageNumber(bestPg);
                setPageInput(String(bestPg));
                const idx = visiblePages.indexOf(bestPg);
                if (idx !== -1 && (idx <= 1 || idx >= visiblePages.length - 2)) setAnchorPage(bestPg);
            }
        });
    }, [visiblePages]);

    const activeRemedy = remedies[selectedRemedyIndex] || remedies[0] || null;

    const availableLetters = useMemo(() => {
        const set = new Set();
        for (const r of remedies) {
            if (r.initial && /^[A-Z]$/.test(r.initial)) set.add(r.initial);
        }
        return set;
    }, [remedies]);

    const filteredRemedies = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return remedies.filter(r => {
            const letterOk = selectedLetter === 'ALL' || r.initial === selectedLetter;
            const queryOk = !q || r.title.toLowerCase().includes(q);
            return letterOk && queryOk;
        });
    }, [remedies, selectedLetter, searchQuery]);

    const isCurrentRemedyBookmarked = useMemo(
        () => activeRemedy ? bookmarks.some(b => normalizeRemedyKey(b.title) === normalizeRemedyKey(activeRemedy.title)) : false,
        [bookmarks, activeRemedy]
    );

    const toggleBookmark = useCallback(() => {
        if (!activeRemedy) return;
        const key = normalizeRemedyKey(activeRemedy.title);
        setBookmarks(prev => {
            const exists = prev.some(b => normalizeRemedyKey(b.title) === key);
            if (exists) return prev.filter(b => normalizeRemedyKey(b.title) !== key);
            return [
                {
                    id: `${key}_${Date.now()}`,
                    title: activeRemedy.title,
                    systemPage: activeRemedy.systemPage,
                    createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                },
                ...prev
            ];
        });
    }, [activeRemedy]);

    const runHeadingSearch = useCallback(async (rawQuery, jumpToFirst = true) => {
        const q = String(rawQuery || '').trim();
        if (!q || !pdfDocRef.current || !numPages) return;

        searchAbortRef.current.cancelled = true;
        const token = { cancelled: false };
        searchAbortRef.current = token;

        const qLower = q.toLowerCase();
        setSearching(true);
        setSearchProgress(0);
        setSearchResults([]);
        setActiveResultIdx(-1);
        setSearchStatus('Searching remedies...');
        setShowSearchDropdown(true);
        setShowSidebar(true);
        setSidebarTab('remedies');

        const matches = remedies
            .filter(r => r.title.toLowerCase().includes(qLower))
            .map(r => ({ remedy: r, snippet: r.title, source: 'Remedy' }));

        const batchSize = 60;
        for (let start = 1; start <= numPages; start += batchSize) {
            if (token.cancelled) return;
            const end = Math.min(numPages, start + batchSize - 1);
            for (let pg = start; pg <= end; pg++) {
                if (token.cancelled) return;
                const text = await getPageNormalizedText(pg);
                const idx = text.toLowerCase().indexOf(qLower);
                if (idx !== -1) {
                    const owner = [...remedies].reverse().find(r => Number(r.systemPage) <= pg) || remedies[0];
                    if (owner && !matches.some(m => normalizeRemedyKey(m.remedy.title) === normalizeRemedyKey(owner.title))) {
                        const snippet = text.slice(Math.max(0, idx - 25), Math.min(text.length, idx + q.length + 55));
                        matches.push({ remedy: owner, snippet: `${owner.title} — ${snippet}`, source: 'Text' });
                    }
                }
            }
            setSearchProgress(Math.min(100, Math.round((end / numPages) * 100)));
            setSearchResults([...matches]);
            await new Promise(r => setTimeout(r, 0));
        }

        if (token.cancelled) return;
        setSearching(false);
        setSearchProgress(100);
        setSearchStatus(matches.length ? `${matches.length} match${matches.length > 1 ? 'es' : ''}` : 'No remedy match found');
        if (matches.length && jumpToFirst) {
            setActiveResultIdx(0);
            await selectRemedy(matches[0].remedy);
        }
    }, [numPages, remedies, getPageNormalizedText, selectRemedy]);

    const handleSearchInputChange = useCallback((val) => {
        setSearchQuery(val);
        if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

        if (!val.trim()) {
            searchAbortRef.current.cancelled = true;
            setSearching(false);
            setSearchResults([]);
            setActiveResultIdx(-1);
            setSearchStatus('');
            setShowSearchDropdown(false);
            return;
        }

        const qLower = val.trim().toLowerCase();
        const quick = remedies
            .filter(r => r.title.toLowerCase().includes(qLower))
            .slice(0, 25)
            .map(r => ({ remedy: r, snippet: r.title, source: 'Remedy' }));

        if (quick.length) {
            setSearchResults(quick);
            setActiveResultIdx(0);
            setSearchStatus(`${quick.length} remedy match${quick.length > 1 ? 'es' : ''}`);
            setShowSearchDropdown(true);
        }

        searchDebounceRef.current = setTimeout(() => {
            if (val.trim().length >= 2) runHeadingSearch(val.trim(), false);
        }, 400);
    }, [remedies, runHeadingSearch]);

    const highlightQuery = useCallback((text) => {
        const q = searchQuery.trim();
        if (!q || q.length < 2) return text;
        const re = new RegExp(`(${escapeRegExp(q)})`, 'gi');
        const parts = text.split(re);
        return parts.map((part, idx) =>
            part.toLowerCase() === q.toLowerCase()
                ? <mark key={idx} className="bg-amber-300 text-slate-950 px-0.5 rounded">{part}</mark>
                : part
        );
    }, [searchQuery]);

    const baseCardWidth = Math.max(260, containerWidth);
    const zoomedContentWidth = Math.round((baseCardWidth - 16) * zoomLevel);
    const cardHeight = Math.max(280, Math.round(zoomedContentWidth * pageAspect));

    return (
        <div className={`fixed inset-0 z-[100] flex flex-col select-text ${modeStyles.stageBg}`}>
            <header className="bg-[#7a1c3b] text-white px-2.5 sm:px-4 py-2 shrink-0 relative border-b border-black/15 z-30">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                        {coverUrl && <img src={coverUrl} alt={bookTitle} className="w-7 h-9 object-cover rounded border border-white/30 shrink-0" />}
                        <div className="min-w-0">
                            <span className="text-xs sm:text-sm font-semibold truncate block">{bookTitle}</span>
                            <span className="text-[10px] text-white/80 truncate block">{bookAuthor}</span>
                        </div>
                    </div>

                    <div className="hidden lg:flex items-center gap-1.5 text-xs shrink-0">
                        <div className="flex items-center gap-1 bg-black/25 px-1.5 py-0.5 rounded mr-1">
                            <button type="button" onClick={() => setReadingMode('normal')} className={`px-2 py-0.5 rounded font-bold cursor-pointer ${readingMode === 'normal' ? 'bg-white text-slate-900' : 'text-white/80 hover:bg-white/15'}`}>White</button>
                            <button type="button" onClick={() => setReadingMode('brown')} className={`px-2 py-0.5 rounded font-bold cursor-pointer ${readingMode === 'brown' ? 'bg-[#e6ccb2] text-[#2c1d14]' : 'text-white/80 hover:bg-white/15'}`}>Sepia</button>
                            <button type="button" onClick={() => setReadingMode('dark')} className={`px-2 py-0.5 rounded font-bold cursor-pointer ${readingMode === 'dark' ? 'bg-slate-900 text-white border border-white/30' : 'text-white/80 hover:bg-white/15'}`}>Dark</button>
                        </div>

                        {viewMode === 'pdf' ? (
                            <>
                                <button type="button" onClick={() => applyZoom(zoomLevel - ZOOM_STEP)} className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer">-</button>
                                <span className="px-1 font-bold">{Math.round(zoomLevel * 100)}%</span>
                                <button type="button" onClick={() => applyZoom(zoomLevel + ZOOM_STEP)} className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer">+</button>
                                <button type="button" onClick={() => applyZoom(1.0)} className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer">Fit</button>
                                <form onSubmit={(e) => { e.preventDefault(); goToPdfPage(pageInput, true); }} className="flex items-center gap-1">
                                    <input type="text" inputMode="numeric" value={pageInput} onChange={(e) => setPageInput(e.target.value)} className="w-12 px-1.5 py-1 rounded bg-white text-slate-900 text-center font-bold outline-none" />
                                    <span>/ {numPages || '—'}</span>
                                    <button type="submit" className="px-2 py-1 rounded bg-black/30 font-bold cursor-pointer">GO</button>
                                </form>
                            </>
                        ) : (
                            <>
                                <button type="button" onClick={() => setFontSizePx(s => Math.max(14, s - 2))} className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer">A-</button>
                                <span className="px-1 font-bold">{fontSizePx}px</span>
                                <button type="button" onClick={() => setFontSizePx(s => Math.min(28, s + 2))} className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer">A+</button>
                            </>
                        )}

                        <button
                            type="button"
                            onClick={toggleBookmark}
                            className={`px-2.5 py-1 rounded font-bold cursor-pointer ${isCurrentRemedyBookmarked ? 'bg-amber-400 text-slate-950' : 'bg-white/15 hover:bg-white/25 text-white'}`}
                        >
                            {isCurrentRemedyBookmarked ? '★ Saved' : '☆ Bookmark'}
                        </button>

                        <div className="relative flex items-center gap-1 ml-1">
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    runHeadingSearch(searchQuery, true);
                                }}
                                className="flex items-center gap-1"
                            >
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onFocus={() => { if (searchResults.length > 0 || searchStatus) setShowSearchDropdown(true); }}
                                    onChange={(e) => handleSearchInputChange(e.target.value)}
                                    placeholder="Search remedy..."
                                    className="w-40 px-2 py-1 rounded bg-white text-slate-900 font-medium outline-none"
                                />
                                {searchQuery && (
                                    <button type="button" onClick={() => handleSearchInputChange('')} className="px-1.5 py-1 rounded bg-white/20 hover:bg-white/30 text-white font-bold cursor-pointer">✕</button>
                                )}
                                <button type="submit" disabled={loading || !searchQuery.trim()} className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold disabled:opacity-40 cursor-pointer">
                                    {searching ? `${searchProgress}%` : 'Find'}
                                </button>
                            </form>

                            {showSearchDropdown && (searchResults.length > 0 || searchStatus) && (
                                <div className="absolute right-0 top-10 w-80 max-w-[92vw] max-h-72 overflow-y-auto bg-white text-slate-900 border-2 border-blue-500 rounded-lg shadow-xl z-[120] p-1.5">
                                    <div className="flex items-center justify-between px-2 py-1 text-[11px] font-bold text-blue-700 border-b border-blue-100">
                                        <span>{searching ? `Scanning... ${searchProgress}%` : searchStatus}</span>
                                        <button type="button" onClick={() => setShowSearchDropdown(false)} className="text-slate-600 hover:text-red-600 font-bold cursor-pointer">✕</button>
                                    </div>
                                    {searchResults.map((res, idx) => (
                                        <button
                                            key={`${res.remedy.title}_${idx}`}
                                            type="button"
                                            onClick={async () => {
                                                setActiveResultIdx(idx);
                                                setShowSearchDropdown(false);
                                                await selectRemedy(res.remedy);
                                            }}
                                            className={`w-full text-left px-2.5 py-1.5 rounded text-xs transition cursor-pointer mb-0.5 ${idx === activeResultIdx ? 'bg-blue-600 text-white font-semibold' : 'bg-blue-50/70 text-blue-950 hover:bg-blue-100'}`}
                                        >
                                            <div className="truncate font-semibold">{res.snippet}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <button type="button" onClick={() => setShowSidebar(s => !s)} className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer">
                            Remedies ({remedies.length}) • ★ {bookmarks.length}
                        </button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                        <button type="button" onClick={() => setShowMobileControls(s => !s)} className="lg:hidden px-2.5 py-1 rounded bg-white/15 text-xs font-bold cursor-pointer">Tools</button>
                        <button type="button" onClick={onClose} className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-xs font-bold cursor-pointer">Close</button>
                    </div>
                </div>

                {showMobileControls && (
                    <div className="lg:hidden mt-2 pt-2 border-t border-white/20 flex flex-wrap items-center gap-1.5 text-xs">
                        <button type="button" onClick={() => setViewMode(m => (m === 'text' ? 'pdf' : 'text'))} className="px-2 py-1 rounded bg-amber-400 text-slate-950 font-bold">
                            {viewMode === 'text' ? 'Full Book PDF' : 'Text Reader'}
                        </button>
                        <button type="button" onClick={() => setReadingMode('normal')} className="px-2 py-1 rounded bg-white/15 font-bold">White</button>
                        <button type="button" onClick={() => setReadingMode('brown')} className="px-2 py-1 rounded bg-white/15 font-bold">Sepia</button>
                        <button type="button" onClick={() => setReadingMode('dark')} className="px-2 py-1 rounded bg-white/15 font-bold">Dark</button>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => handleSearchInputChange(e.target.value)}
                            placeholder="Search remedy..."
                            className="flex-1 min-w-[130px] px-2 py-1 rounded bg-white text-slate-900 outline-none"
                        />
                        <button type="button" onClick={() => setShowSidebar(s => !s)} className="px-2.5 py-1 rounded bg-white/15 font-bold">
                            Remedies ({remedies.length})
                        </button>
                    </div>
                )}
            </header>

            <div className="flex-1 min-h-0 flex overflow-hidden">
                {showSidebar && (
                    <aside className={`w-64 sm:w-72 shrink-0 border-r flex flex-col ${modeStyles.barBg}`}>
                        <div className="flex border-b border-current/15 text-[11px] font-bold">
                            <button
                                type="button"
                                onClick={() => {
                                    setSidebarTab('remedies');
                                    setViewMode('text');
                                    resetReaderScrollTop();
                                }}
                                className={`flex-1 py-2 px-1 cursor-pointer truncate ${sidebarTab === 'remedies' && viewMode === 'text' ? 'bg-[#7a1c3b] text-white' : 'opacity-75 hover:opacity-100'}`}
                            >
                                Remedies ({remedies.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setViewMode('pdf');
                                    goToPdfPage(activeRemedy?.systemPage || pageNumber || 1, true);
                                }}
                                className={`flex-1 py-2 px-1 cursor-pointer truncate ${viewMode === 'pdf' ? 'bg-[#7a1c3b] text-white' : 'opacity-75 hover:opacity-100'}`}
                                title="Switch to Full Book PDF View"
                            >
                                Full PDF
                            </button>
                            <button
                                type="button"
                                onClick={() => setSidebarTab('bookmarks')}
                                className={`px-2.5 py-2 cursor-pointer ${sidebarTab === 'bookmarks' ? 'bg-[#7a1c3b] text-white' : 'opacity-75 hover:opacity-100'}`}
                            >
                                ★ ({bookmarks.length})
                            </button>
                        </div>

                        {sidebarTab === 'remedies' ? (
                            <>
                                <div className="p-2 border-b border-current/15 space-y-1.5">
                                    <div className="flex items-center justify-between text-[11px] opacity-80">
                                        <span>Index: {tocSource}</span>
                                        <span>{mappingProgress}% ({scannedPagesCount}/{numPages || '—'})</span>
                                    </div>
                                    <div className="flex flex-wrap gap-1">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedLetter('ALL')}
                                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${selectedLetter === 'ALL' ? 'bg-[#7a1c3b] text-white' : modeStyles.chipBg}`}
                                        >
                                            ALL
                                        </button>
                                        {alphabet.map(ch => {
                                            const active = selectedLetter === ch;
                                            const hasItems = availableLetters.has(ch);
                                            return (
                                                <button
                                                    key={ch}
                                                    type="button"
                                                    disabled={!hasItems}
                                                    onClick={() => setSelectedLetter(ch)}
                                                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer disabled:opacity-30 ${active ? 'bg-[#7a1c3b] text-white' : modeStyles.chipBg}`}
                                                >
                                                    {ch}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>

                                <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                                    {filteredRemedies.length === 0 ? (
                                        <div className="text-xs opacity-70 p-3 text-center">No remedies found.</div>
                                    ) : (
                                        filteredRemedies.map((r, idx) => {
                                            const isCurrent = activeRemedy && normalizeRemedyKey(r.title) === normalizeRemedyKey(activeRemedy.title);
                                            return (
                                                <button
                                                    key={`${r.title}_${idx}`}
                                                    type="button"
                                                    onClick={() => selectRemedy(r)}
                                                    className={`w-full text-left px-3 py-2 rounded text-xs cursor-pointer transition ${isCurrent ? 'bg-[#7a1c3b] text-white font-semibold' : modeStyles.chipBg}`}
                                                >
                                                    <div className="truncate">{r.title}</div>
                                                </button>
                                            );
                                        })
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
                                {bookmarks.length === 0 ? (
                                    <div className="text-xs opacity-75 text-center py-6 px-2">
                                        No saved remedies yet. Click <strong>☆ Bookmark</strong> to save this remedy.
                                    </div>
                                ) : (
                                    bookmarks.map(bm => (
                                        <div
                                            key={bm.id}
                                            className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded text-xs ${modeStyles.chipBg}`}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => selectRemedy({ title: bm.title, systemPage: bm.systemPage })}
                                                className="flex-1 text-left min-w-0 cursor-pointer font-semibold truncate"
                                            >
                                                {bm.title}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setBookmarks(prev => prev.filter(x => x.id !== bm.id))}
                                                className="px-1.5 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold cursor-pointer"
                                            >
                                                ✕
                                            </button>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                    </aside>
                )}

                {viewMode === 'pdf' ? (
                    <main
                        ref={pdfContainerRef}
                        onScroll={handlePdfScroll}
                        className="flex-1 min-w-0 overflow-auto p-3 space-y-4"
                    >
                        {loading && (
                            <div className="h-full flex items-center justify-center text-sm font-semibold">
                                Loading PDF...
                            </div>
                        )}

                        {!loading && errorMsg && (
                            <div className="h-full flex items-center justify-center text-sm font-semibold text-red-600">
                                {errorMsg}
                            </div>
                        )}

                        {!loading && !errorMsg && visiblePages.map(pg => {
                            const isBookmarked = bookmarks.some(b => Number(b.systemPage) === pg);
                            return (
                                <div
                                    key={pg}
                                    ref={el => { cardRefs.current[pg] = el; }}
                                    className={`mx-auto border rounded-lg shadow-sm overflow-hidden transition ${modeStyles.paperBg}`}
                                    style={{ width: `${Math.max(baseCardWidth, zoomedContentWidth + 16)}px` }}
                                >
                                    <div className="px-3 py-1.5 text-[11px] font-semibold flex items-center justify-between border-b border-current/10">
                                        <span>
                                            PDF Page {pg} / {numPages} • Book Page {Math.max(1, pg - pageOffset)}
                                        </span>
                                        <div className="flex items-center gap-2">
                                            {isBookmarked && <span className="text-amber-500 font-bold">★ Bookmarked</span>}
                                            {!readyPages[pg] && <span className="opacity-70">Rendering...</span>}
                                        </div>
                                    </div>
                                    <div className="p-2 flex justify-center overflow-x-auto">
                                        <canvas
                                            ref={el => { canvasRefs.current[pg] = el; }}
                                            style={{
                                                width: `${zoomedContentWidth}px`,
                                                height: `${cardHeight}px`,
                                                filter: modeStyles.canvasFilter
                                            }}
                                            className="block max-w-none bg-white rounded"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </main>
                ) : (
                    <main ref={readerScrollRef} className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-5">
                        {loading && (
                            <div className="h-full flex items-center justify-center text-sm font-semibold">
                                Loading book index...
                            </div>
                        )}

                        {!loading && errorMsg && (
                            <div className="h-full flex items-center justify-center text-sm font-semibold text-red-600">
                                {errorMsg}
                            </div>
                        )}

                        {!loading && !errorMsg && (
                            <article className={`w-full border rounded-xl shadow-sm px-5 sm:px-9 py-6 sm:py-8 ${modeStyles.paperBg}`}>
                                <div className={`pb-4 mb-6 border-b flex flex-wrap items-center justify-between gap-2 ${modeStyles.headingColor}`}>
                                    <div>
                                        <div className="text-xs uppercase tracking-widest opacity-70 font-semibold">Remedy Reader</div>
                                        <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">
                                            {activeRemedy?.title || bookTitle}
                                        </h1>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={selectedRemedyIndex <= 0}
                                            onClick={() => {
                                                const prev = remedies[selectedRemedyIndex - 1];
                                                if (prev) selectRemedy(prev);
                                            }}
                                            className="px-3 py-1.5 rounded text-xs font-bold bg-slate-200 text-slate-900 disabled:opacity-40 cursor-pointer"
                                        >
                                            ← Previous
                                        </button>
                                        <button
                                            type="button"
                                            disabled={selectedRemedyIndex >= remedies.length - 1}
                                            onClick={() => {
                                                const next = remedies[selectedRemedyIndex + 1];
                                                if (next) selectRemedy(next);
                                            }}
                                            className="px-3 py-1.5 rounded text-xs font-bold bg-[#7a1c3b] text-white disabled:opacity-40 cursor-pointer"
                                        >
                                            Next →
                                        </button>
                                    </div>
                                </div>

                                {loadingRemedyText ? (
                                    <div className="py-12 text-center text-sm opacity-75">Extracting complete remedy content...</div>
                                ) : (
                                    <div className="space-y-4 leading-relaxed" style={{ fontSize: `${fontSizePx}px` }}>
                                        {remedyBlocks.map(block => {
                                            if (block.type === 'remedy-title') {
                                                return (
                                                    <h2
                                                        key={block.id}
                                                        className={`text-xl sm:text-2xl font-bold pt-2 pb-1 border-b ${modeStyles.headingColor}`}
                                                    >
                                                        {highlightQuery(stripRunningNumbers(block.text))}
                                                    </h2>
                                                );
                                            }
                                            if (block.type === 'heading') {
                                                return (
                                                    <h3
                                                        key={block.id}
                                                        className={`text-[1.08em] font-bold pt-4 pb-1 border-b ${modeStyles.headingColor}`}
                                                    >
                                                        {highlightQuery(block.text)}
                                                    </h3>
                                                );
                                            }
                                            return (
                                                <p key={block.id} className="m-0">
                                                    {highlightQuery(block.text)}
                                                </p>
                                            );
                                        })}
                                    </div>
                                )}
                            </article>
                        )}
                    </main>
                )}
            </div>
        </div>
    );
}
window.SecurePdfViewerModal = SecurePdfViewerModal;


const FALLBACK_BOOK_COVER = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='400' viewBox='0 0 300 400'><rect width='300' height='400' fill='%230B1325'/><rect x='18' y='18' width='264' height='364' rx='10' fill='none' stroke='%2300A884' stroke-opacity='0.45' stroke-width='2'/><text x='150' y='185' fill='%23ffffff' font-family='Arial,sans-serif' font-size='22' font-weight='bold' text-anchor='middle'>B.JainRx</text><text x='150' y='215' fill='%2334d399' font-family='Arial,sans-serif' font-size='13' text-anchor='middle'>Digital Homeopathy Library</text></svg>";

const HERO_BANNERS_STORAGE_KEY = 'bjainrx_hero_banners_v1';

const DEFAULT_HERO_BANNERS = [
    {
        id: 1,
        code: '01',
        alt: 'BJainRx Digital Homeopathy Library',
        image: '/images/01_digital-home_desktop_1920x650.png',
        fallbackImages: [],
        targetId: 'all-books-sidebar-section',
        category: '',
        isActive: true
    }
];

function getBaseHeroBanners() {
    if (typeof BJAINRX_HERO_BANNERS !== 'undefined' && Array.isArray(BJAINRX_HERO_BANNERS) && BJAINRX_HERO_BANNERS.length > 0) {
        return BJAINRX_HERO_BANNERS;
    }
    return DEFAULT_HERO_BANNERS;
}

function loadPersistedHeroBanners() {
    const baseList = getBaseHeroBanners();
    try {
        const raw = localStorage.getItem(HERO_BANNERS_STORAGE_KEY);
        if (!raw) return baseList;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
        }
    } catch (_) { }
    return baseList;
}

function savePersistedHeroBanners(banners) {
    try {
        localStorage.setItem(HERO_BANNERS_STORAGE_KEY, JSON.stringify(banners));
    } catch (_) { }
}

async function syncHeroBannersToServer(banners) {
    const endpoints = ['/api/admin/banners', '/api/banners'];
    for (const url of endpoints) {
        try {
            const res = await fetch(url, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ banners })
            });
            if (res.ok) return true;
        } catch (_) { }
    }
    return false;
}

function HeroBannerSlideImage({ banner }) {
    const candidates = useMemo(() => {
        const list = [banner.image, ...(banner.fallbackImages || [])].filter(Boolean);
        return Array.from(new Set(list));
    }, [banner]);

    const [srcIdx, setSrcIdx] = useState(0);
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
        setSrcIdx(0);
        setHidden(false);
    }, [banner.id, banner.image]);

    const currentSrc = candidates[srcIdx];

    if (hidden || !currentSrc) {
        return (
            <div className="w-full h-56 sm:h-[360px] lg:h-[460px] bg-slate-900 text-white flex flex-col items-center justify-center p-6 text-center">
                <span className="text-xs uppercase tracking-widest text-emerald-400 font-bold">B.JainRx Library</span>
                <p className="text-lg sm:text-2xl font-extrabold mt-1">{banner.alt || 'Featured Homeopathy Banner'}</p>
            </div>
        );
    }

    return (
        <img
            src={currentSrc}
            alt={banner.alt || `Banner ${banner.code || banner.id}`}
            onError={() => {
                if (srcIdx + 1 < candidates.length) {
                    setSrcIdx(prev => prev + 1);
                } else {
                    setHidden(true);
                }
            }}
            className="w-full h-auto sm:h-[360px] lg:h-[460px] object-contain sm:object-cover object-center block select-none"
        />
    );
}

const BJAINRX_BANNER_STORAGE_KEYS = [
    'bjainrx_hero_banners_v1',
    'bjainrx_hero_banners',
    'bjainrx_banners'
];

const BANNER_PAGE_OPTIONS = [
    { label: 'Contact Us Page (contact-us)', value: 'contact-us' },
    { label: 'Explore Library (explore-library)', value: 'explore-library' },
    { label: 'Plans & Pricing (user-plans)', value: 'user-plans' },
    { label: 'About Us (about-us)', value: 'about-us' },
    { label: 'My Library (my-library)', value: 'my-library' },
    { label: 'Admin Panel (admin)', value: 'admin' },
    { label: 'Home (home)', value: 'home' }
];

function readStoredHeroBanners() {
    for (const key of BJAINRX_BANNER_STORAGE_KEYS) {
        try {
            const raw = localStorage.getItem(key);
            if (!raw) continue;
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) {
                return parsed;
            }
        } catch (_) { }
    }
    return null;
}

function writeStoredHeroBanners(list) {
    const serialized = JSON.stringify(list);
    for (const key of BJAINRX_BANNER_STORAGE_KEYS) {
        try {
            localStorage.setItem(key, serialized);
        } catch (_) { }
    }
    try {
        window.dispatchEvent(new CustomEvent('bjainrx:banners-updated', { detail: list }));
    } catch (_) { }
}

function normalizeBannerTarget(raw) {
    const val = String(raw || '').trim();
    if (!val) return 'explore-library';
    if (/^https?:\/\//i.test(val)) return val;
    return val.replace(/^[#/]+/, '').replace(/\/+$/, '');
}

function Hero3DBannerShowcase({
    banners = DEFAULT_HERO_BANNERS,
    setSelectedCategoryFilter,
    scrollToHomeSection,
    user,
    openAuthModal,
    changeNavState
}) {
    const [liveBanners, setLiveBanners] = useState(() => {
        const stored = readStoredHeroBanners();
        if (stored && stored.length > 0) return stored;
        return Array.isArray(banners) ? banners : [];
    });

    useEffect(() => {
        const stored = readStoredHeroBanners();
        if (stored && stored.length > 0) {
            setLiveBanners(stored);
            return;
        }
        if (Array.isArray(banners) && banners.length > 0) {
            setLiveBanners(banners);
        }
    }, [banners]);

    useEffect(() => {
        const onUpdated = (e) => {
            if (Array.isArray(e?.detail) && e.detail.length > 0) {
                setLiveBanners(e.detail);
            }
        };
        window.addEventListener('bjainrx:banners-updated', onUpdated);
        return () => window.removeEventListener('bjainrx:banners-updated', onUpdated);
    }, []);

    const activeBanners = useMemo(() => {
        const baseList = typeof getBaseHeroBanners === 'function'
            ? getBaseHeroBanners()
            : (Array.isArray(DEFAULT_HERO_BANNERS) ? DEFAULT_HERO_BANNERS : []);
        const source = Array.isArray(liveBanners) && liveBanners.length > 0
            ? liveBanners
            : (Array.isArray(banners) && banners.length > 0 ? banners : baseList);

        const enabled = source.filter(b => b && b.isActive !== false);
        return enabled.length > 0 ? enabled : source;
    }, [liveBanners, banners]);

    const [activeIdx, setActiveIdx] = useState(0);
    const [paused, setPaused] = useState(false);

    const total = activeBanners.length;
    const safeIdx = activeIdx >= 0 && activeIdx < total ? activeIdx : 0;

    useEffect(() => {
        if (activeIdx >= total) setActiveIdx(0);
    }, [activeIdx, total]);

    const nextBanner = useCallback(() => {
        if (total <= 1) return;
        setActiveIdx(prev => (prev + 1) % total);
    }, [total]);

    const prevBanner = useCallback(() => {
        if (total <= 1) return;
        setActiveIdx(prev => (prev - 1 + total) % total);
    }, [total]);

    useEffect(() => {
        if (paused || total <= 1) return;
        const timer = setInterval(() => {
            nextBanner();
        }, 4200);
        return () => clearInterval(timer);
    }, [paused, nextBanner, total]);

    const KNOWN_TABS = useMemo(() => new Set([
        'home', 'store', 'about-us', 'explore-library', 'contact-us', 'admin',
        'vendor-profile', 'reader-profile', 'user-plans', 'subscription-checkout',
        'subscription-management', 'auth', 'my-library', 'user-profile',
        'book-plans', 'book-detail'
    ]), []);

    const isAdminUser = Boolean(
        user?.isAdmin ||
        String(user?.role || '').toLowerCase() === 'admin'
    );

    const executeBannerAction = useCallback((banner) => {
        if (!banner) return;

        if (banner.adminOnly && !isAdminUser) {
            if (!user?.isLoggedIn && typeof openAuthModal === 'function') {
                openAuthModal('login');
                return;
            }
            window.__bjainrxTriggerToast?.('Ye banner sirf Admin ke liye hai.', 'error');
            return;
        }

        if (banner.requireAuth && !user?.isLoggedIn) {
            if (typeof openAuthModal === 'function') {
                openAuthModal('login');
            }
            return;
        }

        if (banner.category && typeof setSelectedCategoryFilter === 'function') {
            setSelectedCategoryFilter(banner.category);
        }

        const target = normalizeBannerTarget(banner.href || banner.targetId || 'explore-library');

        if (/^https?:\/\//i.test(target)) {
            window.open(target, '_blank', 'noopener,noreferrer');
            return;
        }

        const tabKey = target.toLowerCase();
        if (KNOWN_TABS.has(tabKey) && typeof changeNavState === 'function') {
            changeNavState({ activeTab: tabKey });
            window.scrollTo({ top: 0, behavior: 'smooth' });
            return;
        }

        if (typeof scrollToHomeSection === 'function' && document.getElementById(target)) {
            scrollToHomeSection(target);
            return;
        }

        if (typeof changeNavState === 'function') {
            changeNavState({ activeTab: tabKey || 'explore-library' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [isAdminUser, user?.isLoggedIn, openAuthModal, setSelectedCategoryFilter, changeNavState, scrollToHomeSection, KNOWN_TABS]);

    if (total === 0) return null;

    return (
        <section
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="relative w-full overflow-hidden border-b border-slate-200 bg-white">
            <div className="relative w-full overflow-hidden">
                <div
                    style={{
                        width: `${total * 100}%`,
                        transform: `translateX(-${(safeIdx * 100) / total}%)`
                    }}
                    className="flex transition-transform duration-700 ease-in-out">
                    {activeBanners.map((b) => {
                        const targetLabel = normalizeBannerTarget(b.href || b.targetId || 'explore-library');
                        return (
                            <div
                                key={b.id}
                                style={{ width: `${100 / total}%` }}
                                role="link"
                                tabIndex={0}
                                aria-label={b.alt || `Open ${targetLabel}`}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        executeBannerAction(b);
                                    }
                                }}
                                onClick={() => executeBannerAction(b)}
                                className="relative shrink-0 cursor-pointer group select-none">
                                <div className="block w-full pointer-events-none">
                                    <HeroBannerSlideImage banner={b} />
                                </div>
                            </div>
                        );
                    })}
                </div>

                {total > 1 && (
                    <>
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); prevBanner(); }}
                            aria-label="Previous Banner"
                            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center text-xs cursor-pointer transition">
                            <i className="fa-solid fa-chevron-left"></i>
                        </button>
                        <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); nextBanner(); }}
                            aria-label="Next Banner"
                            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-black/35 hover:bg-black/55 text-white flex items-center justify-center text-xs cursor-pointer transition">
                            <i className="fa-solid fa-chevron-right"></i>
                        </button>
                    </>
                )}
            </div>
        </section>
    );
}
function SingleRowAutoCarousel({
    items,
    renderItem,
    stepPx = 280,
    intervalMs = 2800,
    emptyState = null,
    headerLeft = null,
    headerRight = null
}) {
    const trackRef = React.useRef(null);
    const [isPaused, setIsPaused] = React.useState(false);

    const scrollStep = React.useCallback((direction = 'next') => {
        const el = trackRef.current;
        if (!el) return;

        if (direction === 'prev') {
            if (el.scrollLeft <= 2) {
                el.scrollTo({ left: Math.max(0, el.scrollWidth - el.clientWidth), behavior: 'smooth' });
            } else {
                el.scrollBy({ left: -stepPx, behavior: 'smooth' });
            }
            return;
        }

        const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
        if (maxScroll <= 2) return;

        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) {
            el.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
            el.scrollBy({ left: stepPx, behavior: 'smooth' });
        }
    }, [stepPx]);

    React.useEffect(() => {
        if (isPaused || !Array.isArray(items) || items.length <= 1) return;
        const timer = setInterval(() => {
            scrollStep('next');
        }, intervalMs);
        return () => clearInterval(timer);
    }, [isPaused, items, intervalMs, scrollStep]);

    const navButtons = Array.isArray(items) && items.length > 1 ? (
        <div className="flex items-center gap-1.5 shrink-0">
            <button
                type="button"
                onClick={() => scrollStep('prev')}
                aria-label="Previous Item"
                className="w-7 h-7 rounded-full bg-navyDark hover:bg-emeraldPrimary text-white flex items-center justify-center text-xs transition cursor-pointer shadow-xs">
                <i className="fa-solid fa-chevron-left"></i>
            </button>
            <button
                type="button"
                onClick={() => scrollStep('next')}
                aria-label="Next Item"
                className="w-7 h-7 rounded-full bg-navyDark hover:bg-emeraldPrimary text-white flex items-center justify-center text-xs transition cursor-pointer shadow-xs">
                <i className="fa-solid fa-chevron-right"></i>
            </button>
        </div>
    ) : null;

    if (!Array.isArray(items) || items.length === 0) {
        return (
            <div className="space-y-2">
                {(headerLeft || headerRight) && (
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">{headerLeft}</div>
                        <div className="flex items-center gap-3 shrink-0">{headerRight}</div>
                    </div>
                )}
                {emptyState}
            </div>
        );
    }

    return (
        <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className="relative w-full space-y-2.5 overflow-hidden">
            {(headerLeft || headerRight || navButtons) && (
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">{headerLeft}</div>
                    <div className="flex items-center gap-3 shrink-0">
                        {headerRight}
                        {navButtons}
                    </div>
                </div>
            )}

            <div
                ref={trackRef}
                onPointerDown={() => setIsPaused(true)}
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                className="flex flex-nowrap items-stretch gap-4 overflow-x-auto overflow-y-hidden no-scrollbar scroll-smooth pb-1">
                {items.map((item, index) => renderItem(item, index))}
            </div>
        </div>
    );
}
function AdminBannerManagerModal({
    isOpen,
    onClose,
    banners,
    onSaveBanners,
    triggerToast
}) {
    const [draftBanners, setDraftBanners] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [formState, setFormState] = useState({
        image: '',
        fileName: '',
        href: 'contact-us',
        adminOnly: false,
        isActive: true
    });
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;
        const stored = readStoredHeroBanners();
        const fallbackList = typeof BJAINRX_HERO_BANNERS !== 'undefined'
            ? BJAINRX_HERO_BANNERS
            : (Array.isArray(DEFAULT_HERO_BANNERS) ? DEFAULT_HERO_BANNERS : []);
        const initialList = (stored && stored.length > 0)
            ? stored
            : (Array.isArray(banners) && banners.length > 0 ? banners : fallbackList);

        setDraftBanners(initialList.map(b => ({ ...b })));
        setEditingId(null);
        setFormState({
            image: '',
            fileName: '',
            href: 'contact-us',
            adminOnly: false,
            isActive: true
        });
    }, [isOpen, banners]);

    if (!isOpen) return null;

    const compressUploadedImage = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('File read failed'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('Invalid image'));
            img.onload = () => {
                const maxW = 1600;
                const scale = img.width > maxW ? maxW / img.width : 1;
                const width = Math.round(img.width * scale);
                const height = Math.round(img.height * scale);

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve(String(reader.result));
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);

                const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
                const quality = mime === 'image/jpeg' ? 0.82 : undefined;
                resolve(quality !== undefined ? canvas.toDataURL(mime, quality) : canvas.toDataURL(mime));
            };
            img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
    });

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            triggerToast?.('Please select a valid image file (PNG, JPG, WEBP).', 'error');
            e.target.value = '';
            return;
        }
        if (file.size > 8 * 1024 * 1024) {
            triggerToast?.('Image size 8MB se kam rakhein.', 'error');
            e.target.value = '';
            return;
        }
        try {
            const compressedDataUrl = await compressUploadedImage(file);
            setFormState(prev => ({
                ...prev,
                image: compressedDataUrl,
                fileName: file.name
            }));
            triggerToast?.('Image ready! Ab "+ Add Banner" par click karein.');
        } catch (_) {
            triggerToast?.('Image process karne mein problem aayi.', 'error');
        }
    };

    const handleAddOrUpdateBanner = (e) => {
        e.preventDefault();
        if (!formState.image.trim()) {
            triggerToast?.('Pehle Banner Image upload karein.', 'error');
            return;
        }

        const cleanHref = normalizeBannerTarget(formState.href || 'contact-us');

        if (editingId !== null) {
            setDraftBanners(prev => prev.map(item =>
                item.id === editingId
                    ? {
                        ...item,
                        alt: `Banner -> ${cleanHref}`,
                        image: formState.image.trim(),
                        linkType: 'url',
                        href: cleanHref,
                        targetId: cleanHref,
                        buttons: [],
                        adminOnly: Boolean(formState.adminOnly),
                        isActive: Boolean(formState.isActive)
                    }
                    : item
            ));
            triggerToast?.('Banner updated in list. Save & Update Home Banner dabayein.');
        } else {
            const nextId = Date.now();
            const codeNum = String(draftBanners.length + 1).padStart(2, '0');
            setDraftBanners(prev => [
                {
                    id: nextId,
                    code: codeNum,
                    alt: `Banner -> ${cleanHref}`,
                    image: formState.image.trim(),
                    fallbackImages: [],
                    linkType: 'url',
                    href: cleanHref,
                    targetId: cleanHref,
                    buttons: [],
                    adminOnly: Boolean(formState.adminOnly),
                    isActive: Boolean(formState.isActive)
                },
                ...prev
            ]);
            triggerToast?.('Banner list mein add ho gaya! Ab "Save & Update Home Banner" dabayein.');
        }

        setEditingId(null);
        setFormState({
            image: '',
            fileName: '',
            href: 'contact-us',
            adminOnly: false,
            isActive: true
        });
    };

    const moveBanner = (index, dir) => {
        const targetIdx = index + dir;
        if (targetIdx < 0 || targetIdx >= draftBanners.length) return;
        const copy = [...draftBanners];
        const [moved] = copy.splice(index, 1);
        copy.splice(targetIdx, 0, moved);
        setDraftBanners(copy);
    };

    const handleStartEdit = (banner) => {
        if (!banner) return;
        setEditingId(banner.id);
        setFormState({
            image: banner.image || '',
            fileName: '',
            href: banner.href || banner.targetId || 'contact-us',
            adminOnly: Boolean(banner.adminOnly),
            isActive: banner.isActive !== false
        });
    };

    const deleteBanner = (id) => {
        if (draftBanners.length <= 1) {
            triggerToast?.('Kam se kam 1 banner active rehna zaroori hai.', 'error');
            return;
        }
        setDraftBanners(prev => prev.filter(b => b.id !== id));
    };

    const handlePublishChanges = async () => {
        setSaving(true);
        try {
            const cleanList = draftBanners.map((b, i) => ({
                ...b,
                code: String(i + 1).padStart(2, '0'),
                linkType: 'url',
                href: normalizeBannerTarget(b.href || b.targetId || 'explore-library'),
                targetId: normalizeBannerTarget(b.href || b.targetId || 'explore-library'),
                buttons: [],
                isActive: b.isActive !== false
            }));

            writeStoredHeroBanners(cleanList);

            if (typeof onSaveBanners === 'function') {
                await onSaveBanners(cleanList);
            }

            triggerToast?.('Home banners saved & updated!');
            onClose();
        } catch (err) {
            triggerToast?.('Local save ho gaya, par server sync check karein: ' + (err?.message || ''), 'error');
            onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-[110] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[92vh] flex flex-col">
                <div className="bg-[#0B1325] text-white px-5 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
                    <div>
                        <h3 className="text-base sm:text-lg font-black flex items-center gap-2">
                            <i className="fa-solid fa-images text-[#00A884]"></i>
                            <span>Home Page Banner Manager</span>
                        </h3>
                        <p className="text-[11px] text-slate-300">
                            Upload image, select target page (e.g. contact-us), then click Save &amp; Update Home Banner.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-lg bg-white/10 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer transition">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50">
                    <form onSubmit={handleAddOrUpdateBanner} className="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 space-y-4 h-fit text-xs">
                        <h4 className="font-black text-sm text-[#0B1325] border-b pb-2">
                            {editingId !== null ? 'Edit Banner Slide' : 'Upload Banner & Target Page'}
                        </h4>

                        <div>
                            <label className="font-bold text-slate-700 block mb-1">
                                1. Upload Banner Image {editingId === null ? '*' : '(Optional)'}
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                required={editingId === null && !formState.image}
                                onChange={handleFileUpload}
                                className="w-full text-[11px] text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:font-bold file:bg-[#00A884]/15 file:text-[#00A884] hover:file:bg-[#00A884]/25 cursor-pointer border border-dashed border-slate-300 rounded-lg p-2 bg-slate-50"
                            />
                            {formState.fileName && (
                                <p className="text-[11px] text-emerald-700 font-semibold mt-1 truncate">
                                    Selected: {formState.fileName}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="font-bold text-slate-700 block mb-1">
                                2. Target Page / Hyperlink *
                            </label>
                            <select
                                value={BANNER_PAGE_OPTIONS.some(o => o.value === formState.href) ? formState.href : '__custom__'}
                                onChange={e => {
                                    if (e.target.value !== '__custom__') {
                                        setFormState(prev => ({ ...prev, href: e.target.value }));
                                    }
                                }}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 mb-2 outline-none focus:border-[#00A884] bg-white">
                                {BANNER_PAGE_OPTIONS.map(opt => (
                                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                                ))}
                                <option value="__custom__">Custom URL / Route</option>
                            </select>
                            <input
                                type="text"
                                required
                                value={formState.href}
                                onChange={e => setFormState({ ...formState, href: e.target.value })}
                                placeholder="contact-us or https://example.com/page"
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 outline-none focus:border-[#00A884]"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formState.isActive}
                                    onChange={e => setFormState({ ...formState, isActive: e.target.checked })}
                                    className="w-4 h-4 accent-[#00A884]"
                                />
                                <span>Show on Home Page</span>
                            </label>

                            <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={formState.adminOnly}
                                    onChange={e => setFormState({ ...formState, adminOnly: e.target.checked })}
                                    className="w-4 h-4 accent-[#0B1325]"
                                />
                                <span>Admin Only Click Access</span>
                            </label>
                        </div>

                        {formState.image && (
                            <div className="rounded-lg overflow-hidden border border-slate-200 bg-slate-100 p-1.5">
                                <img
                                    src={formState.image}
                                    alt="Preview"
                                    onError={e => { e.currentTarget.style.display = 'none'; }}
                                    className="w-full h-28 object-cover rounded"
                                />
                            </div>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                            <button
                                type="submit"
                                className="flex-1 bg-[#00A884] hover:bg-emerald-700 text-white font-bold py-2.5 rounded-lg cursor-pointer transition">
                                {editingId !== null ? 'Update Banner' : '+ Add Banner'}
                            </button>
                            {editingId !== null && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingId(null);
                                        setFormState({ image: '', fileName: '', href: 'contact-us', adminOnly: false, isActive: true });
                                    }}
                                    className="px-3 py-2.5 bg-slate-200 text-slate-700 font-bold rounded-lg cursor-pointer">
                                    Cancel
                                </button>
                            )}
                        </div>
                    </form>

                    <div className="lg:col-span-7 space-y-3">
                        <div className="flex items-center justify-between">
                            <h4 className="font-black text-sm text-[#0B1325]">Configured Banners ({draftBanners.length})</h4>
                        </div>

                        <div className="space-y-2.5">
                            {draftBanners.map((b, idx) => (
                                <div key={b.id} className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <img
                                            src={b.image}
                                            alt={b.alt || 'Banner'}
                                            onError={e => { e.currentTarget.src = FALLBACK_BOOK_COVER; }}
                                            className="w-20 h-12 object-cover rounded-lg border border-slate-200 shrink-0 bg-slate-100"
                                        />
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                <span className="text-[10px] font-black bg-slate-900 text-white px-1.5 py-0.5 rounded">#{idx + 1}</span>
                                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${b.isActive !== false ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                                                    {b.isActive !== false ? 'Active' : 'Hidden'}
                                                </span>
                                                {b.adminOnly && (
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                                        Admin Only
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-[11px] font-semibold text-emerald-700 truncate mt-1">
                                                Link: {b.href || b.targetId || 'explore-library'}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0 text-xs">
                                        <button type="button" onClick={() => moveBanner(idx, -1)} disabled={idx === 0} title="Move Up" className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer">
                                            <i className="fa-solid fa-arrow-up"></i>
                                        </button>
                                        <button type="button" onClick={() => moveBanner(idx, 1)} disabled={idx === draftBanners.length - 1} title="Move Down" className="p-1.5 rounded hover:bg-slate-100 disabled:opacity-30 cursor-pointer">
                                            <i className="fa-solid fa-arrow-down"></i>
                                        </button>
                                        <button type="button" onClick={() => handleStartEdit(b)} title="Edit" className="p-1.5 rounded text-blue-600 hover:bg-blue-50 cursor-pointer">
                                            <i className="fa-solid fa-pen"></i>
                                        </button>
                                        <button type="button" onClick={() => deleteBanner(b.id)} title="Delete" className="p-1.5 rounded text-red-600 hover:bg-red-50 cursor-pointer">
                                            <i className="fa-solid fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={handlePublishChanges}
                        className="px-5 py-2 rounded-xl bg-[#0B1325] hover:bg-slate-800 text-white font-bold text-xs shadow cursor-pointer flex items-center gap-2">
                        <i className="fa-solid fa-check text-[#00A884]"></i>
                        <span>{saving ? 'Saving Banners...' : 'Save & Update Home Banner'}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}

// ----------------------------------------------------------------------
// MAIN APPLICATION COMPONENT WITH INTERNAL BROWSER HISTORY ROUTER
// ----------------------------------------------------------------------
function App() {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');

    const [selectedDetailBook, setSelectedDetailBook] = useState(null);
    const [heroBanners, setHeroBanners] = useState(() => loadPersistedHeroBanners());
    const [isBannerManagerOpen, setIsBannerManagerOpen] = useState(false);

    useEffect(() => {
        let active = true;
        (async () => {
            for (const url of ['/api/admin/banners', '/api/banners']) {
                try {
                    const res = await fetch(url);
                    if (!res.ok) continue;
                    const data = await window.safeJsonParse(res);
                    const list = Array.isArray(data) ? data : data?.banners;
                    if (active && Array.isArray(list) && list.length > 0) {
                        setHeroBanners(list);
                        savePersistedHeroBanners(list);
                        break;
                    }
                } catch (_) { }
            }
        })();
        return () => { active = false; };
    }, []);

    const handleSaveHeroBanners = useCallback(async (updatedBanners) => {
        const cleanList = Array.isArray(updatedBanners) && updatedBanners.length > 0
            ? updatedBanners
            : getBaseHeroBanners();
        setHeroBanners(cleanList);
        savePersistedHeroBanners(cleanList);
        await syncHeroBannersToServer(cleanList);
        const toastFn = typeof triggerToast === 'function'
            ? triggerToast
            : window.__bjainrxTriggerToast;
        if (typeof toastFn === 'function') {
            toastFn('Home page banners updated successfully!');
        }
    }, []);

    const handleOpenBookDetail = (bookItem) => {
        if (typeof isAdmin !== 'undefined' && isAdmin) {
            if (typeof handleOpenPdfModal === 'function') handleOpenPdfModal(bookItem);
            return;
        }
        if (!bookItem) return;
        setSelectedDetailBook({
            ...bookItem,
            publishingYear: getBookPublishingYear(bookItem) || bookItem.publishingYear || ''
        });
        setActiveTab('book-detail');
        if (typeof changeNavState === 'function') {
            changeNavState({ activeTab: 'book-detail' });
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isAnnualBilling, setIsAnnualBilling] = useState(false);
    const [isAuthOpen, setIsAuthOpen] = useState(false);
    const [authMode, setAuthMode] = useState('login');

    const [profileDropdown, setProfileDropdown] = useState(false);
    const [activeTab, setActiveTab] = useState('store');
    const [profileSectionState, setProfileSectionState] = useState(null);

    const [searchFieldMode, setSearchFieldMode] = useState('all'); // 'all' | 'title' | 'isbn' | 'category'
    const [isListeningVoice, setIsListeningVoice] = useState(false);
    const [voiceSearchNotice, setVoiceSearchNotice] = useState('');
    const voiceRecognitionRef = useRef(null);
    const [remoteIsbnMap, setRemoteIsbnMap] = useState({});
    const extractBookIsbn = useCallback((book) => {
        if (!book || typeof book !== 'object') return '';

        const keys = [
            'ISBN', 'isbn', 'Isbn',
            'isbn13', 'ISBN13', 'isbn10', 'ISBN10',
            'ItemNo', 'itemNo', 'itemCode', 'ItemCode'
        ];

        for (const k of keys) {
            const val = book[k];
            if (val !== undefined && val !== null && String(val).trim() !== '') {
                return String(val).trim();
            }
        }

        if (book.raw && typeof book.raw === 'object') {
            for (const k of keys) {
                const val = book.raw[k];
                if (val !== undefined && val !== null && String(val).trim() !== '') {
                    return String(val).trim();
                }
            }
        }

        const bookId = String(book?.id || book?.Id || book?.raw?.id || book?.raw?.Id || '').trim();
        if (
            bookId &&
            typeof remoteIsbnMap !== 'undefined' &&
            remoteIsbnMap &&
            remoteIsbnMap[bookId]
        ) {
            return String(remoteIsbnMap[bookId]).trim();
        }

        return '';
    }, [typeof remoteIsbnMap !== 'undefined' ? remoteIsbnMap : null]);


    const handleToggleVoiceSearch = useCallback(() => {
        const SpeechRecognitionAPI =
            typeof window !== 'undefined' &&
            (window.SpeechRecognition || window.webkitSpeechRecognition);

        if (!SpeechRecognitionAPI) {
            setVoiceSearchNotice('Voice search is not supported in this browser. Type book name, ISBN, or category.');
            return;
        }

        if (isListeningVoice && voiceRecognitionRef.current) {
            try { voiceRecognitionRef.current.stop(); } catch (err) { }
            setIsListeningVoice(false);
            setVoiceSearchNotice('');
            return;
        }

        try {
            const recognition = new SpeechRecognitionAPI();
            recognition.lang = 'en-IN';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;
            voiceRecognitionRef.current = recognition;

            setIsListeningVoice(true);
            setVoiceSearchNotice('Listening... Bolkar book name, ISBN ya category batayein');

            recognition.onresult = (event) => {
                const spoken = (event?.results?.[0]?.[0]?.transcript || '').trim();
                if (spoken) {
                    setSearchQuery(spoken);
                    setVoiceSearchNotice(`Voice search: "${spoken}"`);
                    if (activeTab !== 'store') changeNavState({ activeTab: 'store' });
                }
            };

            recognition.onerror = (event) => {
                const code = event?.error || '';
                if (code === 'not-allowed') {
                    setVoiceSearchNotice('Mic permission blocked. Browser mein microphone allow karein.');
                } else if (code === 'no-speech') {
                    setVoiceSearchNotice('Koi aawaz nahi suni gayi. Dobara mic button dabayein.');
                } else {
                    setVoiceSearchNotice('Voice search abhi available nahi hai. Text search use karein.');
                }
            };

            recognition.onend = () => {
                setIsListeningVoice(false);
                voiceRecognitionRef.current = null;
            };

            recognition.start();
        } catch (err) {
            setIsListeningVoice(false);
            setVoiceSearchNotice('Voice search start nahi ho paaya.');
        }
    }, [isListeningVoice, activeTab]);

    useEffect(() => {
        return () => {
            try {
                if (voiceRecognitionRef.current) voiceRecognitionRef.current.stop();
            } catch (err) { }
        };
    }, []);
    const [forceProfileOnboarding, setForceProfileOnboarding] = useState(false);

    const [masterDropdownOpen, setMasterDropdownOpen] = useState(false);
    const [selectedMaster, setSelectedMaster] = useState('items');
    const [adminSidebarOpen, setAdminSidebarOpen] = useState(false);
    const [adminSearchTerm, setAdminSearchTerm] = useState('');
    const [currentPage, setCurrentPage] = useState(1);

  
    useEffect(() => {
        const handleOutsideClick = (e) => {
            if (!e.target.closest('[data-dropdown-container]')) {
                setProfileDropdown(false);
                setMasterDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick);
        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
        };
    }, []);

    const [bookPageMode, setBookPageMode] = useState('list');
    const [authorPageMode, setAuthorPageMode] = useState('list');
    const [categoryPageMode, setCategoryPageMode] = useState('list');
    const [languagePageMode, setLanguagePageMode] = useState('list');
    const [planPageMode, setPlanPageMode] = useState('list');

    const [selectedMasterIds, setSelectedMasterIds] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);

    const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
    const [showAddLanguageModal, setShowAddLanguageModal] = useState(false);
    const [showAddAuthorModal, setShowAddAuthorModal] = useState(false);
    const [showBulkUploadModal, setShowBulkUploadModal] = useState(false);

    const [toast, setToast] = useState({ show: false, message: '', type: 'success' });

    const [deleteConfirmModal, setDeleteConfirmModal] = useState({
        show: false,
        id: null,
        ids: [],
        title: '',
        type: ''
    });

    const [quickCategoryName, setQuickCategoryName] = useState('');
    const [quickCategoryCode, setQuickCategoryCode] = useState('');
    const [quickLanguageName, setQuickLanguageName] = useState('');
    const [quickAuthorName, setQuickAuthorName] = useState('');

    const [rowsPerPage, setRowsPerPage] = useState(10);
    useEffect(() => {
        setCurrentPage(1);
        setAdminSearchTerm('');
    }, [selectedMaster, rowsPerPage]);
    const [visibleColumns, setVisibleColumns] = useState({
        col1: true,
        col2: true,
        col3: true
    });

    const [categoriesList, setCategoriesList] = useState([]);
    const [customersList, setCustomersList] = useState([]);
    const [authorsList, setAuthorsList] = useState([]);
    const [vendorsList, setVendorsList] = useState([]);
    const [languagesList, setLanguagesList] = useState([]);
    const [keywordsList, setKeywordsList] = useState([]);
    const [plansList, setPlansList] = useState([]);
    const [storeBooks, setStoreBooks] = useState([]);
    
    useEffect(() => {
        const qTrim = String(searchQuery || '').trim();
        if (!qTrim || searchFieldMode !== 'isbn') return;
        if (!Array.isArray(storeBooks) || storeBooks.length === 0) return;

        const hasAnyIsbn = storeBooks.some(b => Boolean(extractBookIsbn(b)));
        if (hasAnyIsbn) return;

        let cancelled = false;
        const fetchMissingIsbns = async () => {
            const targets = storeBooks.slice(0, 25);
            const updates = {};

            await Promise.allSettled(
                targets.map(async (b) => {
                    const id = String(b?.id || b?.Id || b?.raw?.id || b?.raw?.Id || '').trim();
                    if (!id || remoteIsbnMap[id]) return;

                    const endpoints = [
                        `/api/single-book/book-preview/${encodeURIComponent(id)}`,
                        `/api/author/book/${encodeURIComponent(id)}`
                    ];

                    for (const url of endpoints) {
                        try {
                            const res = await fetch(url);
                            if (res.ok) {
                                const data = typeof window.safeJsonParse === 'function'
                                    ? await window.safeJsonParse(res)
                                    : await res.json();
                                const foundIsbn = String(data?.isbn || data?.ISBN || data?.Isbn || '').trim();
                                if (foundIsbn) {
                                    updates[id] = foundIsbn;
                                    break;
                                }
                            }
                        } catch (e) { }
                    }
                })
            );

            if (!cancelled && Object.keys(updates).length > 0) {
                setRemoteIsbnMap(prev => ({ ...prev, ...updates }));
            }
        };

        fetchMissingIsbns();
        return () => { cancelled = true; };
    }, [searchQuery, searchFieldMode, storeBooks, extractBookIsbn, remoteIsbnMap]);
    const [storeJournals, setStoreJournals] = useState([]);
    const [contactMessages, setContactMessages] = useState([]);
    const [contactForm, setContactForm] = useState({
        senderName: '',
        emailAddress: '',
        inquiryCategory: 'Reader Subscription Assistance',
        messageText: ''
    });
    const [sendingContact, setSendingContact] = useState(false);
    const [myAuthorBooks, setMyAuthorBooks] = useState([]);
    const [loadingBooks, setLoadingBooks] = useState(false);

    const [editingPlan, setEditingPlan] = useState(null);
    const [editingAuthor, setEditingAuthor] = useState(null);
    const [editingCategory, setEditingCategory] = useState(null);
    const [editingLanguage, setEditingLanguage] = useState(null);

    const [editingKeyword, setEditingKeyword] = useState(null);
    const [editKwName, setEditKwName] = useState('');
    const [editKwDesc, setEditKwDesc] = useState('');
    const [isUpdatingKeyword, setIsUpdatingKeyword] = useState(false);

    const [editingCustomer, setEditingCustomer] = useState(null);
    const [editCustName, setEditCustName] = useState('');
    const [editCustMobile, setEditCustMobile] = useState('');
    const [editCustEmail, setEditCustEmail] = useState('');
    const [editCustAddress, setEditCustAddress] = useState('');
    const [isUpdatingCustomer, setIsUpdatingCustomer] = useState(false);
    const [singleBookCheckoutModal, setSingleBookCheckoutModal] = useState(null);
    const [singleBookPreviewData, setSingleBookPreviewData] = useState(null);
    const [isLoadingBookPreview, setIsLoadingBookPreview] = useState(false);
    const [suggestedBundlesForBook, setSuggestedBundlesForBook] = useState([]);
    const [expandedBundleId, setExpandedBundleId] = useState(null);
    const [selectedAccessDays, setSelectedAccessDays] = useState(365);
    const [isPurchasingSingleBook, setIsPurchasingSingleBook] = useState(false);

    const handleOpenSingleBookCheckoutWithSuggestion = async (bookObj) => {
        setSingleBookCheckoutModal(bookObj);
        setSingleBookPreviewData(null);
        setSuggestedBundlesForBook([]);
        setSelectedAccessDays(365);

        const targetId = bookObj?.id || bookObj?.Id;
        if (!targetId) return;

        setIsLoadingBookPreview(true);
        try {
            const res = await fetch(`/api/single-book/book-preview/${targetId}`);
            if (res.ok) {
                const details = await window.safeJsonParse(res);
                setSingleBookPreviewData(details);
                setSuggestedBundlesForBook(Array.isArray(details.matchingBundles) ? details.matchingBundles : []);
            }
        } catch (err) {
            console.warn("Book preview fetch warning:", err);
        } finally {
            setIsLoadingBookPreview(false);
        }
    };
    const startSingleBookCheckoutFlow = () => {
        if (!singleBookCheckoutModal) return;
        const bk = singleBookPreviewData?.book || singleBookCheckoutModal;
        const bookId = bk.id || bk.Id || singleBookCheckoutModal.id || singleBookCheckoutModal.Id;
        const title = bk.itemName || bk.ItemName || bk.title || 'Single Book';
        const price = Number(bk.price ?? bk.Price ?? 0);

        setCheckoutContext({
            type: 'single-book',
            validityDays: selectedAccessDays,
            item: {
                id: bookId,
                planName: `Single Book: ${title}`,
                price: price,
                validityInDays: selectedAccessDays,
                billingPeriod: `${selectedAccessDays} Days Access`,
                raw: { ...bk, bookId, validityDays: selectedAccessDays }
            }
        });
        setSelectedCheckoutPlan({
            id: bookId,
            planName: `Single Book: ${title}`,
            price: price,
            validityInDays: selectedAccessDays,
            billingPeriod: `${selectedAccessDays} Days Access`
        });
        setSingleBookCheckoutModal(null);
        changeNavState({ activeTab: 'subscription-checkout' });
    };
    const startBundleCheckoutFlow = (bundleObj) => {
        if (!bundleObj) return;
        const bId = bundleObj.bundleId || bundleObj.id || bundleObj.Id;
        const bName = bundleObj.bundleName || bundleObj.BundleName || 'Book Bundle';
        const bPrice = Number(bundleObj.finalPrice ?? bundleObj.FinalPrice ?? bundleObj.price ?? 0);
        const currentBookId = singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id || null;

        setCheckoutContext({
            type: 'bundle',
            validityDays: selectedAccessDays,
            item: {
                id: bId,
                planName: `Bundle: ${bName}`,
                price: bPrice,
                validityInDays: selectedAccessDays,
                billingPeriod: `${selectedAccessDays} Days Access`,
                raw: { ...bundleObj, bundleId: bId, currentBookId, validityDays: selectedAccessDays }
            }
        });
        setSelectedCheckoutPlan({
            id: bId,
            planName: `Bundle: ${bName}`,
            price: bPrice,
            validityInDays: selectedAccessDays,
            billingPeriod: `${selectedAccessDays} Days Access`
        });
        setSingleBookCheckoutModal(null);
        changeNavState({ activeTab: 'subscription-checkout' });
    };
    const handleConfirmSingleBookPurchase = async () => {
        if (!singleBookCheckoutModal) return;
        const targetId = singleBookCheckoutModal.id || singleBookCheckoutModal.Id;
        if (!targetId) return;

        setIsPurchasingSingleBook(true);
        try {
            const res = await fetch('/api/single-book/purchase', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookId: targetId,
                    validityDays: selectedAccessDays
                })
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) {
                triggerToast(data.message);
                const bookToOpen = singleBookCheckoutModal;
                setSingleBookCheckoutModal(null);
                setSingleBookPreviewData(null);
                setSuggestedBundlesForBook([]);
                saveReadingProgressToBackend(bookToOpen, 1);
                window.history.pushState({ modal: 'reader' }, '');
                setSelectedBookForDrm(bookToOpen);
            } else {
                triggerToast(data.message || "Purchase failed.", "error");
            }
        } catch (err) {
            triggerToast("Error: " + err.message, "error");
        } finally {
            setIsPurchasingSingleBook(false);
        }
    };

    const [purchasingBundleId, setPurchasingBundleId] = useState(null);

    const handleConfirmBundlePurchaseFromBook = async (bundleObj) => {
        if (!bundleObj || !bundleObj.bundleId) return;
        const currentBookId = singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id || null;

        setPurchasingBundleId(bundleObj.bundleId);
        try {
            const res = await fetch('/api/single-book/purchase-bundle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bundleId: bundleObj.bundleId,
                    currentBookId: currentBookId,
                    validityDays: selectedAccessDays
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) {
                triggerToast(data.message);
                const bookToOpen = singleBookCheckoutModal;
                setSingleBookCheckoutModal(null);
                setSingleBookPreviewData(null);
                setSuggestedBundlesForBook([]);
                setExpandedBundleId(null);

                if (bookToOpen) {
                    saveReadingProgressToBackend(bookToOpen, 1);
                    window.history.pushState({ modal: 'reader' }, '');
                    setSelectedBookForDrm(bookToOpen);
                }
            } else {
                triggerToast(data.message || "Bundle purchase failed.", "error");
            }
        } catch (err) {
            triggerToast("Error: " + err.message, "error");
        } finally {
            setPurchasingBundleId(null);
        }
    };

    const [viewingCustomerFullProfile, setViewingCustomerFullProfile] = useState(null);
    const [selectedCustomerForProfile, setSelectedCustomerForProfile] = useState(null);
    const [isLoadingCustomerFullProfile, setIsLoadingCustomerFullProfile] = useState(false);

    const handleOpenCustomerFullProfile = async (custRaw) => {
        const targetId = custRaw?.id || custRaw?.Id || custRaw?.custId || custRaw?.CustId;
        if (!targetId) {
            triggerToast("Customer ID nahi mili.", "error");
            return;
        }

        setIsLoadingCustomerFullProfile(true);
        try {
            const res = await fetch(`/api/admin/admin/customer-full-profile/${encodeURIComponent(targetId)}`);
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setViewingCustomerFullProfile(data);
            } else {
                triggerToast("Customer ki full profile load nahi ho payi.", "error");
            }
        } catch (err) {
            triggerToast("Error loading profile: " + err.message, "error");
        } finally {
            setIsLoadingCustomerFullProfile(false);
        }
    };
    const handleOpenCustomerProfileView = (item) => {
        const rawObj = item?.raw || item || {};
        setSelectedCustomerForProfile(rawObj);
    };

    const [editingBook, setEditingBook] = useState(null);

    const [kwNameInput, setKwNameInput] = useState('');
    const [kwDescInput, setKwDescInput] = useState('');

    const [custNameInput, setCustNameInput] = useState('');
    const [custMobileInput, setCustMobileInput] = useState('');
    const [custEmailInput, setCustEmailInput] = useState('');
    const [custAddressInput, setCustAddressInput] = useState('');

    const [selectedBookForDrm, setSelectedBookForDrm] = useState(null);
    const [selectedCheckoutPlan, setSelectedCheckoutPlan] = useState(null);
    const [checkoutContext, setCheckoutContext] = useState({
        type: 'plan', // 'plan' | 'single-book' | 'bundle'
        item: null,
        validityDays: 365
    });
    const [pendingBookForPlan, setPendingBookForPlan] = useState(null);
    const [pendingPlanForAuth, setPendingPlanForAuth] = useState(null);
    const [planBackTarget, setPlanBackTarget] = useState('profile'); // 'none' | 'home' | 'profile'
    const [hasEverPurchasedPlan, setHasEverPurchasedPlan] = useState(false);

    const checkUserPlanHistory = async () => {
        try {
            const [statusRes, memberRes] = await Promise.allSettled([
                fetch('/api/plan/my-subscription-status'),
                fetch('/api/plan/my-profile-membership')
            ]);

            if (statusRes.status === 'fulfilled' && statusRes.value.ok) {
                const statusData = await window.safeJsonParse(statusRes.value);
                if (statusData?.hasActivePlan) {
                    setHasEverPurchasedPlan(true);
                    return true;
                }
            }

            if (memberRes.status === 'fulfilled' && memberRes.value.ok) {
                const memberData = await window.safeJsonParse(memberRes.value);
                if (Array.isArray(memberData?.plans) && memberData.plans.length > 0) {
                    setHasEverPurchasedPlan(true);
                    return true;
                }
            }
        } catch (err) {
            console.warn("Plan history check warning:", err);
        }
        return false;
    };

    const checkBookOwnership = async (targetBookId) => {
        if (!targetBookId) return false;
        try {
            const emailKey = String(user?.email || user?.id || 'guest').toLowerCase();
            const cachedRaw = localStorage.getItem(`bjain_reader_profile_cache_${emailKey}`);
            if (cachedRaw) {
                const cachedObj = JSON.parse(cachedRaw);
                const freeList = Array.isArray(cachedObj?.freeBooks) ? cachedObj.freeBooks : [];
                if (freeList.some(fb => String(fb?.id || fb?.bookId || fb?.itemNo || '').toLowerCase().trim() === cleanTarget)) {
                    return true;
                }
            }
        } catch (_) { }
        const cleanTarget = String(targetBookId).toLowerCase().trim();

        try {
            const [accessRes, memberRes] = await Promise.allSettled([
                fetch(`/api/single-book/check-access/${encodeURIComponent(targetBookId)}`),
                fetch('/api/plan/my-profile-membership')
            ]);

            if (accessRes.status === 'fulfilled' && accessRes.value.ok) {
                const accessData = await window.safeJsonParse(accessRes.value);
                if (accessData?.hasAccess === true) return true;
            }

            if (memberRes.status === 'fulfilled' && memberRes.value.ok) {
                const memberData = await window.safeJsonParse(memberRes.value);

                if (Array.isArray(memberData?.plans)) {
                    for (const plan of memberData.plans) {
                        if (plan.isActive === false) continue;
                        const planBooks = Array.isArray(plan.books) ? plan.books : [];
                        if (planBooks.some(b => String(b.id || b.bookId || '').toLowerCase().trim() === cleanTarget)) {
                            return true;
                        }
                    }
                }

                if (Array.isArray(memberData?.bundles)) {
                    for (const bundle of memberData.bundles) {
                        const bundleBooks = Array.isArray(bundle.books) ? bundle.books : [];
                        if (bundleBooks.some(b => String(b.id || b.bookId || '').toLowerCase().trim() === cleanTarget)) {
                            return true;
                        }
                    }
                }
            }
        } catch (e) {
            console.warn("Ownership check warning:", e);
        }

        return false;
    };

    const [user, setUser] = useState({
        isLoggedIn: false,
        fullName: '',
        email: '',
        role: ''
    });

    const [emailInput, setEmailInput] = useState('');
    const [passwordInput, setPasswordInput] = useState('');
    const [fullNameInput, setFullNameInput] = useState('');
    const [selectedRoleInput, setSelectedRoleInput] = useState('Author');

    const [forgotEmailInput, setForgotEmailInput] = useState('');
    const [newPasswordInput, setNewPasswordInput] = useState('');
    const [confirmPasswordInput, setConfirmPasswordInput] = useState('');

    const [authError, setAuthError] = useState('');
    const [authSuccessMsg, setAuthSuccessMsg] = useState('');
    const [authLoading, setAuthLoading] = useState(false);

    const saveReadingProgressToBackend = (bookObj, pageNum = 1) => {
        if (!bookObj) return;
        if (bookObj.itemType === 'Journal' || (bookObj.streamUrl && bookObj.streamUrl.includes('/journal/'))) return;

        const targetBookId = bookObj.id || bookObj.Id || bookObj.bookId || bookObj.itemNo;
        const totalPg = bookObj.noOfPages || bookObj.NoOfPages || 100;

        if (!targetBookId) return;

        fetch('/Reader/api/save-progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                bookId: targetBookId,
                lastReadPage: pageNum,
                totalPages: totalPg
            })
        })
            .then(res => res.ok ? window.safeJsonParse(res) : fetch('/api/reader/save-progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    bookId: targetBookId,
                    lastReadPage: pageNum,
                    totalPages: totalPg
                })
            }))
            .catch(err => console.warn("Auto save progress skipped:", err));
    };

    useEffect(() => {
        window.history.replaceState({ page: 'home', activeTab: 'store' }, '');

        const handlePopState = (event) => {
            if (isAuthOpen) {
                setIsAuthOpen(false);
                if (activeTab === 'auth') setActiveTab('store');
                return;
            }
            if (selectedBookForDrm) {
                setSelectedBookForDrm(null);
                return;
            }
            if (deleteConfirmModal.show) {
                setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' });
                return;
            }
            if (showAddModal || showAddCategoryModal || showAddLanguageModal || showAddAuthorModal) {
                setShowAddModal(false);
                setShowAddCategoryModal(false);
                setShowAddLanguageModal(false);
                setShowAddAuthorModal(false);
                return;
            }

            if (event.state) {
                if (event.state.activeTab !== undefined) setActiveTab(event.state.activeTab);
                if (event.state.selectedMaster !== undefined) setSelectedMaster(event.state.selectedMaster);
                if (event.state.bookPageMode !== undefined) setBookPageMode(event.state.bookPageMode);
                if (event.state.authorPageMode !== undefined) setAuthorPageMode(event.state.authorPageMode);
                if (event.state.categoryPageMode !== undefined) setCategoryPageMode(event.state.categoryPageMode);
                if (event.state.languagePageMode !== undefined) setLanguagePageMode(event.state.languagePageMode);
                if (event.state.planPageMode !== undefined) setPlanPageMode(event.state.planPageMode);
                if (event.state.activeTab !== undefined) setActiveTab(event.state.activeTab);
                if (event.state.selectedDetailBook !== undefined) setSelectedDetailBook(event.state.selectedDetailBook);
            } else {
                setActiveTab('store');
                setBookPageMode('list');
                setAuthorPageMode('list');
                setCategoryPageMode('list');
                setLanguagePageMode('list');
                setPlanPageMode('list');
            }
        };

        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, [isAuthOpen, selectedBookForDrm, deleteConfirmModal.show, showAddModal, showAddCategoryModal, showAddLanguageModal, showAddAuthorModal]);

    const changeNavState = useCallback((newState) => {
        setActiveTab(prevTab => {
            const nextTab = newState.activeTab !== undefined ? newState.activeTab : prevTab;
            window.history.pushState({ activeTab: nextTab, ...newState }, '');
            return nextTab;
        });

        if (newState.selectedMaster !== undefined) setSelectedMaster(newState.selectedMaster);
        if (newState.bookPageMode !== undefined) setBookPageMode(newState.bookPageMode);
        if (newState.authorPageMode !== undefined) setAuthorPageMode(newState.authorPageMode);
        if (newState.categoryPageMode !== undefined) setCategoryPageMode(newState.categoryPageMode);
        if (newState.languagePageMode !== undefined) setLanguagePageMode(newState.languagePageMode);
        if (newState.planPageMode !== undefined) setPlanPageMode(newState.planPageMode);
        if (newState.profileSection !== undefined) setProfileSectionState(newState.profileSection);

        window.scrollTo({ top: 0, behavior: 'instant' });
    }, []);

    const normalizeToastMessage = (message, type = 'success') => {
        const raw = String(message || '').trim();
        if (!raw) {
            return type === 'error'
                ? 'Unable to complete the request. Please try again.'
                : 'Action completed successfully.';
        }

        const replacements = [
            [/image size 8mb se kam rakhein\.?/i, 'Please upload an image smaller than 8 MB.'],
            [/pehle computer se banner image upload karein\.?/i, 'Please upload a banner image before saving.'],
            [/image process karne mein problem aayi\.?\s*dusri image try karein\.?/i, 'Unable to process the selected image. Please try another file.'],
            [/kam se kam 1 banner active rehna zaroori hai\.?/i, 'At least one active banner is required.'],
            [/record missing!?/i, 'The requested record could not be found.'],
            [/customer id nahi mili\.?/i, 'Customer identifier is missing.'],
            [/customer ki full profile load nahi ho payi\.?/i, 'Unable to load the complete customer profile.'],
            [/purchase failed\.?/i, 'Unable to complete the purchase. Please try again.'],
            [/bundle purchase failed\.?/i, 'Unable to complete the bundle purchase. Please try again.'],
            [/approval failed\.?\s*check server logs\.?/i, 'Unable to approve the book. Please review the server logs.'],
            [/failed to delete selected record\(s\)\.\s*check api route constraints\.?/i, 'Unable to delete the selected record(s). Please verify permissions and try again.'],
            [/is customer ke paas abhi koi subscription plan active nahi hai\.?/i, 'This customer does not have an active subscription plan.']
        ];

        let normalized = raw;
        for (const [pattern, replacement] of replacements) {
            if (pattern.test(normalized)) {
                normalized = replacement;
                break;
            }
        }

        normalized = normalized.replace(/\s+/g, ' ').trim();
        if (!/[.!?]$/.test(normalized)) {
            normalized = `${normalized}.`;
        }
        return normalized.charAt(0).toUpperCase() + normalized.slice(1);
    };

    const toastTimeoutRef = useRef(null);

    const triggerToast = useCallback((message, type = 'success') => {
        const cleanMessage = normalizeToastMessage(message, type);
        if (toastTimeoutRef.current) {
            clearTimeout(toastTimeoutRef.current);
        }
        setToast({ show: true, message: cleanMessage, type });
        toastTimeoutRef.current = setTimeout(() => {
            setToast({ show: false, message: '', type: 'success' });
        }, 3500);
    }, []);

    useEffect(() => {
        window.__bjainrxTriggerToast = triggerToast;
        return () => {
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        };
    }, [triggerToast]);

    const isAdmin = user.isLoggedIn && (
        (user.role && user.role.toString().toLowerCase() === 'admin') ||
        user.email === 'admin@booksystem.com'
    );
    const isVendor = user.isLoggedIn && (
        user.role && user.role.toString().toLowerCase().includes('vendor')
    );

    const openAuthModal = (mode = 'login') => {
        try {
            if (typeof setAuthError === 'function') setAuthError('');
            if (typeof setAuthSuccessMsg === 'function') setAuthSuccessMsg('');
            if (typeof setAuthMode === 'function') setAuthMode(mode);
            if (typeof setIsAuthOpen === 'function') setIsAuthOpen(false);
            if (typeof setIsPlanModalOpen === 'function') setIsPlanModalOpen(false);
            if (typeof setReadingBook === 'function') setReadingBook(null);
            if (typeof setActiveTab === 'function') setActiveTab('auth');
            if (typeof changeNavState === 'function') changeNavState({ activeTab: 'auth' });
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            console.error('openAuthModal error:', err);
        }
    };
    const openStandalonePage = (tabName, book = null) => {
        setIsAuthOpen(false);
        if (typeof setIsPlanModalOpen === 'function') setIsPlanModalOpen(false);
        if (typeof setReadingBook === 'function') setReadingBook(null);
        if (tabName === 'book-plans' && typeof setSelectedPlanBook === 'function') {
            setSelectedPlanBook(book || null);
        }
        changeNavState({ activeTab: tabName });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const openSubscriptionPlansFullScreen = useCallback((bkItem = null, options = {}) => {
        const source = options.source || (user?.isLoggedIn ? 'home' : 'guest');
        setIsAuthOpen(false);
        setProfileDropdown(false);
        if (typeof setIsPlanModalOpen === 'function') setIsPlanModalOpen(false);
        if (typeof setSelectedBookForDrm === 'function') setSelectedBookForDrm(null);
        if (bkItem && typeof setPendingBookForPlan === 'function') {
            setPendingBookForPlan(bkItem);
        }

        if (!user?.isLoggedIn) {
            setPlanBackTarget('none');
            setActiveTab('user-plans');
            setProfileSectionState('subscription');
            changeNavState({ activeTab: 'user-plans', profileSection: 'subscription' });
            window.dispatchEvent(new CustomEvent('bjain:open-subscription-plans', {
                detail: { section: 'subscription', fullScreen: true, backTarget: 'none', userInitiated: true }
            }));
            window.scrollTo({ top: 0, behavior: 'auto' });
            return;
        }

        const backTarget = source === 'profile' ? 'profile' : 'home';
        setPlanBackTarget(backTarget);
        setActiveTab('reader-profile');
        setProfileSectionState('subscription');
        changeNavState({ activeTab: 'reader-profile', profileSection: 'subscription' });

        setTimeout(() => {
            window.dispatchEvent(new CustomEvent('bjain:open-subscription-plans', {
                detail: {
                    section: 'subscription',
                    fullScreen: true,
                    backTarget,
                    fromLockedBookAction: true,
                    userInitiated: true,
                    pendingBook: bkItem || null
                }
            }));
            window.scrollTo({ top: 0, behavior: 'auto' });
        }, 0);
    }, [user?.isLoggedIn, changeNavState]);

    useEffect(() => {
        window.openSubscriptionPlansFullScreen = openSubscriptionPlansFullScreen;
    }, [openSubscriptionPlansFullScreen]);
    const handleSelectAllMasterRows = (e, items) => {
        if (e.target.checked) {
            const allIds = items.map(item => item.id);
            setSelectedMasterIds(allIds);
        } else {
            setSelectedMasterIds([]);
            setSelectedCustomerForProfile(null);
        }
    };
    useEffect(() => {
        const updateNavbarOffset = () => {
            const navEl = document.getElementById('bjain-static-navbar');
            if (!navEl) return;
            const h = Math.ceil(navEl.getBoundingClientRect().height);
            document.documentElement.style.setProperty('--bjain-header-offset', `${h}px`);
            document.documentElement.style.scrollPaddingTop = `${h + 12}px`;
        };

        updateNavbarOffset();
        window.addEventListener('resize', updateNavbarOffset);

        const navEl = document.getElementById('bjain-static-navbar');
        let observer = null;
        if (typeof ResizeObserver !== 'undefined' && navEl) {
            observer = new ResizeObserver(updateNavbarOffset);
            observer.observe(navEl);
        }

        return () => {
            window.removeEventListener('resize', updateNavbarOffset);
            if (observer) observer.disconnect();
        };
    }, [user.isLoggedIn, activeTab, mobileMenuOpen]);

    const handleSelectSingleMasterRow = (id) => {
        setSelectedMasterIds(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const handleOpenPdfModal = (bookObj) => {
        if (!bookObj) {
            triggerToast("Record missing!", "error");
            return;
        }
        window.history.pushState({ modal: 'reader' }, '');
        setSelectedBookForDrm(bookObj);
        saveReadingProgressToBackend(bookObj, 1);
    };

    const handleClosePdfModal = () => {
        if (window.clearApiCache) {
            window.clearApiCache('my-library');
        }
        setSelectedBookForDrm(null);
    };

    useEffect(() => {
        const forceCloseHandler = () => {
            if (window.clearApiCache) window.clearApiCache('my-library');
            setSelectedBookForDrm(null);
        };
        window.addEventListener('forceCloseDrmReader', forceCloseHandler);
        return () => window.removeEventListener('forceCloseDrmReader', forceCloseHandler);
    }, []);

    const fetchPlansMaster = async () => {
        try {
            const res = await fetch('/api/plan/get-all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setPlansList(Array.isArray(data) ? data : []);
            }
        } catch (e) { console.error("Fetch plans error:", e); }
    };

    const fetchCategories = async () => {
        try {
            const res = await fetch('/api/category/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setCategoriesList(data.map(c => {
                        const rawCode = c.categoryCode || c.CategoryCode || c.id || c.Id || c.code;
                        const rawName = c.categoryName || c.CategoryName || c.name || rawCode;
                        return {
                            id: rawCode,
                            categoryCode: rawCode,
                            categoryName: rawName,
                            description: c.description || c.Description || 'System Category',
                            raw: c
                        };
                    }));
                }
            }
        } catch (e) { console.error("Fetch categories error:", e); }
    };

    const fetchLanguagesMaster = async () => {
        try {
            const res = await fetch('/api/language/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setLanguagesList(data.map(l => {
                        const rawId = l.id || l.Id || l.languageCode || l.LanguageCode || l.code;
                        return {
                            id: rawId,
                            code: rawId,
                            name: l.languageName || l.LanguageName || l.name || rawId,
                            desc: 'System Language',
                            raw: l
                        };
                    }));
                }
            }
        } catch (e) { console.error("Fetch languages error:", e); }
    };

    const fetchKeywordsMaster = async () => {
        try {
            const res = await fetch('/api/keyword/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setKeywordsList(data.map(k => ({
                        id: k.id || k.Id || k.keywordCode || k.KeywordCode,
                        code: k.keywordCode || k.KeywordCode,
                        name: k.keywordName || k.KeywordName,
                        desc: k.description || k.Description || 'Core Search Term',
                        raw: k
                    })));
                }
            }
        } catch (e) { console.error("Fetch keywords error:", e); }
    };

    const fetchCustomersMaster = async () => {
        try {
            const res = await fetch('/api/admin/admin/customers-list');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setCustomersList(data.map(c => ({
                        ...c,
                        id: c.id || c.Id || c.custId || c.CustId
                    })));
                }
            }
        } catch (e) { console.error("Fetch customers error:", e); }
    };

    const fetchAuthorsMaster = async () => {
        try {
            const res = await fetch('/api/authors/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                if (Array.isArray(data)) {
                    setAuthorsList(data.map(a => ({
                        id: a.id || a.Id,
                        name: a.authorName || a.AuthorName || a.name || a.Name,
                        desc: `Created: ${new Date(a.createdAt || a.CreatedAt || Date.now()).toLocaleDateString()}`,
                        raw: a
                    })));
                }
            }
        } catch (e) { console.error("Fetch authors error:", e); }
    };

    const fetchVendorsMaster = async () => {
        try {
            const res = await fetch('/api/vendor/get-all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setVendorsList(Array.isArray(data) ? data : []);
            }
        } catch (e) { console.error("Fetch vendors error:", e); }
    };

    const fetchStoreBooks = async () => {
        setLoadingBooks(true);
        try {
            const res = await fetch('/api/reader/catalog/all-books');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setStoreBooks(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Fetch store books error:", e);
        } finally {
            setLoadingBooks(false);
        }
    };

    const fetchStoreJournals = async () => {
        try {
            const res = await fetch('/api/journal/all');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                const activeOnly = Array.isArray(data) ? data.filter(j => j.isActive !== false) : [];
                setStoreJournals(activeOnly);
            }
        } catch (e) {
            console.error("Fetch store journals error:", e);
        }
    };
    const fetchContactMessages = async () => {
        try {
            const res = await fetch('/api/contactmessages');
            if (res.ok) {
                const data = await window.safeJsonParse(res);
                setContactMessages(Array.isArray(data) ? data : []);
            }
        } catch (e) {
            console.error("Fetch contact messages error:", e);
        }
    };

    const getBookAuthorName = (b) => {
        if (!b) return 'Dr. Samuel Hahnemann';
        const possibleAuthor = b.authorName || b.AuthorName || b.author || b.Author || b.author_name || b.Author_Name;

        if (possibleAuthor && possibleAuthor !== 'System Administrator' && possibleAuthor.trim() !== '') {
            return possibleAuthor;
        }

        const authorId = b.authorId || b.AuthorId || b.authorCode || b.AuthorCode;
        if (authorId && authorsList.length > 0) {
            const foundAuthor = authorsList.find(a => String(a.id) === String(authorId) || String(a.name) === String(authorId));
            if (foundAuthor) return foundAuthor.name;
        }

        return possibleAuthor || 'Dr. Samuel Hahnemann';
    };

    const getBookCategoryName = (b) => {
        if (!b) return 'General';

        const directName = b.categoryName || b.CategoryName || b.category_name || b.Category_Name;
        if (directName && directName.trim() !== '') {
            return directName;
        }

        const catCode = b.categoryCode || b.CategoryCode || b.category || b.Category;
        if (catCode && categoriesList.length > 0) {
            const foundCategory = categoriesList.find(c =>
                String(c.id).toLowerCase() === String(catCode).toLowerCase() ||
                String(c.categoryCode).toLowerCase() === String(catCode).toLowerCase()
            );
            if (foundCategory && foundCategory.categoryName) {
                return foundCategory.categoryName;
            }
        }

        return catCode || 'General';
    };

    const getBookPublisherName = (b) => {
        if (!b) return 'System Administrator';
        return b.publishedBy || b.PublishedBy || b.createdBy || b.CreatedBy || b.publisherName || b.PublisherName || b.createdByName || 'System Administrator';
    };
    const getBookPublishingYear = (b) => {
        if (!b || typeof b !== 'object') return '';
        const src = b.raw && typeof b.raw === 'object' ? b.raw : b;
        const candidates = [
            b.publishingYear, b.PublishingYear, b.publicationYear, b.PublicationYear,
            b.yearOfPublication, b.YearOfPublication, b.publishYear, b.PublishYear,
            b.editionYear, b.EditionYear, b.year, b.Year,
            src.publishingYear, src.PublishingYear, src.publicationYear, src.PublicationYear,
            src.yearOfPublication, src.YearOfPublication, src.publishYear, src.PublishYear,
            src.editionYear, src.EditionYear, src.year, src.Year
        ];
        for (const val of candidates) {
            if (val !== null && val !== undefined && String(val).trim() !== '') {
                const match = String(val).match(/\b(18|19|20)\d{2}\b/);
                return match ? match[0] : String(val).trim();
            }
        }
        const dateVal = b.publishedDate || b.PublishedDate || src.publishedDate || src.PublishedDate || '';
        if (dateVal) {
            const d = new Date(dateVal);
            if (!Number.isNaN(d.getTime())) return String(d.getFullYear());
        }
        return '';
    };

    const fetchAuthorBooks = async () => {
        try {
            let res = await fetch('/api/author/book/my-books');
            let data = [];
            if (res.ok) data = await window.safeJsonParse(res);

            if (!Array.isArray(data) || data.length === 0) {
                const fallbackRes = await fetch('/api/reader/catalog/all-books');
                if (fallbackRes.ok) data = await window.safeJsonParse(fallbackRes);
            }

            if (Array.isArray(data)) {
                setMyAuthorBooks(data.map(b => {
                    const actualAuthor = getBookAuthorName(b);
                    const publisher = getBookPublisherName(b);
                    const actualCategory = getBookCategoryName(b);

                    return {
                        id: b.id || b.Id || b.itemNo || b.ItemNo || 'N/A',
                        itemNo: b.itemNo || b.ItemNo || b.id || 'N/A',
                        itemName: b.itemName || b.ItemName || b.title || 'Untitled Book',
                        categoryCode: actualCategory,
                        isbn: b.isbn || b.ISBN || b.Isbn || 'N/A',
                        authorName: actualAuthor,
                        publishedBy: publisher,
                        vendorName: b.vendorName || b.VendorName || 'In-House (B. Jain)',
                        language: b.language || b.Language || 'English',
                        price: b.price !== undefined ? b.price : (b.Price !== undefined ? b.Price : 0),
                        noOfPages: b.noOfPages || b.NoOfPages || 1,
                        isPublished: b.isPublished !== undefined ? b.isPublished : (b.IsPublished !== undefined ? b.IsPublished : false),
                        raw: {
                            ...b,
                            extractedAuthorName: actualAuthor,
                            extractedPublisherName: publisher,
                            extractedCategoryName: actualCategory
                        }
                    };
                }));
            }
        } catch (e) {
            console.error("Fetch author books error:", e);
        }
    };

    const handleReadAccess = async (bookObj) => {
        if (!bookObj) return;

        if (!user?.isLoggedIn) {
            setPendingBookForPlan(bookObj);
            openAuthModal('login');
            return;
        }

        const targetId = bookObj.id || bookObj.Id || bookObj.bookId || bookObj.itemNo;

        const openBookWithSavedProgress = async () => {
            let resumePage = bookObj.initialPage || bookObj.lastReadPage || 1;
            if (targetId) {
                try {
                    const libRes = await fetch(`/Reader/api/my-library?_t=${Date.now()}`, { noCache: true });
                    if (libRes.ok) {
                        const libData = await window.safeJsonParse(libRes);
                        const found = Array.isArray(libData) && libData.find(item =>
                            String(item.bookId).toLowerCase() === String(targetId).toLowerCase()
                        );
                        if (found && found.lastReadPage > 1) {
                            resumePage = found.lastReadPage;
                        }
                    }
                } catch (_) { }
            }

            const bookWithResume = { ...bookObj, initialPage: resumePage };
            window.history.pushState({ modal: 'reader' }, '');
            setSelectedBookForDrm(bookWithResume);
        };

        if (isAdmin || bookObj?.isUnlocked === true || bookObj?.hasAccess === true) {
            await openBookWithSavedProgress();
            return;
        }

        // Fresh ownership check (bypass stale 60s cache)
        const cleanTarget = String(targetId || '').toLowerCase().trim();
        let isOwned = false;

        if (cleanTarget) {
            try {
                const emailKey = String(user?.email || user?.id || 'guest').toLowerCase();
                const cachedRaw = localStorage.getItem(`bjain_reader_profile_cache_${emailKey}`);
                if (cachedRaw) {
                    const cachedObj = JSON.parse(cachedRaw);
                    const freeList = Array.isArray(cachedObj?.freeBooks) ? cachedObj.freeBooks : [];
                    if (freeList.some(fb => String(fb?.id || fb?.bookId || fb?.itemNo || '').toLowerCase().trim() === cleanTarget)) {
                        isOwned = true;
                    }
                }
            } catch (_) { }

            if (!isOwned) {
                try {
                    const [accessRes, memberRes] = await Promise.allSettled([
                        fetch(`/api/single-book/check-access/${encodeURIComponent(targetId)}?_t=${Date.now()}`, { noCache: true }),
                        fetch(`/api/plan/my-profile-membership?_t=${Date.now()}`, { noCache: true })
                    ]);

                    if (accessRes.status === 'fulfilled' && accessRes.value.ok) {
                        const accessData = await window.safeJsonParse(accessRes.value);
                        if (accessData?.hasAccess === true) isOwned = true;
                    }

                    if (!isOwned && memberRes.status === 'fulfilled' && memberRes.value.ok) {
                        const memberData = await window.safeJsonParse(memberRes.value);
                        const planMatch = Array.isArray(memberData?.plans) && memberData.plans.some(plan =>
                            plan.isActive !== false &&
                            Array.isArray(plan.books) &&
                            plan.books.some(b => String(b.id || b.bookId || '').toLowerCase().trim() === cleanTarget)
                        );
                        const bundleMatch = Array.isArray(memberData?.bundles) && memberData.bundles.some(bundle =>
                            Array.isArray(bundle.books) &&
                            bundle.books.some(b => String(b.id || b.bookId || '').toLowerCase().trim() === cleanTarget)
                        );
                        if (planMatch || bundleMatch) isOwned = true;
                    }
                } catch (_) { }
            }
        }

        if (isOwned) {
            await openBookWithSavedProgress();
            return;
        }

        // Locked book: hamesha pending book set karein aur subscription page open karein
        setPendingBookForPlan(bookObj);
        setSelectedCheckoutPlan({
            id: targetId,
            planName: `Book Access: ${bookObj.itemName || bookObj.ItemName || bookObj.title || 'Selected Book'}`,
            price: Number(bookObj.price ?? bookObj.Price ?? 0),
            validityInDays: 365,
            billingPeriod: '365 Days Access'
        });

        changeNavState({ activeTab: 'user-plans', profileSection: 'subscription' });
        triggerToast("This book is locked. Please select a subscription plan or bundle to unlock.", "error");
    };

    
    useEffect(() => {
        let isMounted = true;

        const initAppFast = async () => {
            await Promise.allSettled([
                fetchStoreBooks(),
                fetchStoreJournals(),
                fetchCategories(),
                fetchPlansMaster(),
                fetchLanguagesMaster(),
                fetch('/api/account/me')
                    .then(res => res.ok ? window.safeJsonParse(res) : null)
                    .then(data => {
                        if (!isMounted) return;
                        if (data && data.email && localStorage.getItem('isExplicitLogin') === 'true') {
                            const primaryRole = data.roles && data.roles.includes('Vendor')
                                ? 'Vendor'
                                : (data.roles && data.roles.length > 0 ? data.roles[0] : 'Reader');
                            setUser({
                                isLoggedIn: true,
                                fullName: data.fullName || data.email.split('@')[0],
                                email: data.email,
                                role: primaryRole
                            });
                            checkUserPlanHistory();
                        } else {
                            setUser({ isLoggedIn: false, fullName: '', email: '', role: '' });
                        }
                    })
                    .catch(() => {
                        if (isMounted) setUser({ isLoggedIn: false, fullName: '', email: '', role: '' });
                    })
            ]);
        };

        initAppFast();
        return () => { isMounted = false; };
    }, []);

    useEffect(() => {
        if (!user.isLoggedIn || storeBooks.length === 0) return;

        const params = new URLSearchParams(window.location.search);
        const readBookId = params.get('readBookId');
        const targetPage = parseInt(params.get('page') || '1', 10) || 1;

        if (readBookId) {
            const matchedBook = storeBooks.find(b =>
                String(b.id || b.Id || b.itemNo || b.bookId) === String(readBookId)
            );

            if (matchedBook) {
                const bookWithStartPage = { ...matchedBook, initialPage: targetPage };
                saveReadingProgressToBackend(matchedBook, targetPage);
                setSelectedBookForDrm(bookWithStartPage);
                window.history.replaceState({}, document.title, window.location.pathname);
            }
        }
    }, [user.isLoggedIn, storeBooks]);

    useEffect(() => {
        setSelectedMasterIds([]);
        if (!isAdmin) return;

        if (selectedMaster === 'customers') fetchCustomersMaster();
        else if (selectedMaster === 'plans') fetchPlansMaster();
        else if (selectedMaster === 'authors') fetchAuthorsMaster();
        else if (selectedMaster === 'categories') fetchCategories();
        else if (selectedMaster === 'languages') fetchLanguagesMaster();
        else if (selectedMaster === 'keywords') fetchKeywordsMaster();
        else if (selectedMaster === 'vendors') fetchVendorsMaster();
        else if (selectedMaster === 'messages') fetchContactMessages();
        else if (selectedMaster === 'items') {
            Promise.allSettled([fetchAuthorBooks(), fetchVendorsMaster(), fetchAuthorsMaster()]);
        }
    }, [selectedMaster, isAdmin]);

    useEffect(() => {
        if (user.isLoggedIn && isAdmin && activeTab === 'admin') {
            Promise.allSettled([
                fetchAuthorBooks(),
                fetchAuthorsMaster(),
                fetchCategories(),
                fetchLanguagesMaster(),
                fetchContactMessages()
            ]);
        }
    }, [user.isLoggedIn, user.role, activeTab]);

    const toggleColumn = (colKey) => {
        setVisibleColumns(prev => ({ ...prev, [colKey]: !prev[colKey] }));
    };

    const handleApproveBook = async (bookObj, itemName) => {
        try {
            const targetId = typeof bookObj === 'object' && bookObj !== null
                ? (bookObj.id || bookObj.Id || bookObj.itemNo || bookObj.ItemNo)
                : bookObj;

            const res = await fetch(`/api/author/book/approve-book/${targetId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            const data = await window.safeJsonParse(res);

            if (res.ok && (data.success !== false)) {
                triggerToast(data.message || `Book '${itemName}' approved & live on Store Catalogue!`);
                await Promise.allSettled([fetchAuthorBooks(), fetchStoreBooks()]);
            } else {
                triggerToast(data.message || "Approval failed. Check server logs.", 'error');
            }
        } catch (err) {
            triggerToast("Error approving book: " + err.message, 'error');
        }
    };

    const handleOpenEditPlan = (plan) => {
        setEditingPlan(plan);
        changeNavState({ selectedMaster: 'plans', planPageMode: 'edit-plan-page' });
    };

    const handlePlanSavedSuccess = async (msg) => {
        if (msg) triggerToast(msg);
        setEditingPlan(null);
        if (window.clearApiCache) window.clearApiCache('/api/plan/');
        await fetchPlansMaster();
    };

    const handleAddKeywordMaster = async (e) => {
        e.preventDefault();
        if (!kwNameInput || !kwNameInput.trim()) return triggerToast("Keyword Name is required.", 'error');

        try {
            const res = await fetch('/api/keyword/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    keywordName: kwNameInput.trim(),
                    description: kwDescInput.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast(`Keyword '${kwNameInput.trim()}' saved to Database!`);
                setKwNameInput('');
                setKwDescInput('');
                setShowAddModal(false);
                await fetchKeywordsMaster();
            } else {
                triggerToast(data.message || "Failed to add Keyword.", 'error');
            }
        } catch (err) {
            triggerToast("Error saving Keyword: " + err.message, 'error');
        }
    };

    const handleOpenEditKeyword = (kw) => {
        setEditingKeyword(kw);
        setEditKwName(kw.keywordName || kw.KeywordName || kw.name || '');
        setEditKwDesc(kw.description || kw.Description || kw.desc || '');
    };

    const handleSaveUpdateKeyword = async (e) => {
        e.preventDefault();
        if (!editKwName || !editKwName.trim()) return triggerToast("Keyword Name is required.", 'error');

        setIsUpdatingKeyword(true);
        const kwId = editingKeyword.id || editingKeyword.Id;

        try {
            const res = await fetch(`/api/keyword/update/${kwId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    keywordName: editKwName.trim(),
                    description: editKwDesc.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast("Keyword details updated successfully!");
                setEditingKeyword(null);
                await fetchKeywordsMaster();
            } else {
                triggerToast(data.message || "Failed to update keyword.", 'error');
            }
        } catch (err) {
            triggerToast("Error updating keyword: " + err.message, 'error');
        } finally {
            setIsUpdatingKeyword(false);
        }
    };

    const handleOpenEditLanguagePage = (langObj) => {
        setEditingLanguage(langObj);
        changeNavState({ languagePageMode: 'edit-language-page' });
    };

    const handleOpenEditCategoryPage = (catObj) => {
        setEditingCategory(catObj);
        changeNavState({ categoryPageMode: 'edit-category-page' });
    };

    const handleSaveQuickCategory = async (e) => {
        e.preventDefault();
        if (!quickCategoryName.trim()) return triggerToast("Please enter Category Name.", 'error');

        try {
            const res = await fetch('/api/category/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    categoryName: quickCategoryName.trim(),
                    description: 'Manually added quick category'
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                await fetchCategories();
                setQuickCategoryName('');
                setQuickCategoryCode('');
                setShowAddCategoryModal(false);
                triggerToast(`Category '${quickCategoryName.trim()}' saved successfully!`);
            } else {
                triggerToast(data.message || "Failed to add Category.", 'error');
            }
        } catch (err) {
            triggerToast("Error: " + err.message, 'error');
        }
    };

    const handleSaveQuickLanguage = async (e) => {
        e.preventDefault();
        if (!quickLanguageName.trim()) return triggerToast("Please enter Language Name.", 'error');

        try {
            const res = await fetch('/api/language/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    languageName: quickLanguageName.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                await fetchLanguagesMaster();
                setQuickLanguageName('');
                setShowAddLanguageModal(false);
                triggerToast(`Language '${quickLanguageName.trim()}' saved successfully!`);
            } else {
                triggerToast(data.message || "Failed to add Language.", 'error');
            }
        } catch (err) {
            triggerToast("Error: " + err.message, 'error');
        }
    };

    const handleSaveQuickAuthor = async (e) => {
        e.preventDefault();
        if (!quickAuthorName.trim()) return triggerToast("Please enter Author Name.", 'error');

        try {
            const res = await fetch('/api/authors/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ authorName: quickAuthorName.trim() })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                await fetchAuthorsMaster();
                setQuickAuthorName('');
                setShowAddAuthorModal(false);
                triggerToast(`Author '${quickAuthorName.trim()}' created successfully!`);
            } else {
                triggerToast(data.message || "Failed to add author.", 'error');
            }
        } catch (err) {
            triggerToast("Error creating author: " + err.message, 'error');
        }
    };

    const handleOpenEditAuthorPage = (authorObj) => {
        setEditingAuthor(authorObj);
        changeNavState({ authorPageMode: 'edit-author-page' });
    };

    const confirmDeleteSelectedMaster = async () => {
        let targetItems = [];
        if (deleteConfirmModal.id) {
            targetItems = [deleteConfirmModal.id];
        } else if (deleteConfirmModal.ids && deleteConfirmModal.ids.length > 0) {
            targetItems = deleteConfirmModal.ids;
        }

        if (!targetItems.length) {
            setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' });
            setSelectedMasterIds([]);
            return;
        }

        let successCount = 0;

        for (const targetVal of targetItems) {
            if (!targetVal) continue;

            const cleanVal = String(targetVal).trim();
            const encodedVal = encodeURIComponent(cleanVal);
            let endpoints = [];

            if (selectedMaster === 'items') {
                endpoints = [
                    `/api/author/book/delete-book/${encodedVal}`,
                    `/api/author/book/delete/${encodedVal}`
                ];
            } else if (selectedMaster === 'plans') {
                endpoints = [`/api/plan/delete/${encodedVal}`];
            } else if (selectedMaster === 'authors') {
                endpoints = [`/api/authors/delete/${encodedVal}`];
            } else if (selectedMaster === 'categories') {
                endpoints = [`/api/category/delete/${encodedVal}`];
            } else if (selectedMaster === 'languages') {
                endpoints = [`/api/language/delete/${encodedVal}`];
            } else if (selectedMaster === 'keywords') {
                endpoints = [`/api/keyword/delete/${encodedVal}`];
            } else if (selectedMaster === 'customers') {
                endpoints = [`/api/admin/admin/delete-customer/${encodedVal}`];
            } else if (selectedMaster === 'messages') {
                endpoints = [`/api/contactmessages/${encodedVal}`];
            }
            let deletedSuccessfully = false;

            for (const url of endpoints) {
                try {
                    let res = await fetch(url, { method: 'DELETE' });
                    if (!res.ok) {
                        res = await fetch(url, { method: 'POST' });
                    }
                    if (res.ok) {
                        deletedSuccessfully = true;
                        break;
                    }
                } catch (e) {
                    console.warn(`Delete request error for ${url}:`, e);
                }
            }

            if (deletedSuccessfully) {
                successCount++;
            }
        }

        setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' });
        setSelectedMasterIds([]);

        if (successCount > 0) {
            triggerToast(`${successCount} record(s) deleted successfully!`);

            if (selectedMaster === 'items') {
                await Promise.allSettled([fetchAuthorBooks(), fetchStoreBooks()]);
            } else if (selectedMaster === 'plans') await fetchPlansMaster();
            else if (selectedMaster === 'authors') await fetchAuthorsMaster();
            else if (selectedMaster === 'categories') await fetchCategories();
            else if (selectedMaster === 'languages') await fetchLanguagesMaster();
            else if (selectedMaster === 'keywords') await fetchKeywordsMaster();
            else if (selectedMaster === 'customers') await fetchCustomersMaster();
            else if (selectedMaster === 'messages') await fetchContactMessages();
        } else {
            triggerToast("Failed to delete selected record(s). Check API route constraints.", 'error');
        }
    };

    const handleAddCustomer = async (e) => {
        e.preventDefault();
        if (!custNameInput || !custEmailInput) return triggerToast("Customer Name & Email are required.", 'error');

        try {
            const res = await fetch('/api/customer/create', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    custName: custNameInput.trim(),
                    mobileNo: custMobileInput.trim(),
                    emailId: custEmailInput.trim(),
                    address1: custAddressInput.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast("Customer Master added successfully!");
                setCustNameInput('');
                setCustMobileInput('');
                setCustEmailInput('');
                setCustAddressInput('');
                setShowAddModal(false);
                await fetchCustomersMaster();
            } else {
                triggerToast(data.message || "Failed to add customer.", 'error');
            }
        } catch (err) {
            triggerToast("Error adding customer: " + err.message, 'error');
        }
    };

    const handleOpenEditCustomer = (cust) => {
        setEditingCustomer(cust);
        setEditCustName(cust.custName || cust.CustName || cust.name || '');
        setEditCustMobile(cust.mobileNo || cust.MobileNo || '');
        setEditCustEmail(cust.emailId || cust.EmailId || '');
        setEditCustAddress(cust.address1 || cust.Address1 || '');
    };

    const handleSaveUpdateCustomer = async (e) => {
        e.preventDefault();
        if (!editCustName || !editCustEmail) return triggerToast("Customer Name & Email are required.", 'error');

        setIsUpdatingCustomer(true);
        try {
            const res = await fetch(`/api/customer/update/${editingCustomer.id || editingCustomer.Id || editingCustomer.custId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    custName: editCustName.trim(),
                    mobileNo: editCustMobile.trim(),
                    emailId: editCustEmail.trim(),
                    address1: editCustAddress.trim()
                })
            });

            const data = await window.safeJsonParse(res);
            if (res.ok) {
                triggerToast("Customer Record updated successfully!");
                setEditingCustomer(null);
                await fetchCustomersMaster();
            } else {
                triggerToast(data.message || "Failed to update customer.", 'error');
            }
        } catch (err) {
            triggerToast("Error updating customer: " + err.message, 'error');
        } finally {
            setIsUpdatingCustomer(false);
        }
    };

    const handleOpenEditBook = (book) => {
        setEditingBook(book);
        changeNavState({ bookPageMode: 'edit-book-page' });
    };

    const handleAuthSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');
        setAuthSuccessMsg('');
        setAuthLoading(true);

        const rawMobile =
            (typeof mobileInput !== 'undefined' && mobileInput) ||
            (typeof phoneInput !== 'undefined' && phoneInput) ||
            (typeof registerMobile !== 'undefined' && registerMobile) ||
            '';
        const cleanMobile = String(rawMobile).trim();

        const endpoint = authMode === 'login' ? '/api/account/login' : '/api/account/register';
        const payload = authMode === 'login'
            ? { email: emailInput.trim(), password: passwordInput }
            : {
                fullName: fullNameInput.trim(),
                email: emailInput.trim(),
                phoneNumber: cleanMobile || null,
                mobileNumber: cleanMobile || null,
                password: passwordInput,
                confirmPassword: passwordInput,
                country: 'India',
                userCategory: selectedRoleInput === 'Author'
                    ? 'Author / Publisher'
                    : selectedRoleInput === 'Publisher'
                        ? 'Author / Publisher'
                        : 'Homeopathy Student',
                selectedRole: selectedRoleInput === 'Author' ? 1 : selectedRoleInput === 'Publisher' ? 2 : 3
            };

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await window.safeJsonParse(response);
            if (response.ok) {
                if (authMode === 'register') {
                    setAuthSuccessMsg('Registration successful! Please sign in now.');
                    setAuthMode('login');
                    setPasswordInput('');
                    setFullNameInput('');
                    if (typeof setMobileInput === 'function') setMobileInput('');
                    if (typeof setPhoneInput === 'function') setPhoneInput('');
                    setIsAuthOpen(false);
                    changeNavState({ activeTab: 'auth' });
                } else {
                    const rolesLower = Array.isArray(data.roles) ? data.roles.map(r => r.toLowerCase()) : [];
                    const assignedRole = rolesLower.includes('admin')
                        ? 'Admin'
                        : rolesLower.includes('vendor')
                            ? 'Vendor'
                            : (data.roles && data.roles.length > 0 ? data.roles[0] : 'Reader');

                    localStorage.setItem('isExplicitLogin', 'true');
                    if (data.sessionToken) {
                        localStorage.setItem('sessionToken', data.sessionToken);
                    }

                    const resolvedMobile =
                        data.mobileNumber ||
                        data.phoneNumber ||
                        data.MobileNumber ||
                        data.PhoneNumber ||
                        cleanMobile ||
                        '';

                    const loggedInUser = {
                        isLoggedIn: true,
                        fullName: data.fullName || emailInput.split('@')[0],
                        email: emailInput.trim(),
                        mobileNumber: resolvedMobile,
                        phoneNumber: resolvedMobile,
                        role: assignedRole
                    };

                    setUser(loggedInUser);

                    const roleLower = assignedRole.toLowerCase();
                    const targetProfileTab = roleLower === 'vendor'
                        ? 'vendor-profile'
                        : roleLower === 'admin'
                            ? 'admin'
                            : 'reader-profile';

                    const savedPendingPlan =
                        pendingPlanForAuth ||
                        (() => {
                            try {
                                const raw = sessionStorage.getItem('bjain_pending_plan_after_login');
                                return raw ? JSON.parse(raw) : null;
                            } catch (_) { return null; }
                        })();

                    if (typeof setCurrentUser === 'function') {
                        setCurrentUser(loggedInUser);
                    }

                    // Existing user login par profile onboarding/plans force na ho
                    setForceProfileOnboarding(false);
                    setProfileSectionState('overview');

                    if (typeof syncUserPlanAndProfileAfterAuth === 'function') {
                        await syncUserPlanAndProfileAfterAuth(loggedInUser);
                    }

                    if (typeof checkUserPlanHistory === 'function') {
                        checkUserPlanHistory();
                    }

                    setIsAuthOpen(false);
                    setEmailInput('');
                    setPasswordInput('');

                    if (savedPendingPlan && savedPendingPlan.id) {
                        sessionStorage.removeItem('bjain_pending_plan_after_login');
                        setPendingPlanForAuth(null);
                        setSelectedCheckoutPlan(savedPendingPlan);
                        setCheckoutContext({ type: 'plan', item: savedPendingPlan, validityDays: 365 });
                        setPlanBackTarget('profile');
                        changeNavState({ activeTab: 'subscription-checkout', profileSection: 'overview' });
                        triggerToast('Logged in! Continue with your selected plan checkout.');
                    } else {
                        sessionStorage.removeItem('bjain_pending_plan_after_login');
                        setPendingPlanForAuth(null);
                        setPlanBackTarget('profile');
                        changeNavState({ activeTab: targetProfileTab, profileSection: 'overview' });
                        triggerToast(`Welcome back, ${data.fullName || 'User'}!`);
                    }
                    if (typeof setCurrentUser === 'function') {
                        setCurrentUser(loggedInUser);
                    }

                   

                    setActiveTab(targetProfileTab);
                    changeNavState({ activeTab: targetProfileTab });

                    if (typeof checkUserPlanHistory === 'function') {
                        checkUserPlanHistory();
                    }

                    if (typeof syncUserPlanAndProfileAfterAuth === 'function') {
                        await syncUserPlanAndProfileAfterAuth(loggedInUser);
                    } else if (typeof setForceProfileOnboarding === 'function') {
                        setForceProfileOnboarding(true);
                    }

                    setIsAuthOpen(false);
                    setEmailInput('');
                    setPasswordInput('');

                    triggerToast(`Welcome back, ${data.fullName || 'User'}!`);
                }
            } else {
                setAuthError(Array.isArray(data) ? data.map(err => err.description || err).join(', ') : (data.message || `Authentication failed (${response.status}).`));
            }
        } catch (err) {
            setAuthError('Connection error: ' + err.message);
        } finally {
            setAuthLoading(false);
        }
    };
    const syncUserPlanAndProfileAfterAuth = async (loggedInUser) => {
        const token = localStorage.getItem('sessionToken');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};

        try {
            const [subRes, memRes, profRes] = await Promise.all([
                fetch('/api/plan/my-subscription-status', { headers }),
                fetch('/api/plan/my-profile-membership', { headers }),
                fetch('/api/reader/profile-status', { headers })
            ]);

            const subData = subRes.ok ? await subRes.json() : null;
            const memData = memRes.ok ? await memRes.json() : null;
            const profData = profRes.ok ? await profRes.json() : null;

            if (memData && typeof setActiveMembership === 'function') {
                setActiveMembership(memData);
            }

            if (subData && subData.planName && typeof setActivePlanName === 'function') {
                setActivePlanName(subData.planName);
            }

            const alreadyCompleted = Boolean(
                profData?.hasProfile ||
                profData?.requiresProfileForm === false ||
                subData?.hasProfile ||
                subData?.hasActivePlan ||
                (Array.isArray(memData?.plans) && memData.plans.length > 0)
            );

            if (typeof setForceProfileOnboarding === 'function') {
                setForceProfileOnboarding(false);
            }

            if (typeof setCurrentUser === 'function' && loggedInUser) {
                setCurrentUser((prev) => ({
                    ...prev,
                    ...loggedInUser,
                    hasActivePlan: Boolean(subData?.hasActivePlan),
                    activePlanName: subData?.planName || prev?.activePlanName || '',
                    qualification: profData?.qualification ?? prev?.qualification ?? '',
                    institutionName: profData?.institutionName ?? prev?.institutionName ?? ''
                }));
            }
        } catch (err) {
            console.error('Auth plan/profile sync error:', err);
        }
    };

    const handleForgotPasswordSubmit = async (e) => {
        e.preventDefault();
        setAuthError('');
        setAuthSuccessMsg('');

        if (newPasswordInput !== confirmPasswordInput) {
            setAuthError("New Password and Confirm Password do not match  .");
            return;
        }

        setAuthLoading(true);

        try {
            const response = await fetch('/api/account/forgot-password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: forgotEmailInput.trim(),
                    newPassword: newPasswordInput,
                    confirmPassword: confirmPasswordInput
                })
            });

            const data = await window.safeJsonParse(response);
            if (response.ok) {
                triggerToast(data.message || "Password  reset successfully !");
                setAuthMode('login');
                setEmailInput(forgotEmailInput);
                setForgotEmailInput('');
                setNewPasswordInput('');
                setConfirmPasswordInput('');
            } else {
                setAuthError(data.message || `Failed to reset password (${response.status}).`);
            }
        } catch (err) {
            setAuthError("Connection error: " + err.message);
        } finally {
            setAuthLoading(false);
        }
    };

    const handleLogout = async () => {
        try { await fetch('/api/account/logout', { method: 'POST' }); } catch (e) { }
        localStorage.removeItem('isExplicitLogin');
        localStorage.removeItem('sessionToken');
        window.clearApiCache();
        setUser({ isLoggedIn: false, fullName: '', email: '', role: '' });
        changeNavState({ activeTab: 'store' });
        setProfileDropdown(false);
        triggerToast("Signed out successfully!");
    };

    const getMasterRenderData = () => {
        switch (selectedMaster) {
            case 'items':
                return myAuthorBooks.map(b => {
                    const recordId = b.id || b.Id || (b.raw ? (b.raw.id || b.raw.Id || b.raw.itemNo) : b.itemNo);
                    const recordName = b.itemName || (b.raw ? b.raw.itemName : 'Book');

                    return {
                        id: recordId,
                        name: recordName,
                        desc: `Category: ${b.categoryCode} | ISBN: ${b.isbn} | Author: ${b.authorName} | Published By: ${b.publishedBy} | Language: ${b.language} | Price: ₹${b.price} | Pages: ${b.noOfPages}`,
                        isPublished: b.isPublished,
                        raw: b.raw || b
                    };
                });
            case 'plans':
                return plansList.map(p => ({
                    id: p.id || p.Id,
                    name: p.planName || p.PlanName,
                    desc: `Price: ₹${p.priceIncludingTax || p.PriceIncludingTax} (Inc. ${p.taxPercentage || p.TaxPercentage}% Tax) | Validity: ${p.validityInDays || p.ValidityInDays} Days | Target: ${p.targetUser || p.TargetUser} | Max Books: ${(p.maxBookLimit === -1 || p.MaxBookLimit === -1) ? 'Unlimited' : (p.maxBookLimit || p.MaxBookLimit)}`,
                    raw: p
                }));
            case 'authors':
                return authorsList.map(a => ({
                    id: a.id,
                    name: a.name || a.authorName,
                    desc: a.desc,
                    raw: a.raw || a
                }));
            case 'categories':
                return categoriesList.map(c => ({
                    id: c.categoryCode || c.id,
                    name: c.categoryName || 'General',
                    desc: c.description || 'System Category',
                    raw: c.raw || c
                }));
            case 'languages':
                return languagesList.map(l => ({
                    id: l.id || l.code,
                    name: l.name || 'English',
                    desc: l.desc || 'System Language',
                    raw: l.raw || l
                }));
            case 'keywords':
                return keywordsList.map(k => ({
                    id: k.id || k.code,
                    name: k.name || k.keywordName || 'Homoeopathy',
                    desc: k.desc || k.description || 'Core Search Term',
                    raw: k.raw || k
                }));
            case 'customers':
                return customersList.map(c => ({
                    id: c.id || c.custId || c.CustId,
                    name: c.custName || c.CustName || 'Reader User',
                    mobileNo: c.mobileNo || c.MobileNo || '-',
                    emailId: c.emailId || c.EmailId || '-',
                    address: [c.address1 || c.Address1, c.address2 || c.Address2, c.landmark || c.Landmark].filter(Boolean).join(', ') || '-',
                    state: c.state || c.State || '-',
                    country: c.country || c.Country || 'India',
                    postalCode: c.postalCode || c.PostalCode || '-',
                    raw: c
                }));
            case 'messages':
                return contactMessages.map(m => ({
                    id: m.id,
                    name: m.senderName,
                    desc: m.messageText,
                    emailId: m.emailAddress,
                    raw: m
                }));
            default:
                return [];
        }
    };

    const getMasterHeaderConfig = () => {
        switch (selectedMaster) {
            case 'vendors':
                return { title: 'VENDOR MASTER DIRECTORY', buttonText: 'Add Vendor' };
            case 'plans':
                return { title: 'SUBSCRIPTION PLAN LIST', buttonText: 'Add New Plan' };
            case 'bundles':
                return { title: 'BUNDLE LIST', buttonText: '' };
            case 'authors':
                return { title: 'AUTHOR LIST', buttonText: 'Add Author' };
            case 'categories':
                return { title: 'CATEGORIES LIST', buttonText: 'Add Category' };
            case 'languages':
                return { title: 'LANGUAGE LIST', buttonText: 'Add Language' };
            case 'keywords':
                return { title: 'KEYWORD LIST', buttonText: 'Add Keyword' };
            case 'customers':
                return { title: 'CUSTOMER LIST' };
            case 'messages':
                return { title: 'SUPPORT MESSAGES LIST', buttonText: '' };
            case 'items':
            default:
                return { title: 'BOOK LIST', buttonText: 'Add Item' };
        }
    };

    const currentMasterData = getMasterRenderData();
    const currentHeaderConfig = getMasterHeaderConfig();

    const filteredStoreBooks = useMemo(() => {
        if (!Array.isArray(storeBooks)) return [];

        const q = String(searchQuery || '').trim().toLowerCase();
        const qClean = q.replace(/[^a-z0-9]/g, '');
        const activeFilter = String(selectedCategoryFilter || 'All').trim();
        const mode = String(searchFieldMode || 'all').toLowerCase();

        return storeBooks.filter((b) => {
            if (!b || typeof b !== 'object') return false;

            const title = String(b.itemName ?? b.ItemName ?? b.title ?? '').toLowerCase();

            let author = '';
            try {
                author = String(
                    (typeof getBookAuthorName === 'function' ? getBookAuthorName(b) : '') ||
                    b.author || b.Author || b.authorName || b.AuthorName || ''
                ).toLowerCase();
            } catch (e) {
                author = String(b.author || b.Author || b.authorName || b.AuthorName || '').toLowerCase();
            }

            const catCode = String(b.categoryCode ?? b.CategoryCode ?? '').toLowerCase();

            let catName = '';
            try {
                catName = String(
                    (typeof getBookCategoryName === 'function' ? getBookCategoryName(b) : '') ||
                    b.categoryName || b.CategoryName || ''
                ).toLowerCase();
            } catch (e) {
                catName = String(b.categoryName || b.CategoryName || '').toLowerCase();
            }

            const rawIsbn = String(extractBookIsbn(b) || '');
            const isbnLower = rawIsbn.trim().toLowerCase();
            const isbnClean = isbnLower.replace(/[^a-z0-9]/g, '');

            if (activeFilter && activeFilter.toLowerCase() !== 'all') {
                const f = activeFilter.toLowerCase();
                const matchesCategoryFilter =
                    (catName && catName.includes(f)) ||
                    (catCode && catCode.includes(f));
                if (!matchesCategoryFilter) return false;
            }

            if (!q) return true;

            const matchesIsbn =
                (isbnLower.length > 0 && isbnLower.includes(q)) ||
                (qClean.length > 0 && isbnClean.includes(qClean));

            if (mode === 'isbn') {
                return matchesIsbn;
            }
            if (mode === 'title') {
                return (title && title.includes(q)) || (author && author.includes(q));
            }
            if (mode === 'category') {
                return (catName && catName.includes(q)) || (catCode && catCode.includes(q));
            }

            return (
                (title && title.includes(q)) ||
                (author && author.includes(q)) ||
                (catName && catName.includes(q)) ||
                (catCode && catCode.includes(q)) ||
                matchesIsbn
            );
        });
    }, [
        storeBooks,
        searchQuery,
        searchFieldMode,
        selectedCategoryFilter,
        getBookAuthorName,
        getBookCategoryName,
        extractBookIsbn
    ]);

    const scrollToHomeSection = (sectionId) => {
        const smoothScrollToTarget = () => {
            const el = document.getElementById(sectionId);
            if (!el) return;
            const navEl = document.getElementById('bjain-static-navbar');
            const headerOffset = navEl ? Math.ceil(navEl.getBoundingClientRect().height) + 12 : 128;
            const elementPosition = el.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: offsetPosition,
                behavior: 'smooth'
            });
        };

        if (activeTab !== 'store') {
            changeNavState({ activeTab: 'store' });
            setTimeout(smoothScrollToTarget, 180);
        } else {
            smoothScrollToTarget();
        }
    };

    const filteredStoreJournals = storeJournals.filter(j => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (j.name || '').toLowerCase().includes(q) ||
            (j.publisherName || '').toLowerCase().includes(q) ||
            (j.issn || '').toLowerCase().includes(q) ||
            (j.categoryName || '').toLowerCase().includes(q);
    });

    const isAllSelected = currentMasterData.length > 0 && currentMasterData.every(item => selectedMasterIds.includes(item.id));

    const AddBookFormComp = typeof window.AddBookForm !== 'undefined' ? window.AddBookForm : (typeof AddBookForm !== 'undefined' ? AddBookForm : null);
    const EditBookFormComp = typeof window.EditBookForm !== 'undefined' ? window.EditBookForm : (typeof EditBookForm !== 'undefined' ? EditBookForm : null);
    const AddAuthorFormComp = typeof window.AddAuthorForm !== 'undefined' ? window.AddAuthorForm : (typeof AddAuthorForm !== 'undefined' ? AddAuthorForm : null);
    const AddCategoryFormComp = typeof window.AddCategoryForm !== 'undefined' ? window.AddCategoryForm : (typeof AddCategoryForm !== 'undefined' ? AddCategoryForm : null);
    const EditCategoryFormComp = typeof window.EditCategoryForm !== 'undefined' ? window.EditCategoryForm : (typeof EditCategoryForm !== 'undefined' ? EditCategoryForm : null);
    const AddLanguageFormComp = typeof window.AddLanguageForm !== 'undefined' ? window.AddLanguageForm : (typeof AddLanguageForm !== 'undefined' ? AddLanguageForm : null);
    const EditLanguageFormComp = typeof window.EditLanguageForm !== 'undefined' ? window.EditLanguageForm : (typeof EditLanguageForm !== 'undefined' ? EditLanguageForm : null);
    const ExternalEditAuthorFormComp = typeof window.EditAuthorForm !== 'undefined' ? window.EditAuthorForm : (typeof EditAuthorForm !== 'undefined' ? EditAuthorForm : null);
    const AddPlanFormComp = typeof window.AddPlanForm !== 'undefined' ? window.AddPlanForm : (typeof AddPlanForm !== 'undefined' ? AddPlanForm : null);
    const VendorMasterComp = typeof window.VendorMaster !== 'undefined' ? window.VendorMaster : (typeof VendorMaster !== 'undefined' ? VendorMaster : null);
    const PlatformRevenueMasterComp = typeof window.PlatformRevenueMaster !== 'undefined' ? window.PlatformRevenueMaster : (typeof PlatformRevenueMaster !== 'undefined' ? PlatformRevenueMaster : null);
    const JournalMasterComp = typeof window.JournalMaster !== 'undefined' ? window.JournalMaster : (typeof JournalMaster !== 'undefined' ? JournalMaster : null);


    
    return (
        <div
            style={{ paddingTop: 'var(--bjain-header-offset, 116px)' }}
            className="min-h-screen flex flex-col bg-gray-100 text-slate-800 w-full relative">

            {toast.show && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed inset-0 z-[130] pointer-events-none flex items-center justify-center px-4">
                    <div
                        className={`pointer-events-auto max-w-md w-full sm:w-auto px-5 py-3.5 rounded-xl shadow-2xl border text-xs sm:text-sm font-semibold flex items-center gap-3 backdrop-blur-sm transition-all ${toast.type === 'error'
                                ? 'bg-red-600/95 text-white border-red-400/50'
                                : 'bg-slate-900/95 text-white border-emerald-400/40'
                            }`}>
                        <i
                            className={`fa-solid ${toast.type === 'error'
                                    ? 'fa-circle-exclamation text-red-200'
                                    : 'fa-circle-check text-emerald-400'
                                } text-base shrink-0`}></i>
                        <span className="leading-snug">{toast.message}</span>
                        <button
                            type="button"
                            onClick={() => setToast({ show: false, message: '', type: 'success' })}
                            aria-label="Dismiss notification"
                            className="ml-auto text-white/75 hover:text-white cursor-pointer">
                            <i className="fa-solid fa-xmark text-xs"></i>
                        </button>
                    </div>
                </div>
            )}
            <div id="bjain-static-navbar" className="fixed top-0 inset-x-0 z-50 w-full">
            

            {/* MAIN HEADER NAVIGATION */}
            <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm w-full">
                <div className="w-full px-4 sm:px-8 lg:px-12">
                    <div className="flex items-center justify-between h-20 gap-3">

                        {/* Brand Logo */}
                        <div
                            onClick={() => { setSelectedCategoryFilter('All'); changeNavState({ activeTab: 'store' }); }}
                            className="flex items-center space-x-3 cursor-pointer shrink-0">
                            <div className="w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden shrink-0">
                                <img
                                    src="/images/B.JainRX logo.png"
                                    alt="B.JainRx Logo"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div>
                                <div className="flex items-center">
                                    <span className="text-2xl font-extrabold text-navyDark tracking-tight">B.Jain</span>
                                    <span className="text-2xl font-black text-emeraldPrimary tracking-wide">Rx</span>
                                </div>
                                    <p className="hidden sm:block text-[10px] text-slate-500 font-bold tracking-wider uppercase">Digital Homeopathy Library</p>
                            </div>
                        </div>

                        {/* Navigation Links */}
                        <nav className="hidden xl:flex items-center space-x-6 text-sm font-semibold text-slate-700">
                            <button
                                type="button"
                                onClick={() => { setSelectedCategoryFilter('All'); changeNavState({ activeTab: 'store' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`transition cursor-pointer ${activeTab === 'store' ? 'text-emeraldPrimary font-bold' : 'hover:text-emeraldPrimary'}`}>
                                Home
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'about-us' });
                                    } else if (typeof setActiveTab === 'function') {
                                        setActiveTab('about-us');
                                    }
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className={`transition cursor-pointer ${activeTab === 'about-us' ? 'text-emeraldPrimary font-bold' : 'hover:text-emeraldPrimary'}`}
                            >
                                About Us
                                </button>
                                <button
                                    type="button"
                                    onClick={() => changeNavState({ activeTab: 'explore-library' })}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${activeTab === 'explore-library'
                                            ? 'bg-[#1F5C3B] text-white'
                                            : 'text-[#14261D] hover:bg-[#EEF6F0]'
                                        }`}>
                                    Explore Library
                                </button>

                                {/* Categories Dropdown */}
                                <div className="static group">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedCategoryFilter('All');
                                            changeNavState({ activeTab: 'categories' });
                                        }}
                                        className="hover:text-emeraldPrimary transition flex items-center py-2 cursor-pointer"
                                    >
                                        <span>Book Categories</span>
                                        <i className="fa-solid fa-chevron-down ml-1.5 text-xs text-slate-400 group-hover:text-emeraldPrimary transition"></i>
                                    </button>

                                    {/* Hover bridge + fixed mega menu (no gap between button & panel) */}
                                    <div className="fixed left-1/2 -translate-x-1/2 top-[56px] pt-3 hidden group-hover:block w-[min(92vw,760px)] z-50 before:content-[''] before:absolute before:inset-x-0 before:top-0 before:h-4">
                                        <div className="max-h-[70vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200 p-4 text-xs">
                                            <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedCategoryFilter('All');
                                                        changeNavState({ activeTab: 'category-books' });
                                                    }}
                                                    className="px-3 py-1.5 rounded-lg bg-emeraldLight text-emeraldPrimary font-semibold hover:bg-emeraldPrimary hover:text-white transition cursor-pointer"
                                                >
                                                    All Publications ({storeBooks.length})
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedCategoryFilter('All');
                                                        changeNavState({ activeTab: 'categories' });
                                                    }}
                                                    className="text-[11px] font-bold text-slate-600 hover:text-emeraldPrimary cursor-pointer"
                                                >
                                                    View All Categories Page →
                                                </button>
                                            </div>

                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                                                {categoriesList.length > 0 ? categoriesList.map((cat, idx) => {
                                                    const catName = cat.categoryName || cat.CategoryName || cat.name;
                                                    return (
                                                        <button
                                                            key={cat.id ?? cat.categoryCode ?? `${catName}-${idx}`}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedCategoryFilter(catName);
                                                                changeNavState({ activeTab: 'category-books' });
                                                            }}
                                                            className="w-full text-left px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary truncate cursor-pointer transition"
                                                            title={catName}
                                                        >
                                                            {catName}
                                                        </button>
                                                    );
                                                }) : (
                                                    <>
                                                        <button type="button" onClick={() => { setSelectedCategoryFilter('Materia Medica'); changeNavState({ activeTab: 'category-books' }); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary truncate cursor-pointer">Materia Medica</button>
                                                        <button type="button" onClick={() => { setSelectedCategoryFilter('Repertory'); changeNavState({ activeTab: 'category-books' }); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary truncate cursor-pointer">Repertory & Rubrics</button>
                                                        <button type="button" onClick={() => { setSelectedCategoryFilter('Organon'); changeNavState({ activeTab: 'category-books' }); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary truncate cursor-pointer">Organon & Philosophy</button>
                                                        <button type="button" onClick={() => { setSelectedCategoryFilter('Clinical'); changeNavState({ activeTab: 'category-books' }); }} className="w-full text-left px-3 py-2 rounded-xl hover:bg-emeraldLight text-slate-700 font-semibold hover:text-emeraldPrimary truncate cursor-pointer">Clinical Therapeutics</button>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => openSubscriptionPlansFullScreen(null, { source: 'home' })}
                                    className="transition cursor-pointer hover:text-emeraldPrimary"
                                >
                                    Plans &amp; Pricing
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        changeNavState({ activeTab: 'contact-us' });
                                        setMobileMenuOpen(false);
                                    }}
                                    className={`transition cursor-pointer ${activeTab === 'contact-us' ? 'text-emeraldPrimary font-bold' : 'hover:text-emeraldPrimary'}`}
                                >
                                    Contact Us
                                </button>

                            {isVendor && (
                                <button
                                    type="button"
                                    onClick={() => changeNavState({ activeTab: 'vendor-profile' })}
                                    className="text-xs bg-purple-50 hover:bg-purple-100 text-publisherPurple font-bold px-3 py-1.5 rounded-lg transition border border-publisherPurple/20 cursor-pointer">
                                    <i className="fa-solid fa-feather-pointed mr-1"></i> Vendor Portal
                                </button>
                            )}

                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => changeNavState({ activeTab: 'admin' })}
                                    className="text-xs bg-navyDark hover:bg-navyDeep text-white font-bold px-3 py-1.5 rounded-lg transition border border-goldAccent/40 cursor-pointer">
                                    <i className="fa-solid fa-user-shield mr-1 text-goldAccent"></i> Admin CRM
                                </button>
                            )}
                        </nav>

                        {/* Search Bar (Compact Desktop) */}
                        <div className="hidden md:flex items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 w-56 focus-within:w-64 focus-within:border-emeraldPrimary focus-within:bg-white transition-all">
                            <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs mr-2"></i>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    if (activeTab !== 'store') changeNavState({ activeTab: 'store' });
                                }}
                                placeholder="Search books, authors..."
                                className="w-full text-xs bg-transparent outline-none text-slate-800"
                            />
                        </div>

                        {/* Action Items / Auth Buttons */}
                        <div className="flex items-center space-x-2.5 shrink-0">
                                {!user.isLoggedIn ? (
                                    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => openAuthModal('login')}
                                            className="text-xs font-bold text-navyDark hover:text-emeraldPrimary px-2.5 sm:px-3.5 py-2 sm:py-2.5 rounded-xl transition cursor-pointer whitespace-nowrap">
                                            Sign In
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => openAuthModal('register')}
                                            className="bg-emeraldPrimary hover:bg-emeraldHover text-white text-xs font-bold px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl transition shadow-md shadow-emeraldPrimary/20 cursor-pointer whitespace-nowrap">
                                            Get Started
                                        </button>
                                    </div>
                                ) : (
                                <div className="relative flex items-center space-x-2" data-dropdown-container="profile">
                                    {!isAdmin && !isVendor && (
                                        <button
                                            type="button"
                                            onClick={() => changeNavState({ activeTab: 'reader-profile' })}
                                            className="hidden sm:flex bg-emeraldLight hover:bg-emeraldPrimary hover:text-white text-emeraldPrimary px-3 py-2 rounded-xl text-xs font-bold transition items-center cursor-pointer">
                                            <i className="fa-solid fa-book-bookmark mr-1.5"></i> My Library
                                        </button>
                                    )}

                                    <button
                                        type="button"
                                        onClick={() => setProfileDropdown(!profileDropdown)}
                                        className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-slate-200 hover:border-emeraldPrimary bg-slate-50 transition text-left cursor-pointer">
                                        <div className="w-8 h-8 rounded-lg bg-navyDark flex items-center justify-center text-emeraldPrimary font-extrabold text-xs shadow">
                                            {user.fullName ? user.fullName[0].toUpperCase() : 'U'}
                                        </div>
                                        <div className="hidden md:block">
                                            <div className="text-xs font-bold text-navyDark leading-tight">{user.fullName}</div>
                                            <div className="text-[9px] font-black uppercase text-emeraldPrimary">{user.role}</div>
                                        </div>
                                        <i className="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                                    </button>

                                    {profileDropdown && (
                                        <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-slate-200 text-slate-800 rounded-2xl shadow-2xl py-2 z-50 text-xs">
                                            {!isAdmin && !isVendor && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => { setProfileDropdown(false); changeNavState({ activeTab: 'reader-profile' }); }}
                                                        className="w-full text-left px-4 py-2.5 hover:bg-emeraldLight text-slate-800 font-bold flex items-center gap-2 cursor-pointer">
                                                        <i className="fa-solid fa-user text-emeraldPrimary"></i> My Profile & Library
                                                    </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setProfileDropdown(false);
                                                                changeNavState({ activeTab: 'reader-profile', profileSection: 'subscription' });
                                                                setTimeout(() => {
                                                                    if (typeof window.openSubscriptionPlansFullScreen === 'function') {
                                                                        window.openSubscriptionPlansFullScreen();
                                                                    } else {
                                                                        window.dispatchEvent(
                                                                            new CustomEvent('bjain:open-profile-section', {
                                                                                detail: { section: 'subscription', fullScreen: true }
                                                                            })
                                                                        );
                                                                    }
                                                                }, 0);
                                                            }}
                                                            className="w-full text-left px-4 py-2.5 hover:bg-emeraldLight text-slate-800 font-bold flex items-center gap-2 border-b border-slate-100 cursor-pointer"
                                                        >
                                                            <i className="fa-solid fa-crown text-goldAccent"></i> Subscription Plans
                                                        </button>
                                                </>
                                            )}
                                            {isAdmin && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setProfileDropdown(false); changeNavState({ activeTab: 'admin' }); }}
                                                    className="w-full text-left px-4 py-2.5 hover:bg-slate-100 text-navyDark font-bold flex items-center gap-2 border-b border-slate-100 cursor-pointer">
                                                    <i className="fa-solid fa-user-shield text-goldAccent"></i> Admin Dashboard
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={handleLogout}
                                                className="w-full text-left px-4 py-2.5 hover:bg-red-50 text-red-600 font-bold flex items-center gap-2 cursor-pointer">
                                                <i className="fa-solid fa-right-from-bracket"></i> Sign Out
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Mobile Menu Trigger */}
                                <button
                                    type="button"
                                    onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                    aria-label="Toggle Menu"
                                    className="xl:hidden p-2 text-slate-700 hover:text-emeraldPrimary shrink-0 cursor-pointer">
                                    <i className="fa-solid fa-bars text-xl"></i>
                                </button>
                        </div>
                    </div>
                </div>

                {/* Mobile Drawer Navigation */}
                {mobileMenuOpen && (
                    <div className="xl:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-2 shadow-xl text-xs">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search publications..."
                            className="w-full px-3 py-2 border border-slate-200 rounded-xl mb-2"
                        />
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedCategoryFilter('All');
                                    changeNavState({ activeTab: 'store' });
                                    setMobileMenuOpen(false);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className={`block w-full text-left py-2 ${activeTab === 'store' ? 'font-bold text-emeraldPrimary' : 'font-bold text-navyDark'}`}>
                                Home
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'about-us' });
                                    } else if (typeof setActiveTab === 'function') {
                                        setActiveTab('about-us');
                                    }
                                    setMobileMenuOpen(false);
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className={`block w-full text-left py-2 ${activeTab === 'about-us' ? 'font-bold text-emeraldPrimary' : 'font-semibold text-slate-700'}`}>
                                About Us
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedCategoryFilter('All');
                                    scrollToHomeSection('catalog-section');
                                    setMobileMenuOpen(false);
                                }}
                                className="block w-full text-left font-semibold text-slate-700 py-2">
                                Book Categories
                            </button>
                            <button
                                type="button"
                                onClick={() => { setMobileMenuOpen(false); openSubscriptionPlansFullScreen(null, { source: 'home' }); }}
                                className="block w-full text-left font-semibold text-slate-700 py-2">
                                Plans &amp; Pricing
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    changeNavState({ activeTab: 'contact-us' });
                                    setMobileMenuOpen(false);
                                }}
                                className={`transition cursor-pointer ${activeTab === 'contact-us' ? 'text-emeraldPrimary font-bold' : 'hover:text-emeraldPrimary'}`}
                            >
                                Contact Us
                            </button>
                        {isAdmin && (
                            <button type="button" onClick={() => { changeNavState({ activeTab: 'admin' }); setMobileMenuOpen(false); }} className="block w-full text-left font-bold text-navyDark py-2">Admin CRM Dashboard</button>
                        )}
                    </div>
                )}
                </header>
                {/* Mobile / Tablet Quick Navbar Strip (Same items as desktop nav) */}
                <div className="xl:hidden border-t border-slate-100 bg-white px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar text-xs font-semibold text-slate-700">
                    <button
                        type="button"
                        onClick={() => { setSelectedCategoryFilter('All'); changeNavState({ activeTab: 'store' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                        className={`px-3 py-1.5 rounded-lg shrink-0 cursor-pointer transition ${activeTab === 'store' ? 'bg-emeraldLight text-emeraldPrimary font-bold' : 'bg-slate-100 hover:text-emeraldPrimary'}`}>
                        Home
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (typeof changeNavState === 'function') changeNavState({ activeTab: 'about-us' });
                            else if (typeof setActiveTab === 'function') setActiveTab('about-us');
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className={`px-3 py-1.5 rounded-lg shrink-0 cursor-pointer transition ${activeTab === 'about-us' ? 'bg-emeraldLight text-emeraldPrimary font-bold' : 'bg-slate-100 hover:text-emeraldPrimary'}`}>
                        About Us
                    </button>
                    <button
                        type="button"
                        onClick={() => { setSelectedCategoryFilter('All'); scrollToHomeSection('catalog-section'); }}
                        className="px-3 py-1.5 rounded-lg shrink-0 bg-slate-100 hover:text-emeraldPrimary cursor-pointer transition">
                        Book Categories
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            if (!user.isLoggedIn) openAuthModal('login');
                            else openSubscriptionPlansFullScreen();
                        }}
                        className="px-3 py-1.5 rounded-lg shrink-0 bg-slate-100 hover:text-emeraldPrimary cursor-pointer transition">
                        Plans &amp; Pricing
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            changeNavState({ activeTab: 'contact-us' });
                            setMobileMenuOpen(false);
                        }}
                        className={`transition cursor-pointer ${activeTab === 'contact-us' ? 'text-emeraldPrimary font-bold' : 'hover:text-emeraldPrimary'}`}
                    >
                        Contact Us
                    </button>
                </div>
            </div>

            <div className={activeTab === 'store' ? 'w-full flex-1' : 'w-full px-3 sm:px-6 lg:px-10 py-6 flex-1 space-y-6'}>
                {activeTab === 'admin' && isAdmin && (() => {
                    const masterMenuItems = [
                        { key: 'items', label: 'Items Master', icon: 'fa-box', badge: myAuthorBooks.length },
                        { key: 'plans', label: 'Plans Master', icon: 'fa-credit-card', badge: plansList.length },
                        { key: 'bundles', label: 'Bundle Master', icon: 'fa-layer-group' },
                        { key: 'single-books', label: 'Single Book Master', icon: 'fa-book-open-reader' },
                        { key: 'authors', label: 'Authors', icon: 'fa-user-pen', badge: authorsList.length },
                        { key: 'categories', label: 'Categories', icon: 'fa-tags', badge: categoriesList.length },
                        { key: 'languages', label: 'Languages', icon: 'fa-language', badge: languagesList.length },
                        { key: 'keywords', label: 'Keywords', icon: 'fa-key', badge: keywordsList.length },
                        { key: 'customers', label: 'Customers', icon: 'fa-users', badge: customersList.length },
                        { key: 'vendors', label: 'Vendor Master', icon: 'fa-user-gear', badge: vendorsList.length },
                        { key: 'platform-revenue', label: 'Platform Revenue (70%)', icon: 'fa-vault' },
                        { key: 'journals', label: 'Journal Master', icon: 'fa-newspaper', badge: storeJournals.length },
                        { key: 'messages', label: 'Support Messages', icon: 'fa-envelope', badge: contactMessages.length }
                    ];

                    const searchedData = currentMasterData.filter(item => {
                        if (!adminSearchTerm.trim()) return true;
                        const q = adminSearchTerm.toLowerCase();
                        return String(item.id || '').toLowerCase().includes(q) ||
                            String(item.name || '').toLowerCase().includes(q) ||
                            String(item.raw?.isbn || item.raw?.ISBN || item.raw?.Isbn || '').toLowerCase().includes(q) ||
                            String(item.desc || '').toLowerCase().includes(q) ||
                            String(item.raw?.vendorName || item.raw?.VendorName || '').toLowerCase().includes(q) ||
                            String(item.emailId || '').toLowerCase().includes(q);
                    });

                    const totalPages = Math.max(1, Math.ceil(searchedData.length / rowsPerPage));
                    const safePage = Math.min(currentPage, totalPages);
                    const paginatedData = searchedData.slice((safePage - 1) * rowsPerPage, safePage * rowsPerPage);
                    const pendingBooksCount = myAuthorBooks.filter(b => !b.isPublished).length;

                    return (
                        <div className="w-full flex flex-col lg:flex-row gap-5 items-start">

                            {/* MOBILE OVERLAY BACKDROP */}
                            {adminSidebarOpen && (
                                <div
                                    onClick={() => setAdminSidebarOpen(false)}
                                    className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 lg:hidden"
                                />
                            )}

                            {/* LEFT INDUSTRY SIDEBAR */}
                            <aside className={`fixed lg:sticky top-0 lg:top-24 left-0 z-50 lg:z-20 h-full lg:h-[calc(100vh-7rem)] w-72 lg:w-64 shrink-0 bg-[#0B1325] text-white lg:rounded-2xl shadow-xl border border-slate-800 flex flex-col transition-transform duration-300 ${adminSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
                                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-lg bg-[#00A884]/20 border border-[#00A884]/40 flex items-center justify-center text-[#00A884]">
                                            <i className="fa-solid fa-shield-halved text-sm"></i>
                                        </div>
                                        <div>
                                            <span className="text-xs font-black tracking-wide uppercase block text-white">Admin Console</span>
                                            <span className="text-[10px] text-[#D4AF37] font-bold">BJainRx Enterprise</span>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setAdminSidebarOpen(false)}
                                        className="lg:hidden text-slate-400 hover:text-white p-1.5">
                                        <i className="fa-solid fa-xmark text-base"></i>
                                    </button>
                                </div>

                                <div className="flex-1 overflow-y-auto p-3 space-y-1">
                                    <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                        Master Modules
                                    </div>
                                    {masterMenuItems.map(m => {
                                        const isActive = selectedMaster === m.key;
                                        return (
                                            <button
                                                key={m.key}
                                                type="button"
                                                onClick={() => {
                                                    changeNavState({
                                                        selectedMaster: m.key,
                                                        bookPageMode: 'list',
                                                        authorPageMode: 'list',
                                                        categoryPageMode: 'list',
                                                        languagePageMode: 'list',
                                                        planPageMode: 'list'
                                                    });
                                                    setAdminSidebarOpen(false);
                                                }}
                                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${isActive
                                                    ? 'bg-[#00A884] text-white shadow-md shadow-[#00A884]/20'
                                                    : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
                                                <span className="flex items-center gap-2.5 truncate">
                                                    <i className={`fa-solid ${m.icon} w-4 text-center ${isActive ? 'text-white' : 'text-slate-400'}`}></i>
                                                    <span className="truncate">{m.label}</span>
                                                </span>
                                                {m.badge !== undefined && (
                                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold ${isActive ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-300'}`}>
                                                        {m.badge}
                                                    </span>
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            </aside>

                            {/* RIGHT MAIN WORKSPACE */}
                            <div className="flex-1 min-w-0 w-full space-y-5">

                                {/* TOP HEADER BAR */}
                                <div className="bg-gradient-to-r from-[#0B1325] via-[#132240] to-[#0B1325] text-white p-4 sm:p-6 rounded-2xl shadow-md border border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setAdminSidebarOpen(true)}
                                            className="lg:hidden bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-xl border border-white/15 cursor-pointer">
                                            <i className="fa-solid fa-bars text-base"></i>
                                        </button>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h1 className="text-lg sm:text-2xl font-black tracking-tight">Admin Dashboard</h1>
                                                <span className="hidden sm:inline-block bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full uppercase">
                                                    CRM Control
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-300 mt-0.5">Manage catalog, masters, approvals, and revenue in real time.</p>
                                        </div>
                                    </div>
                                    <div>
                                    <button
                                        type="button"
                                        onClick={() => setIsBannerManagerOpen(true)}
                                        className="bg-[#00A884] hover:bg-emerald-600 text-white font-bold px-4 py-2 rounded-xl text-xs transition flex items-center gap-2 cursor-pointer shadow-sm">
                                        <i className="fa-solid fa-images"></i> Change Home Banner
                                    </button>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            window.clearApiCache();
                                            Promise.allSettled([fetchAuthorBooks(), fetchCustomersMaster(), fetchAuthorsMaster(), fetchCategories(), fetchPlansMaster()]);
                                            triggerToast("Dashboard data refreshed!");
                                        }}
                                        className="bg-white/10 hover:bg-[#00A884] text-white font-bold px-4 py-2 rounded-xl text-xs border border-white/15 transition flex items-center gap-2 cursor-pointer self-end sm:self-auto">
                                        <i className="fa-solid fa-arrows-rotate"></i> Sync Live Data
                                    </button>
                                </div>

                                {/* RESPONSIVE KPI SUMMARY CARDS */}
                                <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
                                    <div onClick={() => changeNavState({ selectedMaster: 'items', bookPageMode: 'list' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-[#00A884] transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Total Books</span>
                                            <div className="text-xl sm:text-2xl font-black text-[#0B1325] mt-0.5">{myAuthorBooks.length}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#00A884] flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-book"></i>
                                        </div>
                                    </div>

                                    <div onClick={() => changeNavState({ selectedMaster: 'items', bookPageMode: 'list' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-amber-500 transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Pending Approval</span>
                                            <div className="text-xl sm:text-2xl font-black text-amber-600 mt-0.5">{pendingBooksCount}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-clock"></i>
                                        </div>
                                    </div>

                                    <div onClick={() => changeNavState({ selectedMaster: 'authors', authorPageMode: 'list' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-500 transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Authors</span>
                                            <div className="text-xl sm:text-2xl font-black text-[#0B1325] mt-0.5">{authorsList.length}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-user-pen"></i>
                                        </div>
                                    </div>

                                    <div onClick={() => changeNavState({ selectedMaster: 'customers' })} className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs hover:border-purple-500 transition cursor-pointer flex items-center justify-between">
                                        <div>
                                            <span className="text-[11px] font-bold text-slate-500 uppercase">Readers / Users</span>
                                            <div className="text-xl sm:text-2xl font-black text-[#0B1325] mt-0.5">{customersList.length}</div>
                                        </div>
                                        <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg">
                                            <i className="fa-solid fa-users"></i>
                                        </div>
                                    </div>
                                </div>

                                {/* ACTION TOOLBAR + LIVE SEARCH BAR */}
                                {selectedMaster !== 'vendors' && selectedMaster !== 'journals' && selectedMaster !== 'platform-revenue' && (
                                    <div className="w-full bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <span className="text-xs font-black uppercase text-[#0B1325] flex items-center gap-1.5 mr-1">
                                                <i className="fa-solid fa-list-check text-[#00A884]"></i> {currentHeaderConfig.title}
                                            </span>

                                            {selectedMaster !== 'bundles' && selectedMaster !== 'customers' && selectedMaster !== 'single-books' && selectedMaster !== 'messages' && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (selectedMaster === 'items') changeNavState({ bookPageMode: 'add-book-page' });
                                                        else if (selectedMaster === 'authors') changeNavState({ authorPageMode: 'add-author-page' });
                                                        else if (selectedMaster === 'categories') changeNavState({ categoryPageMode: 'add-category-page' });
                                                        else if (selectedMaster === 'languages') changeNavState({ languagePageMode: 'add-language-page' });
                                                        else if (selectedMaster === 'plans') changeNavState({ planPageMode: 'add-plan-page' });
                                                        else setShowAddModal(true);
                                                    }}
                                                    className="bg-[#00A884] hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-plus"></i> {currentHeaderConfig.buttonText}
                                                </button>
                                            )}

                                            {selectedMaster === 'items' && (
                                                <button type="button" onClick={() => changeNavState({ bookPageMode: 'bulk-grid-page' })} className="bg-[#0B1325] hover:bg-slate-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel text-[#00A884]"></i> Bulk Upload Books
                                                </button>
                                            )}
                                            {selectedMaster === 'authors' && (
                                                <button type="button" onClick={() => changeNavState({ authorPageMode: 'bulk-author-grid-page' })} className="bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel"></i> Bulk Upload Authors
                                                </button>
                                            )}
                                            {selectedMaster === 'categories' && (
                                                <button type="button" onClick={() => changeNavState({ categoryPageMode: 'bulk-category-grid-page' })} className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel"></i> Bulk Upload Categories
                                                </button>
                                            )}
                                            {selectedMaster === 'languages' && (
                                                <button type="button" onClick={() => changeNavState({ languagePageMode: 'bulk-language-grid-page' })} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-file-excel"></i> Bulk Upload Languages
                                                </button>
                                            )}

                                            {selectedMasterIds.length > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteConfirmModal({
                                                        show: true,
                                                        id: null,
                                                        ids: selectedMasterIds,
                                                        title: `${selectedMasterIds.length} Selected Record(s)`,
                                                        type: selectedMaster
                                                    })}
                                                    className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition cursor-pointer">
                                                    <i className="fa-solid fa-trash-can"></i> Delete ({selectedMasterIds.length})
                                                </button>
                                            )}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                                            <div className="relative flex-1 sm:w-56">
                                                <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                                                <input
                                                    type="text"
                                                    value={adminSearchTerm}
                                                    onChange={e => { setAdminSearchTerm(e.target.value); setCurrentPage(1); }}
                                                    placeholder={`Filter ${selectedMaster}...`}
                                                    className="w-full pl-8 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-[#00A884] focus:bg-white font-medium"
                                                />
                                            </div>

                                            <select
                                                value={rowsPerPage}
                                                onChange={e => setRowsPerPage(Number(e.target.value))}
                                                className="border border-slate-200 rounded-xl px-3 py-2 font-bold bg-slate-50 outline-none cursor-pointer">
                                                <option value={5}>5 / page</option>
                                                <option value={10}>10 / page</option>
                                                <option value={25}>25 / page</option>
                                                <option value={50}>50 / page</option>
                                            </select>
                                        </div>
                                    </div>
                                )}

                                {/* SUB-PAGES & MASTER COMPONENTS */}
                                {(selectedMaster === 'vendors') ? (
                                    VendorMasterComp ? <VendorMasterComp booksList={myAuthorBooks} triggerToast={triggerToast} isVendorSelfView={false} /> : <div>Vendor Master Component Not Loaded</div>
                                ) : (selectedMaster === 'journals') ? (
                                    JournalMasterComp ? <JournalMasterComp categoriesList={categoriesList} languagesList={languagesList} authorsList={authorsList} vendorsList={vendorsList} triggerToast={triggerToast} /> : <div className="p-6 text-center font-bold">Journal Master Component Not Loaded</div>
                                ) : (selectedMaster === 'platform-revenue') ? (
                                    PlatformRevenueMasterComp ? <PlatformRevenueMasterComp triggerToast={triggerToast} /> : <div className="p-6 text-center font-bold">Platform Revenue Component Not Loaded</div>
                                ) : (selectedMaster === 'items' && bookPageMode === 'add-book-page') ? (
                                    AddBookFormComp ? (
                                        <AddBookFormComp
                                            categoriesList={categoriesList}
                                            languagesList={languagesList}
                                            authorsList={authorsList}
                                            vendorsList={vendorsList}
                                            onOpenAddCategoryModal={() => setShowAddCategoryModal(true)}
                                            onOpenAddLanguageModal={() => setShowAddLanguageModal(true)}
                                            onOpenAddAuthorModal={() => setShowAddAuthorModal(true)}
                                            setShowAddCategoryModal={setShowAddCategoryModal}
                                            setShowAddLanguageModal={setShowAddLanguageModal}
                                            setShowAddAuthorModal={setShowAddAuthorModal}
                                            onSuccess={(msg) => { triggerToast(msg); fetchAuthorBooks(); fetchStoreBooks(); window.history.back(); }}
                                            onCancel={() => window.history.back()}
                                        />
                                    ) : null
                                ) : selectedMaster === 'items' && bookPageMode === 'bulk-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ bookPageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer">
                                                <i className="fa-solid fa-arrow-left"></i>
                                            </button>
                                            <h3 className="text-lg sm:text-xl font-bold text-[#0d233a]">Excel-Style Bulk Upload Page</h3>
                                        </div>
                                        <BulkGridFormContainer
                                            categoriesList={categoriesList}
                                            languagesList={languagesList}
                                            authorsList={authorsList}
                                            vendorsList={vendorsList}
                                            onSuccess={async (msg) => { triggerToast(msg); await fetchAuthorBooks(); await fetchStoreBooks(); changeNavState({ bookPageMode: 'list' }); }}
                                            onCancel={() => changeNavState({ bookPageMode: 'list' })}
                                        />
                                    </div>
                                ) : selectedMaster === 'items' && bookPageMode === 'edit-book-page' ? (
                                    EditBookFormComp ? (
                                        <EditBookFormComp
                                            editingBook={editingBook}
                                            languagesList={languagesList}
                                            onSuccess={(msg) => { triggerToast(msg); setEditingBook(null); fetchAuthorBooks(); fetchStoreBooks(); window.history.back(); }}
                                            onCancel={() => { setEditingBook(null); window.history.back(); }}
                                        />
                                    ) : null
                                                    ) : selectedMaster === 'plans' ? (
                                                            <PlanMaster
                                                                booksList={myAuthorBooks}
                                                                initialEditingPlan={editingPlan}
                                                                onClearEditingPlan={() => setEditingPlan(null)}
                                                                onPlanSaved={handlePlanSavedSuccess}
                                                                triggerToast={triggerToast}
                                                            />
                                ) : selectedMaster === 'bundles' ? (
                                    typeof window.BundleMaster !== 'undefined' ? <window.BundleMaster triggerToast={triggerToast} /> : <BundleMaster triggerToast={triggerToast} />
                                ) : selectedMaster === 'single-books' ? (
                                    typeof window.SingleBookMaster !== 'undefined' ? <window.SingleBookMaster triggerToast={triggerToast} /> : <div className="p-6 bg-amber-50 border border-amber-300 rounded text-amber-900 font-bold text-xs">Single Book Master not loaded.</div>
                                ) : selectedMaster === 'categories' && categoryPageMode === 'add-category-page' ? (
                                    AddCategoryFormComp ? <AddCategoryFormComp onSuccess={(msg) => { triggerToast(msg); fetchCategories(); window.history.back(); }} onCancel={() => window.history.back()} /> : null
                                ) : selectedMaster === 'categories' && categoryPageMode === 'edit-category-page' ? (
                                    EditCategoryFormComp ? <EditCategoryFormComp editingCategory={editingCategory} onSuccess={(msg) => { triggerToast(msg); setEditingCategory(null); fetchCategories(); window.history.back(); }} onCancel={() => { setEditingCategory(null); window.history.back(); }} /> : null
                                ) : selectedMaster === 'categories' && categoryPageMode === 'bulk-category-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ categoryPageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer"><i className="fa-solid fa-arrow-left"></i></button>
                                            <h3 className="text-lg font-bold text-[#0d233a]">Bulk Upload Categories</h3>
                                        </div>
                                        <BulkCategoryGridContainer onSuccess={async (msg) => { triggerToast(msg); await fetchCategories(); changeNavState({ categoryPageMode: 'list' }); }} onCancel={() => changeNavState({ categoryPageMode: 'list' })} />
                                    </div>
                                ) : selectedMaster === 'languages' && languagePageMode === 'add-language-page' ? (
                                    AddLanguageFormComp ? <AddLanguageFormComp onSuccess={(msg) => { triggerToast(msg); fetchLanguagesMaster(); window.history.back(); }} onCancel={() => window.history.back()} /> : null
                                ) : selectedMaster === 'languages' && languagePageMode === 'edit-language-page' ? (
                                    EditLanguageFormComp ? <EditLanguageFormComp editingLanguage={editingLanguage} onSuccess={(msg) => { triggerToast(msg); setEditingLanguage(null); fetchLanguagesMaster(); window.history.back(); }} onCancel={() => { setEditingLanguage(null); window.history.back(); }} /> : null
                                ) : selectedMaster === 'languages' && languagePageMode === 'bulk-language-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ languagePageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer"><i className="fa-solid fa-arrow-left"></i></button>
                                            <h3 className="text-lg font-bold text-[#0d233a]">Bulk Upload Languages</h3>
                                        </div>
                                        <BulkLanguageGridContainer onSuccess={async (msg) => { triggerToast(msg); await fetchLanguagesMaster(); changeNavState({ languagePageMode: 'list' }); }} onCancel={() => changeNavState({ languagePageMode: 'list' })} />
                                    </div>
                                ) : selectedMaster === 'authors' && authorPageMode === 'bulk-author-grid-page' ? (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
                                        <div className="flex items-center gap-3 border-b pb-3">
                                            <button type="button" onClick={() => changeNavState({ authorPageMode: 'list' })} className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold p-2.5 rounded-full text-sm cursor-pointer"><i className="fa-solid fa-arrow-left"></i></button>
                                            <h3 className="text-lg font-bold text-[#0d233a]">Bulk Upload Authors</h3>
                                        </div>
                                        <BulkAuthorGridContainer onSuccess={async (msg) => { triggerToast(msg); await fetchAuthorsMaster(); changeNavState({ authorPageMode: 'list' }); }} onCancel={() => changeNavState({ authorPageMode: 'list' })} />
                                    </div>
                                ) : selectedMaster === 'customers' && selectedCustomerForProfile ? (() => {
                                    const ReaderProfileComp = window.EmbeddedReaderProfile;
                                    return (
                                        <div className="space-y-3">
                                            <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
                                                <div className="text-xs sm:text-sm font-semibold text-slate-700">
                                                    Admin View • Customer Profile:{' '}
                                                    <span className="text-[#0b5d3b] font-bold">
                                                        {selectedCustomerForProfile.custName || selectedCustomerForProfile.fullName || selectedCustomerForProfile.name || 'Customer'}
                                                    </span>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedCustomerForProfile(null)}
                                                    className="px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                                                    ← Back to Customers Table
                                                </button>
                                            </div>

                                            {typeof ReaderProfileComp === 'function' && (
                                                <ReaderProfileComp
                                                    user={user}
                                                    targetCustomer={selectedCustomerForProfile}
                                                    onCloseAdminView={() => setSelectedCustomerForProfile(null)}
                                                    triggerToast={triggerToast}
                                                    onOpenBook={(bookObj) => {
                                                        saveReadingProgressToBackend(bookObj, bookObj?.initialPage || 1);
                                                        window.history.pushState({ modal: 'reader' }, '');
                                                        setSelectedBookForDrm(bookObj);
                                                    }}
                                                    onGoHome={() => setSelectedCustomerForProfile(null)}
                                                    onLogout={() => setSelectedCustomerForProfile(null)}
                                                />
                                            )}
                                        </div>
                                    );
                                })() : (
                                    <div className="w-full bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                                            <h3 className="text-sm sm:text-base font-black text-[#0B1325] capitalize flex items-center gap-2">
                                                <i className="fa-solid fa-table-list text-[#00A884]"></i>
                                                <span>{selectedMaster} Directory ({searchedData.length})</span>
                                            </h3>
                                            <span className="text-xs font-bold text-slate-500">
                                                Page {safePage} of {totalPages}
                                            </span>
                                        </div>

                                        {/* MOBILE CARD VIEW */}
                                        <div className="grid grid-cols-1 gap-3 md:hidden">
                                            {paginatedData.map((item, idx) => (
                                                <div
                                                    key={idx}
                                                    onClick={() => {
                                                        if (selectedMaster === 'customers') handleOpenCustomerProfileView(item);
                                                    }}
                                                    className={`p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 ${selectedMaster === 'customers' ? 'cursor-pointer hover:border-[#00A884]' : ''}`}>
                                                    <div className="flex items-start justify-between gap-2">
                                                        <div>
                                                            <span className="text-[10px] font-mono font-bold text-indigo-600 block truncate max-w-[200px]">{item.id}</span>
                                                            <h4 className="font-black text-sm text-[#0B1325]">{item.name}</h4>
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedMasterIds.includes(item.id)}
                                                            onClick={e => e.stopPropagation()}
                                                            onChange={() => handleSelectSingleMasterRow(item.id)}
                                                            className="w-4 h-4 accent-[#00A884]"
                                                        />
                                                    </div>
                                                    <p className="text-xs text-slate-600 line-clamp-2">{item.desc}</p>
                                                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3 text-xs font-bold" onClick={e => e.stopPropagation()}>
                                                        {selectedMaster === 'items' && item.raw && (
                                                            <>
                                                                <button type="button" onClick={() => handleOpenPdfModal(item.raw)} className="text-purple-700"><i className="fa-solid fa-file-pdf text-red-600 mr-1"></i>PDF</button>
                                                                {!item.isPublished && (
                                                                    <button type="button" onClick={() => handleApproveBook(item.raw, item.name)} className="text-emerald-700"><i className="fa-solid fa-check mr-1"></i>Approve</button>
                                                                )}
                                                            </>
                                                        )}
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteConfirmModal({ show: true, id: item.id, ids: [], title: item.name, type: selectedMaster })}
                                                            className="text-red-600">
                                                            <i className="fa-solid fa-trash mr-1"></i>Delete
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* DESKTOP COMPACT TABLE */}
                                        <div className="hidden md:block overflow-x-auto w-full border border-slate-200 rounded-xl">
                                            <table className="w-full text-left text-slate-800 text-xs border-collapse">
                                                <thead className="bg-slate-100 text-slate-700 uppercase border-b font-extrabold sticky top-0 z-10">
                                                    <tr>
                                                        <th className="p-3 w-10 text-center">
                                                            <input type="checkbox" checked={isAllSelected} onChange={(e) => handleSelectAllMasterRows(e, paginatedData)} className="w-4 h-4 cursor-pointer accent-[#00A884]" />
                                                        </th>
                                                        <th className="p-3 whitespace-nowrap">Code / ID</th>
                                                                                                                            <th className="p-3 whitespace-nowrap">Name</th>
                                                                                                                            <th className="p-3 whitespace-nowrap">ISBN</th>
                                                        {selectedMaster === 'messages' ? (
                                                            <>
                                                                <th className="p-3">Email Address</th>
                                                                <th className="p-3">Category</th>
                                                                <th className="p-3">Message</th>
                                                                <th className="p-3">Date</th>
                                                                <th className="p-3">Status</th>
                                                            </>
                                                        ) : selectedMaster === 'customers' ? (
                                                            <>
                                                                <th className="p-3">Mobile</th>
                                                                <th className="p-3">Email</th>
                                                                <th className="p-3">State</th>
                                                            </>
                                                        ) : selectedMaster === 'items' ? (
                                                            <>
                                                                <th className="p-3">Category</th>
                                                                <th className="p-3">Author</th>
                                                                <th className="p-3">Vendor Name</th>
                                                                <th className="p-3">Language</th>
                                                                <th className="p-3">Price</th>
                                                                <th className="p-3">Pages</th>
                                                                <th className="p-3">Status</th>
                                                            </>
                                                        ) : (
                                                            <th className="p-3">Details</th>
                                                        )}
                                                        <th className="p-3 text-right sticky right-0 bg-slate-100 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.1)]">Actions</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
                                                    {paginatedData.map((item, index) => {
                                                        const isChecked = selectedMasterIds.includes(item.id);
                                                        return (
                                                            <tr
                                                                key={index}
                                                                onClick={() => {
                                                                    if (selectedMaster === 'items' && item.raw) handleOpenEditBook(item.raw);
                                                                    else if (selectedMaster === 'plans' && item.raw) handleOpenEditPlan(item.raw);
                                                                    else if (selectedMaster === 'categories' && item.raw) handleOpenEditCategoryPage(item.raw);
                                                                    else if (selectedMaster === 'languages' && item.raw) handleOpenEditLanguagePage(item.raw);
                                                                    else if (selectedMaster === 'keywords' && item.raw) handleOpenEditKeyword(item.raw);
                                                                    else if (selectedMaster === 'authors' && item.raw) handleOpenEditAuthorPage(item.raw);
                                                                    else if (selectedMaster === 'customers') handleOpenCustomerProfileView(item);
                                                                }}
                                                                className={`hover:bg-emerald-50/50 cursor-pointer transition ${isChecked ? 'bg-amber-50/60' : 'bg-white'}`}>
                                                                <td className="p-3 text-center" onClick={e => e.stopPropagation()}>
                                                                    <input type="checkbox" checked={isChecked} onChange={() => handleSelectSingleMasterRow(item.id)} className="w-4 h-4 cursor-pointer accent-[#00A884]" />
                                                                </td>
                                                                <td className="p-3 font-mono font-bold text-indigo-600 max-w-[130px] truncate" title={item.id}>{item.id}</td>
                                                                <td className="p-3 font-bold text-slate-900 max-w-[200px] truncate" title={item.name}>{item.name}</td>
                                                                {selectedMaster === 'items' && item.raw && (
                                                                    <td className="p-3 font-mono font-bold text-slate-700 whitespace-nowrap">
                                                                        {item.raw.isbn || item.raw.ISBN || item.raw.Isbn || '—'}
                                                                    </td>
                                                                )}
                                                                {selectedMaster === 'messages' && item.raw ? (
                                                                    <>
                                                                        <td className="p-3 font-semibold text-blue-700 whitespace-nowrap">{item.raw.emailAddress}</td>
                                                                        <td className="p-3 font-bold text-amber-700 whitespace-nowrap">{item.raw.inquiryCategory}</td>
                                                                        <td className="p-3 max-w-xs truncate" title={item.raw.messageText}>{item.raw.messageText}</td>
                                                                        <td className="p-3 whitespace-nowrap text-slate-500">
                                                                            {new Date(item.raw.createdAt).toLocaleDateString('en-IN')}
                                                                        </td>
                                                                        <td className="p-3 whitespace-nowrap" onClick={e => e.stopPropagation()}>
                                                                            <button
                                                                                type="button"
                                                                                onClick={async () => {
                                                                                    await fetch(`/api/contactmessages/${item.id}/resolve`, { method: 'PUT' });
                                                                                    fetchContactMessages();
                                                                                }}
                                                                                className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold cursor-pointer ${item.raw.status === 'Resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                                                                {item.raw.status}
                                                                            </button>
                                                                        </td>
                                                                    </>
                                                                ) : selectedMaster === 'customers' ? (
                                                                    <>
                                                                        <td className="p-3">{item.mobileNo}</td>
                                                                        <td className="p-3">{item.emailId}</td>
                                                                        <td className="p-3">{item.state}</td>
                                                                    </>
                                                                ) : selectedMaster === 'items' && item.raw ? (
                                                                    <>
                                                                        <td className="p-3 font-bold text-amber-700 whitespace-nowrap">{getBookCategoryName(item.raw)}</td>
                                                                        <td className="p-3 font-bold text-blue-700 whitespace-nowrap">{item.raw.extractedAuthorName || item.raw.authorName || 'Dr. Samuel Hahnemann'}</td>
                                                                        <td className="p-3 font-bold text-purple-700 whitespace-nowrap">{item.raw.vendorName || item.raw.VendorName || 'In-House (B. Jain)'}</td>
                                                                        <td className="p-3 whitespace-nowrap">{item.raw.language || 'English'}</td>
                                                                        <td className="p-3 font-black text-emerald-700 whitespace-nowrap">₹{item.raw.price ?? item.raw.Price}</td>
                                                                        <td className="p-3 font-semibold whitespace-nowrap">{item.raw.noOfPages || 1}</td>
                                                                        <td className="p-3 whitespace-nowrap">
                                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${item.isPublished ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                                                                                {item.isPublished ? 'Live' : 'Pending'}
                                                                            </span>
                                                                        </td>
                                                                    </>
                                                                ) : (
                                                                    <td className="p-3 text-slate-600">{item.desc}</td>
                                                                )}

                                                                <td className="p-3 text-right whitespace-nowrap sticky right-0 bg-white shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.08)] space-x-2" onClick={e => e.stopPropagation()}>
                                                                    {selectedMaster === 'items' && item.raw && (
                                                                        <>
                                                                            <button type="button" onClick={() => handleOpenPdfModal(item.raw)} className="text-purple-600 hover:underline font-bold cursor-pointer">
                                                                                <i className="fa-solid fa-file-pdf text-red-600 mr-1"></i>PDF
                                                                            </button>
                                                                            {!item.isPublished && (
                                                                                <button type="button" onClick={() => handleApproveBook(item.raw, item.name)} className="text-emerald-600 hover:underline font-bold cursor-pointer">
                                                                                    <i className="fa-solid fa-check mr-1"></i>Approve
                                                                                </button>
                                                                            )}
                                                                        </>
                                                                    )}
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setDeleteConfirmModal({ show: true, id: item.id, ids: [], title: item.name, type: selectedMaster })}
                                                                        className="text-red-600 hover:underline font-bold cursor-pointer">
                                                                        <i className="fa-solid fa-trash mr-1"></i>Delete
                                                                    </button>
                                                                </td>
                                                            </tr>
                                                        );
                                                    })}
                                                </tbody>
                                            </table>
                                        </div>

                                        {/* PAGINATION CONTROLS */}
                                        {searchedData.length > 0 && (
                                            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-slate-600">
                                                <span>
                                                    Showing <strong>{(safePage - 1) * rowsPerPage + 1}</strong> to <strong>{Math.min(safePage * rowsPerPage, searchedData.length)}</strong> of <strong>{searchedData.length}</strong> entries
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={safePage <= 1}
                                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                                                        ← Prev
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={safePage >= totalPages}
                                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-bold hover:bg-slate-100 disabled:opacity-40 cursor-pointer">
                                                        Next →
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    );
                })()}
                {activeTab === 'categories' && typeof window.CategoriesPage === 'function' && (
                    <window.CategoriesPage
                        categoriesList={categoriesList}
                        storeBooks={storeBooks}
                        getBookCategoryName={getBookCategoryName}
                        onSelectCategory={(catName) => {
                            setSelectedCategoryFilter(catName);
                            changeNavState({ activeTab: 'category-books' });
                        }}
                        onBackHome={() => changeNavState({ activeTab: 'store' })}
                    />
                )}
                {activeTab === 'contact-us' && typeof window.ContactUsPage === 'function' && (
                    <window.ContactUsPage
                        user={user}
                        isAdmin={isAdmin}
                        triggerToast={triggerToast}
                        onRefreshMessages={fetchContactMessages}
                        onBackHome={() => changeNavState({ activeTab: 'store' })}
                    />
                )}
                {activeTab === 'explore-library' && window.ExploreLibraryPage && (
                    <window.ExploreLibraryPage
                        storeBooks={storeBooks}
                        categoriesList={categoriesList}
                        getBookAuthorName={getBookAuthorName}
                        getBookCategoryName={getBookCategoryName}
                        handleOpenBookDetail={handleOpenBookDetail}
                        handleReadAccess={handleReadAccess}
                        openSubscriptionPlansFullScreen={openSubscriptionPlansFullScreen}
                        user={user}
                        hasActiveSubscription={Boolean(hasEverPurchasedPlan)}
                        initialCategory={selectedCategoryFilter}
                        initialSearch={searchQuery}
                        onBackHome={() => changeNavState({ activeTab: 'store' })}
                    />
                )}
                {activeTab === 'category-books' && typeof window.CategoryBooksPage === 'function' && (
                    <window.CategoryBooksPage
                        categoryName={selectedCategoryFilter}
                        storeBooks={storeBooks}
                        categoriesList={categoriesList}
                        getBookAuthorName={getBookAuthorName}
                        getBookCategoryName={getBookCategoryName}
                        handleOpenBookDetail={handleOpenBookDetail}
                        handleReadAccess={handleReadAccess}
                        openSubscriptionPlansFullScreen={openSubscriptionPlansFullScreen}
                        onSelectCategory={(catName) => {
                            setSelectedCategoryFilter(catName);
                            changeNavState({ activeTab: 'category-books' });
                        }}
                        hasActiveSubscription={Boolean(hasEverPurchasedPlan)}
                        onBackHome={() => changeNavState({ activeTab: 'store' })}
                    />
                )}
                {activeTab === 'about-us' && typeof window.BJainRxAboutPage === 'function' && (
                    <window.BJainRxAboutPage
                        onBackHome={() => {
                            if (typeof setSelectedCategoryFilter === 'function') setSelectedCategoryFilter('All');
                            if (typeof changeNavState === 'function') {
                                changeNavState({ activeTab: 'store' });
                            } else if (typeof setActiveTab === 'function') {
                                setActiveTab('store');
                            }
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        onExploreLibrary={() => {
                            if (typeof setSelectedCategoryFilter === 'function') setSelectedCategoryFilter('All');
                            if (typeof changeNavState === 'function') {
                                changeNavState({ activeTab: 'store' });
                            } else if (typeof setActiveTab === 'function') {
                                setActiveTab('store');
                            }
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                    />
                )}

                {activeTab === 'vendor-profile' && isVendor && (
                    VendorMasterComp ? (
                        <VendorMasterComp
                            booksList={storeBooks}
                            triggerToast={triggerToast}
                            isVendorSelfView={true}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Vendor Profile...</div>
                )}

                {activeTab === 'reader-profile' && user.isLoggedIn && (
                    window.EmbeddedReaderProfile ? (
                        <EmbeddedReaderProfile
                            user={user}
                            forceProfileOnboarding={forceProfileOnboarding}
                            onOnboardingDone={() => setForceProfileOnboarding(false)}
                            initialSection={profileSectionState === 'subscription' ? 'subscription' : 'overview'}
                            profileSection={profileSectionState === 'subscription' ? 'subscription' : 'overview'}
                            planBackTarget={planBackTarget}
                            triggerToast={triggerToast}
                            onRequireLoginForPlan={(planObj) => {
                                try {
                                    sessionStorage.setItem('bjain_pending_plan_after_login', JSON.stringify(planObj || {}));
                                } catch (_) { }
                                setPendingPlanForAuth(planObj || null);
                                openAuthModal('login');
                            }}
                            onOpenBook={handleReadAccess}
                            onOpenBookCheckout={(bk) => {
                                if (typeof handleOpenSingleBookCheckoutWithSuggestion === 'function') {
                                    handleOpenSingleBookCheckoutWithSuggestion(bk);
                                } else {
                                    setPendingBookForPlan(bk);
                                    changeNavState({ activeTab: 'user-plans' });
                                }
                            }}
                            onGoHome={() => {
                                setSelectedCategoryFilter('All');
                                setSearchQuery('');
                                setActiveTab('store');
                                changeNavState({ activeTab: 'store' });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            onLogout={handleLogout}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Reader Profile...</div>
                )}

                {activeTab === 'user-plans' && (
                    window.EmbeddedReaderProfile ? (
                        <EmbeddedReaderProfile
                            user={user}
                            initialSection="subscription"
                            profileSection="subscription"
                            planBackTarget={planBackTarget}
                            triggerToast={triggerToast}
                            onRequireLoginForPlan={(planObj) => {
                                try {
                                    sessionStorage.setItem('bjain_pending_plan_after_login', JSON.stringify(planObj || {}));
                                } catch (_) { }
                                setPendingPlanForAuth(planObj || null);
                                openAuthModal('login');
                            }}
                            onOpenBook={handleReadAccess}
                            onOpenBookCheckout={(bk) => {
                                if (typeof handleOpenSingleBookCheckoutWithSuggestion === 'function') {
                                    handleOpenSingleBookCheckoutWithSuggestion(bk);
                                } else {
                                    setPendingBookForPlan(bk);
                                    openSubscriptionPlansFullScreen();
                                }
                            }}
                            onGoHome={() => {
                                setSelectedCategoryFilter('All');
                                setSearchQuery('');
                                setActiveTab('store');
                                changeNavState({ activeTab: 'store', profileSection: null });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            onLogout={handleLogout}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Plans Component...</div>
                )}

                
                {activeTab === 'subscription-checkout' && (
                    typeof window.SubscriptionCheckoutPage === 'function' ? (
                        <window.SubscriptionCheckoutPage
                            user={user}
                            selectedPlanInput={checkoutContext?.item || selectedCheckoutPlan}
                            onBackToStore={() => {
                                const raw = checkoutContext?.item?.raw;
                                if (raw && (checkoutContext?.type === 'single-book' || checkoutContext?.type === 'bundle')) {
                                    if (typeof setSingleBookCheckoutModal === 'function') {
                                        setSingleBookCheckoutModal(raw);
                                    }
                                }
                                if (typeof changeNavState === 'function') {
                                    changeNavState({ activeTab: 'store' });
                                }
                                if (typeof setActiveTab === 'function') {
                                    setActiveTab('store');
                                }
                            }}
                            onSubscriptionActivated={async () => {
                                if (typeof setHasEverPurchasedPlan === 'function') {
                                    setHasEverPurchasedPlan(true);
                                }

                                if (checkoutContext?.type === 'single-book' && checkoutContext?.item?.raw) {
                                    const bk = checkoutContext.item.raw;
                                    await fetch('/api/single-book/purchase', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            bookId: bk.id || bk.Id || bk.bookId,
                                            validityDays: checkoutContext.validityDays || 365
                                        })
                                    }).catch(() => null);
                                    if (typeof saveReadingProgressToBackend === 'function') {
                                        saveReadingProgressToBackend(bk, 1);
                                    }
                                    if (typeof setSelectedBookForDrm === 'function') {
                                        setSelectedBookForDrm(bk);
                                    }
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'store' });
                                    }
                                    if (typeof setActiveTab === 'function') {
                                        setActiveTab('store');
                                    }
                                    return;
                                }

                                if (checkoutContext?.type === 'bundle' && checkoutContext?.item?.raw) {
                                    const bnd = checkoutContext.item.raw;
                                    await fetch('/api/single-book/purchase-bundle', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({
                                            bundleId: bnd.bundleId || bnd.id || bnd.Id,
                                            currentBookId: bnd.currentBookId || null,
                                            validityDays: checkoutContext.validityDays || 365
                                        })
                                    }).catch(() => null);
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'store' });
                                    }
                                    if (typeof setActiveTab === 'function') {
                                        setActiveTab('store');
                                    }
                                    return;
                                }

                                const bookToOpen = pendingBookForPlan;
                                if (typeof setPendingBookForPlan === 'function') {
                                    setPendingBookForPlan(null);
                                }
                                if (bookToOpen) {
                                    if (typeof saveReadingProgressToBackend === 'function') {
                                        saveReadingProgressToBackend(bookToOpen, 1);
                                    }
                                    if (typeof setSelectedBookForDrm === 'function') {
                                        setSelectedBookForDrm(bookToOpen);
                                    }
                                    if (typeof changeNavState === 'function') {
                                        changeNavState({ activeTab: 'store' });
                                    }
                                    if (typeof setActiveTab === 'function') {
                                        setActiveTab('store');
                                    }
                                }
                            }}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Checkout...</div>
                )}

                {activeTab === 'subscription-management' && (
                    typeof window.SubscriptionManagementPage === 'function' ? (
                        <window.SubscriptionManagementPage
                            user={user}
                            triggerToast={triggerToast}
                            onChangeOrUpgradePlan={() => changeNavState({ activeTab: 'subscription-checkout' })}
                            onBackToStore={() => changeNavState({ activeTab: 'store' })}
                        />
                    ) : <div className="p-6 text-center font-bold">Loading Subscription Management...</div>
                )}
                {activeTab === 'auth' && (
                    window.AuthPortalPage ? (
                        <window.AuthPortalPage
                            authMode={authMode}
                            setAuthMode={setAuthMode}
                            emailInput={emailInput}
                            setEmailInput={setEmailInput}
                            passwordInput={passwordInput}
                            setPasswordInput={setPasswordInput}
                            fullNameInput={fullNameInput}
                            setFullNameInput={setFullNameInput}
                            selectedRoleInput={selectedRoleInput}
                            setSelectedRoleInput={setSelectedRoleInput}
                            forgotEmailInput={forgotEmailInput}
                            setForgotEmailInput={setForgotEmailInput}
                            newPasswordInput={newPasswordInput}
                            setNewPasswordInput={setNewPasswordInput}
                            confirmPasswordInput={confirmPasswordInput}
                            setConfirmPasswordInput={setConfirmPasswordInput}
                            authError={authError}
                            setAuthError={setAuthError}
                            authSuccessMsg={authSuccessMsg}
                            setAuthSuccessMsg={setAuthSuccessMsg}
                            authLoading={authLoading}
                            handleAuthSubmit={handleAuthSubmit}
                            handleForgotPasswordSubmit={handleForgotPasswordSubmit}
                            onBackToStore={() => openStandalonePage('store')}
                        />
                    ) : <div className="p-8 text-center font-bold">Loading...</div>
                )}

                {activeTab === 'my-library' && (
                    <div className="min-h-[calc(100vh-115px)] bg-[#F8FAF9] py-8 px-4 sm:px-8">
                        {/* Apna User Library component / JSX yahan rakhein */}
                    </div>
                )}

                {activeTab === 'user-profile' && (
                    <div className="min-h-[calc(100vh-115px)] bg-[#F8FAF9] py-8 px-4 sm:px-8">
                        {/* Apna User Profile component / JSX yahan rakhein */}
                    </div>
                )}

                {activeTab === 'book-plans' && (
                    <div className="min-h-[calc(100vh-115px)] bg-[#F8FAF9] py-8 px-4 sm:px-8">
                        {/* Selected book (selectedPlanBook) ke plans ka JSX yahan rakhein */}
                    </div>
                )}

                {activeTab === 'store' && (
                    <main className="w-full overflow-x-hidden">
                        <Hero3DBannerShowcase
                            banners={heroBanners}
                            storeBooks={storeBooks}
                            getBookAuthorName={getBookAuthorName}
                            getBookCategoryName={getBookCategoryName}
                            handleReadAccess={handleReadAccess}
                            searchQuery={searchQuery}
                            setSearchQuery={setSearchQuery}
                            setSelectedCategoryFilter={setSelectedCategoryFilter}
                            scrollToHomeSection={scrollToHomeSection}
                            user={user}
                            isAdmin={isAdmin}
                            setSelectedRoleInput={setSelectedRoleInput}
                            openAuthModal={openAuthModal}
                            changeNavState={changeNavState}
                            searchFieldMode={searchFieldMode}
                            setSearchFieldMode={setSearchFieldMode}
                            selectedCategoryFilter={selectedCategoryFilter}
                            categoriesList={categoriesList}
                            extractBookIsbn={extractBookIsbn}
                            isListeningVoice={isListeningVoice}
                            voiceSearchNotice={voiceSearchNotice}
                            handleToggleVoiceSearch={handleToggleVoiceSearch}
                        />

                        
                    
                        {/* CATEGORIES HIGHLIGHT SECTION */}
                        <section id="categories" className="py-6 sm:py-7 bg-white border-b border-slate-200">
                            <div className="w-full px-4 sm:px-6 lg:px-10">
                                <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-3.5 gap-1.5">
                                    <div className="space-y-0.5">
                                        <span className="text-[10px] font-bold uppercase tracking-wide text-emeraldPrimary">Curated Library</span>
                                        <h2 className="text-lg sm:text-xl font-bold text-navyDark leading-snug">Explore Homeopathy Book Categories</h2>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSelectedCategoryFilter('All');
                                            changeNavState({ activeTab: 'categories' });
                                        }}
                                        className="text-xs font-semibold text-emeraldPrimary hover:text-emeraldHover flex items-center gap-1 cursor-pointer self-start sm:self-auto">
                                        <span>Show All Categories ({categoriesList.length || storeBooks.length})</span>
                                        <i className="fa-solid fa-arrow-right text-[10px]"></i>
                                    </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                                    {[
                                        { title: 'Materia Medica', desc: 'Detailed remedy pictures, keynotes, and clinical provings.', icon: 'fa-pills', bg: 'bg-emeraldLight', text: 'text-emeraldPrimary' },
                                        { title: 'Repertory', desc: 'Kent, Synthesis, Boenninghausen, and modern rubrics.', icon: 'fa-list-check', bg: 'bg-amber-50', text: 'text-amber-600' },
                                        { title: 'Organon', desc: 'Hahnemannian principles, chronic miasms, and philosophy.', icon: 'fa-book-journal-whills', bg: 'bg-blue-50', text: 'text-blue-600' },
                                        { title: 'Clinical', desc: 'Specialized clinical therapeutics, oncology, and pediatrics.', icon: 'fa-stethoscope', bg: 'bg-purple-50', text: 'text-purple-600' },
                                        { title: 'Pharmacy', desc: 'Potentisation scales, drug preparation, and pharmacopoeia.', icon: 'fa-vial', bg: 'bg-teal-50', text: 'text-teal-600' }
                                    ].map((cat, idx) => {
                                        const count = storeBooks.filter(b =>
                                            getBookCategoryName(b).toLowerCase().includes(cat.title.toLowerCase())
                                        ).length;

                                        return (
                                            <div
                                                key={idx}
                                                onClick={() => { setSelectedCategoryFilter(cat.title); scrollToHomeSection('catalog-section'); }}
                                                className={`bg-creamBg rounded-xl p-3.5 border transition-all duration-200 cursor-pointer group flex flex-col justify-between ${selectedCategoryFilter === cat.title ? 'border-emeraldPrimary ring-1 ring-emeraldPrimary/25 bg-white' : 'border-slate-200 hover:border-emeraldPrimary hover:bg-white'}`}>
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between">
                                                        <div className={`w-8 h-8 ${cat.bg} ${cat.text} rounded-lg flex items-center justify-center text-sm`}>
                                                            <i className={`fa-solid ${cat.icon}`}></i>
                                                        </div>
                                                        <span className="text-[10px] font-semibold bg-white border border-slate-200 text-slate-600 px-2 py-0.5 rounded-full">
                                                            {count} {count === 1 ? 'Title' : 'Titles'}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-semibold text-navyDark text-xs sm:text-sm leading-tight group-hover:text-emeraldPrimary transition-colors">{cat.title}</h3>
                                                    <p className="text-[11px] text-slate-500 leading-snug">{cat.desc}</p>
                                                </div>

                                                <div className={`mt-2.5 pt-2 border-t border-slate-200/70 text-[11px] font-medium ${cat.text} flex items-center justify-between leading-none`}>
                                                    <span>Browse Titles</span>
                                                    <i className="fa-solid fa-arrow-right text-[10px] group-hover:translate-x-0.5 transition-transform"></i>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </section>

                        {/* 1. NEW RELEASES (NO SCROLLBAR, AUTO-SCROLL + ARROWS) */}
                        <section id="new-releases-section" className="py-5 bg-white border-b border-slate-200">
                            <div className="w-full px-4 sm:px-6 lg:px-10">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                                    {/* LEFT SIDEBAR: CATEGORIES (MATCHES NEW RELEASES HEIGHT + INTERNAL SCROLL) */}
                                    <aside className="lg:col-span-3 bg-white rounded-xl border border-slate-200 overflow-hidden flex flex-col h-[390px] sm:h-[420px] lg:h-full lg:max-h-[430px] lg:sticky lg:top-24">
                                        <div className="bg-navyDark text-white px-3.5 py-2.5 text-xs font-bold uppercase tracking-wide flex items-center justify-between shrink-0">
                                            <span>Categories</span>
                                            <span className="bg-white/15 px-2 py-0.5 rounded-full text-[10px] font-semibold">
                                                {storeBooks.length}
                                            </span>
                                        </div>
                                        <div className="p-1.5 space-y-0.5 flex-1 min-h-0 overflow-y-auto overscroll-contain text-xs pr-1">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedCategoryFilter('All')}
                                                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${selectedCategoryFilter === 'All'
                                                    ? 'bg-emeraldLight text-emeraldPrimary font-semibold'
                                                    : 'text-slate-700 hover:bg-slate-50'}`}>
                                                <span>All ({storeBooks.length})</span>
                                            </button>
                                            {categoriesList.map(c => (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    onClick={() => setSelectedCategoryFilter(c.categoryName)}
                                                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg font-medium transition cursor-pointer ${selectedCategoryFilter === c.categoryName
                                                        ? 'bg-emeraldPrimary text-white font-semibold'
                                                        : 'text-slate-700 hover:bg-slate-50'}`}>
                                                    <span className="truncate pr-2">{c.categoryName}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </aside>

                                    {/* RIGHT MAIN AREA */}
                                    <div className="lg:col-span-9 min-w-0 flex flex-col">
                                        {loadingBooks ? (
                                            <div className="py-6 text-center text-xs font-medium text-slate-500">Loading New Releases...</div>
                                        ) : (
                                            <SingleRowAutoCarousel
                                                items={filteredStoreBooks}
                                                stepPx={280}
                                                intervalMs={2800}
                                                headerLeft={
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <h2 className="text-lg sm:text-xl font-bold text-navyDark truncate">New Releases</h2>
                                                        <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wide text-emeraldPrimary whitespace-nowrap">
                                                            Latest Additions
                                                        </span>
                                                        {selectedCategoryFilter !== 'All' && (
                                                            <span className="text-[11px] bg-emeraldPrimary text-white px-2 py-0.5 rounded-full font-semibold shrink-0">
                                                                {selectedCategoryFilter}
                                                            </span>
                                                        )}
                                                    </div>
                                                }
                                                headerRight={
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (typeof setSelectedCategoryFilter === 'function') {
                                                                setSelectedCategoryFilter('All');
                                                            }
                                                            if (typeof changeNavState === 'function') {
                                                                changeNavState({ activeTab: 'explore-library' });
                                                                window.scrollTo({ top: 0, behavior: 'smooth' });
                                                                return;
                                                            }
                                                            if (typeof scrollToHomeSection === 'function') {
                                                                scrollToHomeSection('catalog-section');
                                                            }
                                                        }}
                                                        className="text-xs font-semibold text-emeraldPrimary hover:underline cursor-pointer whitespace-nowrap">
                                                        View All Books →
                                                    </button>
                                                }
                                                emptyState={
                                                    <div className="bg-creamBg rounded-xl border border-slate-200 p-5 text-center space-y-1.5">
                                                        <p className="text-xs sm:text-sm font-semibold text-navyDark">No books found in this category.</p>
                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCategoryFilter('All')}
                                                            className="text-xs font-semibold text-emeraldPrimary hover:underline cursor-pointer">
                                                            Show All ({storeBooks.length})
                                                        </button>
                                                    </div>
                                                }
                                                renderItem={(b) => {
                                                    const coverSrc = b.image || b.Image || '/images/default-cover.png';
                                                    const bookTitle = b.itemName || b.ItemName || 'Untitled Edition';
                                                    const authorName = getBookAuthorName(b);

                                                    return (
                                                        <div
                                                            key={`new-${b.id || b.Id}`}
                                                            onClick={() => handleOpenBookDetail(b)}
                                                            className="w-52 sm:w-60 md:w-64 shrink-0 bg-white rounded-xl border border-slate-200/90 p-3 hover:border-emeraldPrimary/50 transition-all flex flex-col items-center text-center group cursor-pointer shadow-2xs">
                                                            <div className="w-full h-56 sm:h-64 bg-slate-50 rounded-lg p-3 flex items-center justify-center overflow-hidden mb-2.5">
                                                                <img
                                                                    src={coverSrc}
                                                                    alt={bookTitle}
                                                                    loading="lazy"
                                                                    onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                                    className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-300"
                                                                />
                                                            </div>
                                                            <div className="flex items-center justify-center gap-0.5 text-amber-400 text-xs mb-1">
                                                                <i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i>
                                                            </div>
                                                            <h3 className="font-semibold text-navyDark text-xs sm:text-sm leading-snug line-clamp-2 group-hover:text-emeraldPrimary transition-colors" title={bookTitle}>
                                                                {bookTitle}
                                                            </h3>
                                                            <p className="text-xs text-slate-500 leading-snug mt-0.5 line-clamp-1" title={authorName}>
                                                                {authorName}
                                                            </p>
                                                        </div>
                                                    );
                                                }}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* 2. MOST READ SECTION (NO SCROLLBAR, AUTO-SCROLL + ARROWS) */}
                        <section id="most-read-section" className="py-5 bg-creamBg border-b border-slate-200">
                            <div className="w-full px-4 sm:px-6 lg:px-10">
                                {loadingBooks ? (
                                    <div className="py-6 text-center text-xs font-medium text-slate-500">Loading Most Read Books...</div>
                                ) : (
                                    <SingleRowAutoCarousel
                                        items={[...filteredStoreBooks].reverse()}
                                        stepPx={280}
                                        intervalMs={2800}
                                        headerLeft={
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <h2 className="text-lg sm:text-xl font-bold text-navyDark truncate">Most Read</h2>
                                                <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wide text-emeraldPrimary whitespace-nowrap">
                                                    Popular Among Readers
                                                </span>
                                            </div>
                                        }
                                        headerRight={
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (typeof setSelectedCategoryFilter === 'function') {
                                                        setSelectedCategoryFilter('All');
                                                    }
                                                    if (typeof changeNavState === 'function') {
                                                        changeNavState({ activeTab: 'explore-library' });
                                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                                        return;
                                                    }
                                                    if (typeof scrollToHomeSection === 'function') {
                                                        scrollToHomeSection('catalog-section');
                                                    }
                                                }}
                                                className="text-xs font-semibold text-emeraldPrimary hover:underline cursor-pointer whitespace-nowrap">
                                                View All Books →
                                            </button>
                                        }
                                        renderItem={(b) => {
                                            const coverSrc = b.image || b.Image || '/images/default-cover.png';
                                            const bookTitle = b.itemName || b.ItemName || 'Untitled Edition';
                                            const authorName = getBookAuthorName(b);

                                            return (
                                                <div
                                                    key={`read-${b.id || b.Id}`}
                                                    onClick={() => handleOpenBookDetail(b)}
                                                    className="w-52 sm:w-60 md:w-64 shrink-0 bg-white rounded-xl border border-slate-200/90 p-3 hover:border-emeraldPrimary/50 transition-all flex flex-col items-center text-center group cursor-pointer shadow-2xs">
                                                    <div className="w-full h-56 sm:h-64 bg-slate-50 rounded-lg p-3 flex items-center justify-center overflow-hidden mb-2.5">
                                                        <img
                                                            src={coverSrc}
                                                            alt={bookTitle}
                                                            loading="lazy"
                                                            onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                            className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    </div>
                                                    <div className="flex items-center justify-center gap-0.5 text-amber-400 text-xs mb-1">
                                                        <i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i><i className="fa-solid fa-star"></i>
                                                    </div>
                                                    <h3 className="font-semibold text-navyDark text-xs sm:text-sm leading-snug line-clamp-2 group-hover:text-emeraldPrimary transition-colors" title={bookTitle}>
                                                        {bookTitle}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 leading-snug mt-0.5 line-clamp-1" title={authorName}>
                                                        {authorName}
                                                    </p>
                                                </div>
                                            );
                                        }}
                                    />
                                )}
                            </div>
                        </section>

                        {/* 3. ACADEMIC & CLINICAL JOURNALS SECTION (UPDATED) */}
                        {filteredStoreJournals.length > 0 && (
                            <section id="journals-section" className="py-5 bg-white border-b border-slate-200">
                                <div className="w-full px-4 sm:px-6 lg:px-10">
                                    <SingleRowAutoCarousel
                                        items={filteredStoreJournals}
                                        stepPx={280}
                                        intervalMs={3000}
                                        headerLeft={
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <h2 className="text-lg sm:text-xl font-bold text-navyDark flex items-center gap-2 truncate">
                                                    <i className="fa-solid fa-newspaper text-publisherPurple text-sm shrink-0"></i>
                                                    <span className="truncate">Academic &amp; Clinical Journals</span>
                                                </h2>
                                                <span className="hidden sm:inline text-[10px] font-semibold uppercase tracking-wide text-publisherPurple whitespace-nowrap">
                                                    Peer-Reviewed Research
                                                </span>
                                            </div>
                                        }
                                        headerRight={
                                            <span className="bg-purple-50 text-publisherPurple border border-publisherPurple/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap">
                                                {filteredStoreJournals.length} Issue(s)
                                            </span>
                                        }
                                        renderItem={(j) => {
                                            const journalAsItem = {
                                                ...j,
                                                itemName: j.name,
                                                authorName: j.publisherName,
                                                image: j.coverImagePath,
                                                itemType: 'Journal',
                                                streamUrl: `/api/journal/view-pdf/${j.id}`
                                            };

                                            return (
                                                <div
                                                    key={j.id}
                                                    onClick={() => handleOpenBookDetail(journalAsItem)}
                                                    className="w-52 sm:w-60 md:w-64 shrink-0 bg-white rounded-xl border border-slate-200/90 p-3 hover:border-publisherPurple/50 transition-all flex flex-col items-center text-center group cursor-pointer shadow-2xs">
                                                    <div className="w-full h-56 sm:h-64 bg-slate-50 rounded-lg p-3 flex items-center justify-center overflow-hidden mb-2.5">
                                                        <img
                                                            src={j.coverImagePath || '/images/default-cover.png'}
                                                            alt={j.name}
                                                            loading="lazy"
                                                            onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                            className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    </div>
                                                    <span className="text-[10px] font-bold uppercase bg-purple-50 text-publisherPurple px-2 py-0.5 rounded-full mb-1">
                                                        {j.categoryName || 'Journal'}
                                                    </span>
                                                    <h3 className="font-semibold text-navyDark text-xs sm:text-sm leading-snug line-clamp-2 group-hover:text-publisherPurple transition-colors" title={j.name}>
                                                        {j.name}
                                                    </h3>
                                                    <p className="text-xs text-slate-500 leading-snug mt-0.5 line-clamp-1" title={j.publisherName}>
                                                        {j.publisherName}
                                                    </p>
                                                </div>
                                            );
                                        }}
                                    />
                                </div>
                            </section>
                        )}

                        {/* 4. ALL BOOKS CATALOG SECTION */}
                        <section id="catalog-section" className="py-5 bg-creamBg border-b border-slate-200">
                            <div className="w-full px-4 sm:px-6 lg:px-10 space-y-3">
                                <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div>
                                        <span className="text-[10px] font-semibold uppercase tracking-wide text-emeraldPrimary">Verified Digital Editions</span>
                                        <h2 className="text-lg sm:text-xl font-bold text-navyDark flex items-center gap-2">
                                            Catalog Publications
                                            {selectedCategoryFilter !== 'All' && (
                                                <span className="text-[11px] bg-emeraldPrimary text-white px-2 py-0.5 rounded-full font-semibold">
                                                    {selectedCategoryFilter}
                                                </span>
                                            )}
                                        </h2>
                                        <p className="text-xs text-slate-600">
                                            Homeopathy Books, Materia Medica, Repertory, Organon &amp; Clinical Editions.
                                        </p>
                                    </div>
                                    <div className="text-xs font-medium text-slate-500 shrink-0">
                                        Total Books: <strong className="font-semibold text-navyDark">{filteredStoreBooks.length}</strong>
                                    </div>
                                </div>

                                <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        {[
                                            { id: 'all', label: 'All Fields' },
                                            { id: 'title', label: 'Book Name' },
                                            { id: 'isbn', label: 'ISBN No.' },
                                            { id: 'category', label: 'Category' }
                                        ].map(m => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => setSearchFieldMode(m.id)}
                                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${searchFieldMode === m.id
                                                    ? 'bg-navyDark text-white'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                                                {m.label}
                                            </button>
                                        ))}
                                    </div>

                                    <div className="flex items-center gap-2 flex-1 md:max-w-md bg-slate-50 border border-slate-200 focus-within:border-emeraldPrimary focus-within:bg-white rounded-lg px-2.5 py-1">
                                        <i className="fa-solid fa-magnifying-glass text-slate-400 text-xs"></i>
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => setSearchQuery(e.target.value)}
                                            placeholder={
                                                searchFieldMode === 'isbn'
                                                    ? 'Enter ISBN number...'
                                                    : searchFieldMode === 'category'
                                                        ? 'Enter category name...'
                                                        : searchFieldMode === 'title'
                                                            ? 'Enter book name or author...'
                                                            : 'Search book name, ISBN, or category...'
                                            }
                                            className="w-full bg-transparent text-xs text-slate-800 outline-none py-0.5"
                                        />
                                        <button
                                            type="button"
                                            onClick={handleToggleVoiceSearch}
                                            title={isListeningVoice ? 'Stop Voice Search' : 'Voice Search'}
                                            className={`w-7 h-7 rounded-md flex items-center justify-center text-xs cursor-pointer transition ${isListeningVoice
                                                ? 'bg-rose-600 text-white animate-pulse'
                                                : 'bg-emeraldLight text-emeraldPrimary hover:bg-emeraldPrimary hover:text-white'}`}>
                                            <i className={`fa-solid ${isListeningVoice ? 'fa-microphone-lines' : 'fa-microphone'}`}></i>
                                        </button>
                                    </div>
                                </div>

                                {loadingBooks ? (
                                    <div className="py-8 text-center text-xs font-medium text-slate-500 flex flex-col items-center gap-1.5">
                                        <i className="fa-solid fa-spinner fa-spin text-lg text-emeraldPrimary"></i>
                                        <span>Loading Publications from BJainRx Library...</span>
                                    </div>
                                ) : (
                                    <SingleRowAutoCarousel
                                        items={filteredStoreBooks}
                                        stepPx={280}
                                        intervalMs={2800}
                                        headerLeft={
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <h2 className="text-base sm:text-lg font-bold text-navyDark truncate">Browse Catalog</h2>
                                                {selectedCategoryFilter !== 'All' && (
                                                    <span className="text-[11px] bg-emeraldPrimary text-white px-2 py-0.5 rounded-full font-semibold shrink-0">
                                                        {selectedCategoryFilter}
                                                    </span>
                                                )}
                                            </div>
                                        }
                                        headerRight={
                                            (selectedCategoryFilter !== 'All' || searchQuery.trim()) && (
                                                <button
                                                    type="button"
                                                    onClick={() => { setSelectedCategoryFilter('All'); setSearchQuery(''); }}
                                                    className="text-xs font-semibold text-emeraldPrimary hover:underline cursor-pointer whitespace-nowrap">
                                                    Reset Filters
                                                </button>
                                            )
                                        }
                                        emptyState={
                                            <div className="bg-white rounded-xl border border-slate-200 p-6 text-center space-y-1.5">
                                                <p className="text-xs sm:text-sm font-semibold text-navyDark">No publications found matching your filter.</p>
                                                <button
                                                    type="button"
                                                    onClick={() => { setSelectedCategoryFilter('All'); setSearchQuery(''); }}
                                                    className="text-xs font-semibold text-emeraldPrimary hover:underline cursor-pointer">
                                                    Reset Filters
                                                </button>
                                            </div>
                                        }
                                        renderItem={(b) => {
                                            const coverSrc = b.image || b.Image || '/images/default-cover.png';
                                            const bookTitle = b.itemName || b.ItemName || 'Untitled Edition';
                                            const authorName = getBookAuthorName(b);

                                            return (
                                                <div
                                                    key={b.id || b.Id}
                                                    onClick={() => handleOpenBookDetail(b)}
                                                    className="w-52 sm:w-60 md:w-64 shrink-0 bg-white rounded-xl border border-slate-200/90 p-3 hover:border-emeraldPrimary/50 transition-all flex flex-col items-center text-center group cursor-pointer shadow-2xs">
                                                    <div className="w-full h-56 sm:h-64 bg-slate-50 rounded-lg p-3 flex items-center justify-center overflow-hidden mb-2.5">
                                                        <img
                                                            src={coverSrc}
                                                            alt={bookTitle}
                                                            loading="lazy"
                                                            onError={(e) => { e.currentTarget.src = '/images/default-cover.png'; }}
                                                            className="max-h-full max-w-full w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-300"
                                                        />
                                                    </div>

                                                    <div className="flex items-center justify-center gap-0.5 text-amber-400 text-xs mb-1" aria-label="5 out of 5 stars">
                                                        <i className="fa-solid fa-star"></i>
                                                        <i className="fa-solid fa-star"></i>
                                                        <i className="fa-solid fa-star"></i>
                                                        <i className="fa-solid fa-star"></i>
                                                        <i className="fa-solid fa-star"></i>
                                                    </div>

                                                    <h3
                                                        className="font-semibold text-navyDark text-xs sm:text-sm leading-snug line-clamp-2 group-hover:text-emeraldPrimary transition-colors"
                                                        title={bookTitle}>
                                                        {bookTitle}
                                                    </h3>

                                                    <p className="text-xs text-slate-500 leading-snug mt-0.5 line-clamp-1" title={authorName}>
                                                        {authorName}
                                                    </p>
                                                </div>
                                            );
                                        }}
                                    />
                                )}
                            </div>
                        </section>
                        {/* 5. ABOUT US SECTION */}
                        <section id="about-us" className="py-6 sm:py-7 bg-white border-b border-slate-200 overflow-hidden">
                            <div className="w-full px-4 sm:px-6 lg:px-10">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
                                    <div className="lg:col-span-7 space-y-2.5">
                                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emeraldLight text-emeraldPrimary text-[10px] font-bold uppercase tracking-wide">
                                            <i className="fa-solid fa-award"></i>
                                            <span>About B.JainRx House</span>
                                        </div>

                                        <h2 className="text-lg sm:text-xl font-bold text-navyDark leading-snug">
                                            Pioneering Homeopathic Knowledge <span className="text-emeraldPrimary">Since 1966</span>
                                        </h2>

                                        <p className="text-slate-600 text-xs leading-snug">
                                            B.JainRx is the world's largest publisher of homeopathic books, repertories, and peer-reviewed journals. Through <strong className="text-navyDark font-semibold">BJainRx</strong>, we bring six decades of clinical literature into the digital era with instant search, curated bundles, and DRM-protected cloud access.
                                        </p>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                                            <div className="bg-creamBg p-3 rounded-xl border border-slate-200/80 hover:border-emeraldPrimary/50 transition flex items-start gap-2.5">
                                                <div className="w-8 h-8 rounded-lg bg-emeraldLight text-emeraldPrimary flex items-center justify-center text-xs shrink-0">
                                                    <i className="fa-solid fa-shield-halved"></i>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <h4 className="font-semibold text-navyDark text-xs leading-tight">Genuine & Verified</h4>
                                                    <p className="text-[11px] text-slate-500 leading-snug">Directly digitized from original manuscripts and peer-reviewed clinical editions.</p>
                                                </div>
                                            </div>

                                            <div className="bg-creamBg p-3 rounded-xl border border-slate-200/80 hover:border-emeraldPrimary/50 transition flex items-start gap-2.5">
                                                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-xs shrink-0">
                                                    <i className="fa-solid fa-cloud-arrow-down"></i>
                                                </div>
                                                <div className="space-y-0.5">
                                                    <h4 className="font-semibold text-navyDark text-xs leading-tight">Multi-Device Cloud</h4>
                                                    <p className="text-[11px] text-slate-500 leading-snug">Read seamlessly across Windows, macOS, Android, and iOS with live page sync.</p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
                                            <div>
                                                <div className="text-base sm:text-lg font-bold text-navyDark leading-tight">58+ Yrs</div>
                                                <div className="text-[10px] font-medium text-slate-500 leading-tight">Publishing Legacy</div>
                                            </div>
                                            <div>
                                                <div className="text-base sm:text-lg font-bold text-emeraldPrimary leading-tight">120+</div>
                                                <div className="text-[10px] font-medium text-slate-500 leading-tight">Countries Served</div>
                                            </div>
                                            <div>
                                                <div className="text-base sm:text-lg font-bold text-navyDark leading-tight">100%</div>
                                                <div className="text-[10px] font-medium text-slate-500 leading-tight">Authentic Editions</div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-5 flex justify-center">
                                        <div className="relative w-full max-w-md space-y-2">
                                            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-navyDark relative">
                                                <img
                                                    src="https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=800&q=80"
                                                    alt="B. Jain Digital Medical Library Archive"
                                                    className="w-full h-48 sm:h-52 object-cover opacity-85"
                                                />
                                                <div className="absolute inset-0 bg-gradient-to-t from-navyDark via-navyDark/45 to-transparent"></div>
                                                <div className="absolute bottom-0 inset-x-0 p-3.5 text-white space-y-1">
                                                    <span className="inline-block text-[9px] font-bold uppercase tracking-wide bg-emeraldPrimary/90 text-white px-2 py-0.5 rounded">
                                                        Global Medical Archive
                                                    </span>
                                                    <p className="text-xs sm:text-sm font-semibold leading-snug">
                                                        Empowering Homeopathic Colleges, Researchers & Clinicians Worldwide
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="bg-navyDark text-white px-3.5 py-2.5 rounded-xl border border-emeraldPrimary/30 flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-lg bg-emeraldPrimary flex items-center justify-center font-bold text-navyDark text-xs shrink-0">
                                                    58+
                                                </div>
                                                <div className="leading-tight">
                                                    <h4 className="font-semibold text-xs text-white">Years of Clinical Trust</h4>
                                                    <p className="text-[10px] text-slate-300 mt-0.5">Serving 60,000+ practitioners globally</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </section>

                        

                        
                        
                    </main>
                )}
            </div>
            {activeTab === 'book-detail' && selectedDetailBook && (
                <section className="w-full px-4 sm:px-8 lg:px-12 py-8 flex-1">
                    <BookDetailPage
                        book={selectedDetailBook}
                        storeBooks={storeBooks}
                        categoriesList={categoriesList}
                        user={user}
                        hasEverPurchasedPlan={hasEverPurchasedPlan}
                        checkUserPlanHistory={checkUserPlanHistory}
                        setPendingBookForPlan={setPendingBookForPlan}
                        openAuthModal={openAuthModal}
                        changeNavState={changeNavState}
                        triggerToast={triggerToast}
                        handleReadAccess={handleReadAccess}
                        handleOpenSingleBookCheckoutWithSuggestion={handleOpenSingleBookCheckoutWithSuggestion}
                        getBookAuthorName={getBookAuthorName}
                        getBookCategoryName={getBookCategoryName}
                        setSelectedCategoryFilter={setSelectedCategoryFilter}
                        onSelectRelatedBook={(relBook) => setSelectedDetailBook(relBook)}
                        onBackToCatalog={() => changeNavState({ activeTab: 'store' })}
                    />
                </section>
            )}
            {/* FOOTER */}
            <footer className="bg-navyDark text-slate-300 py-12 border-t border-white/10">
                <div className="w-full px-4 sm:px-8 lg:px-12">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800 text-xs">
                        <div className="space-y-3">
                            <div className="flex items-center space-x-2">
                                <span className="text-2xl font-extrabold text-white">B.Jain</span>
                                <span className="text-2xl font-black text-emeraldPrimary">Rx</span>
                            </div>
                            <p className="text-slate-400 leading-relaxed">
                                The world's most trusted homeopathic publishing platform, serving digital e-books globally since 1966.
                            </p>
                            <p className="text-emeraldPrimary font-bold">www.bjainrx.com</p>
                        </div>

                        <div>
                            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs">Navigation</h4>
                            <ul className="space-y-2 text-slate-400">
                                <li><button type="button" onClick={() => scrollToHomeSection('about-us')} className="hover:text-emeraldPrimary cursor-pointer">About Us</button></li>
                                <li><button type="button" onClick={() => scrollToHomeSection('plans')} className="hover:text-emeraldPrimary cursor-pointer">Subscriptions</button></li>
                                <li><button type="button" onClick={() => scrollToHomeSection('services')} className="hover:text-emeraldPrimary cursor-pointer">Publisher Services</button></li>
                                <li>
                                    <button
                                        type="button"
                                        onClick={() => changeNavState({ activeTab: 'contact-us' })}
                                        className="hover:text-emeraldPrimary cursor-pointer"
                                    >
                                        Contact Us
                                    </button>
                                </li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs">Book Categories</h4>
                            <ul className="space-y-2 text-slate-400">
                                <li><button type="button" onClick={() => { setSelectedCategoryFilter('Materia Medica'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Materia Medica</button></li>
                                <li><button type="button" onClick={() => { setSelectedCategoryFilter('Repertory'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Repertory Books</button></li>
                                <li><button type="button" onClick={() => { setSelectedCategoryFilter('Organon'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Organon of Medicine</button></li>
                                <li><button type="button" onClick={() => { setSelectedCategoryFilter('Clinical'); scrollToHomeSection('catalog-section'); }} className="hover:text-emeraldPrimary cursor-pointer">Clinical Therapeutics</button></li>
                            </ul>
                        </div>

                        <div>
                            <h4 className="text-white font-bold mb-3 uppercase tracking-wider text-xs">Account Portals</h4>
                            <div className="space-y-2">
                                <button
                                    type="button"
                                    onClick={() => openAuthModal('login')}
                                    className="w-full bg-emeraldPrimary/20 text-emeraldPrimary hover:bg-emeraldPrimary hover:text-white font-bold py-2 rounded-xl text-xs transition border border-emeraldPrimary/30 cursor-pointer">
                                    Reader Sign In
                                </button>
                            </div>
                        </div>
                    </div>

                    <div className="pt-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500">
                        <p>&copy; 2026 B. Jain Publishers Pvt. Ltd. & BJainRx (www.bjainrx.com). All rights reserved.</p>
                        <div className="flex space-x-4 mt-4 sm:mt-0">
                            <a href="#contact" className="hover:text-emeraldPrimary"><i className="fa-brands fa-facebook text-base"></i></a>
                            <a href="#contact" className="hover:text-emeraldPrimary"><i className="fa-brands fa-twitter text-base"></i></a>
                            <a href="#contact" className="hover:text-emeraldPrimary"><i className="fa-brands fa-linkedin text-base"></i></a>
                        </div>
                    </div>
                </div>
            </footer>
                   
                
                

            {/* INTEGRATED SECURE CANVASES DRM PDF VIEWER MODAL */}
            {selectedBookForDrm && (
                <SecurePdfViewerModal
                    book={selectedBookForDrm}
                    user={user}
                    onClose={handleClosePdfModal}
                />

            )}
            <AdminBannerManagerModal
                isOpen={isBannerManagerOpen}
                onClose={() => setIsBannerManagerOpen(false)}
                banners={heroBanners}
                onSaveBanners={handleSaveHeroBanners}
                triggerToast={triggerToast}
            />

            {/* QUICK ADD CATEGORY MODAL */}
            {showAddCategoryModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-amber-500">
                        <button onClick={() => setShowAddCategoryModal(false)} className="absolute top-3 right-3 text-gray-400 hover:text-slate-800 cursor-pointer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>
                        <h3 className="text-base font-bold text-[#0d233a] flex items-center gap-2">
                            <i className="fa-solid fa-layer-group text-amber-500"></i> Quick Add Category
                        </h3>
                        <form onSubmit={handleSaveQuickCategory} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Category Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={quickCategoryName}
                                    onChange={e => setQuickCategoryName(e.target.value)}
                                    placeholder="e.g. Homoeopathy"
                                    className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-amber-500"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowAddCategoryModal(false)} className="px-4 py-2 bg-gray-200 text-slate-700 font-bold rounded cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-amber-500 text-white font-bold rounded shadow cursor-pointer hover:bg-amber-600">Save Category</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* QUICK ADD LANGUAGE MODAL */}
            {showAddLanguageModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-indigo-600">
                        <button onClick={() => setShowAddLanguageModal(false)} className="absolute top-3 right-3 text-gray-400 hover:text-slate-800 cursor-pointer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>
                        <h3 className="text-base font-bold text-[#0d233a] flex items-center gap-2">
                            <i className="fa-solid fa-language text-indigo-600"></i> Quick Add Language
                        </h3>
                        <form onSubmit={handleSaveQuickLanguage} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Language Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={quickLanguageName}
                                    onChange={e => setQuickLanguageName(e.target.value)}
                                    placeholder="e.g. German"
                                    className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-indigo-600"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowAddLanguageModal(false)} className="px-4 py-2 bg-gray-200 text-slate-700 font-bold rounded cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-indigo-600 text-white font-bold rounded shadow cursor-pointer hover:bg-indigo-700">Save Language</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* QUICK ADD AUTHOR MODAL */}
            {showAddAuthorModal && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[90] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-blue-600">
                        <button onClick={() => setShowAddAuthorModal(false)} className="absolute top-3 right-3 text-gray-400 hover:text-slate-800 cursor-pointer">
                            <i className="fa-solid fa-xmark text-lg"></i>
                        </button>
                        <h3 className="text-base font-bold text-[#0d233a] flex items-center gap-2">
                            <i className="fa-solid fa-user-pen text-blue-600"></i> Quick Add Author
                        </h3>
                        <form onSubmit={handleSaveQuickAuthor} className="space-y-4 text-xs">
                            <div>
                                <label className="font-bold text-slate-700 block mb-1">Author Full Name *</label>
                                <input
                                    type="text"
                                    required
                                    value={quickAuthorName}
                                    onChange={e => setQuickAuthorName(e.target.value)}
                                    placeholder="e.g. Dr. William Boericke"
                                    className="w-full border border-gray-300 rounded px-3 py-2 outline-none focus:border-blue-600"
                                />
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <button type="button" onClick={() => setShowAddAuthorModal(false)} className="px-4 py-2 bg-gray-200 text-slate-700 font-bold rounded cursor-pointer">Cancel</button>
                                <button type="submit" className="px-4 py-2 bg-blue-600 text-white font-bold rounded shadow cursor-pointer hover:bg-blue-700">Save Author</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* INTERACTIVE EXCEL GRID BULK UPLOAD MODAL */}
            {showBulkUploadModal && (
                <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[95] flex items-center justify-center p-2 md:p-6 select-none">
                    <div className="bg-white rounded-xl w-full max-w-7xl max-h-[92vh] flex flex-col shadow-2xl relative border-t-8 border-emerald-600 overflow-hidden">
                        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white border-b border-slate-800">
                            <div className="flex items-center gap-3">
                                <i className="fa-solid fa-table-cells text-emerald-400 text-2xl"></i>
                                <div>
                                    <h3 className="text-base font-bold text-white">Excel-Style Interactive Bulk Upload Sheet</h3>
                                    <p className="text-[11px] text-slate-400">Directly fill multiple books in the table grid & click upload all.</p>
                                </div>
                            </div>
                            <button onClick={() => setShowBulkUploadModal(false)} className="text-slate-400 hover:text-white cursor-pointer text-xl">
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto p-4 bg-slate-50">
                            <BulkGridFormContainer
                                categoriesList={categoriesList}
                                languagesList={languagesList}
                                authorsList={authorsList}
                                vendorsList={vendorsList}
                                onSuccess={async (msg) => {
                                    triggerToast(msg);
                                    setShowBulkUploadModal(false);
                                    await fetchAuthorBooks();
                                    await fetchStoreBooks();
                                }}
                                onCancel={() => setShowBulkUploadModal(false)}
                            />
                        </div>
                    </div>
                </div>
            )}

            

            {deleteConfirmModal.show && (
                <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
                    <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-2xl relative space-y-4 border-t-4 border-red-600">
                        <div className="flex items-center gap-3 text-red-600 border-b pb-3">
                            <i className="fa-solid fa-triangle-exclamation text-2xl"></i>
                            <h3 className="font-bold text-[#0d233a] text-base">Confirm Deletion</h3>
                        </div>
                        <p className="text-xs text-slate-600">
                            Are you sure you want to delete <strong className="text-[#0d233a]">"{deleteConfirmModal.title}"</strong>? This action cannot be undone.
                        </p>
                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                onClick={() => setDeleteConfirmModal({ show: false, id: null, ids: [], title: '', type: '' })}
                                className="px-4 py-2 rounded bg-gray-100 hover:bg-gray-200 text-slate-700 font-bold text-xs cursor-pointer">
                                Cancel
                            </button>
                            <button
                                onClick={confirmDeleteSelectedMaster}
                                className="px-4 py-2 rounded bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow cursor-pointer">
                                Delete Record
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* FULL-SCREEN BOOK DETAILS, ACCESS TIMING & BUNDLE PREVIEW PAGE */}
            {singleBookCheckoutModal && (
                <div className="fixed inset-0 w-screen h-screen bg-slate-100 z-[90] flex flex-col overflow-hidden">
                    <div className="bg-[#0d233a] text-white px-6 md:px-10 py-4 flex items-center justify-between shrink-0 border-b border-slate-700 shadow-md">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                                <i className="fa-solid fa-book-open text-base"></i>
                            </div>
                            <div>
                                <h2 className="font-black text-sm md:text-lg uppercase tracking-wide leading-none">
                                    Book Details & Access Timing
                                </h2>
                                <span className="text-[11px] text-slate-300">
                                    Review book details, access duration, and bundle availability before confirming
                                </span>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setSingleBookCheckoutModal(null);
                                setSingleBookPreviewData(null);
                                setSuggestedBundlesForBook([]);
                                setExpandedBundleId(null);
                            }}
                            className="bg-[#be1e2d] hover:bg-red-700 text-white px-5 py-2 rounded-lg text-xs font-bold transition cursor-pointer flex items-center gap-1.5 shadow">
                            <i className="fa-solid fa-arrow-left"></i> Back to Store
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 md:p-8">
                        <div className="w-full space-y-6 pb-8">
                            {isLoadingBookPreview ? (
                                <div className="py-20 text-center text-sm font-bold text-slate-600 flex flex-col items-center gap-3">
                                    <i className="fa-solid fa-spinner fa-spin text-3xl text-emerald-600"></i>
                                    <span>Loading complete book details...</span>
                                </div>
                            ) : (
                                <>
                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-7 shadow-sm flex flex-col md:flex-row gap-6 items-start">
                                        <img
                                            src={singleBookPreviewData?.coverImage || singleBookCheckoutModal.image || singleBookCheckoutModal.Image || '/images/default-cover.png'}
                                            alt={singleBookCheckoutModal.itemName}
                                            className="w-40 md:w-48 h-60 md:h-64 object-cover rounded-xl border border-slate-200 shadow-md shrink-0 mx-auto md:mx-0"
                                        />

                                        <div className="flex-1 space-y-3.5 w-full">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="text-[11px] font-black uppercase bg-amber-100 text-amber-900 px-3 py-1 rounded-md">
                                                    {singleBookPreviewData?.categoryCode || singleBookCheckoutModal.categoryCode || 'HOMEO'}
                                                </span>
                                                {(singleBookPreviewData?.isbn || singleBookCheckoutModal.isbn) && (
                                                    <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md border">
                                                        ISBN: {singleBookPreviewData?.isbn || singleBookCheckoutModal.isbn}
                                                    </span>
                                                )}
                                                <span className="text-[11px] font-mono font-bold bg-slate-100 text-slate-700 px-3 py-1 rounded-md border">
                                                    Code: {singleBookPreviewData?.itemNo || singleBookCheckoutModal.itemNo || 'N/A'}
                                                </span>
                                            </div>

                                            <h3 className="text-2xl md:text-3xl font-black text-[#0d233a] leading-snug">
                                                {singleBookPreviewData?.itemName || singleBookCheckoutModal.itemName}
                                            </h3>

                                            <p className="text-sm font-bold text-slate-600">
                                                Author: <span className="text-slate-900">{singleBookPreviewData?.authorName || getBookAuthorName(singleBookCheckoutModal)}</span>
                                            </p>

                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-2 text-xs">
                                                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Language</span>
                                                    <span className="font-black text-slate-800 text-sm">
                                                        {singleBookPreviewData?.language || singleBookCheckoutModal.language || 'English'}
                                                    </span>
                                                </div>
                                                <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                                                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Pages</span>
                                                    <span className="font-black text-slate-800 text-sm">
                                                        {singleBookPreviewData?.noOfPages || singleBookCheckoutModal.noOfPages || 100} Pages
                                                    </span>
                                                </div>
                                                <div className="bg-emerald-50 p-3.5 rounded-xl border border-emerald-200">
                                                    <span className="text-[10px] text-emerald-700 font-bold uppercase block">Single Book Price</span>
                                                    <span className="font-black text-emerald-700 text-xl">
                                                        ₹{singleBookPreviewData?.price ?? singleBookCheckoutModal.price ?? singleBookCheckoutModal.Price}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3.5">
                                            <div>
                                                <h4 className="text-sm font-black uppercase text-[#0d233a] flex items-center gap-2">
                                                    <i className="fa-solid fa-calendar-check text-emerald-600"></i>
                                                    Book Access Timing (Start to End Date)
                                                </h4>
                                                <p className="text-xs text-slate-500 mt-0.5">
                                                    Select the Time Period:
                                                </p>
                                            </div>

                                            <select
                                                value={selectedAccessDays}
                                                onChange={(e) => setSelectedAccessDays(Number(e.target.value))}
                                                className="border-2 border-[#0d233a] rounded-xl px-4 py-2.5 text-xs font-black text-[#0d233a] bg-slate-50 outline-none cursor-pointer">
                                                <option value={30}>30 Days (1 Month Access)</option>
                                                <option value={90}>90 Days (3 Months Access)</option>
                                                <option value={180}>180 Days (6 Months Access)</option>
                                                <option value={365}>365 Days (1 Year Access)</option>
                                                <option value={3650}>Lifetime Access (10 Years)</option>
                                            </select>
                                        </div>

                                        {(() => {
                                            const startDate = new Date();
                                            const endDate = new Date();
                                            endDate.setDate(startDate.getDate() + selectedAccessDays);

                                            const startFormatted = startDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                            const endFormatted = endDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

                                            return (
                                                <div className="bg-gradient-to-r from-[#0d233a] to-[#17395c] text-white rounded-xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                                                    <div className="text-center sm:text-left">
                                                        <span className="text-[10px] text-slate-300 uppercase font-bold block">Available From (Start Date)</span>
                                                        <span className="text-lg font-black text-emerald-400">{startFormatted}</span>
                                                    </div>

                                                    <div className="flex items-center gap-2 text-amber-300 font-black text-xs bg-slate-900/60 px-4 py-2 rounded-full border border-slate-700">
                                                        <i className="fa-solid fa-clock"></i>
                                                        <span>{selectedAccessDays === 3650 ? 'Lifetime Validity' : `${selectedAccessDays} Days Validity`}</span>
                                                    </div>

                                                    <div className="text-center sm:text-right">
                                                        <span className="text-[10px] text-slate-300 uppercase font-bold block">Available Till (Expiry Date)</span>
                                                        <span className="text-lg font-black text-amber-300">{endFormatted}</span>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {suggestedBundlesForBook.length > 0 && (
                                        <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-5 md:p-6 space-y-3.5 shadow-sm">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-black text-indigo-950 flex items-center gap-2">
                                                    <i className="fa-solid fa-layer-group text-indigo-600"></i>
                                                    This Book Available In Bundle ({suggestedBundlesForBook.length} Bundle):
                                                </span>
                                            </div>

                                            <div className="space-y-3">
                                                {suggestedBundlesForBook.map((bnd) => {
                                                    const isExpanded = expandedBundleId === bnd.bundleId;
                                                    return (
                                                        <div key={bnd.bundleId} className="bg-white border border-indigo-200 rounded-xl overflow-hidden shadow-sm">
                                                            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                                                <div>
                                                                    <div className="font-black text-sm text-slate-900 flex items-center gap-2">
                                                                        <span>{bnd.bundleName}</span>
                                                                        <span className="text-[11px] font-bold bg-indigo-100 text-indigo-800 px-2.5 py-0.5 rounded-full">
                                                                            {bnd.totalBooksCount} Books Included
                                                                        </span>
                                                                    </div>
                                                                    {bnd.description && (
                                                                        <p className="text-xs text-slate-500 mt-0.5">{bnd.description}</p>
                                                                    )}
                                                                    <div className="text-xs font-bold text-slate-600 mt-1">
                                                                        Bundle Offer Price: <span className="text-indigo-700 font-black text-sm">₹{bnd.bundlePrice}</span>
                                                                        {bnd.totalPrice > bnd.bundlePrice && (
                                                                            <span className="line-through text-slate-400 ms-2">₹{bnd.totalPrice}</span>
                                                                        )}
                                                                    </div>
                                                                </div>

                                                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setExpandedBundleId(isExpanded ? null : bnd.bundleId)}
                                                                        className="bg-indigo-100 hover:bg-indigo-200 text-indigo-900 font-bold px-3.5 py-2.5 rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 border border-indigo-300">
                                                                        <i className={`fa-solid ${isExpanded ? 'fa-chevron-up' : 'fa-eye'}`}></i>
                                                                        {isExpanded ? 'Hide Books' : `View Books (${bnd.totalBooksCount})`}
                                                                    </button>

                                                                    <button
                                                                        type="button"
                                                                        disabled={purchasingBundleId === bnd.bundleId}
                                                                        onClick={() => {
                                                                            if (typeof openBundleSubscriptionCheckout === 'function') {
                                                                                openBundleSubscriptionCheckout(bnd);
                                                                            } else if (typeof startBundleCheckoutFlow === 'function') {
                                                                                startBundleCheckoutFlow(bnd);
                                                                            } else {
                                                                                const bId = bnd.bundleId || bnd.id || bnd.Id;
                                                                                const bName = bnd.bundleName || bnd.BundleName || 'Book Bundle';
                                                                                const bPrice = Number(bnd.bundlePrice ?? bnd.finalPrice ?? bnd.FinalPrice ?? bnd.price ?? 0);
                                                                                const currentBookId = singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id || null;
                                                                                const days = Number(selectedAccessDays || 365);

                                                                                const checkoutItem = {
                                                                                    id: bId,
                                                                                    planName: `Bundle: ${bName}`,
                                                                                    price: bPrice,
                                                                                    validityInDays: days,
                                                                                    billingPeriod: `${days} Days Access`,
                                                                                    raw: { ...bnd, bundleId: bId, currentBookId, validityDays: days }
                                                                                };

                                                                                if (typeof setCheckoutContext === 'function') {
                                                                                    setCheckoutContext({ type: 'bundle', validityDays: days, item: checkoutItem });
                                                                                }
                                                                                if (typeof setSelectedCheckoutPlan === 'function') {
                                                                                    setSelectedCheckoutPlan(checkoutItem);
                                                                                }
                                                                                if (typeof setSingleBookCheckoutModal === 'function') {
                                                                                    setSingleBookCheckoutModal(null);
                                                                                }
                                                                                if (typeof changeNavState === 'function') {
                                                                                    changeNavState({ activeTab: 'subscription-checkout' });
                                                                                }
                                                                                if (typeof setActiveTab === 'function') {
                                                                                    setActiveTab('subscription-checkout');
                                                                                }
                                                                            }
                                                                        }}
                                                                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-4 py-2.5 rounded-lg text-xs cursor-pointer flex items-center justify-center gap-1.5 shadow">
                                                                        <i className="fa-solid fa-cart-shopping"></i>
                                                                        {purchasingBundleId === bnd.bundleId
                                                                            ? 'Unlocking Bundle...'
                                                                            : `Buy Bundle @ ₹${bnd.bundlePrice}`}
                                                                    </button>
                                                                </div>
                                                            </div>

                                                            {isExpanded && (
                                                                <div className="bg-slate-50 border-t border-indigo-100 p-4 space-y-2.5">
                                                                    <div className="text-[11px] font-black uppercase text-indigo-900 tracking-wider">
                                                                        Books Included in "{bnd.bundleName}":
                                                                    </div>
                                                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                                                        {(bnd.booksInBundle || []).map((bItem) => (
                                                                            <div
                                                                                key={bItem.bookId}
                                                                                className={`p-3 rounded-xl border flex items-center gap-3 bg-white ${bItem.isCurrentBook ? 'border-emerald-400 ring-1 ring-emerald-300' : 'border-slate-200'}`}>
                                                                                <img
                                                                                    src={bItem.coverImage || '/images/default-cover.png'}
                                                                                    alt={bItem.itemName}
                                                                                    className="w-12 h-16 object-cover rounded border shrink-0"
                                                                                />
                                                                                <div className="min-w-0 flex-1">
                                                                                    {bItem.isCurrentBook && (
                                                                                        <span className="text-[9px] font-black uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded inline-block mb-0.5">
                                                                                            Selected Book
                                                                                        </span>
                                                                                    )}
                                                                                    <div className="font-black text-xs text-slate-900 truncate" title={bItem.itemName}>
                                                                                        {bItem.itemName}
                                                                                    </div>
                                                                                    <div className="text-[10px] text-slate-500 truncate">
                                                                                        by {bItem.authorName}
                                                                                    </div>
                                                                                    <div className="text-[11px] font-extrabold text-slate-700 mt-0.5">
                                                                                        Individual Price: ₹{bItem.price}
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
                                        <div className="text-sm text-slate-600">
                                            Single Book Payable Amount:{' '}
                                            <strong className="text-2xl font-black text-emerald-700">
                                                ₹{singleBookPreviewData?.price ?? singleBookCheckoutModal.price ?? singleBookCheckoutModal.Price}
                                            </strong>
                                        </div>

                                            <button
                                                type="button"
                                                disabled={isPurchasingSingleBook}
                                                onClick={() => {
                                                    if (typeof openSingleBookSubscriptionCheckout === 'function') {
                                                        openSingleBookSubscriptionCheckout();
                                                    } else if (typeof startSingleBookCheckoutFlow === 'function') {
                                                        startSingleBookCheckoutFlow();
                                                    } else {
                                                        const bk = singleBookPreviewData?.book || singleBookCheckoutModal || {};
                                                        const bookId = bk.id || bk.Id || singleBookCheckoutModal?.id || singleBookCheckoutModal?.Id;
                                                        const title = bk.itemName || bk.ItemName || bk.title || 'Single Book';
                                                        const price = Number(singleBookPreviewData?.price ?? singleBookCheckoutModal?.price ?? singleBookCheckoutModal?.Price ?? bk.price ?? 0);
                                                        const days = Number(selectedAccessDays || 365);

                                                        const checkoutItem = {
                                                            id: bookId,
                                                            planName: `Single Book: ${title}`,
                                                            price,
                                                            validityInDays: days,
                                                            billingPeriod: `${days} Days Access`,
                                                            raw: { ...bk, bookId, validityDays: days }
                                                        };

                                                        if (typeof setCheckoutContext === 'function') {
                                                            setCheckoutContext({ type: 'single-book', validityDays: days, item: checkoutItem });
                                                        }
                                                        if (typeof setSelectedCheckoutPlan === 'function') {
                                                            setSelectedCheckoutPlan(checkoutItem);
                                                        }
                                                        if (typeof setSingleBookCheckoutModal === 'function') {
                                                            setSingleBookCheckoutModal(null);
                                                        }
                                                        if (typeof changeNavState === 'function') {
                                                            changeNavState({ activeTab: 'subscription-checkout' });
                                                        }
                                                        if (typeof setActiveTab === 'function') {
                                                            setActiveTab('subscription-checkout');
                                                        }
                                                    }
                                                }}
                                                className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-black px-8 py-3.5 rounded-xl text-sm shadow-lg transition cursor-pointer flex items-center justify-center gap-2">
                                                <i className="fa-solid fa-unlock-keyhole"></i>
                                                {isPurchasingSingleBook
                                                    ? 'Unlocking Book...'
                                                    : `Confirm Purchase (₹${singleBookPreviewData?.price ?? singleBookCheckoutModal.price ?? singleBookCheckoutModal.Price}) & Read`}
                                            </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* CUSTOMER FULL PROFILE MODAL */}
            {isLoadingCustomerFullProfile && (
                <div className="fixed inset-0 bg-slate-950/60 z-[95] flex items-center justify-center text-white font-bold text-xs gap-2">
                    <i className="fa-solid fa-spinner fa-spin text-2xl text-amber-400"></i>
                    <span>Loading Customer Complete Profile...</span>
                </div>
            )}

            {viewingCustomerFullProfile && (
                <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm z-[95] flex items-center justify-center p-2 md:p-6 overflow-y-auto">
                    <div className="bg-slate-100 w-full max-w-6xl rounded-2xl shadow-2xl border border-slate-300 overflow-hidden my-auto max-h-[94vh] flex flex-col">
                        <div className="bg-[#0d233a] text-white px-6 py-4 flex items-center justify-between shrink-0 border-b border-slate-700">
                            <div className="flex items-center gap-2.5">
                                <i className="fa-solid fa-id-card text-amber-400 text-lg"></i>
                                <span className="font-black text-sm md:text-base uppercase tracking-wide">
                                    Customer Complete Profile — {viewingCustomerFullProfile.profile.custName}
                                </span>
                            </div>
                            <button
                                onClick={() => setViewingCustomerFullProfile(null)}
                                className="bg-[#be1e2d] hover:bg-red-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
                                ✕ Close Profile
                            </button>
                        </div>

                        <div className="p-4 md:p-8 overflow-y-auto space-y-6">
                            <div className="w-full bg-gradient-to-r from-[#0d233a] via-[#133150] to-[#163554] px-6 md:px-8 py-6 text-white rounded-2xl shadow flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                                <div className="flex items-center gap-5">
                                    <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-[#be1e2d] border-4 border-white/25 flex items-center justify-center font-black text-3xl text-white shadow-xl shrink-0">
                                        {viewingCustomerFullProfile.profile.custName ? viewingCustomerFullProfile.profile.custName[0].toUpperCase() : 'U'}
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <h2 className="text-2xl font-black leading-tight">{viewingCustomerFullProfile.profile.custName || 'Reader Account'}</h2>
                                            <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 text-[10px] font-extrabold px-3 py-0.5 rounded-full uppercase">
                                                Reader Account
                                            </span>
                                        </div>
                                        <p className="text-xs text-gray-200 flex items-center gap-2">
                                            <i className="fa-solid fa-envelope text-red-400"></i> {viewingCustomerFullProfile.profile.emailId || 'N/A'}
                                        </p>
                                        <p className="text-xs text-gray-300 font-mono">Customer ID: {viewingCustomerFullProfile.profile.custId}</p>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-6">
                                <div>
                                    <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-3 flex items-center gap-2 border-b pb-2">
                                        <i className="fa-solid fa-user-gear text-[#be1e2d]"></i> Personal Details
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Full Name</span>
                                            <span className="font-extrabold text-slate-800 text-sm">{viewingCustomerFullProfile.profile.custName || 'N/A'}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Mobile Number</span>
                                            <span className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                                                <i className="fa-solid fa-phone text-emerald-600"></i> {viewingCustomerFullProfile.profile.mobileNo || 'N/A'}
                                            </span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Email Address</span>
                                            <span className="font-extrabold text-slate-800 text-sm">{viewingCustomerFullProfile.profile.emailId || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <h3 className="text-xs font-black uppercase text-slate-500 tracking-wider mb-3 flex items-center gap-2 border-b pb-2">
                                        <i className="fa-solid fa-location-dot text-[#be1e2d]"></i> Address Information
                                    </h3>
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70 md:col-span-2">
                                            <span className="text-slate-400 font-bold block mb-1">Address Details</span>
                                            <span className="font-bold text-slate-800 block text-sm">{viewingCustomerFullProfile.profile.address1 || 'N/A'}</span>
                                            {viewingCustomerFullProfile.profile.address2 && <span className="text-slate-600 block mt-0.5">{viewingCustomerFullProfile.profile.address2}</span>}
                                            {viewingCustomerFullProfile.profile.landmark && <span className="text-slate-500 text-xs block mt-1"><i className="fa-solid fa-map-pin me-1 text-red-500"></i>Landmark: {viewingCustomerFullProfile.profile.landmark}</span>}
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">State & Country</span>
                                            <span className="font-extrabold text-slate-800 text-sm">{viewingCustomerFullProfile.profile.state || 'N/A'}, {viewingCustomerFullProfile.profile.country}</span>
                                        </div>
                                        <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/70">
                                            <span className="text-slate-400 font-bold block mb-1">Postal / Pincode</span>
                                            <span className="font-mono font-extrabold text-indigo-700 text-sm">{viewingCustomerFullProfile.profile.postalCode || 'N/A'}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                <h3 className="text-base font-black text-[#0d233a] flex items-center gap-2 border-b pb-3">
                                    <i className="fa-solid fa-crown text-amber-500"></i>
                                    Active Subscription Plans & Included Books ({viewingCustomerFullProfile.plans?.length || 0})
                                </h3>

                                {(!viewingCustomerFullProfile.plans || viewingCustomerFullProfile.plans.length === 0) ? (
                                    <p className="text-xs text-slate-500 italic">Is customer ke paas abhi koi Subscription Plan active nahi hai.</p>
                                ) : (
                                    <div className="space-y-4">
                                        {viewingCustomerFullProfile.plans.map((planItem, pIdx) => {
                                            const startStr = new Date(planItem.startDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
                                            const endStr = new Date(planItem.endDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

                                            return (
                                                <div key={pIdx} className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50/70">
                                                    <div className="bg-gradient-to-r from-[#0d233a] to-[#1b3b5c] text-white p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                                                        <div>
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-base font-black text-amber-400">{planItem.planName}</span>
                                                                <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${planItem.isActive ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40' : 'bg-red-500/20 text-red-300 border border-red-400/40'}`}>
                                                                    {planItem.isActive ? `Active • ${planItem.remainingDays} Days Left` : 'Expired'}
                                                                </span>
                                                            </div>
                                                            <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                                                                Order ID: {planItem.transactionId || 'N/A'} • Paid: ₹{planItem.amountPaid} ({planItem.billingPeriod})
                                                            </p>
                                                        </div>
                                                        <div className="bg-slate-900/60 border border-slate-700 rounded-lg px-4 py-2 flex items-center gap-4 text-xs">
                                                            <div>
                                                                <span className="text-[9px] text-slate-400 block uppercase font-bold">Active From</span>
                                                                <span className="font-extrabold text-emerald-400">{startStr}</span>
                                                            </div>
                                                            <i className="fa-solid fa-arrow-right text-slate-500"></i>
                                                            <div>
                                                                <span className="text-[9px] text-slate-400 block uppercase font-bold">Valid Till</span>
                                                                <span className="font-extrabold text-amber-300">{endStr}</span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {planItem.books && planItem.books.length > 0 && (
                                                        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                            {planItem.books.map((bk, bIdx) => (
                                                                <div key={bIdx} className="bg-white border border-slate-200 rounded-lg p-2.5 flex items-center gap-2.5">
                                                                    <img src={bk.coverImage || '/images/default-cover.png'} alt={bk.itemName} className="w-10 h-14 object-cover rounded border shrink-0" />
                                                                    <div className="min-w-0">
                                                                        <h4 className="font-bold text-xs text-slate-900 truncate">{bk.itemName}</h4>
                                                                        <p className="text-[10px] text-slate-500 truncate">{bk.authorName}</p>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            {viewingCustomerFullProfile.bundles && viewingCustomerFullProfile.bundles.length > 0 && (
                                <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                    <h3 className="text-base font-black text-[#0d233a] flex items-center gap-2 border-b pb-3">
                                        <i className="fa-solid fa-layer-group text-indigo-600"></i>
                                        Purchased Book Bundles ({viewingCustomerFullProfile.bundles.length})
                                    </h3>
                                    <div className="space-y-3">
                                        {viewingCustomerFullProfile.bundles.map((bnd, idx) => (
                                            <div key={idx} className="border border-indigo-200 rounded-xl overflow-hidden bg-indigo-50/30 p-4">
                                                <div className="flex justify-between items-center font-bold text-xs text-indigo-950 mb-2">
                                                    <span><i className="fa-solid fa-box-open text-amber-500 me-1.5"></i>{bnd.bundleName}</span>
                                                    <span className="font-mono">Paid: ₹{bnd.amountPaid}</span>
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                                                    {(bnd.books || []).map((bk, bIdx) => (
                                                        <div key={bIdx} className="bg-white border rounded p-2 text-xs font-bold truncate">
                                                            {bk.itemName}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-4">
                                <div className="flex items-center justify-between border-b pb-3">
                                    <h3 className="text-base font-black text-[#0d233a] flex items-center gap-2">
                                        <i className="fa-solid fa-book-bookmark text-[#be1e2d]"></i>
                                        My Library & Continue Reading ({viewingCustomerFullProfile.library?.length || 0})
                                    </h3>
                                </div>

                                {(!viewingCustomerFullProfile.library || viewingCustomerFullProfile.library.length === 0) ? (
                                    <p className="text-xs text-slate-500 italic">Customer ne abhi tak koi book padhna shuru nahi kiya hai.</p>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                        {viewingCustomerFullProfile.library.map((item, idx) => {
                                            const totalPg = item.totalPages || 1;
                                            const lastPg = item.lastReadPage || 1;
                                            const progressPct = Math.min(Math.round((lastPg / totalPg) * 100), 100);

                                            return (
                                                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                                                    <div className="flex gap-3">
                                                        <img src={item.coverImage || '/images/default-cover.png'} alt={item.itemName} className="w-12 h-16 object-cover rounded border shrink-0" />
                                                        <div className="min-w-0 flex-1">
                                                            <span className="text-[9px] font-black uppercase bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded">{item.categoryCode || 'HOMEO'}</span>
                                                            <h4 className="font-bold text-xs text-slate-900 truncate mt-1">{item.itemName}</h4>
                                                            <p className="text-[10px] text-slate-500 truncate">by {item.authorName}</p>
                                                            <p className="text-[10px] font-bold text-[#be1e2d] mt-1">Page {lastPg} of {totalPg}</p>
                                                        </div>
                                                    </div>
                                                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                                                        <div className="bg-emerald-500 h-full rounded-full" style={{ width: `${progressPct}%` }}></div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function BulkGridFormContainer({ categoriesList, languagesList, authorsList, vendorsList, onSuccess, onCancel }) {
    const createEmptyRow = () => ({
        itemNo: '',
        isbn: '',
        itemName: '',
        categoryCode: categoriesList.length > 0 ? (categoriesList[0].categoryCode || categoriesList[0].CategoryCode) : '',
        authorName: authorsList.length > 0 ? authorsList[0].name : '',
        vendorName: '',
        language: languagesList.length > 0 ? (languagesList[0].name || languagesList[0].languageName) : 'English',
        price: '',
        noOfPages: '',
        mainPdf: null,
        coverImage: null
    });

    const [rows, setRows] = React.useState([createEmptyRow()]);
    const [isUploading, setIsUploading] = React.useState(false);
    const [pasteText, setPasteText] = React.useState('');
    const [showPasteBox, setShowPasteBox] = React.useState(false);

    const handleRowChange = (index, field, value) => {
        const updated = [...rows];
        updated[index][field] = value;
        setRows(updated);
    };

    const handleAddRow = () => {
        setRows([...rows, createEmptyRow()]);
    };

    const handleRemoveRow = (index) => {
        if (rows.length <= 1) {
            alert("There must be at least 1 row.");
            return;
        }
        setRows(rows.filter((_, i) => i !== index));
    };

    const handleDownloadExcelTemplate = () => {
        if (!window.XLSX) {
            alert("The Excel library is loading. Please try again in 2 seconds.");
            return;
        }

        const sampleCat = categoriesList.length > 0
            ? (categoriesList[0].categoryName || categoriesList[0].CategoryName || 'Homoeopathy')
            : 'Homoeopathy';
        const sampleAuth = authorsList.length > 0
            ? (authorsList[0].name || 'Dr. Samuel Hahnemann')
            : 'Dr. Samuel Hahnemann';
        const sampleLang = languagesList.length > 0
            ? (languagesList[0].name || languagesList[0].languageName || 'English')
            : 'English';

        const sampleData = [
            {
                "ISBN Number": "9788131901234",
                "Book Name": "Organon of Medicine",
                "Author Name": sampleAuth,
                "Language Name": sampleLang,
                "Categories Name": sampleCat,
                "Page": 320,
                "Vendor Name": "B. Jain Group",
                "Price": 499
            }
        ];

        const ws = window.XLSX.utils.json_to_sheet(sampleData);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "BooksBulkTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Books_Template.xlsx");
    };

    const handleExcelFileUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        if (!window.XLSX) {
            alert("The Excel library has not loaded. Please refresh the page with Ctrl+Shift+R.");
            return;
        }

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const data = new Uint8Array(evt.target.result);
                const workbook = window.XLSX.read(data, { type: 'array' });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const jsonRows = window.XLSX.utils.sheet_to_json(firstSheet, { defval: "" });

                if (!jsonRows || jsonRows.length === 0) {
                    alert("The Excel sheet is empty! Please fill in at least 1 book row.");
                    return;
                }

                const getCol = (row, possibleHeaders) => {
                    const keys = Object.keys(row);
                    for (const h of possibleHeaders) {
                        const matchKey = keys.find(k => k.trim().toLowerCase() === h.toLowerCase());
                        if (matchKey !== undefined && String(row[matchKey]).trim() !== "") {
                            return String(row[matchKey]).trim();
                        }
                    }
                    return "";
                };

                const defaultCatCode = categoriesList.length > 0
                    ? (categoriesList[0].categoryCode || categoriesList[0].CategoryCode || '')
                    : '';
                const defaultAuthorName = authorsList.length > 0 ? authorsList[0].name : '';
                const defaultLangName = languagesList.length > 0
                    ? (languagesList[0].name || languagesList[0].languageName || 'English')
                    : 'English';

                const importedRows = jsonRows.map((row) => {
                    const itemNo = getCol(row, ["item code", "code", "book code", "itemno"]);
                    const isbn = getCol(row, ["isbn number", "isbn", "isbn no"]);
                    const itemName = getCol(row, ["book name", "item name", "title", "book"]);
                    const authorRaw = getCol(row, ["author name", "auther name", "author", "auther"]);
                    const langRaw = getCol(row, ["language name", "language", "lang"]);
                    const catRaw = getCol(row, ["categories name", "category name", "category", "catgories name", "categories"]);
                    const pagesRaw = getCol(row, ["page", "pages", "no of pages", "total pages"]);
                    const vendorRaw = getCol(row, ["vendor name", "vendor", "publisher"]);
                    const priceRaw = getCol(row, ["price", "mrp", "amount", "price (₹)"]);

                    let matchedCatCode = defaultCatCode;
                    if (catRaw && categoriesList.length > 0) {
                        const foundCat = categoriesList.find(c =>
                            (c.categoryName || c.CategoryName || '').toLowerCase() === catRaw.toLowerCase() ||
                            (c.categoryCode || c.CategoryCode || '').toLowerCase() === catRaw.toLowerCase()
                        );
                        if (foundCat) {
                            matchedCatCode = foundCat.categoryCode || foundCat.CategoryCode;
                        }
                    }

                    let matchedAuthor = defaultAuthorName;
                    if (authorRaw && authorsList.length > 0) {
                        const foundAuth = authorsList.find(a =>
                            (a.name || '').toLowerCase() === authorRaw.toLowerCase()
                        );
                        matchedAuthor = foundAuth ? foundAuth.name : authorRaw;
                    }

                    let matchedLang = defaultLangName;
                    if (langRaw && languagesList.length > 0) {
                        const foundLang = languagesList.find(l =>
                            (l.name || l.languageName || '').toLowerCase() === langRaw.toLowerCase()
                        );
                        matchedLang = foundLang ? (foundLang.name || foundLang.languageName) : langRaw;
                    }

                    return {
                        itemNo: itemNo,
                        isbn: isbn,
                        itemName: itemName,
                        categoryCode: matchedCatCode,
                        authorName: matchedAuthor,
                        vendorName: vendorRaw || '',
                        language: matchedLang,
                        price: priceRaw || '',
                        noOfPages: pagesRaw || '',
                        mainPdf: null,
                        coverImage: null
                    };
                }).filter(r => r.itemName.length > 0 || r.isbn.length > 0);

                if (importedRows.length === 0) {
                    alert("The Excel columns don't match! Please use the column headers from the Sample Excel.");
                    return;
                }

                setRows(importedRows);
                alert(`${importedRows.length} The books have been loaded into the table from the Excel file! Now attach the PDF files and click 'Upload All Books.`);
            } catch (err) {
                console.error("Excel read error:", err);
                alert("There was an error reading the Excel file. Please upload a valid .xlsx or .csv file.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    const handleParseExcelPaste = () => {
        if (!pasteText || !pasteText.trim()) {
            alert("Please paste the data copied from Excel into the text area.");
            return;
        }

        const lines = pasteText.trim().split(/\r\n|\n|\r/);
        const parsedRows = [];

        lines.forEach(line => {
            if (!line.trim()) return;
            const cols = line.split('\t');

            const itemNo = cols[0] ? cols[0].trim() : '';
            const isbn = cols[1] ? cols[1].trim() : '';
            const itemName = cols[2] ? cols[2].trim() : (cols[0] ? cols[0].trim() : '');
            const price = cols[3] ? cols[3].trim() : '';
            const noOfPages = cols[4] ? cols[4].trim() : '';

            parsedRows.push({
                itemNo: itemNo,
                isbn: isbn,
                itemName: itemName,
                categoryCode: categoriesList.length > 0 ? (categoriesList[0].categoryCode || categoriesList[0].CategoryCode) : '',
                authorName: authorsList.length > 0 ? authorsList[0].name : '',
                vendorName: '',
                language: languagesList.length > 0 ? (languagesList[0].name || languagesList[0].languageName) : 'English',
                price: price,
                noOfPages: noOfPages,
                mainPdf: null,
                coverImage: null
            });
        });

        if (parsedRows.length > 0) {
            setRows(parsedRows);
            setPasteText('');
            setShowPasteBox(false);
            alert(`${parsedRows.length} Rows have been imported successfully from Excel! You can now upload the files.`);
        }
    };

    const handleSubmitGrid = async (e) => {
        e.preventDefault();

        const validRows = rows.filter(r => r.itemName && r.itemName.trim().length > 0);
        if (validRows.length === 0) {
            alert("Please fill in the Book Name for at least 1 book!");
            return;
        }

        setIsUploading(true);
        const formData = new FormData();

        validRows.forEach((r, idx) => {
            formData.append(`Books[${idx}].ItemNo`, r.itemNo ? r.itemNo.trim() : '');
            formData.append(`Books[${idx}].ISBN`, r.isbn ? r.isbn.trim() : 'N/A');
            formData.append(`Books[${idx}].ItemName`, r.itemName.trim());
            formData.append(`Books[${idx}].CategoryCode`, r.categoryCode);
            formData.append(`Books[${idx}].AuthorName`, r.authorName);
            formData.append(`Books[${idx}].VendorName`, r.vendorName || '');
            formData.append(`Books[${idx}].Language`, r.language);
            formData.append(`Books[${idx}].Price`, r.price || '0');
            formData.append(`Books[${idx}].NoOfPages`, r.noOfPages || '1');
            if (r.mainPdf) formData.append(`Books[${idx}].MainPdf`, r.mainPdf);
            if (r.coverImage) formData.append(`Books[${idx}].CoverImage`, r.coverImage);
        });

        try {
            const res = await fetch('/api/author/book/bulk-upload-grid', {
                method: 'POST',
                body: formData
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) {
                onSuccess(data.message);
            } else {
                alert(data.message || `Bulk Grid Upload Failed (${res.status}).`);
            }
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    return (
        <form onSubmit={handleSubmitGrid} className="space-y-4 text-xs">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-blue-950 text-xs">
                        <i className="fa-solid fa-file-excel text-emerald-600 text-lg"></i>
                        <span>Attach Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-blue-800 mt-1">
                        Excel Headers: <strong>ISBN Number | Book Name | Author Name | Language Name | Categories Name | Page | Vendor Name | Price</strong>
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={handleDownloadExcelTemplate}
                        className="bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm transition cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>

                    <label className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded text-xs shadow transition cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input
                            type="file"
                            accept=".xlsx,.xls,.csv"
                            onChange={handleExcelFileUpload}
                            className="hidden"
                        />
                    </label>
                </div>
            </div>

            <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-300 space-y-3">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <i className="fa-solid fa-file-excel text-emerald-700 text-lg"></i>
                        <span className="font-bold text-slate-800 text-xs">
                            Quick Excel Copy-Paste Import
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowPasteBox(!showPasteBox)}
                        className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold px-3 py-1.5 rounded text-xs transition cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-paste"></i>
                        {showPasteBox ? 'Hide Paste Box' : 'Paste Excel Data Here'}
                    </button>
                </div>

                {showPasteBox && (
                    <div className="space-y-2 pt-2 border-t border-emerald-200">
                        <p className="text-[11px] text-slate-600">
                            Excel sheet se in columns ko copy karein: <strong className="text-emerald-800">[Item Code | ISBN | Book Name | Price | Pages]</strong> aur niche paste karke Process button par click karein.
                        </p>
                        <textarea
                            rows={4}
                            value={pasteText}
                            onChange={(e) => setPasteText(e.target.value)}
                            placeholder="Excel se copy kiya hua data yahan Ctrl+V karein..."
                            className="w-full p-2 border border-slate-300 rounded font-mono text-xs bg-white outline-none focus:border-emerald-600"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={handleParseExcelPaste}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer">
                                <i className="fa-solid fa-check me-1"></i> Process & Auto-Fill Table
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="overflow-x-auto border border-slate-300 rounded-lg shadow-sm bg-white">
                <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100 text-slate-700 font-bold uppercase border-b border-slate-300 sticky top-0 z-10">
                        <tr>
                            <th className="p-2 w-10 text-center">#</th>
                            <th className="p-2 min-w-[120px]">Item Code</th>
                            <th className="p-2 min-w-[130px]">ISBN</th>
                            <th className="p-2 min-w-[200px]">Book Name *</th>
                            <th className="p-2 min-w-[150px]">Category *</th>
                            <th className="p-2 min-w-[150px]">Author Name</th>
                            <th className="p-2 min-w-[150px]">Vendor Name</th>
                            <th className="p-2 min-w-[110px]">Language</th>
                            <th className="p-2 min-w-[90px]">Price (₹) *</th>
                            <th className="p-2 min-w-[80px]">Pages *</th>
                            <th className="p-2 min-w-[160px]">PDF File (Optional)</th>
                            <th className="p-2 min-w-[160px]">Cover Image</th>
                            <th className="p-2 w-12 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{idx + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        placeholder="Optional Code"
                                        value={row.itemNo}
                                        onChange={e => handleRowChange(idx, 'itemNo', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-mono uppercase bg-slate-50"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        placeholder="978-XXXXX"
                                        value={row.isbn}
                                        onChange={e => handleRowChange(idx, 'isbn', e.target.value)}
                                        className="w-full border rounded px-2 py-1"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="Enter New Book Name *"
                                        value={row.itemName}
                                        onChange={e => handleRowChange(idx, 'itemName', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-bold text-slate-800 focus:border-emerald-600 outline-none"
                                    />
                                </td>
                                <td className="p-1">
                                    <select
                                        value={row.categoryCode}
                                        onChange={e => handleRowChange(idx, 'categoryCode', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-semibold">
                                        {categoriesList.map(c => (
                                            <option key={c.categoryCode || c.CategoryCode} value={c.categoryCode || c.CategoryCode}>
                                                {c.categoryName || c.CategoryName}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1">
                                    <select
                                        value={row.authorName}
                                        onChange={e => handleRowChange(idx, 'authorName', e.target.value)}
                                        className="w-full border rounded px-2 py-1">
                                        {authorsList.map(a => (
                                            <option key={a.id || a.name} value={a.name}>
                                                {a.name}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        list={`vendors-datalist-row-${idx}`}
                                        placeholder="Enter Vendor Name"
                                        value={row.vendorName}
                                        onChange={e => handleRowChange(idx, 'vendorName', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-semibold bg-emerald-50/50 outline-none focus:border-emerald-600"
                                    />
                                    <datalist id={`vendors-datalist-row-${idx}`}>
                                        {vendorsList && vendorsList.map(v => {
                                            const vName = v.name || v.Name || v.vendorName || v.VendorName;
                                            return <option key={v.id || v.Id} value={vName} />;
                                        })}
                                    </datalist>
                                </td>
                                <td className="p-1">
                                    <select
                                        value={row.language}
                                        onChange={e => handleRowChange(idx, 'language', e.target.value)}
                                        className="w-full border rounded px-2 py-1">
                                        {languagesList.map(l => (
                                            <option key={l.id || l.name} value={l.name || l.languageName}>
                                                {l.name || l.languageName}
                                            </option>
                                        ))}
                                    </select>
                                </td>
                                <td className="p-1">
                                    <input
                                        type="number"
                                        required
                                        placeholder="499"
                                        value={row.price}
                                        onChange={e => handleRowChange(idx, 'price', e.target.value)}
                                        className="w-full border rounded px-2 py-1 font-bold text-emerald-700 text-center"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="number"
                                        required
                                        placeholder="100"
                                        value={row.noOfPages}
                                        onChange={e => handleRowChange(idx, 'noOfPages', e.target.value)}
                                        className="w-full border rounded px-2 py-1 text-center"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="file"
                                        accept="application/pdf"
                                        onChange={e => handleRowChange(idx, 'mainPdf', e.target.files[0])}
                                        className="w-full text-[10px]"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={e => handleRowChange(idx, 'coverImage', e.target.files[0])}
                                        className="w-full text-[10px]"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveRow(idx)}
                                        className="text-red-500 hover:text-red-700 p-1 font-bold cursor-pointer"
                                        title="Delete Row">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex items-center justify-between pt-2">
                <button
                    type="button"
                    onClick={handleAddRow}
                    className="bg-slate-800 hover:bg-slate-900 text-white font-bold px-4 py-2 rounded shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-emerald-400"></i> Add Another Book Row
                </button>

                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={onCancel}
                        className="bg-gray-200 hover:bg-gray-300 text-slate-700 font-bold px-5 py-2 rounded text-xs cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={isUploading}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-6 py-2 rounded shadow text-xs cursor-pointer flex items-center gap-2">
                        <i className="fa-solid fa-cloud-arrow-up"></i>
                        {isUploading ? 'Uploading All Books...' : 'Upload All Books'}
                    </button>
                </div>
            </div>
        </form>
    );
}

// ==========================================
// BULK AUTHOR GRID CONTAINER
// ==========================================
function BulkAuthorGridContainer({ onSuccess, onCancel }) {
    const [rows, setRows] = React.useState([{ authorName: '' }]);
    const [isUploading, setIsUploading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valid = rows.filter(r => r.authorName.trim());
        if (!valid.length) return alert("Kam se kam 1 Author Name zaroori hai.");

        setIsUploading(true);
        try {
            const res = await fetch('/api/authors/bulk-upload-grid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(valid)
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) onSuccess(data.message);
            else alert(data.message || `Bulk Upload Failed (${res.status}).`);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadAuthorTemplate = () => {
        if (!window.XLSX) return alert("Excel library load ho rahi hai, 2 second baad try karein.");
        const ws = window.XLSX.utils.json_to_sheet([
            { "Author Name": "Dr. Samuel Hahnemann" },
            { "Author Name": "Dr. William Boericke" }
        ]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "AuthorsTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Authors_Template.xlsx");
    };

    const handleAuthorExcelUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!window.XLSX) return alert("Excel library load nahi hui hai. Page refresh karein.");

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
                const jsonRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
                const parsed = jsonRows.map(row => {
                    const keys = Object.keys(row);
                    const matchKey = keys.find(k => ["author name", "auther name", "author", "name"].includes(k.trim().toLowerCase())) || keys[0];
                    return { authorName: matchKey ? String(row[matchKey]).trim() : "" };
                }).filter(r => r.authorName.length > 0);

                if (parsed.length === 0) return alert("Excel sheet mein koi valid Author Name nahi mila.");
                setRows(parsed);
                alert(`${parsed.length} Authors Excel se load ho gaye hain! Ab 'Upload All Authors' par click karein.`);
            } catch (err) {
                alert("Excel file padhne mein error aaya.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-blue-950 text-xs">
                        <i className="fa-solid fa-file-excel text-blue-600 text-lg"></i>
                        <span>Attach Authors Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-blue-800 mt-1">Excel Column Header: <strong>Author Name</strong></p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={handleDownloadAuthorTemplate} className="bg-white hover:bg-blue-100 text-blue-900 border border-blue-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>
                    <label className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleAuthorExcelUpload} className="hidden" />
                    </label>
                </div>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 p-2 font-bold uppercase text-slate-700">
                        <tr>
                            <th className="p-2 w-12 text-center">#</th>
                            <th className="p-2">Author Name *</th>
                            <th className="p-2 w-16 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{i + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Dr. Samuel Hahnemann"
                                        value={r.authorName}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].authorName = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 font-bold text-slate-800 outline-none focus:border-blue-500"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setRows(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)}
                                        className="text-red-500 hover:text-red-700 font-bold p-1 cursor-pointer">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center pt-2">
                <button
                    type="button"
                    onClick={() => setRows([...rows, { authorName: '' }])}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded font-bold shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-blue-400"></i> Add Another Row
                </button>
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className="bg-gray-200 hover:bg-gray-300 text-slate-700 px-4 py-2 rounded font-bold text-xs cursor-pointer">Cancel</button>
                    <button type="submit" disabled={isUploading} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-bold shadow text-xs cursor-pointer">
                        {isUploading ? 'Uploading...' : 'Upload All Authors'}
                    </button>
                </div>
            </div>
        </form>
    );
}

// ==========================================
// BULK CATEGORY GRID CONTAINER
// ==========================================
function BulkCategoryGridContainer({ onSuccess, onCancel }) {
    const [rows, setRows] = React.useState([{ categoryName: '', description: '' }]);
    const [isUploading, setIsUploading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valid = rows.filter(r => r.categoryName.trim());
        if (!valid.length) return alert("Kam se kam 1 Category Name zaroori hai.");

        setIsUploading(true);
        try {
            const res = await fetch('/api/category/bulk-upload-grid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(valid)
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) onSuccess(data.message);
            else alert(data.message || `Bulk Upload Failed (${res.status}).`);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadCategoryTemplate = () => {
        if (!window.XLSX) return alert("Excel library load ho rahi hai, 2 second baad try karein.");
        const ws = window.XLSX.utils.json_to_sheet([
            { "Categories Name": "Homoeopathy", "Description": "Core Homoeopathic Literature" },
            { "Categories Name": "Materia Medica", "Description": "Drug Pictures & Remedies" }
        ]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "CategoriesTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Categories_Template.xlsx");
    };

    const handleCategoryExcelUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!window.XLSX) return alert("Excel library load nahi hui hai. Page refresh karein.");

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
                const jsonRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
                const parsed = jsonRows.map(row => {
                    const keys = Object.keys(row);
                    const nameKey = keys.find(k => ["categories name", "category name", "catgories name", "category", "name"].includes(k.trim().toLowerCase())) || keys[0];
                    const descKey = keys.find(k => ["description", "desc", "details"].includes(k.trim().toLowerCase()));
                    return {
                        categoryName: nameKey ? String(row[nameKey]).trim() : "",
                        description: descKey ? String(row[descKey]).trim() : ""
                    };
                }).filter(r => r.categoryName.length > 0);

                if (parsed.length === 0) return alert("Excel sheet mein koi valid Category Name nahi mila.");
                setRows(parsed);
                alert(`${parsed.length} Categories Excel se load ho gayi hain! Ab 'Upload All Categories' par click karein.`);
            } catch (err) {
                alert("Excel file padhne mein error aaya.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-amber-50 p-4 rounded-lg border border-amber-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-amber-950 text-xs">
                        <i className="fa-solid fa-file-excel text-amber-600 text-lg"></i>
                        <span>Attach Categories Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-amber-800 mt-1">Excel Column Headers: <strong>Categories Name | Description</strong></p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={handleDownloadCategoryTemplate} className="bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>
                    <label className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleCategoryExcelUpload} className="hidden" />
                    </label>
                </div>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 p-2 font-bold uppercase text-slate-700">
                        <tr>
                            <th className="p-2 w-12 text-center">#</th>
                            <th className="p-2 min-w-[200px]">Category Name *</th>
                            <th className="p-2 min-w-[300px]">Description</th>
                            <th className="p-2 w-16 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{i + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Homoeopathy"
                                        value={r.categoryName}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].categoryName = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 font-bold text-amber-900 outline-none focus:border-amber-500"
                                    />
                                </td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        placeholder="Optional Category Description"
                                        value={r.description}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].description = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 outline-none"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setRows(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)}
                                        className="text-red-500 hover:text-red-700 font-bold p-1 cursor-pointer">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center pt-2">
                <button
                    type="button"
                    onClick={() => setRows([...rows, { categoryName: '', description: '' }])}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded font-bold shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-amber-400"></i> Add Another Row
                </button>
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className="bg-gray-200 hover:bg-gray-300 text-slate-700 px-4 py-2 rounded font-bold text-xs cursor-pointer">Cancel</button>
                    <button type="submit" disabled={isUploading} className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-2 rounded font-bold shadow text-xs cursor-pointer">
                        {isUploading ? 'Uploading...' : 'Upload All Categories'}
                    </button>
                </div>
            </div>
        </form>
    );
}

// ==========================================
// BULK LANGUAGE GRID CONTAINER
// ==========================================
function BulkLanguageGridContainer({ onSuccess, onCancel }) {
    const [rows, setRows] = React.useState([{ languageName: '' }]);
    const [isUploading, setIsUploading] = React.useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const valid = rows.filter(r => r.languageName.trim());
        if (!valid.length) return alert("Kam se kam 1 Language Name zaroori hai.");

        setIsUploading(true);
        try {
            const res = await fetch('/api/language/bulk-upload-grid', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(valid)
            });
            const data = await window.safeJsonParse(res);
            if (res.ok && data.success) onSuccess(data.message);
            else alert(data.message || `Bulk Upload Failed (${res.status}).`);
        } catch (err) {
            alert("Error: " + err.message);
        } finally {
            setIsUploading(false);
        }
    };

    const handleDownloadLanguageTemplate = () => {
        if (!window.XLSX) return alert("Excel library load ho rahi hai, 2 second baad try karein.");
        const ws = window.XLSX.utils.json_to_sheet([
            { "Language Name": "English" },
            { "Language Name": "Hindi" },
            { "Language Name": "German" }
        ]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, "LanguagesTemplate");
        window.XLSX.writeFile(wb, "BJain_Bulk_Languages_Template.xlsx");
    };

    const handleLanguageExcelUpload = (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        if (!window.XLSX) return alert("Excel library load nahi hui hai. Page refresh karein.");

        const reader = new FileReader();
        reader.onload = (evt) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(evt.target.result), { type: 'array' });
                const jsonRows = window.XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: "" });
                const parsed = jsonRows.map(row => {
                    const keys = Object.keys(row);
                    const matchKey = keys.find(k => ["language name", "language", "lang", "name"].includes(k.trim().toLowerCase())) || keys[0];
                    return { languageName: matchKey ? String(row[matchKey]).trim() : "" };
                }).filter(r => r.languageName.length > 0);

                if (parsed.length === 0) return alert("Excel sheet mein koi valid Language Name nahi mila.");
                setRows(parsed);
                alert(`${parsed.length} Languages Excel se load ho gayi hain! Ab 'Upload All Languages' par click karein.`);
            } catch (err) {
                alert("Excel file padhne mein error aaya.");
            }
        };
        reader.readAsArrayBuffer(file);
        e.target.value = "";
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="bg-indigo-50 p-4 rounded-lg border border-indigo-200 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div className="flex items-center gap-2 font-bold text-indigo-950 text-xs">
                        <i className="fa-solid fa-file-excel text-indigo-600 text-lg"></i>
                        <span>Attach Languages Excel Sheet (.xlsx / .xls / .csv)</span>
                    </div>
                    <p className="text-[11px] text-indigo-800 mt-1">Excel Column Header: <strong>Language Name</strong></p>
                </div>
                <div className="flex items-center gap-2.5">
                    <button type="button" onClick={handleDownloadLanguageTemplate} className="bg-white hover:bg-indigo-100 text-indigo-900 border border-indigo-300 font-bold px-3.5 py-2 rounded text-xs shadow-sm cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-download"></i> Download Sample Excel
                    </button>
                    <label className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 py-2 rounded text-xs shadow cursor-pointer flex items-center gap-1.5">
                        <i className="fa-solid fa-file-arrow-up"></i> Attach Excel Sheet
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleLanguageExcelUpload} className="hidden" />
                    </label>
                </div>
            </div>
            <div className="border border-slate-300 rounded bg-white overflow-hidden shadow-sm">
                <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 border-b border-slate-300 p-2 font-bold uppercase text-slate-700">
                        <tr>
                            <th className="p-2 w-12 text-center">#</th>
                            <th className="p-2">Language Name *</th>
                            <th className="p-2 w-16 text-center">Action</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {rows.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50">
                                <td className="p-2 text-center font-bold text-slate-500">{i + 1}</td>
                                <td className="p-1">
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. German"
                                        value={r.languageName}
                                        onChange={e => {
                                            const updated = [...rows];
                                            updated[i].languageName = e.target.value;
                                            setRows(updated);
                                        }}
                                        className="w-full border rounded px-3 py-1.5 font-bold text-indigo-900 outline-none focus:border-indigo-500"
                                    />
                                </td>
                                <td className="p-1 text-center">
                                    <button
                                        type="button"
                                        onClick={() => setRows(rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows)}
                                        className="text-red-500 hover:text-red-700 font-bold p-1 cursor-pointer">
                                        <i className="fa-solid fa-trash-can"></i>
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-between items-center pt-2">
                <button
                    type="button"
                    onClick={() => setRows([...rows, { languageName: '' }])}
                    className="bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded font-bold shadow text-xs cursor-pointer flex items-center gap-1.5">
                    <i className="fa-solid fa-plus text-indigo-400"></i> Add Another Row
                </button>
                <div className="flex gap-2">
                    <button type="button" onClick={onCancel} className="bg-gray-200 hover:bg-gray-300 text-slate-700 px-4 py-2 rounded font-bold text-xs cursor-pointer">Cancel</button>
                    <button type="submit" disabled={isUploading} className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded font-bold shadow text-xs cursor-pointer">
                        {isUploading ? 'Uploading...' : 'Upload All Languages'}
                    </button>
                </div>
            </div>
        </form>
    );
}

const containerElement = document.getElementById('root') || document.getElementById('main-app-container');
if (containerElement && window.ReactDOM) {
    const appTree = (
        <AppErrorBoundary>
            <App />
        </AppErrorBoundary>
    );

    if (typeof ReactDOM.createRoot === 'function') {
        const root = ReactDOM.createRoot(containerElement);
        root.render(appTree);
    } else if (typeof ReactDOM.render === 'function') {
        ReactDOM.render(appTree, containerElement);
    }
}